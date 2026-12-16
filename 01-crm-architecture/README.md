# CRM architecture

A company represents an organization. A contact represents a person. A deal represents one buying decision. A task records who owes the next action. Northwind runs SAP at the parent company and is evaluating NetSuite at a subsidiary. Updating the company to NetSuite would erase that distinction.

## Recreate the sandbox

1. Create an **Enterprise Sales** deal pipeline. Leave the default pipeline and any existing records alone. Set the seven stages below, including HubSpot’s closed-won and closed-lost classifications.
2. Add the ten properties below. Copy the dropdown keys from [the fixture configuration](../02-data-migration/portal.json). Resolve the actual stage, pipeline and active user IDs in your own account.
3. Create paired labels between deals and contacts for Champion ↔ Champions, Economic buyer ↔ Approves budget for, and Technical evaluator ↔ Evaluates. On deal–company links, add Implementation partner ↔ Implementation partner for. Keep the buyer primary.
4. Add conditional stage requirements for the six stages after Discovery. Test with throwaway deals before relying on them. The sandbox had rules configured and previewed. Manual stage transitions were not tested.
5. Reconcile the [migration](../02-data-migration/) before enabling [routing](../03-lead-routing/), [deal follow-up](../04-pipeline-management/) and the [two pilot workflows](../05-technical-handoff/). Exclude historical records from lead enrollment. Check active owners, time zone and subscription access first.

| Stage | Weight | Evidence to proceed | Required fields on entry |
|---|---:|---|---|
| Discovery | 10% | Buyer has a problem to discuss | No additional fields |
| Qualified | 25% | Agreed problem and next action | Description and next step |
| Solution validation | 40% | System and scope identified | ERP in scope and project type |
| POC | 60% | Test agreed | Criteria, target date and technical owner |
| Commercial negotiation | 80% | Pricing under discussion | Amount and close date |
| Closed won | 100% | Signed terms | Amount and close date |
| Closed lost | 0% | Decision to stop | Loss reason |

## Property dictionary

| Object | Internal name | Type and purpose |
|---|---|---|
| Company | `primary_erp` | Dropdown for the installed ERP |
| Company | `verified_routing_domain` | Unique text. One reviewed lowercase email domain per buyer. Blank for partners and shared domains. |
| Deal | `erp_in_scope` | Dropdown for this project's system |
| Deal | `erp_project_type` | Dropdown for migration, integration, harmonization, testing, code remediation or other |
| Deal | `erp_opportunity_source` | Dropdown for inbound, outbound, partner, event, expansion or other |
| Deal | `erp_poc_success_criteria` | Text with a measurable outcome |
| Deal | `erp_poc_target_date` | Date of the decision |
| Deal | `erp_technical_owner` | HubSpot user responsible for the test |
| Deal | `erp_poc_status` | Dropdown with `kickoff_requested`, `in_progress`, `blocked`, `passed`, `failed` and `inconclusive` |
| Deal | `erp_poc_decision_notes` | Multiline text for result, reason and recommendation |

Use the native deal owner for commercial accountability. An event membership can coexist with a partner-sourced deal. Neither an attendee nor a research match automatically changes the deal source.

**Data boundary.** All identifiers in the repository are synthetic. Keep replacement values and credential bindings outside version control. Never import these fixtures into a customer portal.
