# HubSpot and n8n screenshots

[Back to the system overview](../../README.md)

These screenshots show the developer account and two saved n8n executions using fictional CRM data. The views are cropped to exclude account details.

## HubSpot lead routing

HubSpot checks the primary company’s relationship with the sales team before counting open deals. A customer with an active opportunity goes to the customer team. For a prospect with two open deals, the rep first identifies the relevant project.

![HubSpot checks partner, existing customer, multiple open deals, one open deal and standard follow-up in order, then assigns a task](hubspot-lead-routing.jpg)

[Review the routing rules and tested branches](../../03-lead-routing/)

## n8n event import and replay

The green connections and checkmarks show which steps ran. Both screenshots show the same part of the original December 15 workflow. The later Sheets recovery logic has separate [offline tests](../../07-event-automation/recovery.test.cjs).

### First run

One attendee was new. The upper path created the lead, collected the contact IDs and added attendance. The [receipt](../../07-event-automation/receipt.json) confirms six attendees across 12 input rows.

![The first run takes the true branch at Apply changes and runs Create lead and Add attendance](n8n-event-import.jpg)

### Same batch, second run

The planner found no changes to apply. The lower path finished at **Inspect preview or replay**. Both write steps stayed inactive.

![The replay takes the false branch at Apply changes and skips the two HubSpot writes](n8n-event-replay.jpg)

## HubSpot technical handoff

The [kickoff workflow](../../05-technical-handoff/) creates a task for the technical owner before setting the deal status to **Kickoff requested**. Northwind’s task specifies a January 15 target, a minimum of 99 matching invoice totals out of 100 and controller review of every exception. The result is still pending.

| Workflow actions | Task notes on the Northwind deal |
|---|---|
| ![HubSpot creates a kickoff task for the technical owner and then updates POC status](hubspot-technical-kickoff.jpg) | ![The task specifies the deadline, invoice match threshold, exception review and decision notes](hubspot-kickoff-brief.jpg) |

## HubSpot bookings and forecast

December bookings are separate from open opportunities. On the right, the darker bars show full pipeline and the lighter bars show weighted pipeline. The three months add up to **$278,000 full and $168,950 weighted** under the sample stage probabilities.

![HubSpot bookings and forecast dashboard with December 2026 bookings and the January, February and March 2027 pipeline](hubspot-forecast.jpg)

[Review the deal amounts, stage weights and downside case](../../06-reporting/)
