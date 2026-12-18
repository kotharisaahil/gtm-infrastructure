# Lead routing

A single HubSpot contact workflow decides who follows up on a new lead. Earlier versions handled owner assignment and company matching in separate workflows. They were turned off when the rules were combined, because running both generations at once would create duplicate tasks.

## Which leads it picks up

New contacts with the Lead lifecycle stage, an email address and no owner. Each contact goes through the workflow once.

## How it decides

1. **Find the company.** If the contact is already linked to a company, that link is kept. Otherwise the email domain is compared with `verified_routing_domain`, a unique company field that holds one reviewed domain per buyer. Only an exact match is linked, and it becomes the primary company. The field is left blank for partners and shared domains, so their contacts aren’t matched to the wrong account.
2. **Wait one minute and check the owner again.** If someone assigned the lead during the lookup, the workflow stops.
3. **Assign the owner.** If the primary company has an owner, the lead gets the same owner. If not, the lead goes to the next rep in rotation, without overwriting an owner that is already set, and a task asks for the account to be reviewed.
4. **Create one task.** The task depends on the first situation in this table that applies.

| Order | The company is | The rep’s task | Tested with |
|---:|---|---|---|
| 1 | A partner | Find out which customer the partner is working with | Ellis at Blue Oak, a partner involved in two projects |
| 2 | An existing customer | Coordinate with the customer’s account team | Casey at Halcyon, which has an open opportunity |
| 3 | A company with more than one open deal | Find out which project the person is involved in | Taylor at Cedar Vale |
| 4 | A company with one open deal | Check whether the person is involved before linking them to the deal | Robin and Jamie at Northwind, Avery at Linden Mill |
| 5 | Any other account with an owner | Review the inquiry | Set up but not tested live |

Each task is due at 10 a.m. Eastern on the next business day. The rep decides whether to link the person to a deal. The workflow doesn’t send emails or create deals.

## What was tested

Six contacts went through the first four paths. The sample accounts and their four reviewed domains are in [demo.json](../07-event-automation/demo.json). The shared `example.com` domain is never used to match an account. The rotation for accounts without an owner was simulated. Because the sandbox had one user, fair distribution across reps and reassigning a lead from one rep to another weren’t tested.

## If a lead goes to the wrong place

Check, in order: whether the contact entered the workflow, which company is primary, whether the owner changed during the one-minute wait, and which path the contact took. Look for an existing task before changing anything on the contact. To roll back a change, pause the current version of the workflow before switching to an earlier one.
