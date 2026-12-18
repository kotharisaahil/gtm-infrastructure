# Deal follow-up

## Follow-up tasks

An open deal can have a written next step and still have nothing on the calendar. A deal workflow picks up deals that have an owner and a next step but no upcoming activity and no open task linked to them. Each deal goes through it once. The owner gets one task, linked to the deal and due at 10 a.m. Eastern on the next business day. The task copies the next step as it was written at that moment.

[deal-checks.csv](deal-checks.csv) is the first snapshot, with five new follow-up tasks. [task-audit.csv](task-audit.csv) was taken the next day and also includes Northwind’s technical kickoff task. It has one row per task, so adding up deal amounts across its rows would count some deals more than once.

## Saved lists for managers

Five saved lists (segments in HubSpot) show open deals that need attention. The filters are in [segment-rules.json](segment-rules.json). They use placeholder stage IDs, so map them to the open stages in your own pipeline first.

| List | Deals it shows | What to do |
|---|---|---|
| No follow-up scheduled | No upcoming activity and no open task | Check whether the deal already went through the follow-up workflow before scheduling a new task |
| Overdue tasks | At least one open linked task is overdue (`hs_task_is_overdue`) | Review each late task on the deal |
| Buyer not contacted recently | Last contact more than 14 days ago, or 7 days during a POC or negotiation. The creation date is used if there has been no contact yet. | Confirm when the buyer was last reached |
| Close date to review | The close date has passed, or is missing from Qualified onward | Get a date the buyer supports |
| Missing details | No owner, no next step, or a field required for the current stage is empty | Ask the owner for the missing information |

**Why the overdue list uses HubSpot’s flag.** At 11:02 a.m. Eastern, six tasks due at 10 a.m. that morning were already late. A filter for tasks due before today returned no deals. HubSpot’s overdue flag returned five deals, one of which had two late tasks.

## Run the checks

From the repository root:

```sh
python3 04-pipeline-management/review_tasks.py 04-pipeline-management/task-audit.csv --as-of 2026-12-16T11:02:00-05:00
python3 04-pipeline-management/close-date-review/audit.py 04-pipeline-management/close-date-review/portal-history.csv --current-deals 04-pipeline-management/close-date-review/portal-deals.csv
```

The first command counts overdue tasks at a given time from a task export. It expects one row per task with the deal’s total task count repeated on each row, or a single row with a count of zero for a deal with no tasks. Incomplete counts or repeated task IDs are flagged for inspection. The script compares timestamps, while HubSpot itself uses its overdue flag.

The second command reads each deal’s close-date history and flags deals whose close date was pushed later two or more times. Setting a date for the first time, or setting it again after it was cleared, doesn’t count as a push. In the sample, the four deals with dates had no pushes, and the deal in Discovery had no date history.

## Known limitation

Any open task linked to a deal, even an unrelated one, stops the follow-up workflow from creating a task. Check for tasks without due dates and clear old tasks when a deal closes. A deal that has been through the workflow doesn’t go through it again after its task is completed.
