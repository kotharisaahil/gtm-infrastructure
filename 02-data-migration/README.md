# Importing existing records

Before any automation is turned on, the existing companies, contacts and deals need to come into HubSpot cleanly. The sample source in [source.json](source.json) is messy on purpose: the same company appears under different names, some people are listed twice, and one deal is entered twice.

## Order of import

Companies come first, then contacts, then deals and the roles linking people to deals. Each step depends on the one before it. If a company can’t be matched with confidence, its contacts and deals are held until someone resolves it.

| Record | Source rows | Imported | Duplicates | Held for review |
|---|---:|---:|---:|---:|
| Company | 9 | 5 | 2 | 2 |
| Contact | 13 | 8 | 2 | 3 |
| Deal | 13 | 7 | 1 | 5 |
| **Total** | **35** | **20** | **5** | **10** |

## Rows worth looking at

- **D4 and D8** describe the same Northwind project, with project key ERP-104. The amounts are formatted differently and the buyer is named differently. Once the company and contact names are matched, the two rows are identical, including the roles of the people involved. Importing both would have added $75,000 to the pipeline.
- **D1 and D5** belong to the same buyer, Cedar Vale, but have different project keys and scopes, so both are kept. They are the freight audit and the warehouse migration. Only the freight audit has an amount and close date.
- **A8, C13 and D13** show what happens when a company can’t be matched: its contact and deal are held as well. Resolving the employer comes first.

The files follow the process in order: [source.json](source.json) holds the original rows, [decisions.csv](decisions.csv) records the decision for each row, [ready.json](ready.json) holds the accepted records, and [observed.json](observed.json) holds what HubSpot saved, with IDs replaced.

## Run it

From this folder:

```sh
python3 clean.py
python3 reconcile.py
python3 -B -m unittest
```

`clean.py` rebuilds the accepted records and the decision log from the source. `reconcile.py` compares the 141 field values and 29 relationships that were sent to HubSpot with what HubSpot saved, and exits with an error if anything differs. The role labels are checked against the original import receipts. If a source record has no known HubSpot ID, look it up in HubSpot before creating anything.

A few rules are specific to the sample. The cleaner accepts the placeholder `.test` email domains and maps them to reserved `example.com` addresses, because the sandbox rejected the test addresses. It rejects records that share a key but contain conflicting details. Records without an owner are assigned to the single test rep.

## Doing it in another account

Look up the field names and owner IDs in your account. Load companies first and keep a private list matching each source key to the ID HubSpot returns. Then match contacts by email and deals by project key, keeping the primary company and the role labels. Afterwards, export the records, limit the export to the fields you sent, and compare it with what you intended to import. Investigate any difference before trying again. The scripts in this folder don’t write to HubSpot.
