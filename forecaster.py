"""Predictive breakdown forecasting.

Fits a least-squares trend line to a sensor's recent temperature history
and projects when that trend crosses the vertical's danger threshold. The
value is lead time: a walk-in drifting up half a degree an hour is silent
and perfectly in-band right now, and will ruin its contents before dawn.
"""

from __future__ import annotations

from brand import APP_NAME
import logging
from datetime import timedelta
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

import patterns
from gemini import safe_generate
from licenses import require_entitlement
from store import INDUSTRY_PROFILES, STORE, Reading, Tenant, format_temperature, limit_temperature, utc_now

logger = logging.getLogger("cyberlogix.forecaster")

router = APIRouter(prefix="/api/forecast", tags=["Predictive Breakdown Forecaster"])

# A trend needs enough samples over enough time to mean anything.
MIN_READINGS_FOR_TREND = 3
MIN_TREND_SPAN_MINUTES = 5.0

# Drift slower than this is treated as flat rather than a trend.
NEGLIGIBLE_SLOPE_F_PER_HOUR = 0.05

# How far back the pattern classifier looks, regardless of the forecast
# window. Three defrost cycles twelve hours apart span a day and a half,
# and a rhythm is not visible in less than three of them.
PATTERN_WINDOW_HOURS = 72.0

# After a unit comes back in range (3.38.0), no forecast until it has
# settled for this long, and then a trend fitted only to the readings
# since. A fridge that warmed to 46.5°F and cooled back to 37.8°F was
# fitted through the warm spell and its card said "Could be too warm in
# about 7.54h", counted as at risk, a minute after it recovered.
SETTLE_HOURS = 2.0


def _since_back_in_range(readings: List[Reading]) -> Optional[List[Reading]]:
    """The readings since the last return to range, when the window holds
    a reading out of range and the latest is back in; else None (nothing
    to cut)."""
    if not readings or readings[-1].breached:
        return None
    last_out = max((n for n, r in enumerate(readings) if r.breached), default=None)
    if last_out is None:
        return None
    return readings[last_out + 1:]


def _risk_band(hours: Optional[float]) -> str:
    if hours is None:
        return "stable"
    if hours <= 1:
        return "critical"
    if hours <= 6:
        return "high"
    if hours <= 24:
        return "elevated"
    return "low"


def _linear_trend(readings: List[Reading]) -> Optional[Dict[str, float]]:
    """Least-squares slope in °F per hour, or None if not enough signal."""
    if len(readings) < MIN_READINGS_FOR_TREND:
        return None

    origin = readings[0].recorded_at
    xs = [(r.recorded_at - origin).total_seconds() / 3600.0 for r in readings]
    ys = [r.temperature_fahrenheit for r in readings]

    span_minutes = (xs[-1] - xs[0]) * 60.0
    if span_minutes < MIN_TREND_SPAN_MINUTES:
        return None

    n = float(len(xs))
    mean_x = sum(xs) / n
    mean_y = sum(ys) / n

    variance = sum((x - mean_x) ** 2 for x in xs)
    if variance == 0:
        return None

    covariance = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, ys))
    slope = covariance / variance

    # Coefficient of determination, so callers can weigh a noisy trend.
    ss_total = sum((y - mean_y) ** 2 for y in ys)
    intercept = mean_y - slope * mean_x
    ss_residual = sum(
        (y - (slope * x + intercept)) ** 2 for x, y in zip(xs, ys)
    )
    r_squared = 1.0 - (ss_residual / ss_total) if ss_total > 0 else 1.0

    return {
        "slope_f_per_hour": slope,
        "r_squared": max(0.0, min(1.0, r_squared)),
        "span_minutes": span_minutes,
    }


