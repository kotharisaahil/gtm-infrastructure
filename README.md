# GTM infrastructure for enterprise sales

This project models the sales operations of a company that sells ERP migration and integration services to large enterprises. I set it up in a HubSpot developer account with sample accounts and deals, and connected it to n8n, Google Sheets and Clay. It covers how accounts and deals are recorded, how new leads reach the right rep, how open deals are kept moving, how sales brings an engineer into a technical evaluation, and how a manager reviews the pipeline.

I started from the sales process and worked out what each person needs to know at each point and where that information should live. I then tested each part with sample data that included duplicates, mismatched records and late tasks. The problems this turned up are described where they occurred. The last section covers what I would add to run this for a larger team.

## The sales process

Enterprise ERP projects take a long time to sell. Several people on the buyer’s side are usually involved, such as the IT leader who owns the system, a finance or operations leader who controls the budget, and the people who will test the work. Many projects come through implementation partners, the consulting firms that run ERP rollouts. Before agreeing to a price, buyers often want a short technical test on their own data, called a proof of concept (POC). A large company can also have several separate projects under discussion with the same vendor.

I split the process into two parts: the work that happens before a deal exists, and the stages a deal goes through once it does.

**Before a deal exists.** A rep often has a reason to contact someone before there is anything to sell, for example because the person attended an event or their company is hiring for an ERP rollout. At this point the team needs to know who the person is, which company they work for, and which rep should follow up. That information is stored on the contact and company records.

**Once there is a deal.** A deal is created when a buyer agrees to discuss a specific problem. It then moves through seven stages. Each stage has qualification criteria, which are the fields HubSpot asks for before a deal can enter it.

| Stage                  | Description                                | Qualification criteria                                     | Likelihood of closing |
|------------------------|--------------------------------------------|------------------------------------------------------------|-----------------------|
| Discovery              | The buyer has a problem to discuss         | None beyond the basic deal details                         | 10%                   |
| Qualified              | The problem and a next step are agreed     | Description of the problem and the next step               | 25%                   |
| Solution validation    | The system and the scope of work are known | ERP in scope and type of project                           | 40%                   |
| POC                    | The buyer has agreed to a technical test   | Success criteria, target date and the engineer responsible | 60%                   |
| Commercial negotiation | Pricing is being discussed                 | Amount and expected close date                             | 80%                   |
| Closed won             | The contract is signed                     | Amount and close date                                      | 100%                  |
| Closed lost            | The buyer decided not to go ahead          | Reason for the loss                                        | 0%                    |

The likelihood of closing is the share of a deal’s value that counts toward the weighted forecast. A \$100,000 deal in the POC stage, for example, adds \$60,000. The percentages are starting assumptions until there is a record of won and lost deals to set them from. The amount and close date only become required at Commercial negotiation, so a rep can open and work a deal early without guessing at numbers the buyer hasn’t discussed yet.

## How the records are set up

Three choices about how records are structured affect everything else in the system.

**Each buying decision gets its own deal.** If a company has two projects that could be approved or cancelled separately, they are two deals. Cedar Vale Logistics, one of the sample accounts, has a freight audit in negotiation and a warehouse migration still in discovery. Combining them would mix a priced project with an unpriced one in the forecast.

**The company’s ERP and the project’s ERP are separate fields.** Northwind Foods runs SAP at its headquarters, while one of its subsidiaries is evaluating an integration with NetSuite. The company record keeps SAP as the installed system. The deal records NetSuite as the system in scope and Integration as the type of work. This keeps the account’s history intact and tells engineering what the project involves.

<img src="docs/screenshots/hubspot-scope.jpg" width="480" alt="Northwind deal properties: ERP in scope NetSuite, opportunity source Partner, POC status Kickoff requested, success criteria, target date 01/15/2027, project type Integration." />

*Fields on Northwind’s deal: the system in scope, the source, and the details of the technical test.*

**People and partners are linked to deals with a role.** A contact can be linked to a deal as a champion, the economic buyer or a technical evaluator, and the same person can have a different role on another deal. A partner firm is linked as the implementation partner, while the buyer remains the primary company. Each deal also records how it started (inbound, outbound, partner, event or expansion), so a partner keeps the credit for a project it introduced.

Northwind is the account most of the examples below follow. Its NetSuite project came in through a partner, is worth \$75,000 and is in the POC stage. The rep and the engineer each have a task on the deal.

![Northwind Foods company record with SAP installed, linked to a \$75,000 NetSuite integration deal that has a sales task and a technical task.](docs/northwind-account.png)

## How the tools work together

![Google Sheets and reviewed Clay data pass through n8n into HubSpot, where sales and engineering share accounts, deals and tasks.](docs/architecture.png)

HubSpot holds the records and runs the workflows that assign work to people. The other tools bring information in.

- **Google Sheets** is where the event team tracks attendance, with one row per person: name, email, company, job title, and whether they attended or only registered.
- **Clay** is used for company research, such as a company’s location or its recent job postings related to ERP projects.
- **n8n** connects these sources to HubSpot. It checks each incoming record against what HubSpot already has and saves only the changes.

