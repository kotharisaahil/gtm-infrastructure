# GTM infrastructure for enterprise sales

**Who follows up when an event attendee works at an account with a $75,000 pilot already underway?**

Jamie Brooks checked in at an ERP forum. Northwind Foods was already evaluating a NetSuite integration. HubSpot matched Jamie to Northwind and gave the account owner one task. The rep decides whether Jamie belongs on the existing deal. The technical owner kept a separate deadline for the pilot.

I built this in a HubSpot developer account with Google Sheets, n8n and Clay. All CRM records and deal values are fictional. The repository includes four n8n templates with credentials removed, offline tests and instructions for recreating the HubSpot configuration.

[Trace the event import](07-event-automation/) · [Review the pilot](05-technical-handoff/) · [Run the weekly pipeline review](06-reporting/)

## What happened in the sandbox

| Question | Result | Evidence |
|---|---|---|
| Can we trust the migration? | 20 records accepted from 35 rows. Removing one duplicate prevented a $75,000 overstatement. | [Row decisions](02-data-migration/decisions.csv) |
| What happens on a repeat upload? | 12 rows yielded 6 attendees, 2 duplicates, 3 exceptions and 1 registration. The second import made zero writes. | [Sanitized receipt](07-event-automation/receipt.json) |
| Is sales following up? | Five deals had tasks, yet six tasks were late. The old date filter missed all six on the day they were due. | [Task snapshot](04-pipeline-management/task-audit.csv) |
| Where is the forecast exposed? | A single opportunity accounts for $96,000 of $168,950 in weighted Q1 pipeline. | [Forecast and downside case](06-reporting/) |

Task creation measures assignment. Buyer response, conversion lift and hours saved were outside this test.

## Run locally

Python 3.9+ and Node.js 20+ are sufficient. No package install, CRM account, network call or paid enrichment is needed.

```sh
python3 check.py
```

The command rebuilds the import in a temporary directory, compares it with saved records, runs 56 tests and prints the forecast and research decisions. A migration row marked `Skip` means it already matches. [Test coverage and limits](10-testing/)

## How the pieces fit

```mermaid
flowchart TD
  A["Event scans in Sheets"] --> B{"n8n checks identity and attendance"}
  B -->|Unclear| C["Hold for review"]
  B -->|Verified| D["HubSpot contact and event membership"]
  D --> E["Account owner reviews open deals"]
  D --> F["Verify and reconcile Sheets"]
  E -->|Relevant to pilot| G["Sales and technical owners agree on the test"]
  G --> H{"Result and notes recorded?"}
  H -->|No| I["Keep pilot under review"]
  H -->|Yes| J["Sales decides the next step"]
```

The arrow from sales review to the pilot represents a human decision. The event did not create Northwind’s opportunity. Enrichment and research run independently, so an unverified signal cannot trigger outreach.

| Responsibility | Implementation |
|---|---|
| Keep accounts, people and deals distinct | [01 · CRM architecture](01-crm-architecture/) and [02 · migration](02-data-migration/) |
| Assign responsibility and catch missed work | [03 · routing](03-lead-routing/) and [04 · pipeline management](04-pipeline-management/) |
| Connect technical evaluation to forecasting | [05 · technical handoff](05-technical-handoff/) and [06 · reporting](06-reporting/) |
| Connect external inputs | [07 · event intake](07-event-automation/), [08 · enrichment](08-enrichment/) and [09 · research signals](09-buying-signals/) |
| Verify behavior and recover failures | [10 · tests and operating procedures](10-testing/) |

## Deployment boundary

The HubSpot configuration is documented for manual setup. Each n8n template is inactive and requires a separate sandbox, replacement IDs and credentials. The Clay examples use fictional companies and domains in place of the public research subjects. One test user filled both sales and technical roles. Cross-rep transfers, large datasets and concurrent writes still need separate validation.
