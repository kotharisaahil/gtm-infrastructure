# Lead routing and account ownership

Use one active contact workflow. Earlier standalone assignment and company-matching versions were disabled when these rules were combined. Leaving both generations active risks duplicate tasks.

## Enrollment

Enroll future Leads with an email and no contact owner. Disable automatic re-enrollment. If a company is already associated, keep that relationship. Otherwise match the exact email domain to the unique company field `verified_routing_domain`. Associate only an existing match as primary. Wait one minute after lookup, then recheck ownership.

If another process has claimed the lead, stop. If the primary company has an owner, copy that owner and evaluate the first matching row below. With no usable primary owner, rotate to an eligible rep without overwriting an assigned owner and request manual account review.

| Priority | Primary company | Rep task | Example |
|---|---|---|---|
| 1 | Partner | Identify the end customer | Ellis at Blue Oak has two associated projects |
| 2 | Customer | Coordinate with the customer team | Casey at Halcyon has an open opportunity |
| 3 | More than one open deal | Determine which project the person means | Taylor at Cedar Vale |
| 4 | One open deal | Check relevance before associating | Robin and Jamie at Northwind, Avery at Linden Mill |
| 5 | Other owned account | Review the inquiry | Defined, no live test |

Each assignment creates one contact task due at 10 a.m. Eastern on the next business day. The rep decides whether a deal association belongs. No automatic email or deal creation occurs.

The [sample accounts](../07-event-automation/demo.json) provide four verified aliases. Shared `example.com` is never an account key. The fallback path was simulated. Six contacts reached the four tested branches. A single test user makes distribution fairness and cross-rep transfer unverified.

**If routing looks wrong**, inspect enrollment, the primary association, any owner change during the delay and the selected branch before touching the contact. Check for an existing task. Pause the current version before reverting to a prior version.
