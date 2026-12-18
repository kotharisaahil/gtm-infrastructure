# Company enrichment

Can a reviewed Clay result fill in a missing company field without overwriting something a rep entered? This folder tests that with the company’s city.

## The test

I looked up three public companies in Clay: Ford, Lear and Whirlpool. Before approving a city, I checked it against the company’s own website.

| Company | What happened | Decision |
|---|---|---|
| Ford | Clay returned Ford’s careers website as the company website | Held until someone confirms it’s the right company |
| Lear | The test record already had a city, Southfield | Kept as entered |
| Whirlpool | An exact domain match, a US location and an empty city field | Filled in with Benton Harbor |

After review, the workflow updated the city on one test company record in HubSpot and read it back to confirm. Running it again left the saved value unchanged. The Clay results were copied into n8n by hand, and there is no ongoing sync with Clay.

The workflow and tests in this folder use stand-in names and placeholder domains for the same three cases: Oakline for Ford, Ridge for Lear and Westlake for Whirlpool. That keeps the offline tests independent of live company records.

## Set it up in a sandbox

1. In Clay, collect each company’s domain, website, name, country and city. Add a column for the city currently in HubSpot and one for the reviewer’s decision. Don’t spend Clay credits on the placeholder domains in the sample.
2. Import [company-city.n8n.json](company-city.n8n.json) as a manual workflow. It arrives turned off.
3. Replace `DEMO_PORTAL`, the example company ID `119` (in the row, the decision step and the request paths), and the approved company and location in both Code steps. Use a separate test company. Connect the read steps to a read-only credential, and only the city update to a credential that can edit companies.
4. Preview with `apply` set to false. The workflow checks the domain, the website and any alternate domains, requires exactly one matching company, reads the company again, and stops if the city field is missing from HubSpot’s response. An empty city is treated differently from a field that wasn’t returned at all.
5. After review, run it once with `apply` set to true, then set it back to false. Check the city and the nine other fields that shouldn’t change. If a request times out, read the company again before retrying.

## Limits

The final read and the update are separate requests, so an edit someone makes in between could still be overwritten. The credential that edits companies can change more than the city, even though the workflow only changes that one field, so use a dedicated sandbox.

[city.test.cjs](city.test.cjs) covers a duplicate domain, two reads that disagree, the wrong account, a changed company, missing fields and a repeat update. The decision logic is also available as readable code in [decide-city-update.js](decide-city-update.js).