## Walking through the system

The system has five parts, and each one supports a stretch of the sales process.

### 1. Bringing in new leads

After an event, n8n reads the attendance sheet and checks every row before anything is saved. It cleans up the email address, looks for the person in HubSpot, and confirms that the email domain belongs to the company they listed. Rows it can’t confirm are set aside for the event team to check, and the result for every row is written back to the sheet.

The sample sheet from an ERP forum had 12 rows. Two were repeat scans of people already on the list. Three were set aside: one listed a company with an unfamiliar email domain, one used an email address from a different company than the one listed, and one email address was invalid. One person had registered but didn’t attend. Five of the remaining six attendees were already in HubSpot. n8n created a contact for the sixth, Jamie Brooks of Northwind Foods, and added all six to the event’s attendee list in HubSpot.

The same list can easily be uploaded twice, so I ran the file a second time. The second run found nothing new and made no changes in HubSpot. Testing also showed a gap in the first version: a second run stopped as soon as everyone was in HubSpot, without checking whether the results had reached the sheet. The workflow now compares the sheet with the source and corrects any rows that differ.

<img src="docs/screenshots/n8n-event-import.jpg" width="680" alt="n8n run taking the apply branch to create one lead and add attendance." />

*First run: the highlighted path goes through Create lead and Add attendance.*

<img src="docs/screenshots/n8n-event-replay.jpg" width="680" alt="n8n replay taking the preview branch and skipping both HubSpot writes." />

*Second run with the same file: the path ends at Inspect preview or replay, and both HubSpot steps are skipped.*

Research leads work differently. Job postings are public, so I tested this part on real companies. A Clay search for SAP and ERP migration roles at Ford, Lear and Whirlpool, limited to the last 90 days and four postings per company, returned seven roles. A rep reviews each posting before it is used. The reviewed postings go to a research list in n8n, where each account gets a short note on what they suggest and a question worth asking. Ford’s postings, for example, ask consultants to configure and test specific SAP modules, which suggests asking who signs off on testing before a rollout. Postings don’t create leads, because a company hiring for an ERP project hasn’t shown whether it wants outside help.

<img src="docs/screenshots/clay-job-postings.png" width="600" alt="Clay table listing seven SAP and ERP job postings: four at Ford Motor Company and three at Whirlpool Corporation, with titles and locations." />

*The job postings Clay returned for the research test.*

Clay can also fill gaps in company records. A field is only filled if it’s empty, so nothing a rep entered gets overwritten, and a result is held if the company match is uncertain, as happened when Ford’s lookup returned its careers website.

### 2. Assigning leads to the right rep

When a lead is created, whether a rep added it or the event import did, a HubSpot workflow finds the company and decides who should follow up. If the lead isn’t already linked to a company, the workflow compares the email domain with a reviewed domain stored on each company record. That field is left empty for partners and shared email domains, so their contacts aren’t matched to the wrong account.

The workflow then assigns the lead to the account owner and creates one task for them. The task depends on the account’s situation, which is checked in this order: partner, existing customer, several open deals, one open deal, or any other account with an owner. For a partner, the rep first finds out which customer the partner is working with. For a company with several open deals, the rep finds out which project the person is involved in. If no owner can be found, the lead goes to a rep for manual review.

Northwind had one open deal, so the account owner got a task to find out whether Jamie works on that project. The workflow doesn’t add Jamie to the deal, because attending an event doesn’t make someone part of the purchase. The deal still credits the partner who introduced it.

![HubSpot workflow branching in order: partner inquiry, existing customer, multiple open deals, one open deal, standard account follow-up. Each branch creates one task.](docs/screenshots/hubspot-lead-routing.jpg)

*The routing workflow checks the account’s situation in order and creates one task on the path that matches.*

### 3. Keeping deals moving

A deal can stall when the agreed next step is written down but never scheduled. A workflow looks for open deals that have an owner and a next step but no upcoming meeting, call or open task, and creates a follow-up task due the next business day. Cedar Vale’s warehouse migration, for example, needs a scoping call before the rep can estimate a price, so the rep has a task to book it.

<img src="docs/screenshots/hubspot-next-step.jpg" width="480" alt="Cedar Vale warehouse migration deal with the next step: schedule a scoping call." />

*The next step recorded on Cedar Vale’s warehouse migration.*

Managers have saved lists of open deals that need attention, such as deals with overdue tasks, deals where nobody has spoken to the buyer recently, and deals with a missing or past close date. The overdue list first looked for tasks due before today. Checked at 11:02 a.m., it was empty, even though six tasks due at 10 a.m. that morning were already late. Switching to HubSpot’s own overdue flag found all six, across five deals.

### 4. Bringing in engineering

When a buyer agrees to a POC, the rep records what a successful result looks like, the target date and the engineer responsible. A workflow then creates a task for the engineer with those details and the data the test needs, and marks the kickoff as requested. The task is created before the status changes, so the status only shows a kickoff once the engineer has been told about it.

