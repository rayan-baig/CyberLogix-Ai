"""Signed contracts, automatic billing, and collections.

The gap this closes is the most expensive one in the product.

Everything before this could *quote* beautifully: a three-year term, a
five percent annual escalator, a one-time setup fee (there is none now),
a discount for paying a year up front (now two months free).
`GET /api/billing/deal` would price all of it
to the cent. And then nothing carried any of it into an invoice. Billing
was a button somebody had to remember to press, at the month-one rate,
forever. On a $48,000-a-year estate signed to a three-year escalating
term, the difference between the deal as quoted and the deal as billed is
$7,320 over the term — and that is before counting the months nobody
remembered to bill at all.

Three things live here:

**The contract.** A `Subscription` is the countersigned deal made durable:
term, escalator, monthly or yearly, attached add-ons, and a count of periods already
invoiced.

**The billing run.** Issues what is due and nothing else. The claim on a
period is atomic, so a scheduler tick landing on a manual catch-up, or a
restart mid-pass, cannot bill the same month twice. Billing in advance,
which is what the market does, and what makes non-payment visible before
the service is delivered rather than after.

**Collections.** An invoice nobody chases is a donation. Reminders are
staged, a late fee is issued once as its own numbered document, and a
long-overdue account is marked delinquent.

What delinquency does *not* do is switch off monitoring. A freezer full of
embryos does not stop being somebody's freezer full of embryos because
their finance department is slow, and the company that let a $40,000 loss
happen over a $199 invoice would deserve everything that came next.
Alerting, escalation and telemetry run for a delinquent account exactly as
they run for a paid one. What is withheld is the reporting: benchmarks,
attestations, exports — the things whose absence costs money and nothing
else.
"""

from __future__ import annotations

from brand import APP_SHORT
import logging
import math
from datetime import datetime, timedelta
from typing import Any, Dict, Iterable, List, Literal, Optional, Tuple

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field

from models import Finite

from accounts import require_role
from auth import (
    require_platform_admin,
    require_tenant,
    require_tenant_any_state,
    write_audit,
)
from invoicing import (
    COMPANY,
    PAYMENT_TERMS_DAYS,
    build_lines,
    invoice_date,
    issuer_block,
    render_invoice,
)
from mail import payment_instructions
from mail import send as send_mail
from mail import status as mail_status
from store import (
    INDUSTRY_PROFILES,
    MAX_CATCHUP_PERIODS,
    MAX_TERM_YEARS,
    STORE,
    Invoice,
    Subscription,
    Tenant,
    User,
    _parse,
    iso,
    utc_now,
)

logger = logging.getLogger("cyberlogix.contracts")

router = APIRouter(prefix="/api/contracts", tags=["Contracts & Collections"])


# ---- collections policy ------------------------------------------------
#
# Days past due at which each step fires. Chosen to be ordinary rather than
# aggressive: a finance department that is merely slow should never meet
# the late fee, and one that is not paying should meet it on a schedule
# they could have predicted from the contract.
REMINDER_DAYS = (1, 7, 14, 30, 45)

# 1.5% a month is the standard commercial late charge and the ceiling in
# most US states. Applied once, to the balance outstanding at the moment
# it is applied, as a separate numbered invoice — never as an edit to the
# original, because an issued invoice whose total moves is a dispute.
LATE_FEE_MONTHLY_PERCENT = 1.5
LATE_FEE_DAYS = 14
LATE_FEE_MINIMUM_USD = 25.0

# Past this, the account is delinquent. Reporting is withheld; alerting is
# not, and never will be.
DELINQUENT_AFTER_DAYS = 45

REMINDER_TONE = {
    1: (
        "A reminder that invoice {number} for ${balance:,.2f} fell due on "
        "{due}. If it is already in your payment run, please ignore this."
    ),
    2: (
        "Invoice {number} for ${balance:,.2f} is now a week past due. "
        "Could you confirm it has been received and scheduled?"
    ),
    3: (
        "Invoice {number} for ${balance:,.2f} is two weeks past due. A late "
        "charge of {fee_percent}% per month applies from today under the "
        "terms of the agreement."
    ),
    4: (
        "Invoice {number} for ${balance:,.2f} is a month past due. Please "
        "treat this as a formal notice: at {delinquent} days, reporting and "
        "certification features are withheld until the balance is cleared. "
        "Monitoring and alerting are unaffected and will continue."
    ),
    5: (
        "Invoice {number} for ${balance:,.2f} is {days} days past due and "
        "the account is now marked delinquent. Reporting and certification "
        "are withheld. Monitoring and alerting continue unchanged. Please "
        "contact us to arrange settlement."
    ),
}


class SignRequest(BaseModel):
    # Unknown fields are refused, not dropped.
    #
    # Pydantic ignores extras by default, which on a model that carries a
    # quantity or an amount is a silent, one-directional loss. Measured:
    # posting {"reference": "STRIPE-1", "amount": 500.0} to /paid — the
    # field a Stripe adapter would naturally use — left `amount_usd` unset,
    # which means "paid in full", so $3,997 of a $4,497 invoice was written
    # off and the invoice closed. Same shape on the cluster endpoint:
    # `enrolled_branches: 12` alongside `total_branch_locations: 40` billed
    # forty.
    #
    # On a money-bearing model a misspelt field has to be a 422.
    model_config = ConfigDict(extra="forbid")
    term_years: int = Field(1, ge=1, le=MAX_TERM_YEARS)
    escalator_percent: Finite = Field(5.0, ge=0.0, le=25.0)
    annual_prepay: bool = False
    add_ons: List[str] = Field(default_factory=list)
    purchase_order: Optional[str] = Field(None, max_length=64)
    auto_renew: bool = True


class RenewRequest(BaseModel):
    # Unknown fields are refused, not dropped.
    #
    # Pydantic ignores extras by default, which on a model that carries a
    # quantity or an amount is a silent, one-directional loss. Measured:
    # posting {"reference": "STRIPE-1", "amount": 500.0} to /paid — the
    # field a Stripe adapter would naturally use — left `amount_usd` unset,
    # which means "paid in full", so $3,997 of a $4,497 invoice was written
    # off and the invoice closed. Same shape on the cluster endpoint:
    # `enrolled_branches: 12` alongside `total_branch_locations: 40` billed
    # forty.
    #
    # On a money-bearing model a misspelt field has to be a 422.
    model_config = ConfigDict(extra="forbid")
    term_years: int = Field(1, ge=1, le=MAX_TERM_YEARS)
    # Switch between monthly and yearly at the renewal. Left out, the new
    # term is billed as the old one was.
    billing_interval: Optional[Literal["monthly", "yearly"]] = None


class IntervalRequest(BaseModel):
    """Switch between monthly and yearly billing at renewal."""

    model_config = ConfigDict(extra="forbid")
    billing_interval: Literal["monthly", "yearly"]


class CancelRequest(BaseModel):
    # Unknown fields are refused, not dropped.
    #
    # Pydantic ignores extras by default, which on a model that carries a
    # quantity or an amount is a silent, one-directional loss. Measured:
    # posting {"reference": "STRIPE-1", "amount": 500.0} to /paid — the
    # field a Stripe adapter would naturally use — left `amount_usd` unset,
    # which means "paid in full", so $3,997 of a $4,497 invoice was written
    # off and the invoice closed. Same shape on the cluster endpoint:
    # `enrolled_branches: 12` alongside `total_branch_locations: 40` billed
    # forty.
    #
    # On a money-bearing model a misspelt field has to be a 422.
    model_config = ConfigDict(extra="forbid")
    reason: str = Field("", max_length=280)


# ---- billing -----------------------------------------------------------


