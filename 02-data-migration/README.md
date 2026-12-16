# Migration and reconciliation

The order matters. Resolve companies first, then their contacts, then deals and stakeholder roles. If a company is held, dependent rows wait. The input is intentionally messy.

| Object | Source | Ready | Duplicate | Hold |
|---|---:|---:|---:|---:|
| Company | 9 | 5 | 2 | 2 |
| Contact | 13 | 8 | 2 | 3 |
| Deal | 13 | 7 | 1 | 5 |
| Total | 35 | 20 | 5 | 10 |

## Three decisions worth inspecting

- **D4 and D8** share project key ERP-104. After resolving company and contact aliases they match, including roles. Counting both would add $75,000 to the sample pipeline.
- **D1 and D5** share a buyer. Different project keys and scopes preserve two opportunities. Only the freight audit has a price and close date.
- **A8, C13 and D13** show how an unresolved company blocks downstream records. Resolve the employer first.

[Source](source.json) → [row decisions](decisions.csv) → [accepted records](ready.json) → [sanitized readback](observed.json)

## Reproduce from this directory

```sh
python3 clean.py
python3 reconcile.py
python3 -B -m unittest
```

The first command regenerates the manifest and decision log. The second compares 141 submitted properties and 29 relationship targets with the saved example. It returns a nonzero exit code on a difference. The role labels in the example reflect the original association receipts. A missing crosswalk entry requires a live lookup before any creation.

The cleaner accepts the fictional `.test` domain pattern and uses an explicit map to reserved `example.com` addresses because the sandbox rejected the test inboxes. It rejects conflicting records with the same key. The owner fallback assumes one test rep. These are deliberate fixture constraints.

## Rebuild manually

Resolve the destination property names and owner IDs. Load companies first and keep a private mapping from each source key to its returned ID. Map contacts by verified individual email, then deals by external project key. Preserve primary and labeled links. Fetch the results, limit them to submitted properties and replace the example snapshot locally. Investigate any difference before retrying. The scripts perform no live writes.
