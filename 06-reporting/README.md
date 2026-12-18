# Pipeline review

This is an example of a weekly pipeline review, written from the sample data as of December 16, 2026. Amounts are in US dollars.

## Where the quarter stands

| Deal expected to close in Q1 2027 | Close date | Amount | Likelihood of closing | Weighted amount |
|---|---|---:|---:|---:|
| Cedar Vale · Freight audit | Jan 29 | $120,000 | 80% | $96,000 |
| Northwind · Invoice reconciliation | Feb 26 | $75,000 | 60% | $45,000 |
| Linden Mill · Order interface | Mar 12 | $48,000 | 40% | $19,200 |
| Halcyon · Supplier master | Mar 31 | $35,000 | 25% | $8,750 |
| **Total** | | **$278,000** | | **$168,950** |

Cedar Vale’s freight audit makes up 57% of the weighted total, and Cedar Vale and Northwind together make up 83.5%. If the freight audit moved to April and nothing else changed, the weighted figure for the quarter would drop to $72,950. The first question for the review is whether Cedar Vale’s CIO has confirmed pricing and the January 29 date. The likelihood percentages are starting assumptions and haven’t been checked against past results.

Cedar Vale’s warehouse migration is the fifth open deal. It’s still in Discovery with no amount or close date, so it adds nothing to these figures. A $90,000 deal was won in December 2026 and counts toward bookings, and a $22,000 deal was lost. The CRM doesn’t hold revenue recognition data, so bookings are the closest measure available.

## Actions for this week

| Owner | Action | What to bring to the next review |
|---|---|---|
| Cedar Vale rep | Confirm pricing and the approval steps with the CIO | A next step and date the buyer has confirmed, or a revised forecast |
| Northwind engineer | Check readiness for the January 15 invoice test | Data access, test data and an agreed review with the controller |
| Northwind rep | Find out whether Jamie, the new event attendee, is involved in the project | A confirmed role on the deal, or a separate follow-up |
| Cedar Vale rep | Scope the warehouse migration | The buyer’s scope, before entering an amount or date |
| Sales operations | Go through the six late tasks on five deals | Completed work, a real next step or a documented blocker |

## Build the four reports in HubSpot

Use the Enterprise Sales pipeline, all owners and all dates. Limit dashboard access to its owner and admins. Add up deal amounts at the deal level before combining deals with tasks or contacts, so that a deal with two tasks isn’t counted twice.

1. **Bookings.** Total amount of won deals by close month.
2. **Open pipeline.** Full and weighted amounts by close month, for open deals with both an amount and a close date. Show the two as separate series.
3. **Deals by stage.** Number of open deals and total amount by stage. Include deals in Discovery without an amount in the count.
4. **Missing details.** Each open deal missing an amount or close date, listed once. Limit both conditions to open stages.

To reproduce the Q1 2027 figures, run `python3 06-reporting/forecast.py` from the repository root. The script reads the saved HubSpot records in [observed.json](../02-data-migration/observed.json) and ends the quarter on March 31. The HubSpot dashboard updates as records change, so save a dated copy at each review if you want to measure how dates and amounts move over time.