def arrears_lines(
    tenant: Tenant, sub: Subscription, index: int
) -> List[Dict[str, Any]]:
    """Charge for units that appeared *inside* the period just gone.

    Billing in advance has a hole in it, and it is the largest one in the
    system. The invoice for a period is priced on the day the period
    opens. A customer who signs for five racks and rolls out twenty more
    the following week is monitored on twenty-five and billed for five,
    for the rest of the month — measured, $17,980 of service delivered and
    never charged, from one ordinary rollout.

    So each invoice also carries the part-period owed for anything that
    turned up during the previous one, priced from the day it was
    registered. Nobody is charged for days before their sensor existed,
    and nobody gets a month free for adding it on the 2nd.
    """
    if index <= 0 or sub.started_at is None:
        return []
    # A yearly plan does not wait for its next invoice, a year away, to
    # charge for what was added: bill_mid_year_changes issues the rest of
    # the year's share as soon as it appears, so nothing is owed here.
    if sub.annual_prepay:
        return []
    # A volume contract covers every sensor inside its branches, and is
    # what the invoice charges (pricing.build_subscription). A sensor added
    # in the month the contract began was charged again here, at the
    # per-unit rate card, as "added mid-period".
    if STORE.active_contract(tenant.tenant_id) is not None:
        return []

    from pricing import PRICE_BOOK, STARTER_PLAN, plural

    window_open = sub.period_start(index - 1)
    window_close = sub.period_start(index)
    span = (window_close - window_open).total_seconds()
    if span <= 0:
        return []

    # Starter is one flat price whatever its three units do, so a period
    # spent on it owes nothing for units added during it. A period in which
    # the business moved up to Growth owes, from the day it moved, the rate
    # card less the Starter price already billed for those days.
    if tenant.plan == STARTER_PLAN:
        return []
    upgrade = starter_upgrade_in(tenant, window_open, window_close)
    lines: List[Dict[str, Any]] = []
    covered_until = window_open
    if upgrade is not None:
        covered_until = upgrade
        lines += starter_upgrade_lines(tenant, sub, index, upgrade,
                                       window_open, window_close)

    from pricing import branches, per_site

    def owed(joined: Optional[datetime]) -> float:
        # A thing registered before the window opened was on the invoice
        # that opened it; one registered after it closed belongs to this
        # period, which this invoice already charges in full. On a period
        # that began on Starter, the flat price covered everything until
        # the move, so only what came after it owes a part period.
        if joined is None or joined <= covered_until or joined >= window_close:
            return 0.0
        # Registered in the last moments of the period, it owes a fraction
        # of a cent. Counting it inflates the line's unit count against an
        # amount it did not contribute to, which reads on the invoice as an
        # overcharge and invites the dispute.
        return max((window_close - joined).total_seconds() / span, 0.0)

    by_vertical: Dict[str, List[Any]] = {}
    for sensor in STORE.sensors_for(tenant.tenant_id):
        by_vertical.setdefault(sensor.industry_vertical, []).append(sensor)

    # Units past a location's allowance (pricing.UNITS_PER_LOCATION) are
    # not caught up here: an eleventh fridge added part-way through a
    # period starts its extra-unit charge on the next invoice, in advance
    # like the rest. Small, and kinder than a part-period line for $15.
    late: Dict[str, List[float]] = {}
    # Per-location sectors, sensor by sensor: what a per-unit add-on is owed
    # on. The subscription is caught up per late shop, but an add-on priced
    # "per covered unit" is charged per sensor on the main invoice, so its
    # part period has to be too -- or a thermometer added to an existing
    # shop runs the add-on for half a month and nothing charges for it.
    late_sensors: Dict[str, List[float]] = {}
    for vertical, group in by_vertical.items():
        joins: Iterable[Optional[datetime]]
        if per_site(vertical):
            for sensor in group:
                unbilled = owed(sensor.registered_at)
                if unbilled > 0:
                    late_sensors.setdefault(vertical, []).append(unbilled)
            # A location is late when its first sensor is. Another sensor in
            # a shop that was already billed is not a new shop, and charging
            # it as one is the per-sensor bug this pricing exists to end.
            # Only sensors that existed by the close of the window decide
            # what the locations were in it.
            present = [s for s in group
                       if s.registered_at is None or s.registered_at < window_close]
            joins = branches(present).values()
        else:
            joins = [s.registered_at for s in group]
        for joined in joins:
            unbilled = owed(joined)
            if unbilled > 0:
                late.setdefault(vertical, []).append(unbilled)

    from pricing import ADD_ONS

    # A per-unit add-on was in force on those units for the same days the
    # subscription was, so it owes the same part period. Measured: six
    # units added halfway through a month on an estate carrying Loss
    # Assurance produced $2,997 of arrears where $3,444 was owed — the
    # cover ran and nothing charged for it.
    #
    # Per-*estate* add-ons need nothing here: they are charged in full for
    # the period whatever the unit count does, so there is no shortfall to
    # catch up on.
    per_unit_rate = sum(
        ADD_ONS[key]["monthly_usd"]
        for key in sub.add_ons
        if key in ADD_ONS and ADD_ONS[key]["basis"] == "per covered unit"
    )

    multiplier = sub.rate_multiplier(index - 1)
    # A late location is caught up at the price the estate is billed per
    # location, after the chain discount, not at the list price.
    from pricing import chain_factor

    chain = chain_factor({
        vertical: len(branches([s for s in group if s.registered_at is None
                                or s.registered_at < window_close]))
        for vertical, group in by_vertical.items() if per_site(vertical)})
    for vertical, fractions in sorted(late.items()):
        if vertical not in PRICE_BOOK:
            continue
        # Per-location sectors carry the add-on on their own line, below.
        folded = 0.0 if per_site(vertical) else per_unit_rate
        list_rate = PRICE_BOOK[vertical]["monthly_usd"] * (chain if per_site(vertical) else 1.0)
        rate = (list_rate + folded) * multiplier
        # Priced at the *previous* period's rate, because that is the
        # period being caught up on. Using this period's rate would apply
        # an escalator to days before it took effect.
        # Only the ones that actually owe something appear in the count.
        billable = [
            f for f in fractions
            if round(rate * f * sub.months_per_period, 2) >= 0.01
        ]
        amount = round(rate * sum(billable) * sub.months_per_period, 2)
        if amount <= 0:
            continue
        count = len(billable)
        lines.append(
            {
                "kind": "arrears",
                "description": (
                    f"{INDUSTRY_PROFILES[vertical]['name']} — {count} "
                    f"{plural(vertical, count)} added mid-period, "
                    f"part period to {window_close.date().isoformat()}"
                    + (" (incl. per-unit add-ons)" if folded else "")
                ),
                "quantity": count,
                "unit_price_usd": round(rate, 2),
                "amount_usd": amount,
            }
        )

    # The per-unit add-ons on per-location sectors, caught up sensor by
    # sensor. Its own line because it has its own count: two thermometers
    # added to a shop that already existed owe no location, and do owe the
    # add-on on two sensors.
    if per_unit_rate:
        addon_rate = per_unit_rate * multiplier
        for vertical, fractions in sorted(late_sensors.items()):
            billable = [
                f for f in fractions
                if round(addon_rate * f * sub.months_per_period, 2) >= 0.01
            ]
            amount = round(addon_rate * sum(billable) * sub.months_per_period, 2)
            if amount <= 0:
                continue
            count = len(billable)
            lines.append(
                {
                    "kind": "arrears",
                    "description": (
                        f"{INDUSTRY_PROFILES[vertical]['name']} — per-unit "
                        f"add-ons on {count} sensor{'' if count == 1 else 's'} "
                        f"added mid-period, part period to "
                        f"{window_close.date().isoformat()}"
                    ),
                    "quantity": count,
                    "unit_price_usd": round(addon_rate, 2),
                    "amount_usd": amount,
                }
            )
    return lines


def starter_upgrade_in(tenant: Tenant, window_open: datetime,
                       window_close: datetime) -> Optional[datetime]:
    """When this business moved off Starter inside the window, if it did."""
    from pricing import STARTER_PLAN

    for change in STORE.plan_changes(tenant.tenant_id):
        if change.get("from_plan") != STARTER_PLAN:
            continue
        at = datetime.fromisoformat(str(change["at"]).replace("Z", "+00:00"))
        if window_open < at < window_close:
            return at
    return None


def starter_upgrade_lines(tenant: Tenant, sub: Subscription, index: int,
                          moved: datetime, window_open: datetime,
                          window_close: datetime) -> List[Dict[str, Any]]:
    """The part period after a move off Starter, at the rate card.

    The invoice that opened the period charged the flat Starter price for
    all of it. From the moment of the move the business is on Growth, so
    it owes the rate card for the units it had then, less the Starter
    price for the same days: the difference, never the whole card twice.
    Units added after the move are caught up as ordinary arrears.
    """
    from pricing import STARTER_MONTHLY_USD, rate_card_monthly

    span = (window_close - window_open).total_seconds()
    fraction = max((window_close - moved).total_seconds() / span, 0.0)
    present = [s for s in STORE.sensors_for(tenant.tenant_id)
               if s.registered_at is None or s.registered_at <= moved]
    multiplier = sub.rate_multiplier(index - 1)
    difference = (rate_card_monthly(present) - STARTER_MONTHLY_USD) * multiplier
    amount = round(difference * fraction * sub.months_per_period, 2)
    if amount <= 0:
        return []
    plan_name = tenant.entitlements()["name"]
    return [{
        "kind": "arrears",
        "description": (
            f"Moved from Starter to {plan_name} on {moved.date().isoformat()}: "
            f"the rate card less Starter, part period to "
            f"{window_close.date().isoformat()}"),
        "quantity": 1,
        "unit_price_usd": round(difference, 2),
        "amount_usd": amount,
    }]


