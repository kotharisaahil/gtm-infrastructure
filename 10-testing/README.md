# Testing

Every test in this repository runs offline against the sample data, without HubSpot, n8n or any credentials. To run them all, use Python 3.9 or later and Node.js 20 or later, and from the repository root run:

```sh
python3 check.py
```

| Area | Tests | What a pass shows |
|---|---:|---|
| Importing existing records | 8 | The source produces 20 imported rows, 5 duplicates and 10 held rows. Conflicting matches, missing fields and changed relationships are caught. |
| Overdue tasks and close dates | 8 | The sample has six late tasks on five deals. Pushed close dates, cleared dates, incomplete exports and repeated rows are each handled correctly. |
| Pipeline review | 2 | The Q1 figures match the saved baseline, and moving the largest deal to April lowers the weighted figure to $72,950. |
| Event import | 21 | Input checks, matching, list updates, missing sheet results, repeat runs and a failed final read all behave as expected. |
| Company enrichment | 3 | A reviewed empty field can be filled. Duplicate domains, out-of-date reads and existing values block the update. |
| Hiring signals | 5 | New evidence changes one account’s note. Repeated, unreviewed and expired evidence are each handled separately. |
| Workflow files | 5 | All four n8n workflows are connected and run manually, and the readable code files match the code inside the workflows. |
| Repository checks | 4 | Links between documents work, IDs agree across files, sample email domains are reserved test domains, and no workflow includes credentials. |
| **Total** | **56** | **22 Python tests and 34 Node.js tests** |

`check.py` also rebuilds the imported records in a temporary folder, compares them with the saved versions, and reconciles each record. The Node.js tests run the code from the n8n workflows against sample inputs without making any network requests. GitHub Actions runs the same command on every push.

## What was tested where

- **HubSpot developer account.** The import check matched 141 field values and 29 relationships. Six leads went through the routing paths. Five open deals received follow-up tasks. The technical kickoff and a separate failed-test debrief each ran once. The overdue list, after the fix, showed five deals with six overdue tasks.
- **n8n, Google Sheets and Clay.** The event import created one new lead, recorded six attendees and made no changes on a second run. A later read-only check confirmed the results sheet. The city update changed one field on one test company and skipped it on the next run. Clay results were copied over by hand.
- **The files in this repository.** IDs were replaced, research companies were given stand-in names, credentials were removed and the code was formatted. All four workflow files passed n8n’s validation. Restoring a workflow requires an existing HubSpot credential that sends the access token in a header. The packaged files haven’t been deployed to a second account.

These tests confirm how the system behaves on the sample data. They don’t measure revenue impact, response times, how evenly leads are shared across reps, or performance at larger volumes. The required fields for each stage were set up, but moving deals between stages by hand wasn’t tested. The failed-test debrief is separate from Northwind’s POC, which is still pending.

## When something breaks

| Symptom | Check first | How to fix and confirm |
|---|---|---|
| A lead has no owner | Whether it entered the workflow, its primary company, and the one-minute wait | Check for a manual assignment before trying again. There should be one owner and one relevant task. |
| A follow-up task seems to be missing | Links to the deal, open tasks, and whether the deal already went through the workflow | Look at all tasks linked to the deal and create one by hand if needed. Avoid running the workflow twice. |
| A technical handoff looks stuck | The engineer’s task, the POC status and the notes | Check the workflow’s action log before changing the status. One test should produce one kickoff and one documented result. |
| The event sheet is out of date | The source rows, the event list and the differences in the results | Follow the [event import recovery steps](../07-event-automation/). A clean preview shows no pending changes. |
| A company update times out | A fresh read of that company | Compare the city and the protected fields. Stop if a value conflicts or a domain is duplicated. |
| Research looks out of date | The review date, the source link and the employer | Check the source again by hand. Repeating the same evidence shouldn’t change the account’s note. |

If an automation seems to be misbehaving, pause the workflow and check any records it was in the middle of changing. Keep a private note of the batch, what it covered, how many changes it made, when, and what you saw. Pausing doesn’t undo changes that already happened, so compare against the last checked snapshot before rolling anything back. Don’t store access tokens or raw responses in the note.

## Reading the code without n8n

The decision logic inside the workflows is also saved as readable files: [event matching](../07-event-automation/plan.cjs), [sheet comparison](../07-event-automation/reconcile.js), [city update](../08-enrichment/decide-city-update.js) and [research decisions](../09-buying-signals/assess-erp-evidence.js). The three `.js` files use n8n’s built-in variables, so run them through the tests. If you change a decision rule, update both the workflow and the readable file.
