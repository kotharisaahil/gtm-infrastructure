# Technical handoff

When a buyer agrees to a proof of concept (POC), two people are responsible for the deal: the rep, who manages the relationship with the buyer, and the engineer, who runs the test. For Northwind’s $75,000 NetSuite integration, the engineer is testing whether **at least 99 of 100 invoice totals match by January 15, 2027**, and the controller will review every mismatch. The kickoff has been requested and the result is still pending.

## Two workflows

Both workflows run on deals in the POC stage of the Enterprise Sales pipeline, and each deal goes through them once. Their tasks are linked to the deal and due at 10 a.m. Eastern on the next business day. The POC deadline itself is kept in a separate field.

```mermaid
flowchart TD
  A{"Status blank, both owners set, criteria and a future target date?"} -->|Yes| B["Create the engineer's kickoff task"]
  A -->|Something missing| C["Owner reviews the deal"]
  B --> D["Set status to Kickoff requested"]
  D --> E["Engineer records the result"]
  E --> F{"Result and notes recorded?"}
  F -->|Notes missing| C
  F -->|Yes| G["Rep gets a debrief task"]
  G --> H["Rep decides the next step with the buyer"]
```

1. **Kickoff.** Starts when the POC status is blank and the deal has a deal owner, a technical owner, success criteria and a target date that hasn’t passed. It creates a task for the technical owner describing the test, the data needed, the deadline and how mismatches are handled. Only after the task exists does it set the status to Kickoff requested. Existing sales tasks are left as they are.
2. **Debrief.** Starts when the status is Passed, Failed or Inconclusive, the decision notes are filled in and the deal has an owner. It gives the deal owner a task with the measured result and the proposed next step. It never changes the deal stage or the forecast.

## Saved lists

| List | Deals it shows |
|---|---|
| Ready for kickoff | Everything the kickoff workflow needs is in place |
| Needs attention | Blocked, missing an owner, criteria or target date, or a result recorded without notes |
| Due soon | Unresolved and due today or within the next seven days |
| Overdue | Unresolved and past the target date |
| Sales debrief | A result, notes and a deal owner are all recorded |

Unresolved means the status is blank, Kickoff requested, In progress or Blocked. A deal can appear in more than one list. Check how dates are handled in your account’s time zone before relying on the Due soon and Overdue lists.

## Failure test

On a separate test deal, one invoice total was changed from $99.00 to $99.90, so nine of ten totals matched where the buyer required all ten. Marking the test Failed without notes kept the deal in Needs attention. Adding the discrepancy and a plan to retest the mapping created one task for the rep. Editing the notes again didn’t create a second task. The test deal was deleted afterward.

## Limits

One sandbox user held both roles. If the kickoff task is created but the status update fails, check the workflow’s action log and correct the status by hand without creating a second task. Because each deal goes through the workflows once, a retest on the same deal needs someone to restart it.