def unsold_add_ons(
    tenant: Tenant, sub: Optional[Subscription], priced: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Add-ons on the rate card that this estate is not carrying.

    One definition, used by the customer's own pipeline and by the
    operator's worklist, so the two can never quote different numbers for
    the same account.
    """
    from pricing import (
        ADD_ONS,
        STARTER_ADD_ONS,
        STARTER_PLAN,
        add_on_price,
        auto_add_ons,
        locations_billed,
    )

    units = priced["units_total"]
    attached = set(sub.add_ons) if sub else set()
    attached |= set(auto_add_ons(tenant))
    places = max(locations_billed(tenant), 1)
    rows = []
    for key, entry in ADD_ONS.items():
        if key in attached:
            continue
        if tenant.plan == STARTER_PLAN and key not in STARTER_ADD_ONS:
            continue  # not on Starter; moving up is the conversation
        if entry.get("billed_while_connected"):
            continue  # switched on by connecting it, not sold by attaching it
        monthly = add_on_price(key, units, places) if units else entry["monthly_usd"]
        rows.append(
            {
                "kind": "add_on",
                "key": key,
                "name": entry["name"],
                "monthly_usd": monthly,
                "annual_usd": round(monthly * 12, 2),
                "why": entry["description"],
            }
        )
    return rows


# The invoice lines that recur every month: what the two free months of a
# yearly plan are worked out on. A chain discount is one of them, so the
# free months come off the discounted price. A recovery share or a setup
# fee is not recurring and gets no free months. "already_billed" is what a
# re-issued yearly invoice leaves out because a mid-year invoice already
# charged it (bill_period); it comes off the twelve months like the rest.
RECURRING_KINDS = ("subscription", "add_on", "chain_discount", "already_billed")


def recurring_total(lines: Iterable[Dict[str, Any]]) -> float:
    return round(sum(line["amount_usd"] for line in lines
                     if line["kind"] in RECURRING_KINDS), 2)


def yearly_free_months_line(lines: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """The two free months of a yearly invoice, as their own line.

    The lines above it are twelve months of everything recurring; this
    takes two of them off, so the invoice totals ten months' price.
    """
    from pricing import (YEARLY_MONTHS_CHARGED, YEARLY_MONTHS_COVERED,
                         YEARLY_MONTHS_FREE)

    twelve = recurring_total(lines)
    free = round(twelve * YEARLY_MONTHS_FREE / YEARLY_MONTHS_COVERED, 2)
    if free <= 0:
        return None
    return {
        "kind": "discount",
        "description": (
            f"Paid yearly: {YEARLY_MONTHS_COVERED} months for the price of "
            f"{YEARLY_MONTHS_CHARGED} ({YEARLY_MONTHS_FREE} months free)"),
        "quantity": YEARLY_MONTHS_FREE,
        "unit_price_usd": -round(free / YEARLY_MONTHS_FREE, 2),
        "amount_usd": -free,
        # So a percentage off (retention.discount_line) is of what the
        # year actually costs, not of twelve list-price months.
        "yearly_free": True,
    }


def monthly_recurring(tenant: Tenant, sub: Subscription, index: int) -> float:
    """What this estate's recurring lines come to for one month of period
    `index`, at that period's rate, after any chain discount."""
    return recurring_total(build_lines(
        tenant, list(sub.add_ons), False,
        rate_multiplier=sub.rate_multiplier(index), months=1))


def _estate_size(tenant: Tenant) -> Dict[str, int]:
    from pricing import locations_billed

    return {"locations": locations_billed(tenant),
            "units": len(STORE.sensors_for(tenant.tenant_id))}


def record_year_covered(tenant: Tenant, sub: Subscription, index: int,
                        separately: float = 0.0) -> None:
    """Note what the year's invoice paid for, by the month.

    `separately` is the part of the estate's monthly price that the year's
    invoice left out because mid-year invoices charge it (a re-issue, in
    bill_period). Kept as `billed_monthly_usd`, what the year's own
    invoice covers, so a second re-issue leaves the same part out.
    """
    with STORE._lock:
        live = STORE.get_subscription(sub.subscription_id) or sub
        monthly = monthly_recurring(tenant, live, index)
        live.year_covered = {"period": index,
                             "monthly_usd": monthly,
                             "billed_monthly_usd": round(monthly - separately, 2),
                             **_estate_size(tenant)}
        STORE.save_subscription(live)
        if live is not sub:
            sub.year_covered = dict(live.year_covered)


def _paused_days(sub: Subscription, index: int, start: datetime, end: datetime,
                 now: datetime) -> Tuple[int, int]:
    """Whole days of period `index` spent paused, in all and from `now` on.

    A pause during the period moved the next one later by its length
    (Subscription.shifts), so the period runs that much longer without a
    day more of service.
    """
    from retention import PAUSE_KIND

    total = ahead = 0.0
    for shift in sub.shifts:
        if int(shift.get("from_period") or 0) != index + 1:
            continue
        seconds = float(shift.get("seconds") or 0.0)
        row = STORE._db.get(PAUSE_KIND, str(shift.get("pause_id") or ""))
        began = _parse((row or {}).get("paused_at"))
        if began is None or seconds <= 0:
            continue
        ended = began + timedelta(seconds=seconds)
        total += max(0.0, (min(ended, end) - max(began, start)).total_seconds())
        ahead += max(0.0, (min(ended, end) - max(began, now)).total_seconds())
    return int(round(total / 86400)), int(round(ahead / 86400))


def bill_mid_year_changes(tenant: Tenant, sub: Subscription,
                          now: Optional[datetime] = None) -> Optional[Invoice]:
    """Charge a yearly plan for a location or units added part-way through.

    The year's invoice paid for the estate as it was. When it grows, this
    issues one invoice for the difference: the yearly price of what was
    added (ten months for twelve, after any chain discount) for the days
    left of the paid year. Nothing else is billed until the renewal.

    Shrinking refunds nothing, and the higher figure is kept, so taking a
    unit off and putting it back is not charged twice. A year billed
    before this was tracked starts from the estate as it is now, charging
    nothing: an existing customer is never sent a surprise bill for it.
    """
    from pricing import YEARLY_MONTHS_CHARGED

    now = now or utc_now()
    if (not sub.active or not sub.annual_prepay or sub.started_at is None
            or sub.periods_billed <= 0):
        return None
    index = sub.periods_billed - 1
    start, end = sub.period_start(index), sub.period_start(index + 1)
    if not (start <= now < end):
        return None
    with STORE._lock:
        live = STORE.get_subscription(sub.subscription_id) or sub
        covered = dict(live.year_covered or {})
        current = monthly_recurring(tenant, live, index)
        size = _estate_size(tenant)
        if covered.get("period") != index:
            live.year_covered = {"period": index, "monthly_usd": current,
                                 "billed_monthly_usd": current, **size}
            STORE.save_subscription(live)
            return None
        before = float(covered.get("monthly_usd") or 0.0)
        grew = round(current - before, 2)
        if grew < 0.01:
            return None
        # Days of the paid year still to be watched, out of the days it
        # watches: a pause lengthens the year without adding a day of
        # service, so its days are not counted on either side.
        paused_total, paused_ahead = _paused_days(live, index, start, end, now)
        days_left = (end.date() - now.date()).days - paused_ahead
        period_days = max((end - start).days - paused_total, 1)
        amount = round(grew * YEARLY_MONTHS_CHARGED * days_left / period_days, 2)
        # What the year's own invoice covers stays as it was: the growth is
        # on the invoice issued here (bill_period reads it on a re-issue).
        kept = covered.get("billed_monthly_usd")
        billed = before if kept is None else float(kept)
        live.year_covered = {
            "period": index, "monthly_usd": current,
            "billed_monthly_usd": billed,
            "locations": max(size["locations"], int(covered.get("locations") or 0)),
            "units": max(size["units"], int(covered.get("units") or 0)),
        }
        STORE.save_subscription(live)
        if days_left <= 0 or amount < 0.01:
            return None

        def changed(word: str, was: Any, now_: int) -> str:
            return f"{was} to {now_} {word}" if was is not None and was != now_ else ""

        what = ", ".join(p for p in (
            changed("locations", covered.get("locations"), size["locations"]),
            changed("units", covered.get("units"), size["units"])) if p)
        line = {
            "kind": "mid_year",
            "description": (
                f"Added part-way through the paid year"
                f"{' (' + what + ')' if what else ''}: ${grew:,.2f} a month "
                f"more, at the yearly price, for the {days_left} days left "
                f"to {end.date().isoformat()}"),
            "quantity": 1,
            "unit_price_usd": amount,
            "amount_usd": amount,
        }
        from credits import create_invoice as create_with_credit

        invoice = create_with_credit(
            tenant, [line], period_days=days_left, terms_days=PAYMENT_TERMS_DAYS,
            purchase_order=live.purchase_order,
            source=f"midyear:{live.subscription_id}", billing_period=None)
    logger.info("Mid-year charge on %s: %s for $%.2f",
                sub.subscription_id, invoice.number, invoice.total_usd)
    send_invoice(tenant, invoice)
    return invoice


def _billed_separately(sub: Subscription, index: int,
                       lines: List[Dict[str, Any]]) -> float:
    """On a re-issue of this year's invoice, the monthly price of what
    mid-year invoices already charge for, or 0.0.

    Only for the current year (`year_covered` is about that one), and
    never more than the recurring lines themselves.
    """
    live = STORE.get_subscription(sub.subscription_id) or sub
    if index not in live.rebill_periods:
        return 0.0
    covered = live.year_covered or {}
    if covered.get("period") != index or covered.get("billed_monthly_usd") is None:
        return 0.0
    extra = round(float(covered.get("monthly_usd") or 0.0)
                  - float(covered.get("billed_monthly_usd") or 0.0), 2)
    ceiling = recurring_total(lines) / max(1, sub.months_per_period)
    return round(max(0.0, min(extra, ceiling)), 2)


def bill_period(
    tenant: Tenant, sub: Subscription, index: int
) -> Optional[Invoice]:
    """Issue the invoice for one period, or None if there is nothing to bill.

    The period is claimed before the invoice is built, so two runs racing
    cannot both decide the period is due. If building or issuing then
    fails, the claim is handed back — a claim held over a failure is a
    month that is never billed at all, which is the same bug pointing the
    other way.
    """
    if not STORE.claim_billing_period(sub, index):
        return None

    try:
        # Held from pricing to issue, for the reason given in
        # invoicing.issue_invoice: the recovery share already billed is
        # read from the invoices on file, and this invoice must join them
        # before anyone else reads that answer. Reentrant, so safe.
        with STORE._lock:
            multiplier = sub.rate_multiplier(index)
            months = sub.months_per_period
            # Not on a re-bill of period 0: a setup fee (none today) was already
            # charged on the invoice that was voided, or it was not, and
            # `setup_billed` is the record of which.
            include_setup = index == 0 and not sub.setup_billed
            lines = build_lines(
                tenant,
                list(sub.add_ons),
                include_setup,
                rate_multiplier=multiplier,
                months=months,
            )
            lines += arrears_lines(tenant, sub, index)

            if not lines:
                # An estate with nothing registered yet. Not an error, and not
                # a period to burn: hand it back so it bills once there is
                # something to bill for.
                STORE.release_billing_period(sub, index)
                return None

            separately = 0.0
            if sub.annual_prepay:
                # A voided year issued again is priced on the estate as it
                # is now. What was added part-way through that year is
                # already on its own mid-year invoice, which still stands,
                # so it is left out here rather than charged twice.
                separately = _billed_separately(sub, index, lines)
                if separately > 0:
                    lines.append({
                        "kind": "already_billed",
                        "description": ("Added part-way through the year: already "
                                        "billed on its own invoice"),
                        "quantity": months,
                        "unit_price_usd": -separately,
                        "amount_usd": -round(separately * months, 2),
                    })
                free = yearly_free_months_line(lines)
                if free is not None:
                    lines.append(free)

            # The one-time offer to stay or a founding member code
            # (retention.py, founders.py): a percentage off some months, as
            # its own line, for the periods it covers. After the chain
            # discount above (it is one of the recurring lines the
            # percentage is of), and never both on one invoice.
            from retention import discount_line

            stayed = discount_line(tenant, sub, index, lines)
            if stayed is not None:
                lines.append(stayed)

            from credits import create_invoice as create_with_credit

            invoice = create_with_credit(
                tenant,
                lines,
                # The real length of this period. A flat 30 a month made a
                # year's prepayment buy 360 days, and a 31-day month bought
                # 30, so a paid-up customer could lapse before the next bill.
                period_days=(sub.period_start(index + 1) - sub.period_start(index)).days,
                terms_days=PAYMENT_TERMS_DAYS,
                purchase_order=sub.purchase_order,
                source=sub.subscription_id,
                billing_period=index,
            )
    except Exception:
        STORE.release_billing_period(sub, index)
        raise

    # Re-issued, so it is no longer a hole. Done after the invoice exists:
    # clearing it first and then failing would lose the period for good,
    # which is the bug this list was added to fix.
    STORE.clear_rebill(sub, index)

    # What this year's invoice paid for, so a location added in March is
    # charged for March to the renewal and nothing else.
    if sub.annual_prepay and index == sub.periods_billed - 1:
        record_year_covered(tenant, sub, index, separately)

    if include_setup:
        STORE.mark_setup_billed(sub)

    logger.info(
        "Billed %s period %d (year %d, x%.4f): %s for $%.2f",
        sub.subscription_id,
        index,
        sub.contract_year(index),
        sub.rate_multiplier(index),
        invoice.number,
        invoice.total_usd,
    )
    send_invoice(tenant, invoice)
    return invoice


def send_invoice(tenant: Tenant, invoice: Invoice) -> Dict[str, Any]:
    """Put the invoice in front of the customer on the day it is issued.

    Until this existed, the first a customer heard about an invoice was a
    dunning notice — the process billed them silently, waited for the due
    date to pass, and then chased them for missing a demand they had
    never been sent. Net 30 does not start when the ledger says so; it
    starts when accounts payable sees the document.

    Keyed on the invoice, so re-running the pass cannot send it twice.
    """
    return send_mail(
        to_address=tenant.contact_email,
        # Deliberately ASCII. An em dash here is encoded as an RFC 2047
        # word in the middle of the line, which is valid, decodes
        # correctly in every client that bothers, and shows as mojibake
        # in the ones that do not. A subject is the one header where
        # that costs something.
        subject=(
            f"Invoice {invoice.number} from "
            f"{issuer_block().get('legal_name', COMPANY)}: "
            f"${invoice.total_usd:,.2f}"
        ),
        body=(
            f"{tenant.contact_name},\n\n"
            f"Below is invoice {invoice.number} for "
            f"${invoice.total_usd:,.2f}, due {invoice_date(invoice.due_at)} "
            f"(net {invoice.terms_days}).\n\n"
            f"{render_invoice(invoice, tenant)}\n\n"
            f"{payment_instructions(invoice)}\n\n"
            "Reply to this message if anything on it is wrong. We would "
            "rather fix it now than chase something you were never going "
            "to pay."
        ),
        dedupe_key=f"invoice:{invoice.invoice_id}",
        klass="transactional",
        tenant_id=tenant.tenant_id,
    )


def settle_outstanding_rebills(tenant: Tenant, sub: Subscription) -> List[str]:
    """Re-issue any voided month before the contract goes away.

    A voided invoice puts its period on a re-bill list. The list lives on
    the subscription, and both renewing and cancelling supersede that
    subscription — so the hole went with it and the month was never
    charged for at all. Found by the fuzzer: void, then renew, and $4,497
    of delivered service vanished.

    Billed against the *old* contract, because that is the one that
    covered those days and carries the rate they were sold at.
    """
    issued = []
    for index in sorted(sub.rebill_periods):
        invoice = bill_period(tenant, sub, index)
        if invoice is not None:
            issued.append(invoice.number)
    if issued:
        logger.info(
            "Re-issued %s before superseding %s.",
            ", ".join(issued), sub.subscription_id,
        )
    return issued


def run_billing(now: Optional[datetime] = None) -> Dict[str, Any]:
    """Issue every invoice that has come due, across every tenant.

    One bad estate must not stop the rest from being billed: this is the
    function that decides whether the company gets paid this month, and it
    runs unattended.
    """
    now = now or utc_now()
    issued: List[str] = []
    total = 0.0
    failures: List[str] = []
    capped: List[str] = []

    from retention import is_paused

    for sub in STORE.all_subscriptions():
        if not sub.active:
            continue
        tenant = STORE.get_tenant(sub.tenant_id)
        if tenant is None:
            continue
        # A paused business is not billed (retention.py). Its next billing
        # date has already moved past the pause; this also holds back
        # anything else, a re-issued month or a mid-year charge, until the
        # pause is over.
        if is_paused(tenant.tenant_id, now):
            continue
        try:
            # A switch between monthly and yearly starts when what was paid
            # for runs out: the old contract hands over to a new one there.
            switched = apply_interval_switch(tenant, sub, now)
            if switched is not None:
                sub = switched
            # Something added part-way through a paid year.
            extra = bill_mid_year_changes(tenant, sub, now)
            if extra is not None:
                issued.append(extra.number)
                total += extra.total_usd
            due = sub.due_periods(now)
            if len(due) >= MAX_CATCHUP_PERIODS:
                # Either the clock moved or the contract was backdated.
                # Bill the ceiling and shout, rather than sending a real
                # customer a year of invoices in one morning.
                capped.append(sub.subscription_id)
                logger.error(
                    "Subscription %s is %d+ periods behind; billing the "
                    "first %d only. Check the contract start date.",
                    sub.subscription_id,
                    len(due),
                    MAX_CATCHUP_PERIODS,
                )
            for index in due:
                invoice = bill_period(tenant, sub, index)
                if invoice is not None:
                    issued.append(invoice.number)
                    total += invoice.total_usd
        except Exception as exc:  # noqa: BLE001 - one estate must not stop the rest
            logger.exception(
                "Billing failed for subscription %s (%s).", sub.subscription_id, exc
            )
            failures.append(sub.subscription_id)

    try:
        reminded = run_renewal_reminders(now)
    except Exception as exc:  # noqa: BLE001 - a reminder must not stop billing
        logger.exception("Renewal reminders failed (%s).", exc)
        reminded = {"sent": 0}

    return {
        "invoices_issued": len(issued),
        "numbers": issued,
        "billed_usd": round(total, 2),
        "failed_subscriptions": failures,
        "catchup_capped": capped,
        "renewal_reminders_sent": reminded["sent"],
    }


# ---- yearly plans: switching and renewal reminders ----------------------


def _months_between(earlier: datetime, later: datetime) -> int:
    months = (later.year - earlier.year) * 12 + later.month - earlier.month
    if later.day < earlier.day:
        months -= 1
    return max(0, months)


def apply_interval_switch(tenant: Tenant, sub: Subscription,
                          now: Optional[datetime] = None) -> Optional[Subscription]:
    """Carry out a switch between monthly and yearly, once it is due.

    Due when what has been paid for runs out: the end of the paid month,
    or of the paid year. The old contract hands over to a new one starting
    exactly there, billed the new way, at the rate the old one would have
    charged next, for what was left of its term (at least a year). Nothing
    is refunded and nothing is billed twice. Returns the new contract, or
    None when no switch is due.
    """
    now = now or utc_now()
    wanted = sub.next_interval
    if not sub.active or wanted not in ("monthly", "yearly") or sub.started_at is None:
        return None
    if wanted == sub.interval:
        sub.next_interval = None
        STORE.save_subscription(sub)
        return None
    if sub.periods_billed == 0:
        # Nothing paid yet, so nothing to wait for.
        sub.annual_prepay = wanted == "yearly"
        sub.next_interval = None
        sub.year_covered = {}
        STORE.save_subscription(sub)
        return sub
    boundary = sub.period_start(sub.periods_billed)
    if boundary > now:
        return None
    settle_outstanding_rebills(tenant, sub)
    left = _months_between(boundary, sub.ends_at)
    term = sub.term_years if left <= 0 else max(1, math.ceil(left / 12))
    fresh = STORE.renew_subscription(
        sub, min(term, MAX_TERM_YEARS), annual_prepay=(wanted == "yearly"),
        carried_multiplier=sub.rate_multiplier(sub.periods_billed),
        reason=f"switched to {wanted} billing")
    from retention import carry_pause

    carry_pause(sub, fresh, now)
    logger.info("%s switched to %s billing as %s from %s.", sub.subscription_id,
                wanted, fresh.subscription_id, iso(fresh.started_at))
    return fresh


def send_renewal_reminder(tenant: Tenant, sub: Subscription, stage: int,
                          renews: datetime, days_left: Optional[int] = None) -> Dict[str, Any]:
    """Tell the customer a yearly plan renews soon, and what it will cost.

    Keyed on the contract, the year and the reminder, so each is sent once.
    """
    from pricing import (CANCELLATION_RULE, YEARLY_MONTHS_CHARGED,
                         YEARLY_MONTHS_COVERED, yearly_label, yearly_price)

    monthly = monthly_recurring(tenant, sub, sub.periods_billed)
    when = invoice_date(renews)
    if sub.next_interval == "monthly":
        cost = (f"You asked to switch to monthly billing, so from that day "
                f"we will invoice about ${monthly:,.2f} a month instead of "
                "once a year.")
    else:
        cost = (f"On that day we will send one invoice for the next "
                f"{YEARLY_MONTHS_COVERED} months: about "
                f"${yearly_price(monthly):,.2f}, which is {YEARLY_MONTHS_COVERED} "
                f"months for the price of {YEARLY_MONTHS_CHARGED} "
                f"({yearly_label()}) for what you have today. "
                "Nothing else is billed until the year after, unless you add "
                "a location or units.")
    body = (
        f"{tenant.contact_name},\n\n"
        f"Your yearly {APP_SHORT} plan renews on {when}, in "
        f"{days_left or stage} day{'' if (days_left or stage) == 1 else 's'}.\n\n"
        f"{cost}\n\n"
        "Nothing to do if you want to carry on. To switch to monthly billing "
        "from that day, or to cancel, an owner can do it in the console under "
        "Money, Contract, before then.\n\n"
        f"If you cancel: {CANCELLATION_RULE}"
    )
    return send_mail(
        to_address=tenant.contact_email,
        subject=f"{tenant.company_name}: your yearly plan renews on {when}",
        body=body,
        dedupe_key=f"renewal:{sub.subscription_id}:{sub.periods_billed}:{stage}",
        klass="transactional",
        tenant_id=tenant.tenant_id,
    )


def run_renewal_reminders(now: Optional[datetime] = None) -> Dict[str, Any]:
    """Email each yearly plan 30 days and 7 days before it renews.

    One message per reminder, ever: the key is the contract, the year and
    the reminder. A plan first seen 5 days out gets the 7-day reminder
    only, not both at once. A plan that will not renew gets none.
    """
    from pricing import YEARLY_RENEWAL_REMINDER_DAYS

    now = now or utc_now()
    sent: List[Dict[str, Any]] = []
    for sub in STORE.all_subscriptions():
        try:
            if not sub.active or not sub.annual_prepay or sub.periods_billed <= 0:
                continue
            renews = sub.paid_until
            if renews is None or sub.expired(renews):
                continue
            days = math.ceil((renews - now).total_seconds() / 86400)
            if days <= 0 or days > max(YEARLY_RENEWAL_REMINDER_DAYS):
                continue
            stage = min(d for d in YEARLY_RENEWAL_REMINDER_DAYS if days <= d)
            tenant = STORE.get_tenant(sub.tenant_id)
            if tenant is None:
                continue
            delivery = send_renewal_reminder(tenant, sub, stage, renews, days)
            if delivery.get("status") != "duplicate":
                sent.append({"subscription_id": sub.subscription_id,
                             "days": stage, "status": delivery.get("status")})
        except Exception as exc:  # noqa: BLE001 - one account must not stop the rest
            logger.exception("Renewal reminder failed for %s (%s).",
                             sub.subscription_id, exc)
    return {"sent": len(sent), "reminders": sent}


# ---- collections -------------------------------------------------------


def _stage_for(days: int) -> int:
    """The highest reminder stage this invoice has earned."""
    stage = 0
    for step, threshold in enumerate(REMINDER_DAYS, start=1):
        if days >= threshold:
            stage = step
    return stage


def issue_late_fee(tenant: Tenant, invoice: Invoice) -> Optional[Invoice]:
    """A late charge, as its own numbered invoice, once."""
    fee = round(invoice.balance_usd * LATE_FEE_MONTHLY_PERCENT / 100.0, 2)
    fee = max(fee, LATE_FEE_MINIMUM_USD)
    placeholder = STORE.create_invoice(
        tenant=tenant,
        lines=[
            {
                "kind": "late_fee",
                "description": (
                    f"Late charge on {invoice.number} "
                    f"({LATE_FEE_MONTHLY_PERCENT:g}% per month on "
                    f"${invoice.balance_usd:,.2f})"
                ),
                "quantity": 1,
                "unit_price_usd": fee,
                "amount_usd": fee,
            }
        ],
        period_days=30,
        terms_days=PAYMENT_TERMS_DAYS,
        purchase_order=invoice.purchase_order,
        source=f"late_fee:{invoice.invoice_id}",
    )
    if not STORE.claim_late_fee(invoice, placeholder.invoice_id):
        # Somebody else got there first. Void ours rather than leaving two
        # late charges against one invoice — the number is spent either
        # way, which is exactly what a gapless sequence requires.
        STORE.void_invoice(placeholder)
        return None
    return placeholder


def run_dunning(now: Optional[datetime] = None) -> Dict[str, Any]:
    """Chase everything overdue, and issue the late fees that have fallen due.

    Each notice is sent, not merely composed. For a long time it was
    merely composed: the ladder ran, the stages were claimed, the text was
    appended to a list and handed back to whoever called the endpoint, and
    the customer was never told they owed anything. A collections process
    the debtor cannot see is not a collections process.

    The stage claim still comes first and the send is keyed on it, so a
    pass replayed after a crash chases nobody twice, and a mail host that
    is down queues the notice rather than losing it.
    """
    now = now or utc_now()
    notices: List[Dict[str, Any]] = []
    fees: List[str] = []
    failures: List[str] = []

    for invoice in STORE.open_invoices():
        try:
            days = invoice.days_overdue(now)
            if days < REMINDER_DAYS[0]:
                continue
            tenant = STORE.get_tenant(invoice.tenant_id)
            if tenant is None:
                continue

            # A late fee is charged on the invoice that was late, never on
            # the late fee itself: an unpaid fee used to earn its own $25
            # minimum fee a fortnight later, and that one another, each
            # round close to a hundred percent. It is still chased below.
            if (days >= LATE_FEE_DAYS and invoice.late_fee_invoice_id is None
                    and not (invoice.source or "").startswith("late_fee:")):
                fee_invoice = issue_late_fee(tenant, invoice)
                if fee_invoice is not None:
                    fees.append(fee_invoice.number)

            # The stage is a function of how late the invoice is, not a
            # counter that gets walked. A customer ninety days late who has
            # never been chased gets the notice that fits ninety days —
            # one of them — rather than four milder ones fired in the same
            # afternoon to catch up on a schedule nobody ran.
            stage = _stage_for(days)
            if stage <= invoice.reminders_sent:
                continue
            if not STORE.claim_reminder(invoice, stage):
                continue

            text = REMINDER_TONE[stage].format(
                number=invoice.number,
                balance=invoice.balance_usd,
                due=iso(invoice.due_at),
                days=days,
                fee_percent=f"{LATE_FEE_MONTHLY_PERCENT:g}",
                delinquent=DELINQUENT_AFTER_DAYS,
            )
            # The stage is already claimed, so this cannot chase twice
            # even if the send is retried; the dedupe key is belt and
            # braces against a stage claim that is rolled back by a
            # restart mid-pass. An invoice notice is transactional: an
            # unsubscribe does not stop it, and must not.
            delivery = send_mail(
                to_address=tenant.contact_email,
                subject=(
                    f"{tenant.company_name}: invoice {invoice.number}, "
                    f"${invoice.balance_usd:,.2f} outstanding"
                ),
                body=(
                    f"{tenant.contact_name},\n\n{text}\n\n"
                    f"{payment_instructions(invoice)}\n\n"
                    "If this has already been paid, or if something on it "
                    "is wrong, reply to this message and we will sort it "
                    "out rather than keep chasing."
                ),
                dedupe_key=f"dunning:{invoice.invoice_id}:{stage}",
                klass="transactional",
                tenant_id=tenant.tenant_id,
            )

            notices.append(
                {
                    "invoice_id": invoice.invoice_id,
                    "number": invoice.number,
                    "tenant_id": tenant.tenant_id,
                    "company_name": tenant.company_name,
                    "to": tenant.contact_email,
                    "stage": stage,
                    "days_overdue": days,
                    "balance_usd": invoice.balance_usd,
                    "message": text,
                    "delivered": delivery["sent"],
                    "delivery_status": delivery["status"],
                }
            )
            logger.warning(
                "Collections stage %d: %s, %s, $%.2f, %d days overdue.",
                stage,
                tenant.company_name,
                invoice.number,
                invoice.balance_usd,
                days,
            )
        except Exception as exc:  # noqa: BLE001 - one account must not stop the rest
            logger.exception(
                "Dunning failed for invoice %s (%s).", invoice.invoice_id, exc
            )
            failures.append(invoice.invoice_id)

    return {
        "notices": notices,
        "notices_count": len(notices),
        "late_fees_issued": fees,
        "failed_invoices": failures,
        "sent": sum(1 for n in notices if n["delivered"]),
        "transport": mail_status(),
    }


def delinquency(tenant_id: str, now: Optional[datetime] = None) -> Dict[str, Any]:
    """How far behind this account is, and what that withholds.

    Two ways to be behind, and they are withheld the same way: an invoice
    nobody paid, and a licence that ran out. Treating only the first would
    have meant a lapsed trial kept its benchmarks and attestations for
    free during the grace period.
    """
    from auth import grace_days_left, licence_state

    now = now or utc_now()
    tenant = STORE.get_tenant(tenant_id)
    open_invoices = STORE.open_invoices(tenant_id)
    overdue = [i for i in open_invoices if i.overdue(now)]
    worst = max((i.days_overdue(now) for i in overdue), default=0)

    state = licence_state(tenant, now) if tenant is not None else "active"
    lapsed = state in ("grace", "lapsed")
    behind = worst >= DELINQUENT_AFTER_DAYS or lapsed

    return {
        "outstanding_usd": round(sum(i.balance_usd for i in open_invoices), 2),
        "overdue_usd": round(sum(i.balance_usd for i in overdue), 2),
        "overdue_count": len(overdue),
        "days_overdue": worst,
        "licence_state": state,
        "grace_days_left": (
            grace_days_left(tenant, now) if tenant is not None else 0
        ),
        "delinquent": behind,
        # What the terms say pauses: reports, certificates and downloads.
        # Only the first two were ever actually withheld; the compliance
        # report, its spreadsheet, the sector documents and publishing a
        # certificate carried on for an account months behind.
        "withheld": [
            "benchmarks", "vault_attestation", "compliance_report",
            "sector_documents", "certificate",
        ] if behind else [],
        "never_withheld": [
            "telemetry ingest",
            "breach detection",
            "SMS alerting",
            "voice escalation",
            "incident acknowledgement",
        ],
    }


def require_current(feature: str):
    """Refuse a reporting feature to a delinquent account.

    Deliberately narrow. This guards documents, not safety: it is on the
    reporting routes (benchmarks, attestations, the compliance report and
    its spreadsheet, sector documents) and it will never be on the ingest,
    alert or escalation path. A monitoring company that stops monitoring
    over an unpaid invoice has sold the wrong product.
    """

    def dependency(tenant: Tenant = Depends(require_tenant)) -> Tenant:
        refuse_if_behind(tenant, feature)
        return tenant

    return dependency


def refuse_if_behind(tenant: Tenant, feature: str) -> None:
    """The check behind `require_current`, for a route that withholds only
    part of what it does (publishing a certificate, not taking one down)."""
    state = delinquency(tenant.tenant_id)
    if not state["delinquent"]:
        return
    if state["licence_state"] in ("grace", "lapsed"):
        because = (
            f"the license expired on {tenant.expires_at.date()}"
            if tenant.expires_at
            else "the license has lapsed"
        )
    else:
        because = (
            f"${state['overdue_usd']:,.2f} is "
            f"{state['days_overdue']} days past due"
        )
    raise HTTPException(
        status_code=status.HTTP_402_PAYMENT_REQUIRED,
        detail=(
            f"{feature} is withheld while {because}. Monitoring, alerting "
            "and escalation are unaffected and still running."
        ),
    )


# ---- routes ------------------------------------------------------------


def refuse_off_plan_add_ons(tenant: Tenant, keys: Iterable[str]) -> None:
    """Starter takes only the extras that fit one location."""
    from pricing import ADD_ONS, STARTER_ADD_ONS, STARTER_PLAN

    if tenant.plan != STARTER_PLAN:
        return
    refused = [k for k in keys if k not in STARTER_ADD_ONS]
    if refused:
        names = ", ".join(ADD_ONS[k]["name"] for k in refused if k in ADD_ONS)
        allowed = ", ".join(ADD_ONS[k]["name"] for k in STARTER_ADD_ONS)
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"{names} is not on Starter, which takes {allowed}. Move to "
                "Growth from What you pay to add it; nothing is charged until "
                "you do."),
        )


