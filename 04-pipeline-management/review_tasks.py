"""Read a normalized deal-check snapshot and surface work due before a specific instant."""

from collections import defaultdict
import argparse
import csv
from datetime import datetime, timezone
import sys


OPEN = {"NOT_STARTED", "IN_PROGRESS", "WAITING", "DEFERRED"}


def instant(text):
    dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        raise ValueError("A timestamp needs a UTC offset or Z")
    return dt.astimezone(timezone.utc)


def review(rows, now):
    by_deal = defaultdict(list)
    for row in rows:
        by_deal[row["Deal ID"]].append(row)
    for deal_id, group in by_deal.items():
        row = group[0]
        flags = {r["Closed"].lower() for r in group}
        if flags == {"true"}:
            continue
        if flags != {"false"}:
            raise ValueError("Unknown or conflicting Closed value for " + deal_id)
        counts = {int(r["Tasks after"]) for r in group}
        ids = [r["Task ID"] for r in group if r["Task ID"]]
        if (counts != {len(ids)} or len(set(ids)) != len(ids)
                or len(group) != max(1, len(ids))):
            yield [deal_id, row["Name"], "", "", "Inspect all linked tasks"]
            continue
        open_work = False
        for task in group:
            if task["Task status"] not in OPEN:
                continue
            open_work = True
            due = task["Task due (UTC)"]
            if not due:
                reason = "Task needs a due date"
            elif instant(due) < now:
                reason = "Overdue task"
            else:
                continue
            yield [deal_id, row["Name"], task["Task ID"], due, reason]
        upcoming = any(r["Next activity after (UTC)"] and
                       instant(r["Next activity after (UTC)"]) >= now for r in group)
        if not open_work and not upcoming:
            yield [deal_id, row["Name"], "", "", "No upcoming action"]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", help="Updated CSV in the deal-checks.csv layout")
    parser.add_argument("--as-of", type=instant, default=datetime.now(timezone.utc))
    args = parser.parse_args()
    with open(args.snapshot, encoding="utf-8-sig", newline="") as source:
        result = list(review(csv.DictReader(source), args.as_of))
    out = csv.writer(sys.stdout)
    out.writerow(["Deal ID", "Name", "Task ID", "Task due (UTC)", "Reason"])
    out.writerows(result)
