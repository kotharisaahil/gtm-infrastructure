# Pipeline management

An open deal with a next step can still have no scheduled work. The deal workflow enrolls once when the deal has an owner, a written next step, no next activity and no linked open task. The owner gets one deal-linked to-do at 10 a.m. Eastern on the next business day. Task text captures the next step at enrollment.

The [initial snapshot](deal-checks.csv) has five newly scheduled follow-ups. The [next-day snapshot](task-audit.csv) also includes Northwind’s technical kickoff. Never sum deal amounts over task rows.

## Five active segments

[Filter definitions](segment-rules.json) use synthetic stage IDs. Map those IDs to the five open stages in your own pipeline before configuring the filters.

| Queue | Check | Response |
|---|---|---|
| No scheduled follow-up | No next activity and no open task | Check prior enrollment before scheduling a replacement |
| Overdue deal tasks | An open linked task has `hs_task_is_overdue` set | Review each late task on the deal |
| Stale buyer contact | Last contact over 14 days ago, or 7 days in POC and negotiation. Use creation date when blank. | Confirm the last buyer interaction |
| Close dates to review | Past date, or missing date from Qualified onward | Get a supported date |
| Missing deal details | Owner, next step and stage-specific data checks | Collect evidence from the owner |

**Why the overdue flag matters.** At 11:02 a.m. Eastern, six tasks due at 10 a.m. were late. The original “before today” condition returned zero deals. The updated segment returned five distinct deals. One had two late tasks.

```sh
python3 review_tasks.py task-audit.csv --as-of 2026-12-16T11:02:00-05:00
python3 close-date-review/audit.py close-date-review/portal-history.csv --current-deals close-date-review/portal-deals.csv
```

Use one row per task with the total count repeated, or a zero-count row for a deal with no tasks. Incomplete counts or duplicate IDs trigger inspection. The offline check compares timestamps. HubSpot uses its own overdue flag.

The separate history check flags two or more pushes to a later close date. Initial date assignments and resets after a blank do not count. Four dated deals showed no pushes in the sample. The unpriced Discovery deal had no date history.

**Failure mode.** Any unrelated open task linked to a deal can suppress automatic follow-up. Check undated work and clear obsolete tasks when a deal closes. Completed tasks do not trigger an automatic second enrollment.
