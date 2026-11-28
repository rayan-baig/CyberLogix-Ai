# ==============================================================================
# Kryozyn - BYOD Hardware Webhook & Meeting Intelligence Bridge
# File: hardware_bridge.py
# ==============================================================================
"""Bring-your-own-device ingestion and sector meeting intelligence.

Part 1 lets any off-the-shelf commercial sensor (Elitech, Dickson, Monnit,
SensorPush and friends) POST its raw JSON straight to Kryozyn, so a
customer needs no proprietary hardware. Webhook readings run through the
same engine as native pulses, so BYOD estates get incidents, escalation,
forecasting and compliance logging identically.

Part 2 turns staff meeting transcripts and voice memos into structured,
sector-specific operational intelligence.
"""

from __future__ import annotations

from brand import APP_NAME
import json
import logging
import math
import re
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel, ConfigDict, Field, field_validator
from starlette.concurrency import run_in_threadpool

from models import Finite

from gemini import safe_generate
from auth import optional_operator, require_tenant_any_state
from licenses import require_tenant
from store import (
    INDUSTRY_PROFILES,
    STORE,
    ImplausibleReading,
    Tenant,
    iso,
    require_plausible,
    utc_now,
)
from telemetry import process_reading

logger = logging.getLogger("cyberlogix.bridge")

router = APIRouter(
    prefix="/api/v1/bridge", tags=["BYOD Hardware & Meeting Intelligence"]
)

# Metrics a third-party device may report.
SUPPORTED_METRICS = (
    "temperature_f",
    "temperature_c",
    "humidity_pct",
    "battery_pct",
    "signal_pct",
)


# ==============================================================================
# PART 1: The BYOD Hardware Webhook Receiver (No Physical Product Needed)
# Allows any 3rd-party commercial sensor/thermostat (Elitech, Dickson, Monnit,
# etc.) to push raw JSON telemetry data straight to the Kryozyn backend.
# ==============================================================================


class GenericWebhookPayload(BaseModel):
    device_sn: str = Field(
        ...,
        min_length=1,
        max_length=120,
        description="External device serial number or MAC address",
    )
    api_key_token: Optional[str] = Field(
        None,
        description="Tenant API key. Carried in the body because most "
        "off-the-shelf sensors cannot set custom request headers. A "
        "first-party client may send an Authorization bearer token instead.",
    )
    reading_value: Finite = Field(
        ..., description="Raw metric value reported by hardware"
    )

    @field_validator("reading_value")
    @classmethod
    def finite_only(cls, value: float) -> float:
        """The same door as the native pulse, for third-party hardware.

        Off-the-shelf devices are the likelier source of a NaN — a flat
        battery mid-conversion is a classic way to emit one — and it must
        not reach a threshold comparison, where it would read as nominal.
        """
        if math.isnan(value) or math.isinf(value):
            raise ValueError(
                "reading_value must be a finite number; a non-finite "
                "reading cannot be scored against a threshold"
            )
        return value
    metric_type: str = Field(
        "temperature_f",
        description="Unit of measurement, e.g. temperature_f, temperature_c, humidity_pct",
    )
    location_label: Optional[str] = Field(
        "Remote Facility Node", description="Site tag"
    )


def _authenticate_webhook(
    token: Optional[str], authorization: Optional[str] = None
) -> "tuple[Tenant, object]":
    """Resolve the caller from the in-body token, or a bearer header.

    Hardware sends the token in the body because most off-the-shelf sensors
    cannot set custom headers. A first-party client — the console's
    simulator, say — already holds a session and sends that instead, so it
    never has to keep a copy of the tenant API key around.

    Returns (tenant, sensor). `sensor` is set only when the token was a
    per-sensor ingest key, and then the caller may report for that one
    asset and nothing else. Third-party hardware should be given that key
    rather than the tenant's: this token travels in a request body, is
    typed into a vendor's web form, and often ends up in that vendor's
    logs, so it should be worth as little as possible if it leaks.

    Mirrors the header dependency's contract: 401 for an unknown credential,
    402 for a lapsed license, so a billing problem never masquerades as a
    bad credential.
    """
    scoped = STORE.sensor_by_ingest_key(token) if token else None
    if scoped is not None:
        bound = STORE.get_tenant(scoped.tenant_id)
        if bound is not None:
            return _reject_lapsed(bound), scoped

    tenant = STORE.tenant_by_key(token) if token else None

    if tenant is None and authorization:
        session_tenant = optional_operator(authorization)
        if session_tenant is not None:
            tenant = STORE.get_tenant(session_tenant.tenant_id)

    if tenant is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=(
                "Unrecognized credentials. Send api_key_token in the body, or "
                "an Authorization bearer token."
            ),
        )
    return _reject_lapsed(tenant), None


