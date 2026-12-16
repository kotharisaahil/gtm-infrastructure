const test = require('node:test'), assert = require('node:assert/strict');
const w = require('./company-city.n8n.json');
const { execute } = require('../10-testing/nodes.cjs');

function fixture() {
    const [row] = execute(w, 'Reviewed Clay row');
    const company = { id: row.companyId, archived: false, properties: { name: '[QA] ' + row.name, domain: row.domain, city: null } };
    const list = { results: [structuredClone(company)] };
    const context = { 'Reviewed Clay row': row, 'Check HubSpot portal': { portalId: 'DEMO_PORTAL' }, 'Check domain uniqueness': list };
    return {
        row, company, list, context, decide: () => execute(w, 'Decide city update', context, company)[0]
    };
}

test('approved blank requires an explicit write and a fresh matching read', () => {
    const { row, company, context, decide } = fixture();
    assert.equal(decide().status, 'PREVIEW');
    row.apply = true;
    const proposal = decide();
    assert.equal(proposal.status, 'WRITE');
    const saved = structuredClone(company);
    saved.properties.city = proposal.proposedCity;
    Object.assign(context, { 'Decide city update': proposal, 'Write city only': { id: company.id }, 'Read current company': company });
    assert.equal(execute(w, 'Verify saved city', context, saved)[0].protectedFieldsChecked, 9);
    saved.properties.country = 'unexpected';
    assert.throws(() => execute(w, 'Verify saved city', context, saved), /protected/);
});

test('same city on replay and different existing city both skip', () => {
    const { row, company, decide } = fixture();
    row.apply = true;
    for (const city of ['Benton Harbor', 'Ann Arbor']) {
        company.properties.city = city;
        assert.equal(decide().status, 'SKIP');
    }
});

test('duplicates, missing data, changed identity and conflicting reads are held', () => {
    for (const change of [f => f.list.results.push(f.company), f => f.list.paging = { next: {} },
        f => f.list.results[0].properties.city = 'Other', f => delete f.company.properties.city,
        f => f.row.website = 'https://careers.example.com', f => f.company.archived = true,
        f => f.context['Check HubSpot portal'].portalId = 'wrong']) {
        const f = fixture();
        f.row.apply = true;
        change(f);
        assert.equal(f.decide().status, 'HOLD');
    }
});
