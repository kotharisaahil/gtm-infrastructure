# Hiring signals

A job posting for an ERP project gives a rep a reason to ask a question. On its own, it doesn’t show that the company wants outside help. This folder turns reviewed job postings from Clay into a short research note for each account, without creating leads or writing to HubSpot.

## The test

I ran a Clay search for S/4HANA and ERP migration roles at Ford, Lear and Whirlpool, limited to the last 90 days and four postings per company. It returned seven postings, shown in the [Clay screenshot](../docs/screenshots/clay-job-postings.png). A posting only affects an account’s note after it has been checked against the employer’s own listing. Two of the Whirlpool postings were still waiting for that check.

| Company | Postings | Decision | Question for the rep |
|---|---|---|---|
| Ford | 4: three new and one already on file | Research first | Ford’s roles involve configuring and testing specific SAP modules. Which team signs off on testing before a rollout? |
| Lear | None in this batch | Monitor | Is a new plant or a cutover date named anywhere? |
| Whirlpool | 3: one already on file and two waiting for review | Background | A past migration is listed as preferred experience. Is there a dated statement from Whirlpool about a new migration? |

Only Ford’s note changed. Running the same data again changed nothing.

The sample data in this folder uses stand-in names, placeholder domains and invented posting links for the same three cases: Oakline for Ford, Ridge for Lear and Westlake for Whirlpool. Real postings change and expire, so the stand-ins let the offline replay reproduce the same decisions over time. To run it from the repository root:

```sh
node 09-buying-signals/review.cjs
```

The replay starts with six known sources and seven postings, and fixes the date at December 16, 2026.

## Set it up

1. Run the Clay job search when needed, limited to 90 days and four results per account. Copy the selected postings over by hand. A new deployment claim needs a posting from the employer and a review before it’s accepted.
2. In n8n, create three data tables from [table-schema.json](table-schema.json). Add the [sample sources and postings](sample.json) to the Source register and Clay job inbox tables, leaving out `id` because n8n assigns row IDs. Start the Account review table empty, or with earlier decisions keyed by domain.
3. Import [account-review.n8n.json](account-review.n8n.json). Replace the table placeholders `SOURCE_REGISTER`, `JOB_INBOX` and `ACCOUNT_REVIEW` wherever they appear, and replace `DEMO_PORTAL`. Give the workflow read-only access to HubSpot. It writes new or changed notes to the n8n review table, and never writes to HubSpot or contacts anyone.
4. The account list, job board link pattern and approved employer domains in the sample are placeholders. Replace them together when researching other companies, and check the date handling again. The workflow uses the date it runs, so the sample postings will eventually be treated as out of date.

## How decisions are made

The decision step, also available as [assess-erp-evidence.js](assess-erp-evidence.js), removes duplicate posting IDs and links, flags postings whose company doesn’t match, refreshes evidence older than 30 days, and checks how old a rollout claim is. When a source gives only a month, it uses the first day of that month. Duplicate rows in the output stop the run, and unclear matches with HubSpot are held for review. Starting with an empty review table produces three initial decisions. Replaying against the six-source starting point changes one account.