def _reject_lapsed(tenant: Tenant) -> Tenant:
    """A billing lapse is a 402, never a credential error.

    The same rule as the native sensor route, grace included. This used to
    refuse the moment a licence expired, so an estate on third-party
    hardware (webhook, "send anything" or a vendor poller) stopped being
    watched on the first day of the grace the console was promising it,
    against terms that say monitoring is never withheld for non-payment.
    """
    from auth import _reject_inactive

    return _reject_inactive(tenant)


@router.post("/sensor-webhook-ingest", status_code=status.HTTP_200_OK)
def ingest_third_party_hardware_webhook(
    payload: GenericWebhookPayload,
    x_signature: Optional[str] = Header(
        None, description="Optional third-party webhook signature"
    ),
    authorization: Optional[str] = Header(None),
):
    """Universal webhook endpoint for off-the-shelf sensors.

    Clients point their existing Wi-Fi or cellular hardware here and this
    app is the high-IQ AI brain. The reading is scored against the industry
    profile of the sensor the device is bound to, not a flat number, so a
    freezer and a hangar are judged by their own rules.
    """
    tenant, scoped = _authenticate_webhook(payload.api_key_token, authorization)
    return ingest_reading(tenant, scoped, payload, signed=x_signature is not None)


def ingest_for_tenant(tenant: Tenant, payload: "GenericWebhookPayload") -> Dict[str, Any]:
    """A reading our own server fetched for this business (the vendor pollers).

    The same checks as a pushed reading, minus the credential: the poller
    already knows whose source it is. It used to authenticate by putting the
    business's own API key in the payload, which meant that key had to be
    kept in the clear for ever.
    """
    return ingest_reading(_reject_lapsed(tenant), None, payload)


def _refuse_out_of_scope(scoped, sensor) -> None:
    """A per-sensor key may name its own sensor, and nothing else."""
    if scoped is not None and (sensor is None or scoped.sensor_id != sensor.sensor_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                f"This sensor key may only report for '{scoped.sensor_id}'."
            ),
        )


