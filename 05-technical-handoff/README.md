# Proof of concept and technical handoff

Northwind’s $75,000 opportunity has two owners by role. Sales coordinates the controller review. The technical lead tests whether the NetSuite integration matches **at least 99 of 100 invoice totals by January 15, 2027**. Every exception goes to the controller. The kickoff was requested. The result remains open.

## Configure two deal workflows

Limit both to the Enterprise Sales POC stage, with automatic re-enrollment off. Use internal tasks associated with the deal and due the next business day at 10 a.m. Eastern. Keep the completion deadline separate.

```mermaid
flowchart TD
  A{"Blank status, both owners, criteria and valid target?"} -->|Yes| B["Create technical checklist"]
  A -->|Missing input| C["Owner review"]
  B --> D["Set Kickoff requested"]
  D --> E["Technical owner records result"]
  E --> F{"Decision and notes present?"}
  F -->|Missing notes| C
  F -->|Yes| G["Deal owner receives debrief"]
  G --> H["Sales decides how to proceed"]
```

1. **Technical kickoff** requires a blank status, both owners, criteria and a target today or later. Create a task for the technical owner with the agreed test, data requirements, deadline and exception handling. Set Kickoff requested only after creating the task. Keep existing sales work.
2. **Sales debrief** requires Passed, Failed or Inconclusive, decision notes and a deal owner. Include the measured result and proposed next action. Never change stage or forecast automatically.

## Review queues

| Segment | Condition |
|---|---|
| Ready for kickoff | All kickoff conditions met |
| Needs attention | Blocked, missing either owner, criteria or target, or decided without notes |
| Due soon | Unresolved and due today or in the next seven days |
| Overdue | Unresolved and due before today |
| Sales debrief | Decision, notes and commercial owner present |

Unresolved covers blank status, Kickoff requested, In progress and Blocked. These queues can overlap. Check date boundaries in the destination time zone before deployment.

## Separate failure test

A deliberately incorrect invoice read $99.90 against $99.00. Nine of ten matched against a ten-of-ten requirement. A Failed decision without notes stayed in review. Adding the discrepancy and a mapping retest plan created one sales task. Editing the notes again created no duplicate. The test deal was removed afterward.

One sandbox user held both roles. If a task exists but its status update fails, inspect the action log and repair the status without creating a second task. A retest on the same deal requires human review because enrollment is one-time.