@router.post("", status_code=status.HTTP_201_CREATED)
def sign(
    payload: SignRequest,
    tenant: Tenant = Depends(require_tenant_any_state),
    operator: User = Depends(require_role("owner")),
):
    """Countersign a contract. From here the estate bills itself."""
    from pricing import ADD_ONS

    unknown = [k for k in payload.add_ons if k not in ADD_ONS]
    if unknown:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown add-on(s) {unknown}. Allowed: {list(ADD_ONS)}",
        )
    refuse_off_plan_add_ons(tenant, payload.add_ons)
    if tenant.plan == "trial":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "A trial estate is priced but not charged. Move the license "
                "onto a paid plan before countersigning, or the contract "
                "would start issuing invoices against an evaluation."
            ),
        )
    from pricing import ANNUAL_ESCALATOR_PERCENT

    # The yearly price rise is part of the price list, not the customer's to
    # set: signing a three-year deal at 0% used to be one field away. Higher
    # is allowed (it is their money); lower is a conversation with us.
    if payload.term_years > 1 and payload.escalator_percent < ANNUAL_ESCALATOR_PERCENT:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"A multi-year contract carries the standard "
                f"{ANNUAL_ESCALATOR_PERCENT:g}% yearly increase. Get in touch to "
                "agree different terms."
            ),
        )
    if STORE.active_subscription(tenant.tenant_id) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "This estate already has a signed contract. Cancel or renew "
                "it rather than signing a second one — two live contracts "
                "would bill the same estate twice."
            ),
        )

    sub = STORE.create_subscription(
        tenant=tenant,
        term_years=payload.term_years,
        escalator_percent=payload.escalator_percent,
        annual_prepay=payload.annual_prepay,
        add_ons=payload.add_ons,
        purchase_order=payload.purchase_order,
        auto_renew=payload.auto_renew,
        signed_by=operator.full_name or operator.email,
    )
    write_audit(
        tenant,
        operator,
        "contract.signed",
        (f"{sub.term_years}-year term, prices rise {sub.yearly_rise_percent:g}% a year, "
         if sub.yearly_rise_percent else f"{sub.term_years}-year term, the same price each year, ")
        + f"{'yearly' if sub.annual_prepay else 'monthly'}.",
    )
    from pricing import CANCELLATION_RULE

    return {
        "message": "Contract signed. Invoices now issue themselves.",
        "contract": sub.public(),
        "schedule": term_schedule(tenant, sub),
        "cancellation": CANCELLATION_RULE,
    }


