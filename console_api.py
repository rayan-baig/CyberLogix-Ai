"""Read model for the operations console.

The console needs the fleet, its recent history, forecasts, incidents and
headline counts on every refresh. Serving them as one bundle keeps the UI
to a single request per poll instead of one per sensor.
"""

from __future__ import annotations

import math
from datetime import timedelta
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

import byod
import food_value
from forecaster import forecast_sensor
from auth import require_tenant_any_state
from claims import close_reason, closed_how, went_note
from records import person_name
from repairs import unit_state
from telemetry import unit_condition
from licenses import require_tenant
from store import (
    PLAN_TIERS,
    INDUSTRY_PROFILES,
    STORE,
    VOICE_ESCALATION_GRACE_MINUTES,
    Tenant,
    _parse,
    display_limit,
    display_temperature,
    iso,
    utc_now,
)

router = APIRouter(prefix="/api/console", tags=["Operations Console"])

# Points in a sensor card's sparkline.
SPARKLINE_POINTS = 12



# How close to the end of a term counts as "ending soon". A fortnight is
# long enough to get a purchase order signed and short enough that the
# warning still means something.
#
# Capped at half the term, because a flat fortnight put a 14-day trial in
# its "ending soon" state on the first morning. A banner that is on from
# the moment you arrive is not a warning, it is decoration, and it stops
# being read well before the day it matters.
RENEWAL_WARNING_DAYS = 14