def ingest_reading(tenant: Tenant, scoped, payload: "GenericWebhookPayload", signed: bool = False) -> Dict[str, Any]:
    """Score and store one reading for an authenticated caller."""
    metric = payload.metric_type.strip().lower()
    if metric not in SUPPORTED_METRICS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported metric_type. Supported: {list(SUPPORTED_METRICS)}",
        )

    sensor = STORE.sensor_by_device(payload.device_sn, tenant.tenant_id)
    # A per-sensor key reports for its own asset and no other. Without
    # this, one leaked device token could write readings for every sensor
    # in the estate -- including a nominal one over a freezer that is
    # actually failing. Checked before the doorstep: a sensor key is not a
    # way to leave readings waiting under somebody else's serial either.
    _refuse_out_of_scope(scoped, sensor)
    if sensor is None or sensor.tenant_id != tenant.tenant_id:
        # Not an error worth throwing the reading away over. A device
        # that is sending us readings has already done the hard part;
        # the serial is printed inside a battery compartment bolted
        # inside a freezer, and requiring it up front was the whole
        # difficulty of setting this up. Hold it, show it in the
        # console, and let one tap adopt it -- with the readings it sent
        # while it waited.
        import doorstep

        doorstep.knock(tenant.tenant_id, payload.device_sn,
                       payload.reading_value, metric)
        raise HTTPException(
            status_code=status.HTTP_202_ACCEPTED,
            detail=(
                f"'{payload.device_sn}' is not set up yet, so this reading "
                "is being held rather than watched. It is now waiting in "
                "the console under Devices knocking; adding it there takes "
                "one tap and keeps what it has already sent."
            ),
        )

    # Keep the operator's site tag current if the device reports a better one.
    label = (payload.location_label or "").strip()
    if label and label != "Remote Facility Node":
        STORE.update_sensor_location(sensor, label)

    if metric in ("battery_pct", "signal_pct"):
        # A battery reported before it dies is a sensor that never goes dark.
        if not 0.0 <= payload.reading_value <= 100.0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{metric} must be between 0 and 100.",
            )
        STORE.record_sensor_health(
            sensor,
            battery_percent=(
                payload.reading_value if metric == "battery_pct" else None
            ),
            signal_percent=(
                payload.reading_value if metric == "signal_pct" else None
            ),
        )
        return {
            "status": "INGESTION_SUCCESS",
            "device_serial": payload.device_sn,
            "bound_sensor_id": sensor.sensor_id,
            "processed_metric": payload.reading_value,
            "metric_unit": metric,
            "alert_triggered": False,
            "battery_low": sensor.battery_low,
            "action_taken_by_ai": (
                "Battery is low; replace it before the sensor goes dark."
                if sensor.battery_low
                else "Sensor health recorded."
            ),
            "signature_present": signed,
            "ingested_at": iso(utc_now()),
        }

    if metric == "humidity_pct":
        # Humidity alone cannot breach a thermal threshold, but it is stored
        # as context and re-scored against the last known temperature.
        if not 0.0 <= payload.reading_value <= 100.0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="humidity_pct must be between 0 and 100.",
            )
        STORE.record_humidity(sensor, payload.reading_value)
        return {
            "status": "INGESTION_SUCCESS",
            "device_serial": payload.device_sn,
            "bound_sensor_id": sensor.sensor_id,
            "processed_metric": payload.reading_value,
            "metric_unit": metric,
            "alert_triggered": False,
            "action_taken_by_ai": (
                "Humidity recorded as context. Thermal thresholds are scored "
                "on temperature readings."
            ),
            "signature_present": signed,
            "ingested_at": iso(utc_now()),
        }

    try:
        temperature = require_plausible(payload.reading_value)
    except ImplausibleReading as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    if metric == "temperature_c":
        temperature = round(temperature * 9.0 / 5.0 + 32.0, 2)

    result = process_reading(
        tenant=tenant,
        sensor=sensor,
        temperature=temperature,
        humidity=sensor.last_humidity,
    )

    alert_triggered = result["status"] != "nominal"
    # What happened, in plain words for whoever reads the response
    # (3.45.0: "the on-call director alerted" was said even while the
    # unit was only being watched through its wait).
    details = (result.get("breach_details") or "").strip()
    lead = f"{details} " if details else ""
    state = str(result["status"])
    if state.endswith("TRIGGERED"):
        action = f"{lead}Alert {result.get('incident_id')} opened, and the person on call was alerted."
    elif state.endswith("ONGOING"):
        action = f"{lead}Alert {result.get('incident_id')} is still open; the person on call already has it."
    elif state == "WATCHING":
        action = f"{lead}Out of range: the person on call is alerted if it stays out past its wait."
    elif state == "PAUSED":
        action = f"{lead}Out of range, but alerts are paused, so nobody was texted."
    elif state == "DEFROST_CYCLE":
        action = f"{lead}This looks like the unit's own defrost cycle, so nobody was texted."
    elif alert_triggered:
        action = f"{lead}Recorded.".strip()
    else:
        action = "Reading recorded; within its limits."

    logger.info(
        "BYOD ingest: device=%s sensor=%s metric=%s value=%s alert=%s",
        payload.device_sn,
        sensor.sensor_id,
        metric,
        payload.reading_value,
        alert_triggered,
    )

    return {
        "status": "INGESTION_SUCCESS",
        "device_serial": payload.device_sn,
        "bound_sensor_id": sensor.sensor_id,
        "processed_metric": payload.reading_value,
        "metric_unit": metric,
        "normalised_temperature_f": temperature,
        "alert_triggered": alert_triggered,
        "action_taken_by_ai": action,
        "signature_present": signed,
        "telemetry_result": result,
        "ingested_at": iso(utc_now()),
    }