Northwind’s controller wants at least 99 of 100 invoice totals to match by January 15, 2027, and will review every mismatch. Those terms are in the engineer’s task. The result is still pending.

<img src="docs/screenshots/hubspot-kickoff-brief.jpg" width="480" alt="Task notes with target date January 15, 2027, a 99 of 100 invoice match requirement and controller review of exceptions." />

*The notes on the engineer’s kickoff task for Northwind.*

When the test is finished, the engineer records the result as passed, failed or inconclusive, with notes on what was measured and a recommended next step. A second workflow then gives the rep a task to go over the result with the buyer. It waits for the notes, because a result without an explanation gives the rep little to discuss. I checked this on a separate test deal where nine of ten invoices matched and the buyer required all ten. Marking the test as failed kept the deal in review, and the rep’s task appeared once the engineer added the reason and a plan to retest. Moving the deal to the next stage stays with the rep.

### 5. Reviewing the pipeline

There are four reports: bookings by month, open pipeline by expected close month, open deals by stage, and open deals missing an amount or close date. The pipeline report shows two numbers for each month. One is the full value of the deals. The other is the weighted value, which applies each stage’s likelihood of closing.

In the sample data, \$90,000 was booked in December 2026. Four open deals with an amount and a close date are expected to close in the first quarter of 2027. Together they come to \$278,000, or \$168,950 weighted. Cedar Vale’s freight audit accounts for \$96,000 of the weighted amount, so it would be the first deal to discuss in a review. If it moved to April, the weighted figure for the quarter would drop to \$72,950.

![HubSpot dashboard showing \$90,000 booked in December 2026 and full and weighted pipeline for January to March 2027.](docs/screenshots/hubspot-forecast.jpg)

*Bookings on the left. Open pipeline by close month on the right, with full value in the darker bars and weighted value in the lighter bars.*

Testing found two ways the same deal could be counted twice. When I brought older records into HubSpot, two rows described the same Northwind project with small differences in formatting, and importing both would have added another \$75,000. Separately, Northwind has both a sales task and an engineering task, so a report that combines deals with their tasks lists it twice. The reports add up deal amounts before combining them with tasks.

## Scaling

The sandbox had one user in every role, a handful of accounts, and imports that I reviewed by hand. Running this for a real sales team would need several additions. Which ones come first would depend on where the team loses the most time, which I would find by going through a few recent deals with the reps and engineers who worked on them.

**Partner-sourced deals.** Partners are recognized when leads are assigned and credited on the deal, but nothing else supports the relationship. I would add a way for partners to register deals, record which partner contacts are involved in each deal, and report pipeline and wins by partner.

**More reps and territories.** Every lead currently goes to the account owner, and leads without one fall back to a rotation that I could only test with a single user. I would add territory rules by region, segment or named account list, take each rep’s workload into account, and set a time limit for the first response. If a task isn’t completed in time, it would move to a manager or another rep. A weekly count of reassigned leads would show where the matching rules need work.

**Ongoing account research.** Clay searches are run by hand and the results are copied over after review. A fuller version would check a list of target accounts every week using job postings, company filings and news, and compare each new item with what was already known. Only new information would reach the review queue. Approved items would create a task for the account owner in HubSpot with the source attached.

**Repeat technical tests.** Each POC workflow runs once per deal, so a retest on the same deal needs someone to restart it. I would allow repeat tests, add templates for common types of test, and show each engineer’s open tests and due dates so managers can see workload before agreeing to new ones.

**Forecast accuracy.** The likelihood percentages are assumptions, and the reports only show the pipeline as it is today. I would save a copy of the forecast every week and compare it with what actually closed. After a few quarters, those results would set the percentages by stage and type of project, and show which deals tend to slip.

**Event imports without manual approval.** Each import is previewed and approved by hand, and the workflow handles one approved list at a time. A larger version would pick up a new list as soon as the event team shares it, keep each event’s approvals and results separately, handle lists of any size, and post a message to the team when a row needs review or a run fails.

**Monitoring and safeguards.** Each workflow would keep a log of what it changed and alert someone when a run fails. Changes would be tested in a sandbox before going to the live account, including checks that deals can’t skip a stage’s required fields when moved by hand.

With these in place, a rep would start each day with a short list of tasks, each with the reason it exists and what is needed to act on it: a new attendee at an account they own, a change at a target company with the source attached, a technical test due that week, or a deal whose close date needs confirming. Managers would review the same records the reps work from and could see how much of the forecast a buyer has confirmed.

## Repository

Each folder has the steps to recreate that part in a HubSpot sandbox, along with the n8n workflow templates, sample data and automated tests that check the logic against the sample data.

- [CRM setup](01-crm-architecture)
- [Importing existing records](02-data-migration)
- [Lead routing](03-lead-routing)
- [Deal follow-up](04-pipeline-management)
- [Technical handoff](05-technical-handoff)
- [Pipeline review](06-reporting)
- [Event import](07-event-automation)
- [Company enrichment](08-enrichment)
- [Hiring signals](09-buying-signals)
- [Testing](10-testing)
