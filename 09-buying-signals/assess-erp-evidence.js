const today = $now.setZone('America/Detroit').toISODate();
const portal = $('Verify test portal').first().json;
const crm = $('Read HubSpot companies').first().json;
if (String(portal.portalId) !== 'DEMO_PORTAL' || !Array.isArray(crm.results) || crm.paging?.next)
    throw Error('Wrong portal or incomplete company list. Do not use earlier results.');
const sources = $('Read evidence').all().map(x => x.json).filter(x => x.id);
const existing = $input.all().map(x => x.json).filter(x => x.id);
const accounts = { 'oakline.example.com': 'Oakline', 'ridge.example.com': 'Ridge', 'westlake.example.com': 'Westlake' };
const host = s => String(s || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0];
const day = d => Date.parse(d + 'T00:00:00Z') / 86400000;
const iso = n => new Date(n * 86400000).toISOString().slice(0, 10);
const validDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(day(s)) && iso(day(s)) === s;
const reviewDay = day(today);

function assess(r) {
    const h = host(r.source), d = r.domain;
    const official = h === d || h.endsWith("." + d);
    const partner = h === 'partner.example.com' && (d === 'ridge.example.com' || d === 'westlake.example.com');
    const checked = day(r.reviewedOn);
    const start = (r.publicationMonth || '') + '-01';
    const dateOK = validDate(start) && day(start) <= checked;
    const fresh = day(start) + 90;
    const expiry = Math.min(checked + 30, dateOK && r.context === 'Deployment duty' ? fresh : Infinity);
    const reason = (rank, review, why, action) => ({
        ...r, rank, review, why, action, recheckBy: iso(checked + 30)
    });
    if (!validDate(r.reviewedOn) || checked > reviewDay || !/^https:\/\/[a-zA-Z0-9.-]+\/[^\\\s]+$/.test(r.source) || !(official || partner) || !r.observation?.trim() || !r.system?.trim() || !r.workstream?.trim() || !['Deployment duty', 'Program support', 'Operations', 'Completed rollout', 'Candidate experience'].includes(r.context) || r.publicationMonth && !dateOK)
        return {
            ...r, rank: 0, review: 'Hold', why: 'Invalid or unverified source details', action: 'Check source and date.', recheckBy: 'Review now'
        };
    if (reviewDay >= checked + 30)
        return reason(1, 'Refresh', 'Review expired', 'Recheck the original source before using this.');
    if (r.context === 'Deployment duty') {
        if (!official || !dateOK)
            return reason(2, 'Monitor', 'Needs dated first-party evidence', 'Verify a dated employer or company announcement.');
        if (reviewDay >= fresh)
            return reason(1, 'Refresh', 'Deployment evidence is old', 'Look for a more recent deployment milestone.');
        return { ...reason(5, 'Research first', 'Recent role assigns rollout work', 'Confirm the next rollout wave, testing owner and validation bottleneck. No buying intent assumed.'), recheckBy: iso(expiry) };
    }
    if (r.context === 'Program support')
        return reason(3, 'Monitor', 'Program support alone gives no delivery date', 'Find a dated deployment or testing responsibility.');
    if (r.context === 'Operations')
        return reason(2, 'Monitor', 'Operations and maintenance role', 'Look for a dated plant cutover or a specific rollout assignment.');
    if (r.context === 'Candidate experience')
        return reason(1, 'Background', 'Experience requirement only', 'Find a current company-owned migration milestone.');
    return reason(1, 'Background', 'Completed work', 'Check for a new phase before using this.');
}
// The inbox contains public job metadata. A title match never grants eligibility.
const inbox = $('Read Clay job inbox').all().map(x => x.json).filter(x => x.id);
const employers = { 'oakline.example.com': 'Oakline Motor Company', 'westlake.example.com': 'Westlake Corporation', 'ridge.example.com': 'Ridge Corporation' };
const hosts = Object.fromEntries(Object.keys(accounts).map(d => [d, ['jobs.' + d]]));
const urlKey = u => String(u || '').trim().split(/[?#]/)[0].replace(/\/+$/, '');
const jobId = u => urlKey(u).match(/^https:\/\/board\.example\.com\/jobs\/view\/(?:[a-z0-9-]+-)?([0-9]{7,14})$/i)?.[1];
const known = new Set(sources.map(s => s.domain + '|' + urlKey(s.source)));
const knownJobs = new Set(sources.map(s => jobId(s.source)).filter(Boolean));
const audit = {};
for (const domain of Object.keys(accounts))
    audit[domain] = {
        found: 0, accepted: 0, linked: 0, pending: 0, blocked: 0, repeated: 0, refresh: 0
    };
const flagged = [];
const ids = new Map();
for (const r of inbox) {
    const id = jobId(r.jobUrl);
    if (!id)
        continue;
    const sig = JSON.stringify([r.domain, r.company, r.role, r.postedOn, r.decision, r.source, r.system, r.context, r.workstream, r.observation, r.reviewedOn]);
    ids.set(id, ids.has(id) && ids.get(id) !== sig ? null : sig);
}
const seen = new Set();
for (const r of inbox) {
    const id = jobId(r.jobUrl), d = r.domain;
    if (!Object.hasOwn(accounts, d)) {
        flagged.push({ row: r.id, why: 'Unrecognized account' });
        continue;
    }
    const tally = audit[d];
    const block = why => {
        tally.blocked++;
        flagged.push({ row: r.id, why });
    };
    if (!id || ids.get(id) === null || r.company !== employers[d] || !r.role?.trim() || !validDate(r.postedOn) || r.postedOn > today) {
        block('Check employer, job ID, conflicts and posting date');
        continue;
    }
    if (seen.has(id)) {
        tally.repeated++;
        continue;
    }
    seen.add(id);
    tally.found++;
    const canonical = urlKey(r.source);
    const key = d + '|' + canonical;
    if (knownJobs.has(id) || known.has(key)) {
        tally.linked++;
        continue;
    }
    if (reviewDay - day(r.postedOn) >= 90) {
        tally.refresh++;
        continue;
    }
    if (!r.decision || r.decision === 'Pending') {
        tally.pending++;
        continue;
    }
    if (r.decision !== 'Reviewed' || !validDate(r.reviewedOn) || r.reviewedOn < r.postedOn || r.reviewedOn > today) {
        block('Review state or date needs verification');
        continue;
    }
    if (reviewDay - day(r.reviewedOn) >= 30) {
        tally.refresh++;
        continue;
    }
    const site = canonical.match(/^https:\/\/([a-z0-9.-]+)\/[^\\\s]+$/i)?.[1]?.toLowerCase();
    if (!hosts[d].includes(site) || !r.system?.trim() || !r.observation?.trim() || !r.workstream?.trim()) {
        block('Require employer URL and reviewed evidence');
        continue;
    }
    const candidate = {
        ...r, id: 1000000 + r.id, source: canonical, publicationMonth: r.postedOn.slice(0, 7)
    };
    const check = assess(candidate);
    if (check.review === 'Hold') {
        block('Review the source classification');
        continue;
    }
    if (check.review === 'Refresh') {
        tally.refresh++;
        continue;
    }
    sources.push(candidate);
    known.add(key);
    tally.accepted++;
}
const output = [];
for (const [domain, company] of Object.entries(accounts)) {
    const records = sources.filter(x => x.domain === domain).map(assess).sort((a, b) => b.rank - a.rank || String(b.reviewedOn).localeCompare(String(a.reviewedOn)) || String(b.publicationMonth || '').localeCompare(String(a.publicationMonth || '')) || a.id - b.id);
    const distinct = [...new Map(records.slice().reverse().map(r => [String(r.source).split(/[?#]/)[0].replace(/\/$/, ''), r])).values()].sort((a, b) => records.indexOf(a) - records.indexOf(b));
    const best = distinct[0];
    // A previously reviewed project can expire before newly added evidence.
    const deadlines = distinct.filter(x => x.rank > 0 && x.review !== 'Refresh').map(x => x.recheckBy).sort();
    const matches = crm.results.filter(c => [c.properties.domain, c.properties.website, ...String(c.properties.hs_additional_domains || '').split(';')].some(v => host(v) === domain));
    const exact = matches.length === 1 && host(matches[0].properties.domain) === domain;
    const contact = exact ? matches[0] : null;
    const hubspot = exact ? contact.properties.name + ' · ' + contact.id : matches.length ? 'Check CRM match' : 'No CRM match';
    const held = matches.length && !exact;
    const row = {
        company, review: held ? 'Hold' : best?.review || 'Hold', nextStep: held ? 'Resolve the CRM match first.' : best?.action || 'Add a reviewed source.', reason: held ? 'Ambiguous company' : best?.why || 'No reviewed source', evidence: best?.observation || 'None', source: best?.rank ? best.source : 'Unverified', domain, hubspot, erpContext: best?.rank ? best.system : 'Unknown', otherSources: distinct.slice(1).map(r => r.workstream + ' — ' + r.why).join(' | ') || 'None', recheckBy: deadlines[0] || best?.recheckBy || 'Review now'
    };
    const old = existing.filter(r => r.domain === domain);
    if (old.length > 1)
        throw Error('Duplicate output rows for ' + domain);
    const changed = !old.length || Object.keys(row).some(k => row[k] !== old[0][k]);
    output.push({ json: {
            ...row, changed, discovery: audit[domain], inboxIssues: flagged, sourceCount: distinct.length, ignoredDuplicates: records.length - distinct.length, crmWrites: 0, asOf: today
        } });
}
if (sources.some(r => !Object.hasOwn(accounts, r.domain)))
    throw Error('Unknown account. Review the approved domains first.');
return output;