# ==============================================================================
# PART 2: The Industry-Specific AI Meeting Note & Voice Transcription Summarizer
# ==============================================================================


class VoiceMeetingInput(BaseModel):
    industry_vertical: str = Field(..., description="Target sector vertical key")
    raw_transcript: str = Field(
        ...,
        min_length=1,
        max_length=100_000,
        description="Raw text from a Zoom call, phone memo, or staff meeting",
    )


SECTOR_PROMPTS: Dict[str, str] = {
    "cybersecurity": "Focus on server uptime risks, firewall anomalies, and CISO board action items.",
    "restaurant": "Focus on food spoilage liability, health inspection prep, and kitchen shift tasks.",
    "logistics": "Focus on cold-chain transit handovers, reefer fuel status, and delivery dock deadlines.",
    "solar_infrastructure": "Focus on inverter thermal efficiency, battery wear, and fire safety compliance.",
    "medical_lab": "Focus on OSHA chain-of-custody, vaccine vault temperature logs, and audit readiness.",
    "private_aviation": "Focus on hangar humidity control, avionics storage safety, and FAA environmental logs.",
    "superyacht": "Focus on engine room thermal safety, galley cold-store monitoring, and captain briefings.",
    "country_club": "Focus on clubhouse kitchen inventory protection and holiday dining event safeguards.",
}

_FENCE = re.compile(r"^\s*```(?:json)?\s*|\s*```\s*$", re.IGNORECASE)

REQUIRED_REPORT_KEYS = (
    "executive_summary",
    "extracted_operational_decisions",
    "action_items_assigned",
    "industry_compliance_impact",
)


def _parse_intelligence_json(raw: str) -> Optional[Dict[str, Any]]:
    """Parse the model's JSON, tolerating a markdown fence around it."""
    candidate = _FENCE.sub("", raw or "").strip()
    if not candidate:
        return None

    try:
        parsed = json.loads(candidate)
    except json.JSONDecodeError:
        # Salvage the outermost object if the model added prose around it.
        start, end = candidate.find("{"), candidate.rfind("}")
        if start == -1 or end <= start:
            return None
        try:
            parsed = json.loads(candidate[start : end + 1])
        except json.JSONDecodeError:
            return None

    if not isinstance(parsed, dict):
        return None
    if not all(key in parsed for key in REQUIRED_REPORT_KEYS):
        return None

    # Normalise the collection shapes so clients can iterate without guarding.
    decisions = parsed.get("extracted_operational_decisions")
    if not isinstance(decisions, list):
        parsed["extracted_operational_decisions"] = (
            [str(decisions)] if decisions else []
        )

    actions = parsed.get("action_items_assigned")
    if not isinstance(actions, list):
        parsed["action_items_assigned"] = []
    else:
        cleaned: List[Dict[str, Any]] = []
        for item in actions:
            if isinstance(item, dict):
                cleaned.append(
                    {
                        "task": str(item.get("task", "")).strip(),
                        "owner": str(item.get("owner", "Unassigned")).strip(),
                        "priority": str(item.get("priority", "Med")).strip(),
                    }
                )
            elif item:
                cleaned.append(
                    {"task": str(item), "owner": "Unassigned", "priority": "Med"}
                )
        parsed["action_items_assigned"] = cleaned

    return parsed


