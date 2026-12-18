# CRM setup

This folder describes how the HubSpot account is structured: the records it uses, the sales pipeline, the custom fields, and the roles that link people and partners to deals. The [main README](../README.md) explains the reasoning behind these choices.

## Records

- A **company** is an organization, such as a buyer, a partner or an existing customer.
- A **contact** is a person who works at one of those companies.
- A **deal** is one buying decision. A company with two projects that could be approved separately has two deals.
- A **task** records who owes the next action and by when.

Northwind Foods shows why the company and the deal each have their own ERP field. Its headquarters runs SAP, and one of its subsidiaries is evaluating NetSuite. If the company record were changed to NetSuite, the account would lose the fact that SAP is its main system.

## Pipeline

The deals live in a pipeline called **Enterprise Sales**, separate from HubSpot’s default pipeline. A deal can only enter a stage once the listed fields are filled in.

| Stage | Likelihood of closing | What has to be true | Fields required to enter |
|---|---:|---|---|
| Discovery | 10% | The buyer has a problem to discuss | None beyond the basic deal details |
| Qualified | 25% | The problem and a next step are agreed | Description and next step |
| Solution validation | 40% | The system and the scope of work are known | ERP in scope and project type |
| POC | 60% | The buyer has agreed to a technical test | Success criteria, target date and technical owner |
| Commercial negotiation | 80% | Pricing is being discussed | Amount and close date |
| Closed won | 100% | The contract is signed | Amount and close date |
| Closed lost | 0% | The buyer decided not to go ahead | Reason for the loss |

Closed won and Closed lost use HubSpot’s built-in won and lost settings, so they count correctly in standard reports.

## Custom fields

| Record | Internal name | What it holds |
|---|---|---|
| Company | `primary_erp` | The ERP the company runs (dropdown) |
| Company | `verified_routing_domain` | One reviewed email domain used to match new leads to this company. It must be unique, in lowercase, and left blank for partners and shared domains. |
| Deal | `erp_in_scope` | The ERP this project involves (dropdown) |
| Deal | `erp_project_type` | Migration, integration, harmonization, testing, code remediation or other |
| Deal | `erp_opportunity_source` | How the deal started: inbound, outbound, partner, event, expansion or other |
| Deal | `erp_poc_success_criteria` | What a successful technical test has to show, in measurable terms |
| Deal | `erp_poc_target_date` | When the buyer will decide on the test result |
| Deal | `erp_technical_owner` | The engineer responsible for the test |
| Deal | `erp_poc_status` | `kickoff_requested`, `in_progress`, `blocked`, `passed`, `failed` or `inconclusive` |
| Deal | `erp_poc_decision_notes` | The measured result, the reasoning and the recommended next step |

HubSpot’s standard deal owner field holds the rep accountable for the sale. The technical owner is a separate field, so a deal can have both.

## Deal roles

Roles are set up as paired association labels, so each link reads correctly from both sides.

| Link | Label from the deal | Label from the other side |
|---|---|---|
| Deal to contact | Champion | Champions |
| Deal to contact | Economic buyer | Approves budget for |
| Deal to contact | Technical evaluator | Evaluates |
| Deal to company | Implementation partner | Implementation partner for |

The buyer stays the primary company on the deal, and the partner is linked with its own label. Attending an event or appearing in research doesn’t add someone to a deal or change how the deal started. Those decisions stay with the rep.

## Set it up in a sandbox

1. Create the Enterprise Sales pipeline with the seven stages above. Leave the default pipeline and any existing records as they are.
2. Add the ten custom fields. Copy the dropdown values from [portal.json](../02-data-migration/portal.json), and look up the stage, pipeline and user IDs in your own account.
3. Create the deal roles above.
4. Add the required fields for the six stages after Discovery, and test them with throwaway deals. In the sandbox these rules were set up and previewed, but moving deals between stages by hand wasn’t tested.
5. [Import existing records](../02-data-migration/) before turning on [lead routing](../03-lead-routing/), [deal follow-up](../04-pipeline-management/) and the [technical handoff](../05-technical-handoff/). Keep imported records out of lead routing, and check that owners are active, the account’s time zone is correct and your HubSpot plan includes workflows.

The records in this repository are sample data with placeholder IDs. Keep your own IDs and credentials out of version control, and don’t import the sample data into a live account.