def warning_window(tenant) -> int:
    term = PLAN_TIERS.get(tenant.plan, {}).get("term_days", 365)
    return max(1, min(RENEWAL_WARNING_DAYS, term // 2))


def account_state(tenant, now=None) -> Dict[str, Any]:
    """Whether this estate is about to stop being watched, and what to do.

    The console had no idea about any of this. A trial ran out overnight
    and the only sign was that everything started returning 402 the next
    morning — no warning the day before, no figure for what it would cost
    to carry on, and nothing on the page that would take the money.
    """
    from auth import LICENCE_GRACE_DAYS, grace_days_left, licence_state, under_contract
    from contracts import DELINQUENT_AFTER_DAYS, delinquency
    from mail import pay_link
    from pricing import build_subscription

    now = now or utc_now()
    state = licence_state(tenant, now)
    # Under a running contract the licence's own end date stops nothing
    # (auth.under_contract), so a banner counting down to it was telling a
    # paying customer their monitoring was about to stop when it was not.
    contracted = under_contract(tenant, now)
    # Rounded up, not truncated. Six days minus a few seconds is not five
    # days, and this figure goes straight onto a banner.
    hours_left = (
        (tenant.expires_at - now).total_seconds() / 3600
        if tenant.expires_at
        else None
    )
    days_left = None if hours_left is None else math.ceil(hours_left / 24)
    money = delinquency(tenant.tenant_id, now)
    subscription = build_subscription(tenant)
    contract = STORE.active_subscription(tenant.tenant_id)

    from retention import current_pause, public_pause

    pause = current_pause(tenant.tenant_id, now)
    if state == "suspended":
        headline = "This license is suspended. Get in touch to restore it."
        severity = "critical"
    elif pause is not None:
        # The loudest thing on the page while it lasts: an owner who paused
        # in spring must not think in summer that the freezer is watched.
        headline = public_pause(pause)["words"]
        severity = "critical"
    elif state == "lapsed":
        headline = (
            "This estate is no longer being monitored. Move onto a paid "
            "plan to restore it."
        )
        severity = "critical"
    elif state == "grace":
        left = grace_days_left(tenant, now)
        headline = (
            f"The license expired. Monitoring continues for {left} more "
            f"day{'' if left == 1 else 's'}, then stops. Reporting is "
            "withheld until it is renewed."
        )
        severity = "critical"
    elif (not contracted and days_left is not None
          and days_left <= warning_window(tenant)):
        subject = "The trial" if tenant.plan == "trial" else "This license"
        # Measured in hours, because a day count cannot tell "this evening"
        # from "tomorrow evening" — and those read very differently to
        # somebody deciding whether to deal with it now.
        when = (
            "ends today" if hours_left < 24
            else "ends tomorrow" if hours_left < 48
            else f"ends in {days_left} days"
        )
        headline = (
            f"{subject} {when}. After that there are {LICENCE_GRACE_DAYS} "
            "days of grace, then monitoring stops."
        )
        severity = "warning"
    elif money["delinquent"]:
        headline = (
            f"${money['overdue_usd']:,.2f} is {money['days_overdue']} days "
            "past due. Reporting is withheld until it clears."
        )
        severity = "warning"
    elif money["overdue_count"]:
        # Late, not yet delinquent. The console said nothing here at all:
        # the first a customer saw of a late bill on the page was reports
        # disappearing on day 45, which the chase emails had warned of
        # and the screen they actually look at had not.
        days = money["days_overdue"]
        left = max(1, DELINQUENT_AFTER_DAYS - days)
        when = (
            "fell due today" if days < 1
            else f"is {days} day{'' if days == 1 else 's'} past due"
        )
        headline = (
            f"${money['overdue_usd']:,.2f} {when}. Reports pause if it is "
            f"still unpaid in {left} day{'' if left == 1 else 's'}."
        )
        severity = "warning"
    else:
        headline = None
        severity = "ok"

    # The quickest way to settle what is late: the pay link for the oldest
    # overdue bill, carrying its invoice id so the payment matches itself.
    overdue = sorted(
        (i for i in STORE.open_invoices(tenant.tenant_id) if i.overdue(now)),
        key=lambda i: i.due_at,
    )
    pay_url = pay_link(overdue[0]) if overdue else ""

    return {
        "licence_state": state,
        "under_contract": contracted,
        "pay_url": pay_url,
        "severity": severity,
        "headline": headline,
        "plan": tenant.plan,
        "on_trial": tenant.plan == "trial",
        "days_to_expiry": days_left,
        "warning_window_days": warning_window(tenant),
        "grace_days_left": grace_days_left(tenant, now),
        "expires_at": iso(tenant.expires_at),
        "has_contract": contract is not None,
        # What carrying on would cost, priced from the estate they have
        # actually built rather than from a tier they have to guess at.
        "monthly_if_paid_usd": subscription["monthly_total_usd"],
        "annual_if_paid_usd": subscription["annual_total_usd"],
        "collections": money,
        # Always true, and worth saying on the page rather than only in the
        # agreement: none of this touches the alarm. A pause the owner chose
        # is the one exception, and says so.
        "alerting_continues": state != "lapsed" and pause is None,
        "paused": public_pause(pause) if pause is not None else None,
        # A move down asked for at renewal (3.49.0), pending until support
        # makes it; None when nothing is asked.
        "plan_request": _plan_request(tenant),
    }


def _plan_request(tenant: Tenant):
    from licenses import plan_request

    try:
        return plan_request(tenant)
    except Exception:  # noqa: BLE001 - a pending request must not cost the overview
        return None


@router.get("/overview")
def console_overview(
    compliance_days: int = Query(7, ge=1, le=90),
    tenant: Tenant = Depends(require_tenant_any_state),
) -> Dict[str, Any]:
    """Everything the console renders, in one payload.

    Readable even when the licence has lapsed. This is the page that says
    what happened and carries the button that fixes it — refusing it left
    a customer with a blank 402 and no way to work out what to do next.
    """
    now = utc_now()
    entitlements = tenant.entitlements()
    forecasting = entitlements["predictive_forecasting"]
    unit = tenant.temperature_unit
    sites = {s.site_id: s for s in STORE.sites_for(tenant.tenant_id)}

    # The live alert on each unit, found once rather than once a unit.
    live_by_unit: Dict[str, Any] = {}
    # And the newest alert on each unit, live or closed, for the repair
    # offer: a unit somebody marked fixed is not offered a repair (3.28.0).
    latest_by_unit: Dict[str, Any] = {}
    for incident in STORE.incidents_for(tenant.tenant_id):
        if incident.unresolved and incident.sensor_id not in live_by_unit:
            live_by_unit[incident.sensor_id] = incident
        if not incident.site_wide and incident.sensor_id not in latest_by_unit:
            latest_by_unit[incident.sensor_id] = incident

    night = overnight_window(tenant, now)
    sensors: List[Dict[str, Any]] = []
    for sensor in sorted(STORE.sensors_for(tenant.tenant_id), key=lambda s: s.sensor_id):
        history = STORE.readings_for(sensor.sensor_id)[-SPARKLINE_POINTS:]
        profile = INDUSTRY_PROFILES[sensor.industry_vertical]

        row = sensor.public(unit)
        row["catastrophe"] = profile["catastrophe"]
        row["breaching"] = bool(history) and history[-1].breached
        # The sparkline is drawn in the tenant's unit; mixing units on one
        # chart is how somebody reads 4° as safe when it is 4°F.
        row["spark"] = [
            display_temperature(r.temperature_fahrenheit, unit) for r in history
        ]
        row["spark_breached"] = [r.breached for r in history]
        # Last night's warmest and coldest (3.49.0), for Pilot's "which
        # fridge was warmest overnight?": the readings between 10 PM and
        # 6 AM on the business's clock, or None when there were none.
        row["overnight"] = overnight_for(sensor, night, unit)
        # This week's warmest and coldest (3.50.0), for Pilot's "what was
        # the coldest the ice-cream freezer got this week?".
        row["week"] = week_for(sensor, now, unit, night["time_zone"])
        row["spark_at"] = [iso(r.recorded_at) for r in history]
        site = sites.get(sensor.site_id) if sensor.site_id else None
        row["site_name"] = site.name if site else None
        # A reading held because its payload said neither C nor F (3.44.0):
        # said on the unit's own card, never under Devices knocking.
        row["unit_held"] = byod.held_for_unit(tenant.tenant_id, sensor.sensor_id, sensor.last_seen)

        projection = None
        if forecasting:
            projection = forecast_sensor(sensor.sensor_id, window_hours=12.0)
            row["risk_level"] = projection["risk_level"]
            row["hours_until_breach"] = projection["hours_until_breach"]
            row["trend_f_per_hour"] = projection.get("trend_f_per_hour")
            row["already_breached"] = bool(projection.get("already_breached"))
        else:
            row["risk_level"] = None
            row["hours_until_breach"] = None
            row["trend_f_per_hour"] = None
        # "Get a repair quote", when the forecaster or the pattern check
        # says this unit is failing or drifting warm (repairs.py), or the
        # request already sent for it. On every plan: it costs nothing.
        row["repair"] = unit_state(tenant, sensor, projection,
                                   latest=latest_by_unit.get(sensor.sensor_id))
        # What every page says about this unit now: waiting for its first
        # reading, fine, watching (out of range, inside its wait), alert,
        # or offline, with the one "out since" and "we text at" they all
        # show (telemetry.unit_condition).
        row["condition"] = unit_condition(
            tenant, sensor, now, incident=live_by_unit.get(sensor.sensor_id))

        sensors.append(row)

    # The business's own clock (3.45.0), as the proof report and the pack
    # use it: every incident time on the console and /today is said in it,
    # labelled. Display only; the stored times stay UTC.
    business_zone = business_time_zone(tenant)
    zones_by_site: Dict[Optional[str], str] = {}

    incidents = []
    for incident in STORE.incidents_for(tenant.tenant_id):
        row = incident.public()
        alert_sensor = STORE.get_sensor(incident.sensor_id) if incident.sensor_id else None
        site_id = alert_sensor.site_id if alert_sensor else None
        if site_id not in zones_by_site:
            zones_by_site[site_id] = site_time_zone(tenant, site_id) or business_zone
        row["time_zone"] = zones_by_site[site_id]
        row["temperature_display"] = display_temperature(
            incident.temperature_fahrenheit, unit
        )
        # The first reading out of range and the worst since, in the
        # account's scale (None on an alert from before they were kept).
        row["first_out_display"] = display_temperature(incident.first_out_f, unit)
        row["peak_display"] = display_temperature(incident.peak_f, unit)
        row["temperature_unit"] = unit
        # How it closed, as the pack says it (claims.closed_how, 3.41.0),
        # and the reading it closed on.
        row["closed_how"] = closed_how(incident)
        row["close_display"] = display_temperature(incident.close_temperature_f, unit)
        # On a closed alert: what the food in it was roughly worth, as an
        # estimate (food_value.py, where the owner tunes the figures),
        # only once somebody said it was kept. Until somebody answers, the
        # food question: "Back in range in 12 minutes" or "Food at risk:
        # check it", with Food kept / Thrown away (3.30.0).
        unit_sensor = STORE.get_sensor(incident.sensor_id)
        row["food_protected"] = food_value.protected(incident, unit_sensor)
        row["food_at_risk"] = food_value.at_risk(incident, unit_sensor)
        row["food_question"] = food_value.question(incident, unit_sensor, now)
        incidents.append(row)
    # Food thrown away in the last day (3.33.0): /today's headline says so,
    # calmly, with the insurance pack one tap away, instead of "Everything
    # is fine... nothing for you to do".
    recent_loss = loss_headline(tenant, now)
    # The possible attack or site-wide failure alerts, apart from the
    # units' own: the console shows them as one banner each, above
    # everything, with the units in them. Live ones and the last week's.
    week_ago = now - timedelta(days=7)
    site_wide = []
    for incident in STORE.site_wide_alerts(tenant.tenant_id):
        if not incident.unresolved and incident.opened_at < week_ago:
            continue
        row = incident.public()
        row["temperature_unit"] = unit
        # In the scale the account reads now, whatever it was when raised.
        row["group_units"] = [
            dict(u, temperature_display=display_temperature(u.get("temperature_f"), unit),
                 limit_display=display_limit(u.get("limit_f"), unit))
            for u in incident.group_units]
        row["sites"] = sorted({u.get("site_name") or "" for u in incident.group_units} - {""})
        site_wide.append(row)
    open_incidents = STORE.open_incidents(tenant.tenant_id)
    # Every alert that is not closed: nobody has answered it yet, or
    # somebody has it and it is not fixed. The "Open alerts" tile said 0
    # while Maya was handling one, because it counted only the first kind.
    live_alerts = [i for i in STORE.incidents_for(tenant.tenant_id) if i.unresolved]
    handled_by = sorted({person_name(i.acknowledged_by) or "somebody"
                         for i in live_alerts if not i.open})
    escalation_due = sum(
        1
        for i in open_incidents
        if i.voice_escalated_at is None
        and i.minutes_open(now) >= VOICE_ESCALATION_GRACE_MINUTES
    )

    since = now - timedelta(days=compliance_days)
    logged, breached, data_since = _week_counts(tenant, since, compliance_days, now)
    # A percentage of five minutes is not a figure: "80%" after one warm
    # reading out of five. Shown once there is a day of readings.
    first = _parse(data_since) if data_since else None
    compliance_ready = first is not None and now - first >= timedelta(
        hours=COMPLIANCE_AFTER_HOURS)

    # The estate's own vocabulary. One vertical means we can speak it
    # throughout; a mixed estate has to fall back to something neutral.
    verticals = {s["industry_vertical"] for s in sensors}
    if len(verticals) == 1:
        only = INDUSTRY_PROFILES[next(iter(verticals))]
        fleet_noun, fleet_plural = only["asset_noun"], only["asset_plural"]
    else:
        fleet_noun, fleet_plural = "asset", "assets"

    # Out of range now is an alert, not a forecast (3.39.0): the At-risk
    # tile counted the fridge already at 46.5°F.
    at_risk = sum(
        1
        for s in sensors
        if s["risk_level"] in {"critical", "high", "elevated"}
        and not s["breaching"] and not s.get("already_breached")
    )

    from costs import calls_offer
    from firstday import checklist
    from helpdesk import support_address
    from pricing import build_roi, build_subscription, growth_terms, starter_terms

    subscription = build_subscription(tenant)
    roi = build_roi(tenant, 30)

    return {
        "generated_at": iso(now),
        "tenant": tenant.public(sensor_count=len(sensors)),
        "account": account_state(tenant, now),
        "subscription": subscription,
        # What the plan buttons on What you pay say, from pricing.py.
        "starter": starter_terms(),
        # Growth as /pricing says it, for the plan buttons (3.30.0): "$149
        # a month a location, up to 10 units a location".
        "plan_prices": growth_terms(),
        "roi": roi,
        "entitlements": {
            "voice_escalation": entitlements["voice_escalation"],
            "predictive_forecasting": forecasting,
            # Whether an alert would ring a phone, and the words for it:
            # the plan's calls, the trial's few, or texts only.
            "calls": calls_offer(tenant),
        },
        "temperature_unit": unit,
        "fleet_noun": fleet_noun,
        "fleet_plural": fleet_plural,
        "sites": [
            site.public(
                sensor_count=sum(
                    1 for s in sensors if s["site_id"] == site.site_id
                ),
                online=sum(
                    1
                    for s in sensors
                    if s["site_id"] == site.site_id and s["online"]
                ),
            )
            for site in sites.values()
        ],
        "summary": {
            "sensors_total": len(sensors),
            "sensors_online": sum(1 for s in sensors if s["online"]),
            "sensors_breaching": sum(1 for s in sensors if s["breaching"]),
            "sensors_watching": sum(1 for s in sensors
                                    if s["condition"]["state"] == "watching"),
            "low_battery": sum(1 for s in sensors if s["battery_low"]),
            "unplaced_sensors": sum(1 for s in sensors if not s["site_id"]),
            "open_incidents": len(live_alerts),
            "unanswered_incidents": len(open_incidents),
            "handled_incidents": len(live_alerts) - len(open_incidents),
            "handled_by": handled_by,
            "escalation_due": escalation_due,
            "at_risk": at_risk,
            "readings_logged": logged,
            "readings_breached": breached,
            "compliance_percent": in_range_percent(
                logged, breached, live=bool(live_alerts) or any(s["breaching"] for s in sensors)),
            "compliance_days": compliance_days,
            "compliance_ready": compliance_ready,
            "compliance_after_hours": COMPLIANCE_AFTER_HOURS,
        },
        "sensors": sensors,
        "incidents": incidents,
        "site_wide_alerts": site_wide,
        # The business's clock (3.45.0): an IANA name, or "" when the
        # account names none (the pages then use the reader's own clock).
        "time_zone": business_zone,
        # When watching began (3.51.0), as the proof report finds it
        # (proofreports.watching_began), for Pilot's "monitoring began on":
        # one day on the business's clock everywhere. None with no sensors.
        "watched_since": _watched_since(tenant),
        "grace_window_minutes": VOICE_ESCALATION_GRACE_MINUTES,
        # The first-day checklist, ticked from what the account holds.
        "first_day": checklist(tenant),
        # "This month: 1 alert, answered in 4 minutes, food kept." for the
        # Simple view (3.28.0), by the same rule as each alert's line.
        "this_month": month_summary(tenant, now),
        # The newest food thrown away in the last 24 hours, or None.
        "recent_loss": recent_loss,
        # Who a text goes to right now, first names only (3.35.0), for
        # Pilot's "Who gets the texts?" to the person signed in: in their
        # browser, never sent anywhere.
        "texted_first_names": texted_first_names(tenant),
        # Whether a rotation decides who that is (3.43.0), as the proof
        # report's "Who gets alerted" says it: Pilot's "Who gets the
        # texts?" said "Everyone on the list is texted" beside a rotation
        # texting one person.
        "texted_by_rotation": texted_by_rotation(tenant),
        # A short blip's food is recorded safe by itself under this many
        # minutes out (food_value.SHORT_MINUTES, 3.32.0); 0 when it is off.
        "food_safe_minutes": food_value.SHORT_MINUTES,
        # Where the About card tells people to write, or "" for only /help.
        "support_email": support_address(),
    }


NIGHT_FROM_HOUR = 22
NIGHT_TO_HOUR = 6


def overnight_window(tenant: Tenant, now) -> Dict[str, Any]:
    """Last night, 10 PM to 6 AM on the business's clock (3.49.0), or
    tonight so far when it is between those hours now. UTC where the
    account names no time zone."""
    from datetime import datetime, timezone
    from zoneinfo import ZoneInfo

    name = business_time_zone(tenant)
    try:
        zone = ZoneInfo(name) if name else timezone.utc
    except Exception:  # noqa: BLE001
        name, zone = "", timezone.utc
    local = now.astimezone(zone)
    day = local.date() if local.hour >= NIGHT_TO_HOUR else (local - timedelta(days=1)).date()
    # The night that ends on the morning of `day + 1` when it is still
    # night now; else the one that ended this morning.
    if local.hour >= NIGHT_FROM_HOUR or local.hour < NIGHT_TO_HOUR:
        start_day = day
    else:
        start_day = day - timedelta(days=1)
    start = datetime(start_day.year, start_day.month, start_day.day, NIGHT_FROM_HOUR, tzinfo=zone)
    end_day = start_day + timedelta(days=1)
    end = datetime(end_day.year, end_day.month, end_day.day, NIGHT_TO_HOUR, tzinfo=zone)
    end = min(end, now.astimezone(zone))
    return {"from": start.astimezone(timezone.utc), "to": end.astimezone(timezone.utc),
            "time_zone": name, "so_far": end < datetime(end_day.year, end_day.month, end_day.day,
                                                        NIGHT_TO_HOUR, tzinfo=zone)}


def overnight_for(sensor, night: Dict[str, Any], unit: str) -> Optional[Dict[str, Any]]:
    """One unit's warmest and coldest reading in the night window, in the
    account's scale, with when the warmest came; None with no reading."""
    readings = [r for r in STORE.readings_for(sensor.sensor_id, since=night["from"])
                if night["from"] <= r.recorded_at <= night["to"]]
    if not readings:
        return None
    hottest = max(readings, key=lambda r: r.temperature_fahrenheit)
    coldest = min(readings, key=lambda r: r.temperature_fahrenheit)
    return {
        "max_display": display_temperature(hottest.temperature_fahrenheit, unit),
        "max_at": iso(hottest.recorded_at),
        "min_display": display_temperature(coldest.temperature_fahrenheit, unit),
        "readings": len(readings),
        "from": iso(night["from"]),
        "to": iso(night["to"]),
        "time_zone": night["time_zone"],
        "so_far": night["so_far"],
    }


# A unit's last 7 days (3.50.0), worked out again only when a new reading
# has come or 10 minutes have passed: the overview is asked for every 30
# seconds, a week is a few thousand readings a unit, and past the newest
# few hundred they are read from the database.
WEEK_DAYS = 7
WEEK_CACHE_SECONDS = 600
_week_cache: Dict[str, Any] = {}


def week_for(sensor, now, unit: str, time_zone: str = "") -> Optional[Dict[str, Any]]:
    """One unit's warmest and coldest reading in the last 7 days, in the
    account's scale, with when each came; None with no reading.

    `partial` is true when the unit was added inside the week, so "this
    week" is said as "since its first reading"."""
    registered = getattr(sensor, "registered_at", None)
    sig = (unit, iso(registered) if registered else "", iso(sensor.last_seen) if sensor.last_seen else "",
           int(now.timestamp() // WEEK_CACHE_SECONDS))
    cached = _week_cache.get(sensor.sensor_id)
    if cached is not None and cached[0] == sig:
        return cached[1]
    start = now - timedelta(days=WEEK_DAYS)
    readings = [r for r in STORE.readings_for(sensor.sensor_id, since=start, complete=True, until=now)
                if start <= r.recorded_at <= now]
    value: Optional[Dict[str, Any]] = None
    if readings:
        hottest = max(readings, key=lambda r: r.temperature_fahrenheit)
        coldest = min(readings, key=lambda r: r.temperature_fahrenheit)
        first = min(r.recorded_at for r in readings)
        value = {
            "max_display": display_temperature(hottest.temperature_fahrenheit, unit),
            "max_at": iso(hottest.recorded_at),
            "min_display": display_temperature(coldest.temperature_fahrenheit, unit),
            "min_at": iso(coldest.recorded_at),
            # 3.60.0: the week's average, and today's and yesterday's on the
            # business's clock, for Pilot's "average temperature of the bar
            # fridge" and "how many readings did Harbourside log yesterday".
            "mean_display": _mean_display(readings, unit),
            "readings": len(readings),
            "from": iso(max(start, first)),
            "to": iso(now),
            "partial": bool(registered is not None and registered > start),
            "time_zone": time_zone,
            "today": _day_of(readings, now, 0, unit, time_zone),
            "yesterday": _day_of(readings, now, 1, unit, time_zone),
        }
    if len(_week_cache) > 20000:
        _week_cache.clear()
    _week_cache[sensor.sensor_id] = (sig, value)
    return value


def _mean_display(readings, unit: str) -> Optional[float]:
    """The average of some readings in the account's scale, to a tenth."""
    if not readings:
        return None
    mean_f = sum(r.temperature_fahrenheit for r in readings) / len(readings)
    return round(display_temperature(mean_f, unit), 1)


def _day_of(readings, now, back: int, unit: str, time_zone: str = "") -> Dict[str, Any]:
    """One business day of a unit's readings (`back` days before today, on
    the business's clock; UTC where it names none): its start and end, how
    many readings came, and their average, warmest and coldest (None with
    no reading). Today runs to now."""
    from datetime import datetime, timezone
    from zoneinfo import ZoneInfo

    try:
        zone = ZoneInfo(time_zone) if time_zone else timezone.utc
    except Exception:  # noqa: BLE001 - an unknown zone: UTC, as the night window does
        zone = timezone.utc
    day = now.astimezone(zone).date() - timedelta(days=back)
    start = datetime(day.year, day.month, day.day, tzinfo=zone).astimezone(timezone.utc)
    nxt = day + timedelta(days=1)
    end = min(datetime(nxt.year, nxt.month, nxt.day, tzinfo=zone).astimezone(timezone.utc), now)
    inside = [r for r in readings if start <= r.recorded_at < end or (back == 0 and r.recorded_at == end)]
    return {
        "from": iso(start),
        "to": iso(end),
        "readings": len(inside),
        "mean_display": _mean_display(inside, unit),
        "max_display": display_temperature(max(r.temperature_fahrenheit for r in inside), unit) if inside else None,
        "min_display": display_temperature(min(r.temperature_fahrenheit for r in inside), unit) if inside else None,
    }


def _watched_since(tenant: Tenant) -> Optional[str]:
    """The overview's watched_since: an ISO time, or None."""
    from proofreports import watching_began
    from store import iso

    began = watching_began(tenant)
    return iso(began) if began else None


def site_time_zone(tenant: Tenant, site_id: Optional[str]) -> str:
    """The IANA name of a site's clock as the proof report finds it
    (sitewide.site_timezone), or "" when the account names none or names
    one this server doesn't know."""
    try:
        import oncall
        from sitewide import site_timezone

        name = site_timezone(tenant, site_id, "")
        if name:
            oncall.zone(name)
        return name or ""
    except Exception:  # noqa: BLE001 - a clock problem must not cost the overview
        return ""


def business_time_zone(tenant: Tenant) -> str:
    """The business's own clock (3.45.0), for the times on the console and
    /today: the estate's (its rotation, or somebody's quiet hours), else
    the first of its sites' rotations, else "" (the reader's clock)."""
    name = site_time_zone(tenant, None)
    if name:
        return name
    try:
        import oncall

        for rotation in oncall.rotations_for(STORE._db, tenant.tenant_id):
            if rotation.timezone:
                oncall.zone(rotation.timezone)
                return rotation.timezone
        # 3.50.0: the clock the business signed up on, outside the US.
        own = getattr(tenant, "time_zone", "") or ""
        if own:
            oncall.zone(own)
            return own
    except Exception:  # noqa: BLE001
        return ""
    return ""


def texted_by_rotation(tenant: Tenant) -> bool:
    """True when an on-call rotation decides who an alert text goes to now."""
    try:
        import oncall

        texted = {c.contact_id for c in STORE.sms_recipients(tenant)}
        turns = [r for r in oncall.rotations_for(STORE._db, tenant.tenant_id) if r.members]
        return any(m in texted for r in turns for m in r.members)
    except Exception:  # noqa: BLE001 - a roster problem must not cost the overview
        return False


def texted_first_names(tenant: Tenant, most: int = 6) -> list:
    """First names of everyone an alert text goes to now, in ladder order,
    each once: ["Maya", "Sam"]. Never a surname, a number or an email."""
    names: list = []
    try:
        people = STORE.sms_recipients(tenant)
    except Exception:  # noqa: BLE001 - a roster problem must not cost the overview
        return names
    for person in people:
        first = (str(getattr(person, "full_name", "") or "").split() or [""])[0].strip()
        if first and first not in names:
            names.append(first)
    return names[:most]


# How long /today leads with food thrown away (3.33.0).
LOSS_HEADLINE_HOURS = 24


def loss_headline(tenant: Tenant, now) -> Optional[Dict[str, Any]]:
    """The newest alert whose food was thrown away in the last day, for
    /today's calm headline: "Food thrown away from Walk-in fridge: make
    the insurance pack". None when there is none."""
    since = now - timedelta(hours=LOSS_HEADLINE_HOURS)
    lost = [i for i in STORE.incidents_for(tenant.tenant_id)
            if not i.site_wide and i.product_disposition == "discarded"
            and i.food_answered_at is not None and i.food_answered_at >= since]
    if not lost:
        return None
    i = max(lost, key=lambda x: x.food_answered_at)
    sensor = STORE.get_sensor(i.sensor_id)
    return {
        "incident_id": i.incident_id,
        # The unit's id too (3.38.0), so /today names it as everywhere else
        # on the page ("Prep fridge, bakery at Juniper Commissary"), not by
        # its raw "Commissary / Prep fridge, bakery".
        "sensor_id": i.sensor_id,
        "unit": (sensor.location_name if sensor and sensor.location_name else i.sensor_id),
        "at": iso(i.food_answered_at),
        "by_name": person_name(i.food_answered_by),
        # The note of what went, never the reason given for closing it
        # (3.44.0, claims.went_note): that is its own line.
        "note": went_note(i),
        "close_note": close_reason(i),
        "until": iso(i.food_answered_at + timedelta(hours=LOSS_HEADLINE_HOURS)),
        "others": len(lost) - 1,
    }


def month_summary(tenant: Tenant, now) -> Dict[str, Any]:
    """This calendar month so far, in one line a café owner can read.

    {"alerts", "answered", "typical_answer_minutes", "food_kept",
    "food_thrown", "food_unanswered", "food_at_risk", "food_usd",
    "food_answers", "words"}. Only the units' own alerts (a site-wide one
    sits on top of them). The food follows the saved answers only
    (food_value.month_total, 3.30.0): "food kept" once somebody tapped
    Food kept, never because the fridge came back quickly.
    `food_answers` is who said what and when, newest first, for /today
    ("Walk-in fridge: Thrown away, Jo, 4:09 PM"), with "Change" for 24
    hours (3.32.0). `words` is one short line since 3.32.0: "This month: 3
    alerts · all answered · 1 food answer missing".
    """
    from statistics import median

    from domain import minutes_words

    start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    alerts = [i for i in STORE.incidents_for(tenant.tenant_id, since=start)
              if not i.site_wide and i.opened_at >= start]
    answered = [i for i in alerts if i.acknowledged_at is not None]
    waits = [max(0.0, (i.acknowledged_at - i.opened_at).total_seconds() / 60.0)
             for i in answered]
    typical = round(median(waits), 1) if waits else None
    sensors = {i.sensor_id: STORE.get_sensor(i.sensor_id) for i in alerts}
    food = food_value.month_total((i, sensors[i.sensor_id]) for i in alerts)
    kept, thrown = food["alerts"], food["thrown"]
    risky, unanswered = food["at_risk"], food["unanswered"]

    answers = []
    for i in sorted((i for i in alerts if i.product_disposition and i.food_answered_at),
                    key=lambda i: i.food_answered_at, reverse=True)[:3]:
        sensor = sensors[i.sensor_id]
        until = i.food_change_until()
        answers.append({
            "incident_id": i.incident_id,
            "unit": (sensor.location_name if sensor and sensor.location_name else i.sensor_id),
            "words": i.food_words(),
            "by_name": None if i.food_auto_minutes is not None else person_name(i.food_answered_by),
            "at": iso(i.food_answered_at),
            # 3.32.0: recorded by itself for a short blip; thrown away (the
            # page offers the insurance pack and a note of what went); and
            # whether "Change" still shows (24 hours).
            "auto": i.food_auto_minutes is not None,
            "thrown": i.product_disposition == "discarded",
            "disposition": i.product_disposition,
            "change_until": iso(until),
            "changeable": until is not None and now <= until,
            "has_note": bool(went_note(i)),
            # The note of what went (3.33.0), shown under the answer; since
            # 3.44.0 never the reason given for closing it, which is its
            # own line ("Why it was closed").
            "note": went_note(i),
            "close_note": close_reason(i),
            "closed_out_of_range": bool(i.closed_out_of_range),
        })

    # One short line of two items (3.35.0): how many alerts, and the one
    # thing that matters most about them: "2 alerts · 1 food answer
    # missing". Four or five ran to three lines on a phone. Most pressing
    # first: an alert nobody has answered, the food nobody has answered
    # for, food thrown away, how fast it was answered, cold again by
    # itself, the food kept. The figures behind it are below, for the
    # weekly summary, and each answer is its own row under the line.
    n = len(alerts)
    if not n:
        words = "This month: no alerts. Every fridge and freezer stayed in range."
    else:
        waiting = sum(1 for i in alerts if i.acknowledged_at is None and i.resolved_at is None)
        by_itself = sum(1 for i in alerts if i.acknowledged_at is None and i.resolved_at is not None)
        missing = risky + unanswered
        if waiting:
            second = "not answered yet" if waiting == n else f"{waiting} not answered yet"
        elif missing:
            second = f"{missing} food answer{'' if missing == 1 else 's'} missing"
        elif thrown:
            second = "food thrown away" if thrown == n else f"food thrown away from {thrown}"
        elif len(answered) == n:
            second = (f"answered in {minutes_words(typical)}" if n == 1 and typical is not None
                      else "all answered")
        elif by_itself == n:
            second = "cold again by itself" if n == 1 else "all cold again by themselves"
        elif answered:
            second = f"{len(answered)} answered"
        elif kept or food["auto_safe"]:
            second = "food kept" if not food["auto_safe"] else "food safe"
        else:
            second = ""
        words = f"This month: {n} alert{'' if n == 1 else 's'}" + (f" · {second}" if second else "")
    return {
        "alerts": n,
        "answered": len(answered),
        "typical_answer_minutes": typical,
        "food_kept": kept,
        "food_thrown": thrown,
        "food_unanswered": unanswered,
        "food_at_risk": risky,
        "food_usd": food["usd"],
        "food_auto_safe": food["auto_safe"],
        "food_answers": answers,
        "words": words,
    }


def in_range_percent(logged: int, breached: int, live: bool = False) -> Optional[float]:
    """The share of readings in range, to one decimal, that never rounds up
    to 100% while any reading was out of range or anything is out of range
    or alerting now (3.37.0): 1 warm reading in 2,000 is 99.95%, which
    rounded to "100%" beside an open alert. 99.9% is the most it says
    then."""
    if not logged:
        return None
    share = round((logged - breached) / logged * 100, 1)
    if (breached or live) and share >= 100.0:
        return 99.9
    return share


# Hours of readings before the console shows a compliance percentage.
COMPLIANCE_AFTER_HOURS = 24
# How long the console's reading counts are reused before they are counted
# again in full. Counted over every reading kept (a week at one a minute is
# ten thousand a sensor), which is about 15 ms a sensor, and the console
# asks every twenty seconds. In between, the readings that arrived since
# are added from memory, so a new reading shows on the very next poll.
COUNTS_FRESH_SECONDS = 600
_counts: Dict[Any, Any] = {}


def _week_counts(tenant: Tenant, since, days: int, now):
    """(readings, out of range, oldest held) over the console's window."""
    key = (tenant.tenant_id, days)
    hit = _counts.get(key)
    if hit is None or (now - hit[0]).total_seconds() >= COUNTS_FRESH_SECONDS:
        per_sensor: Dict[str, Any] = {}
        for sensor in STORE.sensors_for(tenant.tenant_id):
            # Counted by SQLite over every reading kept, not only the ones
            # in memory, so a busy sensor's week is the whole week.
            stats = STORE.reading_stats(sensor.sensor_id, since=since)
            per_sensor[sensor.sensor_id] = (stats["count"], stats["breached"], stats["oldest"])
        if len(_counts) > 5000:
            _counts.clear()
        hit = (now, per_sensor)
        _counts[key] = hit
    counted_at, per_sensor = hit
    logged = breached = 0
    data_since = None
    for sensor in STORE.sensors_for(tenant.tenant_id):
        base = per_sensor.get(sensor.sensor_id)
        if base is None:                        # added since the count
            base = (0, 0, None)
            fresh = STORE.readings_for(sensor.sensor_id)
        else:
            fresh = [r for r in STORE.readings_for(sensor.sensor_id)
                     if r.recorded_at > counted_at]
        logged += base[0] + len(fresh)
        breached += base[1] + sum(1 for r in fresh if r.breached)
        oldest = base[2] or (iso(fresh[0].recorded_at) if fresh else None)
        if oldest and (data_since is None or oldest < data_since):
            data_since = oldest
    return logged, breached, data_since


def forget_counts() -> None:
    """Drop the reused counts. For tests, which reuse tenant ids."""
    _counts.clear()


def _daily(sensor, unit: str) -> List[Dict[str, Any]]:
    """Lowest, highest and out-of-range count a day, newest first."""
    from store import history_cutoff

    since = history_cutoff()
    days: Dict[str, Dict[str, Any]] = {}

    def add(day, low, high, count, out):
        slot = days.setdefault(day, {"day": day, "low": low, "high": high,
                                     "readings": 0, "out_of_range": 0})
        slot["low"], slot["high"] = min(slot["low"], low), max(slot["high"], high)
        slot["readings"] += count
        slot["out_of_range"] += out

    for hour in STORE.hourly_for(sensor.sensor_id, since):
        add(hour["hour"][:10], hour["min_f"], hour["max_f"], hour["count"], hour["breached"])
    for reading in STORE.readings_for(sensor.sensor_id, since=since, complete=True):
        t = reading.temperature_fahrenheit
        add(iso(reading.recorded_at)[:10], t, t, 1, 1 if reading.breached else 0)
    return [dict(slot, low=display_temperature(slot["low"], unit),
                 high=display_temperature(slot["high"], unit))
            for _, slot in sorted(days.items(), reverse=True)]


# Readings shown on a sensor's own page. Twelve points is enough for a card
# and useless for working out what actually happened overnight.
DETAIL_POINTS = 120


@router.get("/sensor/{sensor_id}")
def sensor_detail(
    sensor_id: str,
    tenant: Tenant = Depends(require_tenant),
) -> Dict[str, Any]:
    """One sensor in full: history, incidents, forecast and health.

    The fleet card answers "is this thing alright". This answers "what
    happened", which is the question anyone asks the moment it is not.
    """
    sensor = STORE.get_sensor((sensor_id or "").strip())
    if sensor is None or sensor.tenant_id != tenant.tenant_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Sensor '{sensor_id}' is not registered to this tenant.",
        )

    unit = tenant.temperature_unit
    history = STORE.readings_for(sensor.sensor_id)[-DETAIL_POINTS:]
    site = STORE.get_site(sensor.site_id) if sensor.site_id else None
    kept = STORE.reading_stats(sensor.sensor_id)

    incidents = [
        i.public()
        for i in STORE.incidents_for(tenant.tenant_id)
        if i.sensor_id == sensor.sensor_id
    ]

    row = sensor.public(unit)
    row["catastrophe"] = INDUSTRY_PROFILES[sensor.industry_vertical]["catastrophe"]
    row["site_name"] = site.name if site else None

    forecast = None
    if tenant.entitlements()["predictive_forecasting"]:
        forecast = forecast_sensor(sensor.sensor_id, window_hours=12.0)

    return {
        "sensor": row,
        "temperature_unit": unit,
        "readings": [
            {
                "at": iso(r.recorded_at),
                "temperature": display_temperature(r.temperature_fahrenheit, unit),
                "humidity": r.humidity_percent,
                "breached": r.breached,
            }
            for r in history
        ],
        "readings_total": kept["count"],
        "readings_kept_since": kept["oldest"],
        # One line a day for as long as readings are kept: the lowest and
        # highest, from every reading and from the hourly rows kept for
        # older ones. What the inspector asks about "last March".
        "daily": _daily(sensor, unit),
        "breached_count": sum(1 for r in history if r.breached),
        "incidents": incidents,
        # Not closed: unanswered, or somebody has it and it is not fixed.
        "open_incidents": sum(1 for i in incidents if i["state"] != "resolved"),
        "forecast": forecast,
    }
