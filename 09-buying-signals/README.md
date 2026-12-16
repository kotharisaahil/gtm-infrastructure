# ERP research signals

A hiring signal earns a research question. It does not establish a buying process. This example uses fictional employers and reserved domains to reproduce the decisions from an on-demand Clay search.

```sh
node 09-buying-signals/review.cjs
```

The replay starts with six sources and seven job rows. Three reviewed roles add evidence, two postings already have sources and two remain pending. Only Oakline’s research record changes. Replaying the same data after the update changes nothing.

| Account | Decision | Reason to investigate |
|---|---|---|
| Oakline | Research first | Dated deployment work. Identify who owns the next testing milestone. |
| Ridge | Monitor | Operations work without a new rollout date. |
| Westlake | Background | A past deployment and requested experience. New jobs await review. |

## From Clay to the review queue

1. Run the company job search on demand. Limit the window to 90 days and cap results at four per account. Transfer selected job metadata manually. Require an employer source and reviewed evidence before accepting a new deployment claim.
2. In n8n create three tables from [table-schema.json](table-schema.json). Add the [sample sources and jobs](sample.json) to Source register and Clay job inbox. Omit `id` during import because n8n supplies row IDs. Start Account review empty, or use prior decisions keyed by domain.
3. Import [account-review.n8n.json](account-review.n8n.json). Replace the table placeholders `SOURCE_REGISTER`, `JOB_INBOX` and `ACCOUNT_REVIEW` wherever used. Replace `DEMO_PORTAL`. Bind only HubSpot read access. The workflow writes new or changed rows to the n8n review table. It never writes to HubSpot or contacts prospects.
4. The packaged account list, board URL pattern and approved employer domains are intentionally fictional. Replace them together for a different research universe and revalidate date handling. The local harness fixes the clock at December 16, 2026. The n8n workflow uses its run date, so old fixtures will expire.

The decision node de-duplicates posting IDs and canonical URLs, flags conflicting identities, refreshes evidence after 30 days and screens deployment claims for age. When only a month is available it uses the first of the month. Duplicate output rows stop the run. Ambiguous CRM matches go on hold. When operating on a new empty table expect three initial decisions. Only the replay with an existing six-source baseline produces one changed account.
