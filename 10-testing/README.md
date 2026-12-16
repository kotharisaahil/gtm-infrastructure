# Verification and recovery

From the repository root, run `python3 check.py` with Python 3.9+ and Node.js 20+. The runner uses only standard libraries. All tests execute offline against fixtures.

| Suite | Tests | What a pass means |
|---|---:|---|
| Migration | 8 | The source produces 20 accepted rows, 5 duplicates and 10 holds. Mapping conflicts, missing fields and changed relationships are detected. |
| Task deadlines and close history | 8 | The sample yields six late tasks on five deals. Close-date pushes, cancellations, incomplete exports and repeated rows have separate checks. |
| Forecast | 2 | Q1 values match the baseline. Moving the largest deal to April reduces weighted Q1 value to $72,950. |
| Event import and recovery | 21 | Input validation, matching, membership, lost sheet output, repeat runs and failed readback behave as expected. |
| Enrichment | 3 | A reviewed blank is eligible. Duplicates, stale reads and existing cities prevent updates. |
| Research | 5 | New evidence changes one decision. Repeated, pending and expired evidence follow distinct paths. |
| Workflow graphs and readable code | 5 | All four templates are connected and manual. The readable Code node excerpts match their exports. |
| Repository boundaries | 4 | Internal links resolve, fixture IDs agree, example email domains are reserved and no workflow ships with credential bindings. |
| **Total** | **56** | **22 Python and 34 Node.js tests** |

The runner also regenerates the migration in a temporary directory, compares the two saved outputs and reconciles each record. Node tests evaluate the checked-in Code nodes against supplied inputs. They never dispatch HTTP requests. The GitHub Actions configuration runs the same command on pushes and pull requests.

## What was tested where

- **HubSpot developer account.** The migration audit matched 141 field values and 29 relationship targets. Six leads followed the active routing branches. Five open deals received follow-ups. A technical kickoff and a separate failed pilot debrief each enrolled once. The same-day fix surfaced five distinct deals with six overdue tasks.
- **Connected services.** The original event test created one new lead, confirmed six memberships and replayed without writes. A later read-only check verified the results sheet. The city update changed one field on one QA company and skipped the next run. Clay transfer was manual.
- **Packaged examples.** CRM identifiers were remapped, research subjects replaced, credential bindings removed and code formatted. All four graph definitions passed SDK validation. The generic HTTP authentication warning means a restore needs an existing compatible header credential. No live credentials are provided. The packaged version has not been deployed to a second account.

The checks establish behavior for this fixture. They do not measure revenue impact, response times, owner distribution or production capacity. The six stage requirements were configured but manual transitions were not exercised. The QA debrief is separate from the pending Northwind pilot.

## Operating procedures

| Symptom | First check | Recovery and evidence of completion |
|---|---|---|
| A lead has no owner | Enrollment, primary company and delay | Check for a manual assignment before retrying. Confirm one owner and one relevant task. |
| A task appears missing | Association, open statuses and earlier enrollment | Inspect all linked tasks and schedule manually when appropriate. Avoid duplicate enrollments. |
| A handoff looks stuck | Technical task, status and notes | Check the action log before changing status. One test should generate one kickoff and one documented decision. |
| The event sheet is stale | Source identity, list membership and output differences | Follow [the replay procedure](../07-event-automation/). A clean preview has no pending writes. |
| A company write times out | Fresh read of the exact company ID | Compare the city and protected fields. Stop on a conflicting value or a duplicate domain. |
| Research appears stale | Review date, source URL and employer | Recheck the source manually. Repeated evidence should not change the account. |

For a suspect automation, pause the affected workflow and check in-flight records. Keep a private record of batch, scope, action counts, time and observed result. A pause cannot undo a completed change. Compare against the last verified snapshot before considering any rollback. Avoid storing access tokens or raw payloads in the run log.

## Inspect the code without importing n8n

[Event match planner](../07-event-automation/plan.cjs) · [Sheet reconciliation](../07-event-automation/reconcile.js) · [City decision](../08-enrichment/decide-city-update.js) · [Evidence classification](../09-buying-signals/assess-erp-evidence.js)

The three `.js` excerpts use n8n globals. Run them through the tests. If you change a decision rule, update the matching graph and the readable excerpt together.