@router.post("/summarize-transcript", status_code=status.HTTP_200_OK)
def process_voice_meeting_summarizer(
    payload: VoiceMeetingInput, tenant: Tenant = Depends(require_tenant)
):
    """Turn a chaotic voice memo into structured, sector-optimised actions."""
    vertical = payload.industry_vertical.strip().lower()
    if vertical not in INDUSTRY_PROFILES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Invalid industry_vertical provided. Allowed keys: "
                f"{list(INDUSTRY_PROFILES)}"
            ),
        )

    focus_directive = SECTOR_PROMPTS[vertical]

    prompt = f"""
    You are the {APP_NAME} Executive Sector Intelligence Clerk.
    Target Industry: {vertical.upper()}
    Sector Analytical Directive: {focus_directive}

    Raw Voice/Meeting Transcript:
    "{payload.raw_transcript}"

    Analyze the text and output a strict raw JSON object with these exact keys:
    "executive_summary": "1 sentence core overview",
    "extracted_operational_decisions": ["list of strings"],
    "action_items_assigned": [{{"task": "string", "owner": "string", "priority": "High/Med"}}],
    "industry_compliance_impact": "How this impacts sector-specific risk reduction"

    Record only what the transcript actually contains. If it names no
    decisions or no action items, return empty arrays rather than inventing
    plausible ones. Do not use markdown blocks or HTML formatting. Return
    ONLY raw JSON.
    """

    # The sentinel is never surfaced: an unparseable reply is reported as a
    # degraded read, because inventing meeting minutes nobody agreed to is
    # worse than admitting the transcript could not be processed.
    raw_text, source = safe_generate(
        prompt, fallback="", purpose="meeting intelligence",
        tenant_id=tenant.tenant_id,
    )
    parsed_json = (
        _parse_intelligence_json(raw_text) if source in {"gemini", "cache"} else None
    )

    if parsed_json is None:
        logger.error(
            "Meeting intelligence unavailable for tenant=%s vertical=%s (source=%s)",
            tenant.tenant_id,
            vertical,
            source,
        )
        return {
            "status": "TRANSCRIPT_PROCESSING_DEGRADED",
            "industry_vertical": vertical,
            "intelligence_report": None,
            "degraded_reason": (
                "The intelligence model was unavailable or returned an "
                "unparseable response. No summary was generated. The "
                "transcript was not modified; retry when the model is "
                "reachable."
            ),
            "report_source": source,
            "generated_at": iso(utc_now()),
        }

    return {
        "status": "TRANSCRIPT_PROCESSED_SUCCESSFULLY",
        "industry_vertical": vertical,
        "sector_directive": focus_directive,
        "intelligence_report": parsed_json,
        "report_source": source,
        "transcript_characters": len(payload.raw_transcript),
        "generated_at": iso(utc_now()),
    }


@router.get("/sectors", status_code=status.HTTP_200_OK)
def list_sector_directives():
    """The analytical directive applied to each vertical's transcripts."""
    return {
        "count": len(SECTOR_PROMPTS),
        "sectors": [
            {
                "vertical": key,
                "name": INDUSTRY_PROFILES[key]["name"],
                "directive": directive,
            }
            for key, directive in SECTOR_PROMPTS.items()
        ],
    }


# ==============================================================================
# PART 3: BYOD without a translator in the middle
#
# Part 1 accepts third-party hardware, but only in *our* field names. No
# Monnit, SensorPush, Elitech or Dickson device has ever sent device_sn or
# reading_value, so "point your existing sensor at this URL" required the
# customer to build the very translator the claim promised to remove.
#
# These three routes are that translator. It matters more than it looks:
# every hardware vendor in this market sells the software that watches
# their own sensors, and the switching cost is the hardware already on the
# wall. An estate that can keep its sensors has nothing to cross.
# ==============================================================================


