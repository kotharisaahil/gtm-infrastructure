# Event attendance and replay recovery

At the ERP forum, Jamie Brooks was new to the CRM. Northwind already had an open opportunity. HubSpot assigned one review task to the account owner. Associating Jamie with a particular deal remained a sales decision.

| Input | Decision |
|---|---|
| 5 existing contacts | Add event membership only |
| 1 new verified attendee | Create one Lead and add membership |
| 2 duplicate scans | Suppress the repeated rows |
| 3 exceptions | Hold an unverified employer, an account mismatch and an invalid email |
| 1 registration | Skip until attendance is confirmed |

The second run of the original batch found six recorded attendees and made zero writes. The later recovery change addresses the case where membership succeeds but the final sheet update fails.

## Files and boundaries

- [event-import.n8n.json](event-import.n8n.json) is the 23-node manual import for the twelve-row batch. [attendees.csv](attendees.csv) preserves the raw inputs. [receipt.json](receipt.json) records the original actions with remapped IDs.
- [check-attendance.n8n.json](check-attendance.n8n.json) is a **separate read-only** verifier for an earlier eleven-row, five-member event. Use [demo.json](demo.json) for this version. It expects its own list and sheet.
- [plan.cjs](plan.cjs) contains the pure matching function embedded in both graphs. [recovery.test.cjs](recovery.test.cjs) exercises the import in memory, including a failed readback.

## Sandbox setup

1. Start with a private spreadsheet. Add tabs named Attendees, Results and Review. Paste the CSV as plain text starting at Attendees!B5, including its header. Keep IDs as text. Reserve Results!B6:H17 and Review!C5 for the workflow. Use the seven receipt column names in Results!B5:H5.
2. Create a static HubSpot contact segment. Configure [verified domains and routing](../03-lead-routing/) first. Import the inactive graph. Bind HubSpot GET nodes to a read credential, and Create lead and Add attendance to a separate contact and list write credential. Use Sheets OAuth for the sheet nodes. Keep secrets in the credential manager.
3. In **Event settings** replace the synthetic portal, list name and ID, sheet ID, company IDs and contact IDs. Keep the source and original receipt aligned with the exact approved batch. An ID in the approval list must agree with the corresponding verified receipt row. The fixture represents a completed batch and cannot silently recreate a missing person.
4. For a separate first-run test, approve only the sixth contact as new with its exact properties. Leave its ID blank in both the approval list and receipt. After creation, verify the returned ID and record it in both places. Never clear IDs from a retained demo to show a new run.
5. Keep `apply` false for preview. Confirm exact counts, identities, membership delta and proposed ranges. A second CRM page, an unexpected member, changed scans or mismatched destination stops the operation. Only a reviewed batch should run manually with `apply` true. Restore false afterward.

## How to recover

| Point of failure | Safe next action |
|---|---|
| Contact saved, list update failed | Verify the contact in HubSpot. Pin its returned ID before planning missing memberships. |
| Membership saved, results missing | Require zero missing memberships and six verified IDs. Inspect the output differences. A reviewed run can bypass CRM writes, restore only affected status or result ranges and read them back. |
| Source changed or membership differs | Stop and reconcile the source, domain and IDs. Never force a match or clear the list. |
| Final readback fails | Return to preview. Compare all twelve rows and the status. A clean run shows Verified, no changed ranges and zero writes. |

The write switch also enables approved membership changes. Keep edits serialized and recheck before applying. There is no transaction across HubSpot and Sheets. The live preview verified a clean sheet. Failure and recovery tests used simulated inputs.
