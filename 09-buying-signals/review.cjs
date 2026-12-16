// Feed the actual workflow's scoring node local rows. No HTTP or table nodes run.
const { execute } = require('../10-testing/nodes.cjs');
const graph = require('./account-review.n8n.json');
const schema = require('./table-schema.json');
const fixture = require('./sample.json');

function review({ sources = fixture.sources, jobs = fixture.jobs, prior = [], companies = [], day = '2026-12-16' } = {}) {
    return execute(graph, 'Assess ERP evidence', {
        'Verify test portal': { portalId: 'DEMO_PORTAL' },
        'Read HubSpot companies': { results: companies },
        'Read evidence': sources, 'Read Clay job inbox': jobs
    }, prior, day);
}

function persisted(rows) {
    return rows.map((r, i) => ({ id: i + 1, ...Object.fromEntries(Object.keys(schema['Account review']).map(k => [k, r[k]])) }));
}
if (require.main === module) {
    const baseline = persisted(review({ jobs: [] }));
    const next = review({ prior: baseline });
    console.table(next.map(r => ({
        account: r.company, priority: r.review, updated: r.changed, ...r.discovery
    })));
    console.log('Changes on replay:', review({ prior: persisted(next) }).filter(r => r.changed).length);
}
module.exports = { review, persisted };