@router.get("")
def read(tenant: Tenant = Depends(require_tenant_any_state)):
    """The live contract, its schedule, and everything signed before it."""
    sub = STORE.active_subscription(tenant.tenant_id)
    return {
        "contract": sub.public() if sub else None,
        "schedule": term_schedule(tenant, sub) if sub else [],
        "history": [s.public() for s in STORE.subscriptions_for(tenant.tenant_id)],
        "collections": delinquency(tenant.tenant_id),
        # The yearly offer and the cancellation rule, stated where the
        # contract is signed, from pricing.py.
        "yearly": _yearly_offer(tenant),
        "note": (
            "Without a signed contract nothing bills automatically and "
            "invoices must be raised by hand."
            if sub is None
            else None
        ),
    }


def _yearly_offer(tenant: Tenant) -> Dict[str, Any]:
    from pricing import build_subscription, yearly_terms

    priced = build_subscription(tenant)
    return {**yearly_terms(),
            "monthly_usd": priced["monthly_total_usd"],
            "yearly_usd": priced["yearly_total_usd"],
            "twelve_months_usd": priced["annual_total_usd"]}


def term_schedule(tenant: Tenant, sub: Subscription) -> List[Dict[str, Any]]:
    """Year-by-year contract value at the rates this contract will bill."""
    from pricing import build_subscription, yearly_price

    from pricing import ADD_ONS, add_on_price, auto_add_ons, locations_billed

    priced = build_subscription(tenant)
    base = priced["monthly_total_usd"]
    units = priced["units_total"]
    places = locations_billed(tenant)
    keys = dict.fromkeys(list(sub.add_ons) + auto_add_ons(tenant))
    base += sum(add_on_price(k, units, places) for k in keys if k in ADD_ONS)

    rows = []
    for year in range(1, sub.term_years + 1):
        index = (year - 1) * (12 // sub.months_per_period)
        multiplier = sub.rate_multiplier(index)
        annual = round(base * multiplier * 12, 2)
        # Yearly: two months free, so the year is ten of its months.
        discount = (
            round(annual - yearly_price(base * multiplier), 2)
            if sub.annual_prepay
            else 0.0
        )
        rows.append(
            {
                "year": year,
                "monthly_usd": round(base * multiplier, 2),
                "annual_usd": annual,
                "prepay_discount_usd": discount,
                "payable_usd": round(annual - discount, 2),
            }
        )
    return rows


class AddOnChange(BaseModel):
    # Unknown fields are refused, not dropped.
    #
    # Pydantic ignores extras by default, which on a model that carries a
    # quantity or an amount is a silent, one-directional loss. Measured:
    # posting {"reference": "STRIPE-1", "amount": 500.0} to /paid — the
    # field a Stripe adapter would naturally use — left `amount_usd` unset,
    # which means "paid in full", so $3,997 of a $4,497 invoice was written
    # off and the invoice closed. Same shape on the cluster endpoint:
    # `enrolled_branches: 12` alongside `total_branch_locations: 40` billed
    # forty.
    #
    # On a money-bearing model a misspelt field has to be a 422.
    model_config = ConfigDict(extra="forbid")
    add_ons: List[str] = Field(
        ..., description="The full set to carry from now on, not a delta."
    )


@router.post("/add-ons")
def set_add_ons(
    payload: AddOnChange,
    tenant: Tenant = Depends(require_tenant_any_state),
    operator: User = Depends(require_role("owner")),
):
    """Attach or drop add-ons on the live contract.

    The pipeline has been able to say "this estate is not buying Loss
    Assurance, and that is $8,940 a year" since the day it shipped, with
    nothing anywhere that would let anybody buy it. Every sale had to go
    through a conversation, which for a company with one founder means
    most of them never happened.

    The full set rather than a delta, so two people clicking at once
    cannot produce a contract neither of them chose. Priced from the next
    invoice — never backdated, because charging for a month of something
    that was not switched on is exactly the kind of line that starts a
    dispute.
    """
    from pricing import ADD_ONS

    sub = STORE.active_subscription(tenant.tenant_id)
    if sub is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=(
                "There is no live contract to attach an add-on to. Sign one "
                "at POST /api/contracts first."
            ),
        )

    wanted = sorted({k.strip() for k in payload.add_ons if k.strip()})
    unknown = [k for k in wanted if k not in ADD_ONS]
    if unknown:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown add-on(s) {unknown}. Allowed: {list(ADD_ONS)}",
        )
    refuse_off_plan_add_ons(tenant, wanted)

    before = set(sub.add_ons)
    updated = STORE.set_subscription_add_ons(sub, wanted)
    added = sorted(set(wanted) - before)
    dropped = sorted(before - set(wanted))

    if added or dropped:
        write_audit(
            tenant,
            operator,
            "contract.add_ons",
            ", ".join(
                [f"+{ADD_ONS[k]['name']}" for k in added]
                + [f"-{ADD_ONS[k]['name']}" for k in dropped]
            ),
        )

    return {
        "message": (
            "Contract updated. The change appears on the next invoice."
            if added or dropped
            else "Nothing changed."
        ),
        "added": added,
        "dropped": dropped,
        "contract": updated.public(),
        "schedule": term_schedule(tenant, updated),
        "effective_from": iso(updated.period_start(updated.periods_billed)),
    }