@router.post("/any", status_code=status.HTTP_200_OK)
async def ingest_any_payload(
    request: Request,
    k: Optional[str] = None,
    authorization: Optional[str] = Header(None),
    x_kryozyn_key: Optional[str] = Header(None),
    x_signature: Optional[str] = Header(None),
    x_kryozyn_sensor_key: Optional[str] = Header(
        None, description="The per-sensor key, in the header /api/sensor-pulse takes it in."),
):
    """Take whatever the device sends and work out the reading.

    The key may travel as `?k=` because a great many devices offer one
    field -- a URL -- and nothing else. That is worse than a header: it
    lands in proxy logs and in the vendor's own console. Give a device the
    per-sensor ingest key rather than the tenant key, so a leak is worth
    one asset instead of the estate.
    """
    try:
        payload = await request.json()
    except HTTPException:
        raise  # too large: said as such, not as "not JSON"
    except Exception:  # noqa: BLE001 - a device sending junk is the case here
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The body was not JSON. Nothing was recorded.",
        )

    # Everything from here blocks: the key lookup, SQLite, and on a breach
    # the whole alert path with its Twilio fan-out and webhook posts. This
    # route is a coroutine only so it can read the raw body, so the rest
    # goes to a worker thread, as a plain `def` route's would. Run inline it
    # held the one event-loop thread for the whole alert, and every other
    # request in the process -- other businesses' sensors, the console,
    # /api/health -- waited behind it.
    # The sensor key is told to travel in X-Kryozyn-Sensor-Key when it
    # is issued, and this route only read X-Kryozyn-Key: a device set up
    # as the notice says was refused with a 401.
    return await run_in_threadpool(
        _ingest_any, payload, k, authorization,
        x_kryozyn_sensor_key or x_kryozyn_key, x_signature)


def _ingest_any(payload, k, authorization, x_kryozyn_key, x_signature):
    """The blocking half of /any, on a worker thread."""
    import byod

    # Three ways in, worst last. A header is the right place for a
    # credential; the query string is here only because a great many
    # devices offer one field and it is a URL.
    token = x_kryozyn_key or k
    if token is None and isinstance(payload, dict):
        token = payload.get("api_key_token") or payload.get("key")
    tenant, scoped = _authenticate_webhook(token, authorization)

    verdict = byod.detect(payload)

    # A sensor key names its one sensor (3.43.0): a reading sent with it
    # and no serial is that sensor's, as /api/sensor-pulse takes it. It
    # was refused for want of a serial the key already gave.
    if scoped is not None and not verdict["serial"]:
        verdict = dict(verdict, serial=scoped.sensor_id,
                       missing=[m for m in verdict["missing"] if "serial" not in m])
        verdict["understood"] = not verdict["missing"]
        verdict["fields_used"] = dict(verdict.get("fields_used") or {}, serial="(the sensor key)")

    if not verdict["understood"]:
        if scoped is None and not verdict["serial"] and verdict["value"] is not None:
            # A reading with no serial and a key for the whole business:
            # which sensor it is cannot be told, so it is said plainly.
            byod.remember(tenant.tenant_id, payload, verdict, "not_understood")
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail={
                    "message": (
                        "This reading has no serial number, and the business "
                        "key does not say which sensor sent it, so nothing "
                        "was recorded."),
                    "missing": verdict["missing"],
                    "looked_at": sorted(byod.flatten(payload))[:40],
                    "next": (
                        "Send it with that sensor's own key (X-Kryozyn-Sensor-Key, "
                        "shown when the unit was added, or New key on its card), "
                        "or add the device's serial to the payload."),
                },
            )
        # Kept anyway, and this is the whole point: the answer to "why did
        # my sensor not show up" is then the payload itself.
        byod.remember(tenant.tenant_id, payload, verdict, "not_understood")
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={
                "message": "This payload was kept but not understood.",
                "missing": verdict["missing"],
                "looked_at": sorted(byod.flatten(payload))[:40],
                "next": (
                    "Open the console, find this payload under the BYOD "
                    "card, and point at the right fields."
                ),
            },
        )

    if scoped is not None:
        _refuse_out_of_scope(
            scoped, STORE.sensor_by_device(verdict["serial"] or "", tenant.tenant_id))

    unit = verdict["unit"]
    known = STORE.sensor_by_device(verdict["serial"] or "", tenant.tenant_id) if unit is None else None
    if unit is None and known is not None:
        # A sensor already set up (3.44.0): never back under Devices
        # knocking as "not set up yet". The reading is held all the same,
        # and the unit's card says what to do: say the unit in the
        # sensor's own settings.
        byod.remember(tenant.tenant_id, payload, verdict, "unit_unknown")
        byod.hold_for_unit(tenant.tenant_id, known.sensor_id, verdict["value"])
        raise HTTPException(
            status_code=status.HTTP_202_ACCEPTED,
            detail={
                "message": (
                    "The reading was found but the payload does not say "
                    "whether it is Celsius or Fahrenheit, so it is being "
                    "held rather than watched."
                ),
                "reading": verdict["value"],
                "sensor_id": known.sensor_id,
                "next": (
                    "Say the unit in your sensor's settings, so each reading "
                    "it sends says C or F (for example \"unit\": \"F\"). The "
                    "unit's card in the console says the same until it does."
                ),
            },
        )
    if unit is None:
        byod.remember(tenant.tenant_id, payload, verdict, "unit_unknown")
        # Onto the doorstep, not into the bin. The unit is still not
        # guessed -- four degrees is a fridge in Celsius and a disaster
        # in Fahrenheit -- but the device is real and is asking to be
        # set up, and "say which unit" is a question with a one-tap
        # answer rather than a reason to lose the reading.
        import doorstep

        doorstep.knock(tenant.tenant_id, verdict["serial"],
                       verdict["value"], None)
        raise HTTPException(
            status_code=status.HTTP_202_ACCEPTED,
            detail={
                "message": (
                    "The reading was found but the payload does not say "
                    "whether it is Celsius or Fahrenheit, so it is being "
                    "held rather than watched."
                ),
                "reading": verdict["value"],
                "next": (
                    "This device is now waiting in the console under "
                    "Devices knocking. Say which unit when you add it: it "
                    "is not guessed from the number, because 4 degrees is "
                    "a fridge in Celsius and a disaster in Fahrenheit."
                ),
            },
        )

    translated = GenericWebhookPayload(
        device_sn=verdict["serial"],
        api_key_token=token,
        reading_value=verdict["value"],
        metric_type=unit,
    )
    byod.remember(tenant.tenant_id, payload, verdict, "ingested")
    result = ingest_third_party_hardware_webhook(
        translated, x_signature=x_signature, authorization=authorization
    )
    result["understood_as"] = {
        "serial": verdict["serial"],
        "reading": verdict["value"],
        "unit": unit,
        "using": verdict["preset"] or "field detection",
        "fields_used": verdict["fields_used"],
    }
    return result