def forecast_sensor(sensor_id: str, window_hours: float) -> Dict[str, Any]:
    """Build the forecast payload for one sensor."""
    sensor = STORE.get_sensor(sensor_id)
    profile = INDUSTRY_PROFILES[sensor.industry_vertical]
    # Effective bounds, so a sensor with a tuned threshold is forecast
    # against the threshold it will actually breach.
    danger_above, danger_below = sensor.bounds()
    since = utc_now() - timedelta(hours=window_hours)
    readings = STORE.readings_for(sensor_id, since=since)

    base: Dict[str, Any] = {
        "sensor_id": sensor_id,
        "location_name": sensor.location_name,
        "industry_vertical": sensor.industry_vertical,
        "industry_name": profile["name"],
        "likely_catastrophe": profile["catastrophe"],
        "current_temperature": sensor.last_temperature,
        "danger_above": danger_above,
        "danger_below": danger_below,
        "window_hours": window_hours,
        "readings_analysed": len(readings),
    }

    # What shape this warm spell is, before anything is said about when
    # it crosses a line. A defrost crosses the line on purpose, twice a
    # day, and a straight-line fit is confidently wrong about it every
    # time. The classifier annotates; the routing still decides.
    #
    # Its own window, and a much longer one. The slope wants recent data
    # -- twelve hours of it, by default -- and a rhythm cannot be seen in
    # twelve hours at all: three cycles eight hours apart need at least a
    # day. Handing the classifier the forecast's window meant it could
    # never learn a defrost at the default setting, and every cycle came
    # back "door", which is the one answer that is confidently wrong and
    # sounds reassuring.
    if danger_above is not None:
        history = STORE.readings_for(
            sensor_id,
            since=utc_now() - timedelta(
                hours=max(window_hours, PATTERN_WINDOW_HOURS)),
        )
        base["pattern"] = patterns.classify(history, danger_above)
    else:
        base["pattern"] = {
            "pattern": "unknown", "confident": False, "rhythm": None,
            "event": None,
            "because": "This unit has no upper limit, so there is no warm "
                       "spell to classify.",
        }

    recovered = _since_back_in_range(readings)
    if recovered is not None:
        settled_hours = (utc_now() - recovered[0].recorded_at).total_seconds() / 3600.0
        if settled_hours < SETTLE_HOURS:
            base.update(
                {
                    "forecast": "recovering",
                    "risk_level": "stable",
                    "hours_until_breach": None,
                    "trend_f_per_hour": None,
                    "confidence": None,
                    "summary": (
                        "Back in range recently: no forecast until it has "
                        f"settled for {SETTLE_HOURS:g} hours."
                    ),
                }
            )
            return base
        readings = recovered

    trend = _linear_trend(readings)
    if trend is None:
        base.update(
            {
                "forecast": "insufficient_data",
                "risk_level": "unknown",
                "hours_until_breach": None,
                "trend_f_per_hour": None,
                "confidence": None,
                "summary": (
                    f"Need at least {MIN_READINGS_FOR_TREND} readings spanning "
                    f"{MIN_TREND_SPAN_MINUTES:.0f} minutes to model a trend; "
                    f"have {len(readings)} in the last {window_hours}h."
                ),
            }
        )
        return base

    slope = trend["slope_f_per_hour"]
    current = readings[-1].temperature_fahrenheit

    # Pick the bound this trend is actually heading toward.
    target: Optional[float] = None
    if slope > NEGLIGIBLE_SLOPE_F_PER_HOUR:
        target = danger_above
    elif slope < -NEGLIGIBLE_SLOPE_F_PER_HOUR:
        target = danger_below

    hours_until: Optional[float] = None
    if target is not None:
        remaining = target - current
        # Same sign means the trend is closing the gap.
        if (remaining > 0) == (slope > 0):
            hours_until = round(abs(remaining / slope), 2)

    already_breached = (danger_above is not None and current > danger_above) or (
        danger_below is not None and current < danger_below
    )

    if already_breached:
        risk = "critical"
        hours_until = 0.0
    else:
        risk = _risk_band(hours_until)

    base.update(
        {
            "forecast": "breach_projected" if hours_until is not None else "stable",
            "risk_level": risk,
            "hours_until_breach": hours_until,
            "projected_breach_at": (
                (utc_now() + timedelta(hours=hours_until)).strftime(
                    "%Y-%m-%dT%H:%M:%SZ"
                )
                if hours_until
                else None
            ),
            "trend_f_per_hour": round(slope, 3),
            "confidence": round(trend["r_squared"], 3),
            "trend_span_minutes": round(trend["span_minutes"], 1),
            "already_breached": already_breached,
        }
    )
    return base