@router.post("/renew")
def renew(
    payload: RenewRequest,
    tenant: Tenant = Depends(require_tenant_any_state),
    operator: User = Depends(require_role("owner")),
):
    """Start a fresh term from where the last one finished."""
    sub = STORE.active_subscription(tenant.tenant_id)
    if sub is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="There is no live contract to renew.",
        )
    reissued = settle_outstanding_rebills(tenant, sub)
    yearly = (None if payload.billing_interval is None
              else payload.billing_interval == "yearly")
    fresh = STORE.renew_subscription(sub, payload.term_years, annual_prepay=yearly)
    # A pause still running moves onto the new contract, so coming back
    # early brings its first bill forward too (retention.carry_pause).
    from retention import carry_pause

    carry_pause(sub, fresh)
    write_audit(
        tenant,
        operator,
        "contract.renewed",
        f"{payload.term_years}-year term at "
        f"x{fresh.carried_multiplier:g} of the rate card, billed {fresh.interval}.",
    )
    return {
        "message": f"Renewed for {payload.term_years} year(s)."
        + (f" {len(reissued)} voided period(s) re-issued first."
           if reissued else ""),
        "contract": fresh.public(),
        "reissued": reissued,
        "schedule": term_schedule(tenant, fresh),
    }


@router.post("/cancel")
def cancel(
    payload: CancelRequest,
    tenant: Tenant = Depends(require_tenant_any_state),
    operator: User = Depends(require_role("owner")),
):
    """End the contract. Invoices already issued stay owed."""
    sub = STORE.active_subscription(tenant.tenant_id)
    if sub is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="There is no live contract to cancel.",
        )
    from pricing import CANCELLATION_RULE
    from retention import end_pause, record_event

    # Cancelling while paused ends the pause first, so the service runs to
    # the end of what was paid for plus only the time actually spent
    # paused, not the whole pause that was booked.
    end_pause(tenant, "cancelled")
    reissued = settle_outstanding_rebills(tenant, sub)
    sub = STORE.get_subscription(sub.subscription_id) or sub
    STORE.cancel_subscription(sub, payload.reason or "cancelled by customer")
    record_event("cancel")
    write_audit(tenant, operator, "contract.cancelled", payload.reason or "")
    outstanding = round(
        sum(i.balance_usd for i in STORE.open_invoices(tenant.tenant_id)), 2
    )
    until = sub.service_until
    return {
        "message": (
            "Contract cancelled. Nothing more will be billed, and the service "
            f"carries on until {invoice_date(until)}, the end of what you "
            "have already paid for."),
        "contract": sub.public(),
        "reissued": reissued,
        "still_owed_usd": outstanding,
        # The rule: no refund for the rest of the paid month or year, and
        # the service runs to its end.
        "refund_usd": 0.0,
        "service_until": iso(until),
        "rule": CANCELLATION_RULE,
        "note": (
            "Cancelling stops future invoices. Invoices already issued "
            "remain payable."
        ),
    }


