# Event import

After an event, an n8n workflow reads the attendance list from Google Sheets and compares each row with HubSpot. It adds new attendees as leads, records everyone who attended on a HubSpot list for the event, and writes the result for each row back to the sheet. [Lead routing](../03-lead-routing/) then decides who follows up.

## The sample event

The attendance sheet from an ERP forum had 12 rows, saved in [attendees.csv](attendees.csv).

| Rows | What happened |
|---:|---|
| 5 | Already in HubSpot, so they were only added to the event list |
| 1 | A new attendee with a verified company, created as a lead and added to the list |
| 2 | Repeat scans of people already on the sheet, skipped |
| 3 | Set aside for review: an unrecognized company domain, an email that didn’t match the listed company, and an invalid email address |
| 1 | Registered but didn’t attend, skipped |

The new attendee was Jamie Brooks. Northwind already had an open deal, so the account owner got one task to check whether Jamie is involved in it. Linking Jamie to the deal stays a sales decision.

Running the same file a second time found all six attendees already recorded and made no changes. A later version also checks the sheet on a second run, in case HubSpot was updated but writing the results to the sheet failed.

## Files

- [event-import.n8n.json](event-import.n8n.json) is the 23-step workflow used for the twelve-row import. [receipt.json](receipt.json) records what it did, with IDs replaced.
- [check-attendance.n8n.json](check-attendance.n8n.json) is a separate, read-only check built for an earlier version of the event with eleven rows and five attendees. Use [demo.json](demo.json) with it. It needs its own list and sheet.
- [plan.cjs](plan.cjs) holds the matching logic used inside both workflows, and [reconcile.js](reconcile.js) compares the sheet with the source. [recovery.test.cjs](recovery.test.cjs) and [matching.test.cjs](matching.test.cjs) test the import, including a failed write to the sheet.

## Set it up in a sandbox

1. **Sheet.** Create a private spreadsheet with tabs named Attendees, Results and Review. Paste the CSV as plain text starting at Attendees!B5, including the header, and keep IDs formatted as text. The workflow writes to Results!B6:H17 and Review!C5. Put the seven column names from the receipt in Results!B5:H5.
2. **HubSpot and n8n.** Create a static contact list for the event, and set up the reviewed domains and [lead routing](../03-lead-routing/) first. Import the workflow, which arrives turned off. Connect the HubSpot read steps to a read-only credential, and Create lead and Add attendance to a separate credential that can edit contacts and lists. Use Google OAuth for the sheet steps, and keep all credentials in n8n’s credential manager.
3. **Event settings.** In the Event settings step, replace the placeholder account, list name and ID, sheet ID, and company and contact IDs. The source rows and the original receipt must match the approved batch exactly, and each ID in the approval list must match its row in the receipt. The sample represents an import that has already run, so it won’t recreate a missing person on its own.
4. **First-run test.** To test creating a contact, approve only the sixth attendee as new, with their exact details, and leave their ID blank in both the approval list and the receipt. After the contact is created, check the ID HubSpot returns and add it in both places. Don’t clear IDs from the sample to simulate a new run.
5. **Preview, then apply.** Keep `apply` set to false to preview. Check the counts, the people, the change to the list and the sheet ranges the workflow would write. A second page of HubSpot results, an unexpected list member, changed rows or a different destination stops the run. Only run a reviewed batch with `apply` set to true, and set it back to false afterward.

## If something goes wrong

| What failed | What to do |
|---|---|
| The contact was created, but adding it to the list failed | Check the contact in HubSpot and add its ID to the approval list before planning the missing list entries. |
| The list is complete, but the sheet results are missing | Confirm that no list entries are missing and all six IDs are verified, then review the differences. A reviewed run can skip HubSpot, rewrite only the affected rows and status, and read them back. |
| The source changed, or the list doesn’t match | Stop and reconcile the source, domains and IDs. Don’t force a match or clear the list. |
| The final read of the sheet fails | Go back to preview and compare all twelve rows and the status. A clean run shows Verified, no changed ranges and no writes. |

Turning on `apply` also allows approved changes to the list, so run one batch at a time and preview again before applying. Changes to HubSpot and the sheet can’t be undone together as one step. The live preview checked a clean sheet, and the failure cases were tested with simulated data.
