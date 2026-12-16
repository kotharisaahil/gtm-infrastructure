"""Reconcile the deal snapshot. Currency is USD and amounts are whole dollars."""
from collections import defaultdict
from datetime import date
from decimal import Decimal
from pathlib import Path
import json

DATA = Path(__file__).resolve().parents[1] / "02-data-migration"
WEIGHTS = {"Discovery": 10, "Qualified": 25, "Solution validation": 40,
           "POC": 60, "Commercial negotiation": 80}


def forecast(deals, stages, start=date(2027, 1, 1), end=date(2027, 4, 1)):
    """Include closes on start, exclude end. Track undated deals outside the total."""
    labels = {value: name for name, value in stages.items()}
    won = defaultdict(Decimal)
    priced, gaps = [], []
    open_count = 0
    for deal in deals:
        stage = labels[deal["dealstage"]]
        if stage == "Closed lost":
            continue
        if stage == "Closed won":
            won[deal["closedate"][:7]] += Decimal(deal["amount"])
            continue
        open_count += 1
        if deal.get("amount") in (None, "") or not deal.get("closedate"):
            gaps.append(deal["dealname"])
            continue
        close = date.fromisoformat(deal["closedate"][:10])
        if start <= close < end:
            amount = Decimal(deal["amount"])
            weighted = amount * WEIGHTS[stage] / 100
            priced.append((close, deal["dealname"], amount, weighted))
    return open_count, dict(won), sorted(priced), gaps


def snapshot():
    config = json.loads((DATA / "portal.json").read_text())
    records = json.loads((DATA / "observed.json").read_text())
    deals = [r["properties"] for r in records if r["object"] == "deals"]
    return deals, config["stages"]


if __name__ == "__main__":
    count, won, deals, missing = forecast(*snapshot())
    print(f"Q1 2027  |  {count} open deals  |  {len(deals)} priced and dated")
    for close, name, amount, weighted in deals:
        print(f"{close}  {name.removeprefix('[TEST] '):<44}  {amount:>9,}  {weighted:>9,}")
    print(f"Full value ${sum(d[2] for d in deals):,}  |  Weighted ${sum(d[3] for d in deals):,}")
    for name in missing:
        print(f"Missing amount or date  |  {name}")
    for month, total in sorted(won.items()):
        print(f"Bookings  |  {month}  |  ${total:,}")