@router.post("/billing-interval")
def switch_interval(
    payload: IntervalRequest,
    tenant: Tenant = Depends(require_tenant_any_state),
    operator: User = Depends(require_role("owner")),
):
    """Switch between monthly and yearly billing, at renewal.

    The switch waits for what has been paid for to run out: the end of the
    paid month, or of the paid year. Then the next invoice is the new kind:
    one bill for twelve months at the price of ten, or a bill a month.
    Asking for the interval the contract already has cancels a pending
    switch.
    """
    from pricing import yearly_price

    sub = STORE.active_subscription(tenant.tenant_id)
    if sub is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="There is no live contract to switch.",
        )
    wanted = payload.billing_interval
    with STORE._lock:
        sub.next_interval = None if wanted == sub.interval else wanted
        STORE.save_subscription(sub)
    when = sub.paid_until if sub.periods_billed else sub.started_at
    monthly = monthly_recurring(tenant, sub, sub.periods_billed)
    write_audit(tenant, operator, "contract.interval",
                f"{sub.interval} to {wanted} from {iso(when)}"
                if sub.next_interval else f"stays {sub.interval}")
    if sub.next_interval is None:
        message = f"Billing stays {sub.interval}."
    else:
        message = (f"Billing switches to {wanted} on {invoice_date(when)}, when "
                   "what you have paid for runs out.")
    return {
        "message": message,
        "billing_interval": sub.interval,
        "switching_to": sub.next_interval,
        "switches_at": iso(when) if sub.next_interval else None,
        "next_invoice_usd": (yearly_price(monthly) if wanted == "yearly" else monthly),
        "contract": sub.public(),
    }


@router.post("/billing-run")
def billing_run(
    tenant: Tenant = Depends(require_tenant_any_state),
    operator: User = Depends(require_role("owner")),
):
    """Bill this estate's outstanding periods now.

    The scheduler does this unattended; this is the same code, on demand,
    for a catch-up or a month-end close. Running it twice issues nothing
    the second time.
    """
    sub = STORE.active_subscription(tenant.tenant_id)
    if sub is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="There is no signed contract for this estate to bill.",
        )
    issued = []
    sub = apply_interval_switch(tenant, sub) or sub
    extra = bill_mid_year_changes(tenant, sub)
    if extra is not None:
        issued.append(extra.public())
    for index in sub.due_periods():
        invoice = bill_period(tenant, sub, index)
        if invoice is not None:
            issued.append(invoice.public())
    if issued:
        write_audit(
            tenant,
            operator,
            "contract.billed",
            f"{len(issued)} invoice(s): "
            + ", ".join(i["number"] for i in issued),
        )
    return {
        "invoices_issued": len(issued),
        "invoices": issued,
        "next_billing_at": iso(sub.period_start(sub.periods_billed)),
    }


@router.post("/run", tags=["Contracts & Collections"])
def run_everything(_: None = Depends(require_platform_admin)):
    """Bill and chase the whole fleet. The external scheduler's entry point.

    The in-process loop does this hourly, and a deployment that turns the
    loop off — more than one replica, or an external scheduler — needs
    somewhere to drive it from. Without this, disabling the sweep for a
    perfectly good reason silently stopped the company invoicing, and the
    only sign would have been an empty ledger at the end of the month.

    Platform-operator credential, not a tenant's: this runs across every
    account.
    """
    billed = run_billing()
    chased = run_dunning()
    return {
        "billing": billed,
        "collections": {
            "notices_count": chased["notices_count"],
            "late_fees_issued": chased["late_fees_issued"],
            "failed_invoices": chased["failed_invoices"],
            "notices": chased["notices"],
        },
        "ran_at": iso(utc_now()),
    }


# How soon a term ending counts as needing attention. A month is enough
# notice to have the renewal conversation before it is a renegotiation.
RENEWAL_HORIZON_DAYS = 30

# A trial this old with nothing registered is not being evaluated. It is
# stuck, and it is the most recoverable account on the whole book: they
# wanted the product enough to sign up and have not seen it work yet.
TRIAL_STALLED_AFTER_DAYS = 2


def attention_rows(now: Optional[datetime] = None) -> List[Dict[str, Any]]:
    """Every account that needs a person, ranked by what it is worth.

    There was no fleet-wide view of anything. The scheduler iterated
    tenants to escalate alarms and the benchmarks module aggregated them
    into percentiles, but nothing anywhere told the person who owns the
    company which of their customers is about to leave, which owes them
    money, or which trial ends on Thursday. Every figure needed for that
    already existed, one tenant at a time, behind a credential that
    tenant holds.

    For a company with one founder that is the difference between a
    renewal conversation and a renegotiation.
    """
    now = now or utc_now()
    rows: List[Dict[str, Any]] = []

    for tenant in STORE.list_tenants():
        try:
            rows.extend(_rows_for(tenant, now))
        except Exception:  # noqa: BLE001 - one estate must not hide the rest
            # This is the screen somebody opens to find out what is wrong.
            # Guarding only the pricing call left every other line in the
            # loop able to take the whole book down with it, which is the
            # one moment it must not.
            logger.exception(
                "Could not build a worklist row for %s.", tenant.tenant_id
            )

    order = {"high": 0, "medium": 1, "low": 2}
    rows.sort(key=lambda r: (order[r["urgency"]], -r["at_stake_usd"]))
    return rows


