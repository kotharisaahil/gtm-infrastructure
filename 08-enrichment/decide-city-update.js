const p = $('Reviewed Clay row').first().json;
const portal = $('Check HubSpot portal').first().json;
const list = $('Check domain uniqueness').first().json;
const current = $input.first().json;
const id = '119', domain = 'westlake.example.com', approved = 'Benton Harbor';
const host = v => String(v ?? '').toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0];
const prop = current.properties || {};
const before = prop.city ?? null;
const city = (p.locality || '').split(',')[0].trim();
const result = (status, reason) => [{ json: {
            status, reason, companyId: id, domain, field: 'city', before, proposedCity: city, source: p.source, reviewed: p.reviewed, checkedAt: new Date().toISOString(), writes: 0
        } }];
if (String(portal.portalId) !== 'DEMO_PORTAL')
    return result('HOLD', 'Unexpected HubSpot account');
if (p.companyId !== id || p.domain !== domain || host(p.website) !== domain || p.name !== 'Westlake Corporation' || p.match !== 'Match · review blanks' || p.country !== 'US' || p.locality !== 'Benton Harbor, Michigan' || city !== approved || p.decision !== 'Propose · ' + approved)
    return result('HOLD', 'Clay proposal differs from the reviewed row');
if (list.paging?.next || !Array.isArray(list.results))
    return result('HOLD', 'Company list incomplete');
const matches = list.results.filter(c => [c.properties?.domain, c.properties?.website, ...String(c.properties?.hs_additional_domains ?? '').split(';')].some(v => host(v) === domain));
if (matches.length !== 1 || String(matches[0].id) !== id)
    return result('HOLD', 'Missing, duplicate or different company');
if (String(current.id) !== id || current.archived !== false || prop.name !== '[QA] ' + p.name || host(prop.domain) !== domain || host(matches[0].properties.domain) !== domain)
    return result('HOLD', 'Target identity changed');
if (!Object.hasOwn(prop, 'city'))
    return result('HOLD', 'City property absent from response');
if (before !== null && before !== '')
    return result('SKIP', before === approved ? 'Already matches' : 'Preserve existing city');
if (matches[0].properties.city)
    return result('HOLD', 'City changed between reads');
if (p.apply !== true)
    return result('PREVIEW', 'Verified blank. No write in preview.');
return result('WRITE', 'Approved city on verified blank');
