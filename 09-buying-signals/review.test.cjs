const test = require('node:test'), assert = require('node:assert/strict');
const { review, persisted } = require('./review.cjs');
const fixture = require('./sample.json');

test('one account changes and a replay produces no new work', () => {
    const prior = persisted(review({ jobs: [] }));
    const next = review({ prior });
    assert.deepEqual(next.map(x => x.review), ['Research first', 'Monitor', 'Background']);
    assert.deepEqual(next.filter(x => x.changed).map(x => x.company), ['Oakline']);
    for (const [key, total] of Object.entries({ accepted: 3, linked: 2, pending: 2 })) {
        assert.equal(next.reduce((s, x) => s + x.discovery[key], 0), total);
    }
    assert.ok(review({ prior: persisted(next) }).every(x => !x.changed && x.crmWrites === 0));
});

test('stale and undated deployment claims cannot establish current activity', () => {
    assert.ok(review({ day: '2027-01-15' }).every(x => x.review === 'Refresh'));
    const source = { ...fixture.sources[0], publicationMonth: '' };
    assert.equal(review({ jobs: [], sources: [source] })[0].review, 'Monitor');
});

test('conflicts, unreviewed roles and unofficial hosts do not promote a company', () => {
    const job = fixture.jobs[1];
    for (const jobs of [[job, { ...job, role: 'other' }], [{ ...job, decision: 'Pending' }], [{ ...job, source: 'https://unverified.example.com/test' }]]) {
        const [r] = review({ sources: [], jobs });
        assert.equal(r.review, 'Hold');
        assert.equal(r.discovery.accepted, 0);
    }
});

test('ambiguous CRM matches and duplicate output rows stop a handoff', () => {
    const company = { id: '1', properties: { domain: 'oakline.example.com' } };
    assert.equal(review({ companies: [company, { ...company, id: '2' }] })[0].review, 'Hold');
    const rows = persisted(review());
    assert.throws(() => review({ prior: [...rows, rows[0]] }), /Duplicate output/);
});

test('table reads execute once and all mapped columns agree with the fixture', () => {
    const graph = require('./account-review.n8n.json'), tables = require('./table-schema.json');
    for (const name of ['Read Clay job inbox', 'Read prior decisions'])
        assert.equal(graph.nodes.find(n => n.name === name).executeOnce, true);
    const target = graph.nodes.find(n => n.name === 'Save review by domain').parameters;
    assert.deepEqual(Object.keys(target.columns.value).sort(), Object.keys(tables['Account review']).sort());
    for (const [key, t] of [['jobs', 'Clay job inbox'], ['sources', 'Source register']]) {
        for (const row of fixture[key])
            assert.deepEqual(Object.keys(row).sort(), ['id', ...Object.keys(tables[t])].sort());
    }
});
