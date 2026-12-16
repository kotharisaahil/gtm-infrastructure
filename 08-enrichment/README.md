# Company enrichment with a blank-field rule

**Question** — Can a reviewed enrichment fill a missing city without replacing a rep’s data?

I ran three Clay lookups against public companies. One returned a careers subdomain, one test row already had a city, and one exact match had a blank city. The sandbox accepted a single approved update. A second run preserved the saved value. The example uses fictional organizations and domains.

| Example | Input | Decision |
|---|---|---|
| Oakline | Careers subdomain | Hold for identity review |
| Ridge | Existing city in the test input | Preserve the value |
| Westlake | Unique domain, US locality and verified blank | Propose Benton Harbor |

## Recreate the test

1. In Clay collect domain, returned website, company name, country and locality. Add the CRM city and a human review decision. Use the checked-in example for offline work. Do not spend credits on the fictional domains.
2. Import [company-city.n8n.json](company-city.n8n.json) as an inactive manual workflow. The reviewed Clay row is copied manually. There is no continuous Clay sync.
3. Replace `DEMO_PORTAL`, the example company ID `119` in the row, decision and HTTP paths, and the approved identity and location in both Code nodes. Use a separate QA company. Bind GET nodes to read access and only the city PATCH to a company-write credential.
4. Preview with `apply` false. The workflow checks domain, website and alternate domains, requires a single exact primary match, rereads the company and refuses missing city data. A known blank is different from a property absent in the response.
5. Only after review, run once with writes enabled and return to preview. Verify the city and nine protected fields. A timeout calls for a fresh read before retrying.

**Limit.** The final read and update are separate requests. A concurrent edit in between may still race the write. The company-write permission is broader than the one-field policy enforced by the graph. Use a dedicated sandbox.

[Offline checks](city.test.cjs) cover a duplicate domain, conflicting reads, the wrong portal, a changed identity, missing properties and a repeat update.