class PayloadSample(BaseModel):
    """One real payload, pasted out of a vendor's console."""

    model_config = ConfigDict(extra="forbid")

    payload: Any = Field(..., description="Exactly what the device sends.")


@router.post("/preview", status_code=status.HTTP_200_OK)
def preview_payload(
    sample: PayloadSample, tenant: Tenant = Depends(require_tenant_any_state)
):
    """Say what would be read out of a payload, without recording it.

    Wiring up hardware is a loop of send-and-guess, and every vendor makes
    it worse by showing nothing. This closes the loop before a device is
    pointed anywhere.
    """
    import byod

    verdict = byod.detect(sample.payload)
    return {
        **verdict,
        "every_field_seen": sorted(byod.flatten(sample.payload))[:60],
        "presets": [
            {"key": key, "name": preset["name"],
             "checked_against": preset["checked_against"]}
            for key, preset in byod.PRESETS.items()
        ],
    }


@router.get("/samples", status_code=status.HTTP_200_OK)
def recent_payloads(tenant: Tenant = Depends(require_tenant_any_state)):
    """What this estate's devices actually sent, verbatim.

    The most useful screen there is when a sensor is not appearing, and
    the one every vendor dashboard omits.
    """
    import byod

    rows = byod.samples_for(tenant.tenant_id)
    return {
        "count": len(rows),
        "kept": byod.MAX_SAMPLES_PER_TENANT,
        "samples": rows,
        "note": (
            "Every payload that reaches the open ingest endpoint is kept "
            "here, understood or not. A device that appears in this list "
            "but not on the estate is a mapping problem; a device that "
            "does not appear at all never reached us."
        ),
    }