@router.get("/sensor/{sensor_id}")
def sensor_forecast(
    sensor_id: str,
    window_hours: float = Query(12.0, gt=0, le=48),
    narrate: bool = Query(
        False, description="Have Gemini write a plain-English maintenance brief."
    ),
    tenant: Tenant = Depends(require_entitlement("predictive_forecasting")),
):
    """Project when one sensor will cross its danger threshold."""
    sensor = STORE.get_sensor(sensor_id)
    if sensor is None or sensor.tenant_id != tenant.tenant_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Sensor '{sensor_id}' is not registered to this tenant.",
        )

    result = forecast_sensor(sensor_id, window_hours)

    if narrate and result["risk_level"] in {"critical", "high", "elevated"}:
        # In the account's own unit, prompt and fallback alike. The model
        # repeats the numbers it is given, so a Celsius kitchen handed
        # Fahrenheit inputs got a brief about a walk-in "at 45°F" that its
        # console, its texts and its records all call 7.22°C.
        unit = tenant.temperature_unit
        unit_name = "Celsius" if unit == "C" else "Fahrenheit"
        drift = result["trend_f_per_hour"]
        if drift is not None and unit == "C":
            drift = round(drift * 5.0 / 9.0, 3)
        current = format_temperature(result["current_temperature"], unit)
        heading_down = (result["trend_f_per_hour"] or 0) < 0
        limit = limit_temperature(
            result["danger_below"] if heading_down else result["danger_above"], unit
        )
        hours = result["hours_until_breach"]
        where = f" at {result['location_name']}" if result.get("location_name") else ""
        moving = f"is drifting {drift}°{unit} per hour and " if drift is not None else ""
        if result.get("already_breached") or hours == 0:
            # "Projected to breach in 0.0 hours" was this sentence for a
            # sensor that is over its limit now.
            outlook = f"{moving}is already past its limit of {limit}"
            advice = "Check it now."
        elif hours is None:
            outlook = f"{moving}is heading for its limit of {limit}"
            advice = "Schedule preventive maintenance."
        else:
            # In words (3.39.0), never "in about 1.1 hours".
            from domain import minutes_words

            outlook = (f"{moving}is projected to reach its limit of {limit} "
                       f"in {minutes_words(hours * 60)}")
            advice = "Schedule preventive maintenance."
        fallback = (
            f"{result['industry_name']} sensor {sensor_id}{where} {outlook}. "
            f"Likely cause: {result['likely_catastrophe']}. {advice}"
        )
        prompt = f"""
        You are the {APP_NAME} predictive maintenance analyst.

        Sector: {result['industry_name']}
        Sensor: {sensor_id} at {result['location_name']}
        Current temperature: {current}
        Limit it is heading for: {limit}
        Measured drift: {drift}°{unit} per hour
        Trend confidence (r-squared): {result['confidence']}
        Projected hours until threshold breach: {result['hours_until_breach']}
        Most likely underlying catastrophe: {result['likely_catastrophe']}

        Write a 2-to-3 sentence preventive maintenance brief for the facility
        manager. Say what the equipment is probably doing mechanically to
        produce this drift, and give one specific thing to physically check
        before the threshold is crossed. This site reads temperatures in
        degrees {unit_name}: write any temperature in °{unit} only. No
        markdown, no bullet points. Return only the brief.
        """
        narrative, source = safe_generate(
            prompt, fallback, purpose="maintenance brief",
            tenant_id=tenant.tenant_id,
        )
        result["maintenance_brief"] = narrative
        result["brief_source"] = source

    return result


@router.get("/fleet")
def fleet_forecast(
    window_hours: float = Query(12.0, gt=0, le=48),
    tenant: Tenant = Depends(require_entitlement("predictive_forecasting")),
):
    """Rank the whole fleet by how soon each sensor is projected to fail."""
    sensors = STORE.sensors_for(tenant.tenant_id)
    forecasts = [forecast_sensor(s.sensor_id, window_hours) for s in sensors]

    order = {
        "critical": 0,
        "high": 1,
        "elevated": 2,
        "low": 3,
        "stable": 4,
        "unknown": 5,
    }
    forecasts.sort(
        key=lambda f: (
            order.get(f["risk_level"], 9),
            f["hours_until_breach"] if f["hours_until_breach"] is not None else 1e9,
        )
    )

    tally: Dict[str, int] = {}
    for entry in forecasts:
        tally[entry["risk_level"]] = tally.get(entry["risk_level"], 0) + 1

    return {
        "tenant_id": tenant.tenant_id,
        "company_name": tenant.company_name,
        "window_hours": window_hours,
        "sensors_analysed": len(forecasts),
        "risk_tally": tally,
        # Not a unit out of range now (3.39.0): it has an alert, and a
        # fridge at 46.5°F sat under "Heading for trouble: still fine, but
        # drifting" with "in under an hour".
        "at_risk": [
            f
            for f in forecasts
            if f["risk_level"] in {"critical", "high", "elevated"}
            and not f.get("already_breached")
        ],
        "forecasts": forecasts,
    }