def _rows_for(tenant: Tenant, now: datetime) -> List[Dict[str, Any]]:
    """Everything worth a person's time about one account."""
    from auth import grace_days_left, licence_state
    from pricing import build_subscription

    rows: List[Dict[str, Any]] = []
    priced = build_subscription(tenant)
    mrr = priced["monthly_total_usd"]
    state = licence_state(tenant, now)
    money = delinquency(tenant.tenant_id, now)
    sub = STORE.active_subscription(tenant.tenant_id)

    def row(kind: str, urgency: str, headline: str, at_stake: float,
            action: str) -> None:
        rows.append({
            "tenant_id": tenant.tenant_id,
            "company_name": tenant.company_name,
            "contact_name": tenant.contact_name,
            "contact_email": tenant.contact_email,
            "contact_phone": tenant.contact_phone,
            "plan": tenant.plan,
            "kind": kind,
            "urgency": urgency,
            "headline": headline,
            "at_stake_usd": round(at_stake, 2),
            "action": action,
        })

    if state == "suspended":
        row("suspended", "high",
            "License suspended.", mrr * 12,
            "Decide whether this account comes back.")
    elif state == "lapsed":
        row("lapsed", "high",
            "License lapsed and monitoring has stopped.", mrr * 12,
            "Call. They are unmonitored and not paying.")
    elif state == "grace":
        left = grace_days_left(tenant, now)
        row("grace", "high",
            f"License expired; {left} day{'' if left == 1 else 's'} of "
            "monitoring left.", mrr * 12,
            "Call today. After that the estate goes dark.")
    elif tenant.plan == "trial" and tenant.expires_at is not None:
        days = math.ceil((tenant.expires_at - now).total_seconds() / 86400)
        stalled = (
            priced["units_total"] == 0
            and (now - tenant.activated_at).days >= TRIAL_STALLED_AFTER_DAYS
        )
        if stalled:
            # Ranked above a priced trial on purpose. Its dollar figure is
            # zero because there is nothing registered to price, which
            # sorted it to the bottom of a list ordered by what is at
            # stake — so the one trial that is certainly not converting
            # sat below every account that was fine. Urgency sorts first,
            # and an empty trial with days on the clock is the most
            # recoverable thing on this page.
            row("trial_stalled", "high",
                f"Trial has {max(days, 0)} day"
                f"{'' if days == 1 else 's'} left and nothing registered. "
                "They signed up and never got started.",
                0.0,
                "Call and set up one unit with them. It takes four "
                "commands and it is the whole difference.")
        elif days <= RENEWAL_HORIZON_DAYS:
            row("trial_ending", "high" if days <= 3 else "medium",
                f"Trial ends in {max(days, 0)} day"
                f"{'' if days == 1 else 's'}"
                f" with {priced['units_total']} unit"
                f"{'' if priced['units_total'] == 1 else 's'} live.",
                mrr * 12,
                "Ask for the order before the estate goes quiet.")

    if money["overdue_usd"] > 0:
        row("overdue", "high" if money["delinquent"] else "medium",
            f"${money['overdue_usd']:,.2f} is {money['days_overdue']} "
            "days past due.", money["overdue_usd"],
            "Chase the invoice.")

    if sub is not None:
        days = sub.days_to_renewal(now)
        # A term that has *already* run out is the urgent one, and a
        # window of `0 <= days <= 30` dropped it silently — the row
        # appeared for a month and then vanished on the day it started
        # to matter. An auto-renewing contract keeps billing past its
        # term, so nothing else would have raised a hand either.
        if days < 0:
            row("renewal", "high",
                f"{sub.term_years}-year term ended {abs(days)} day"
                f"{'' if abs(days) == 1 else 's'} ago"
                + (" and is auto-renewing at the old rate."
                   if sub.auto_renew else " and is not auto-renewing."),
                mrr * 12 * sub.rate_multiplier(sub.periods_billed),
                "Re-sign it. Every month it runs on is a month at a rate "
                "nobody agreed to.")
        elif days <= RENEWAL_HORIZON_DAYS:
            row("renewal", "medium",
                f"{sub.term_years}-year term ends in {days} day"
                f"{'' if days == 1 else 's'}.",
                mrr * 12 * sub.rate_multiplier(sub.periods_billed),
                "Renew before it lapses into a renegotiation.")

    # An account with no contract at all. Not late -- never billed:
    # run_billing() iterates subscriptions, so a live estate with nothing
    # to bill against is served free and indefinitely. Every other branch
    # above would have said this account was fine, and the book counted
    # its rate card as revenue, so the first sign was a bank balance that
    # did not match the dashboard.
    #
    # Ranked high and above the upsell, because selling an add-on to
    # somebody who is not paying for the base product is the wrong call
    # to make first.
    if (
        sub is None
        and mrr > 0
        and tenant.plan != "trial"
        and state == "active"
    ):
        # Two ways to arrive here, and they are not the same
        # conversation. An account that has never been invoiced was
        # never sold to. One whose contract has ended is a customer
        # still being served after the paperwork ran out -- telling
        # them "nothing has ever been invoiced" would be false, and
        # false to the person who signed the original order.
        billed_before = bool(STORE.invoices_for(tenant.tenant_id))
        if billed_before:
            headline = (
                "Contract ended and monitoring is still running. "
                "Nothing is being invoiced for it."
            )
            action = (
                "Re-sign it or stop the service. Every day in between "
                "is a day given away."
            )
        else:
            headline = (
                "Being served with no contract. Nothing has ever been "
                "invoiced, and nothing ever will be."
            )
            action = (
                "Put them on a contract today. Until there is one there "
                "is nothing for the billing run to bill against."
            )
        row("unbilled", "high", headline, mrr * 12, action)

    # Expansion is for accounts that have already bought something.
    # Offering a trial four add-ons it has no base contract to attach
    # them to was noise on the worklist and, in the digest, a second row
    # for the same company underneath the one that actually mattered —
    # "their trial ends Thursday" followed by "sell them an upsell".
    # Sell them the product first.
    if mrr > 0 and tenant.plan != "trial":
        unsold = unsold_add_ons(tenant, sub, priced)
        if unsold:
            row("expansion", "low",
                f"{len(unsold)} add-on{'' if len(unsold) == 1 else 's'} "
                "not on this account.",
                sum(o["annual_usd"] for o in unsold),
                "Offer the one that fits what they store.")

    return rows


@router.get("/attention")
def attention(_: None = Depends(require_platform_admin)):
    """The whole book, ranked: who to call, why, and what it is worth.

    Platform operator, because it spans every account.
    """
    from pricing import build_subscription

    now = utc_now()
    rows = attention_rows(now)

    mrr = 0.0
    for tenant in STORE.list_tenants():
        try:
            if tenant.plan != "trial" and not tenant.suspended:
                mrr += build_subscription(tenant)["monthly_total_usd"]
        except Exception:  # noqa: BLE001 - a total must not fail on one estate
            logger.exception("Could not price %s for the book.", tenant.tenant_id)

    outstanding = round(sum(i.balance_usd for i in STORE.open_invoices()), 2)
    at_risk = round(
        sum(r["at_stake_usd"] for r in rows
            if r["kind"] in ("lapsed", "grace", "renewal", "trial_ending")),
        2,
    )
    expansion = round(
        sum(r["at_stake_usd"] for r in rows if r["kind"] == "expansion"), 2
    )
    unbilled = [r for r in rows if r["kind"] == "unbilled"]

    return {
        "generated_at": iso(now),
        "book": {
            "accounts": len(STORE.list_tenants()),
            # An account with no contract is not a paying account, however
            # much its rate card comes to. Counting it said "1 of 1
            # accounts paying" about a customer who had never been sent
            # an invoice.
            "paying": sum(
                1 for t in STORE.list_tenants()
                if t.plan != "trial"
                and not t.suspended
                and STORE.active_subscription(t.tenant_id) is not None
            ),
            "unbilled_accounts": len(unbilled),
            "unbilled_annual_usd": round(
                sum(r["at_stake_usd"] for r in unbilled), 2
            ),
            "mrr_usd": round(mrr, 2),
            "arr_usd": round(mrr * 12, 2),
            "cash_outstanding_usd": outstanding,
            "annual_revenue_at_risk_usd": at_risk,
            "identified_expansion_usd": expansion,
        },
        "needs_a_person": len(rows),
        "rows": rows,
        "note": (
            "Ranked by urgency then by what is at stake. Nothing here is a "
            "forecast: every figure is the rate card applied to units that "
            "are registered now, or cash on an invoice already issued."
        ),
    }


@router.get("/pipeline")
def pipeline(tenant: Tenant = Depends(require_tenant_any_state)):
    """Revenue this estate could produce that it currently does not.

    Built only from what the system actually knows: add-ons on the rate
    card the contract does not carry, the escalator step already signed
    for, the value of the term at renewal, and sites carrying no sensor.
    Nothing here is a guess about a customer's budget.
    """
    from pricing import build_subscription

    priced = build_subscription(tenant)
    sub = STORE.active_subscription(tenant.tenant_id)
    opportunities = list(unsold_add_ons(tenant, sub, priced))

    if sub is not None:
        index = sub.periods_billed
        now_mult = sub.rate_multiplier(max(0, index - 1))
        next_year_index = sub.contract_year(max(0, index - 1)) * (
            12 // sub.months_per_period
        )
        next_mult = sub.rate_multiplier(next_year_index)
        if next_mult > now_mult:
            base = priced["monthly_total_usd"]
            opportunities.append(
                {
                    "kind": "escalator",
                    "key": "escalator",
                    "name": f"Year {sub.contract_year(next_year_index)} escalator",
                    "monthly_usd": round(base * (next_mult - now_mult), 2),
                    "annual_usd": round(base * (next_mult - now_mult) * 12, 2),
                    "why": (
                        f"Already signed: {sub.yearly_rise_percent:g}% applies "
                        f"from {iso(sub.period_start(next_year_index))}."
                    ),
                }
            )

    empty_sites = [
        site
        for site in STORE.sites_for(tenant.tenant_id)
        if not STORE.sensors_at_site(site.site_id)
    ]
    for site in empty_sites:
        opportunities.append(
            {
                "kind": "coverage_gap",
                "key": site.site_id,
                "name": f"{site.name} has no sensor",
                "monthly_usd": None,
                "annual_usd": None,
                "why": (
                    "A site on the account with nothing monitoring it. Not "
                    "priced here because the unit count is unknown."
                ),
            }
        )

    quantified = [o for o in opportunities if o["annual_usd"]]
    return {
        "current_mrr_usd": priced["monthly_total_usd"],
        "current_arr_usd": round(priced["monthly_total_usd"] * 12, 2),
        "identified_annual_usd": round(
            sum(o["annual_usd"] for o in quantified), 2
        ),
        "opportunities": sorted(
            opportunities, key=lambda o: -(o["annual_usd"] or 0)
        ),
        "renewal": (
            {
                "ends_at": iso(sub.ends_at),
                "days_away": sub.days_to_renewal(),
                "auto_renew": sub.auto_renew,
                "at_risk_annual_usd": round(
                    priced["monthly_total_usd"]
                    * sub.rate_multiplier(sub.periods_billed)
                    * 12,
                    2,
                ),
            }
            if sub
            else None
        ),
        "collections": delinquency(tenant.tenant_id),
    }
