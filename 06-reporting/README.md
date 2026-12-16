# Weekly pipeline review

**December 16, 2026 · Fictional CRM snapshot · USD**

The first question for sales is whether Cedar Vale’s CIO has confirmed pricing. Its freight audit supplies **57% of weighted Q1 pipeline**. Ask for the buyer’s decision date before treating January 29 as reliable.

| Q1 opportunity | Close | Face value | Weight | Weighted |
|---|---|---:|---:|---:|
| Cedar Vale · Freight audit | Jan 29 | $120,000 | 80% | $96,000 |
| Northwind · Invoice reconciliation | Feb 26 | $75,000 | 60% | $45,000 |
| Linden Mill · Order interface | Mar 12 | $48,000 | 40% | $19,200 |
| Halcyon · Supplier master | Mar 31 | $35,000 | 25% | $8,750 |
| **Total** | | **$278,000** | | **$168,950** |

If Cedar Vale slips to April, weighted Q1 value falls to **$72,950** with everything else unchanged. Northwind and Cedar Vale together account for 83.5% of the weighted total. The weights are starting assumptions, with no historical calibration.

## Decisions for this week

| Owner | Action | Evidence for the next review |
|---|---|---|
| Cedar Vale seller | Confirm pricing and the approval sequence with the CIO | Buyer-confirmed next step and date, or a revised forecast assumption |
| Northwind technical lead | Check readiness for the January 15 invoice test | Access, test data and an agreed controller review |
| Northwind seller | Review Jamie’s role before linking the event attendee | Confirmed stakeholder relationship or a separate follow-up |
| Cedar Vale seller | Scope the separate warehouse migration | Buyer scope before entering an amount or date |
| Sales operations | Triage six late tasks across five deals | Completed work, a genuine next action or a documented blocker |

The warehouse migration remains in Discovery. It counts as the fifth open deal and contributes no estimated dollars. The $90,000 won in December 2026 belongs in bookings. The $22,000 loss contributes nothing. There is no revenue-recognition data in this CRM.

## Recreate the four HubSpot reports

Use the Enterprise Sales pipeline, all owners and all dates. Restrict dashboard access to the owner and admins. Calculate at the deal level, before any one-to-many join to tasks or contacts.

1. **Bookings** — sum won amounts by close month.
2. **Open pipeline** — show full and weighted amounts by close month for open deals with both amount and date. Use separate series.
3. **Stage mix** — count distinct open deals and sum amounts by stage. Include unpriced Discovery deals in the count.
4. **Exceptions** — show each open deal missing an amount or close date once. Restrict both OR conditions to open stages.

Run `python3 06-reporting/forecast.py` from the repository root to reproduce the Q1 2027 view. The script uses the sanitized [readback](../02-data-migration/observed.json) and excludes April 1. The dashboard rolls forward when live records change. Save a dated baseline at each review before measuring slippage or accuracy.
