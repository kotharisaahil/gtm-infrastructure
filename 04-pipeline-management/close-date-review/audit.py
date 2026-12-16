#!/usr/bin/env python3
"""Summarize postponements in a close-date history CSV."""

import argparse
from collections import defaultdict
import csv
from datetime import date, datetime, timezone
from pathlib import Path
import re
import sys


def read_csv(path):
    with Path(path).open(encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source, strict=True)
        headers = [name.strip() for name in (reader.fieldnames or [])]
        if not headers or "" in headers or len(set(headers)) != len(headers):
            raise ValueError(f"{path}: expected unique, nonempty column headers")
        reader.fieldnames = headers
        rows = []
        for row in reader:
            rows.append((reader.line_num, row))
        return headers, rows


def history_columns(headers):
    required = {"Record ID", "Close Date", "Change Date"}
    if missing := required.difference(headers):
        raise ValueError(f"history is missing columns: {', '.join(sorted(missing))}")
    indices = set()
    for name in headers:
        if name.startswith(("Previous Value", "Change Date (")):
            match = re.fullmatch(r"(?:Previous Value|Change Date) \(([1-9][0-9]*)\)", name)
            if not match:
                raise ValueError(f"invalid history column: {name}")
            indices.add(int(match[1]))
    pairs = [("Close Date", "Change Date")]
    for index in sorted(indices):
        pair = (f"Previous Value ({index})", f"Change Date ({index})")
        if not all(name in headers for name in pair):
            raise ValueError(f"missing paired columns for history index {index}")
        pairs.append(pair)
    return pairs


def timestamp(value):
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def close_day(value):
    if not value:
        return None
    if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        raise ValueError(f"invalid close date {value!r}; expected YYYY-MM-DD")
    return date.fromisoformat(value)


def row_values(row):
    if None in row or None in row.values():
        raise ValueError("row has a different field count from the header")
    return {key: value.strip() for key, value in row.items()}


def open_ids(path):
    headers, rows = read_csv(path)
    if not {"Record ID", "Is Closed"}.issubset(headers):
        raise ValueError("current deals CSV requires Record ID and Is Closed")
    seen = set()
    result = set()
    for line, raw in rows:
        row = row_values(raw)
        record_id = row["Record ID"]
        closed = row["Is Closed"].lower()
        if not record_id or record_id in seen or closed not in {"true", "false"}:
            raise ValueError(f"{path}:{line}: expected unique Record ID and true/false Is Closed")
        seen.add(record_id)
        if closed == "false":
            result.add(record_id)
    return result


def load_events(path, allowed_ids):
    headers, rows = read_csv(path)
    columns = history_columns(headers)
    events_by_id = defaultdict(dict)
    errors = []
    invalid = set()
    for line, raw in rows:
        record_id = (raw.get("Record ID") or "").strip()
        try:
            row = row_values(raw)
            if not record_id:
                raise ValueError("missing Record ID")
            if allowed_ids is not None and record_id not in allowed_ids:
                continue
            events = events_by_id[record_id]
            for index, (value_col, time_col) in enumerate(columns):
                value, changed = row[value_col], row[time_col]
                if index and not value and not changed:
                    continue
                if not changed:
                    raise ValueError(f"missing {time_col}")
                when, day = timestamp(changed), close_day(value)
                if when in events and events[when] != day:
                    raise ValueError(f"conflicting values at {when.isoformat()}")
                events[when] = day
        except (ValueError, OverflowError) as error:
            invalid.add(record_id)
            errors.append(f"{path}:{line} ({record_id or 'missing ID'}): {error}")
    return {key: events for key, events in events_by_id.items() if key not in invalid}, errors


def summarize(events, min_pushes):
    old = None
    pushes = pull_ins = pushed_days = pulled_in_days = 0
    for _, new in sorted(events.items()):
        if old is not None and new is not None:
            difference = (new - old).days
            if difference > 0:
                pushes += 1
                pushed_days += difference
            elif difference < 0:
                pull_ins += 1
                pulled_in_days -= difference
        old = new
    return old or "", pushes, pull_ins, pushed_days, pulled_in_days, pushes >= min_pushes


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("history")
    scope = parser.add_mutually_exclusive_group(required=True)
    scope.add_argument("--current-deals", metavar="CSV")
    scope.add_argument("--all-deals", action="store_true")
    parser.add_argument("--min-pushes", type=int, default=2)
    args = parser.parse_args(argv)
    if args.min_pushes < 2:
        parser.error("--min-pushes must be at least 2")
    try:
        allowed = open_ids(args.current_deals) if args.current_deals else None
        events, errors = load_events(args.history, allowed)
    except (OSError, ValueError, csv.Error) as error:
        print(error, file=sys.stderr)
        return 2
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(["record_id", "latest_history_close_date", "pushes", "pull_ins",
                     "pushed_days", "pulled_in_days", "flagged"])
    for record_id, history in sorted(events.items()):
        writer.writerow([record_id, *summarize(history, args.min_pushes)])
    for error in errors:
        print(error, file=sys.stderr)
    return int(bool(errors))


if __name__ == "__main__":
    sys.exit(main())
