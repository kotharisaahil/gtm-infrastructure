const test = require('node:test'), assert = require('node:assert/strict');
const { plan, resultRows } = require('./plan.cjs');
const preview = require('./check-attendance.n8n.json');
const demo = require('./demo.json');
const rows = demo.rows;
const change = (index, value, row = rows[0]) => row.map((x, i) => i === index ? value : x);
const run = (rows, extra = {}) => plan({ ...demo, rows, ...extra });
const actions = xs => xs.map(x => x.action);
const decisions = ['New', ...Array(4).fill('Existing'), 'Duplicate', 'Duplicate', 'Review', 'Review', 'Review', 'Skipped'];

test('source matches the recorded decisions and normalized lead', () => {
    const p = plan(demo);
    assert.deepEqual(actions(p), decisions);
    assert.deepEqual(p[0].properties, {
        firstname: 'Avery', lastname: 'Quinn', email: 'avery.quinn@lindenmill.example.com', jobtitle: 'Finance Systems Manager', lifecyclestage: 'lead'
    });
    assert.deepEqual(p.slice(0, 5).map(x => x.route), ['Open deal', 'Open deal', 'Multiple deals', 'Customer', 'Partner']);
    assert.equal(p.some(x => x.action !== 'New' && x.properties), false);
    assert.deepEqual(resultRows(p).map(x => x.slice(0, 5)), require('./receipt.json').results.slice(1, 12).map((x, i) => [x[0], x[1], i ? x[2] : 'New', x[3], x[4]]));
});

test('conflicts hold the whole group even in reverse order', () => {
    for (const i of [1, 2, 4, 5]) {
        const r = [rows[0], change(i, 'Different', rows[5])];
        for (const xs of [r, r.reverse().slice()])
            assert.deepEqual(actions(run(xs)), ['Review', 'Review']);
    }
});

test('skip registrations and no shows even when listed before attendance', () => {
    assert.deepEqual(actions(run([change(6, 'No show', rows[5]), rows[10], rows[0]])), ['Skipped', 'Skipped', 'New']);
});

test('blank or repeated ID and oversized batch stop the run', () => {
    assert.throws(() => run([rows[0], rows[0]]));
    assert.throws(() => run([change(0, '')]));
    assert.throws(() => run(Array.from({ length: 201 }, (_, i) => change(0, 'x' + i))));
});

test('untrusted fields and malformed addresses go to review', () => {
    for (const [i, v] of [[1, '=IMPORTXML()'], [5, '+test'], [3, 'wrong'], [2, ''], [6, 'unknown']])
        assert.equal(run([change(i, v)])[0].action, 'Review');
});

test('secondary email, ambiguous domain, missing and conflicting company', () => {
    const c = structuredClone(demo.contacts.at(-1)), row = rows[1];
    c.properties.hs_additional_emails = c.properties.email;
    c.properties.email = 'old@example.com';
    const check = () => run([row], { contacts: [c] })[0].action;
    assert.equal(check(), 'Existing');
    assert.equal(run([row], { contacts: [...demo.contacts, c] })[0].action, 'Review');
    c.properties.associatedcompanyid = '104';
    assert.equal(check(), 'Review');
    delete c.properties.associatedcompanyid;
    assert.equal(check(), 'Review');
    const co = demo.companies.find(c => c.id === '104');
    assert.equal(run([rows[0]], { companies: [...demo.companies, { ...co, id: '42' }] })[0].action, 'Review');
});
const { execute } = require('../10-testing/nodes.cjs');
const workflow = require('./event-import.n8n.json');
const receipt = require('./receipt.json');

function setup() {
    const [cfg] = execute(preview, 'Event settings');
    const contacts = structuredClone(demo.contacts);
    const a = cfg.approved[0];
    contacts.push({ id: a.id, properties: a.properties, associations: { companies: { results: [{ id: a.companyId }] } } });
    return {
        'Event settings': cfg, 'Read portal': { portalId: cfg.portal },
        'Read segment': { list: {
                listId: cfg.listId, name: cfg.listName, objectTypeId: '0-1', processingType: 'MANUAL'
            } },
        'Read scans': { values: [cfg.headers, ...demo.rows] }, 'Read companies': { results: demo.companies },
        'Read contacts': { results: contacts }, 'Read attendance': { results: cfg.approved.map(a => ({ recordId: a.id })) }
    };
}

test('both event graphs embed the same planner', () => {
    for (const graph of [workflow, preview])
        assert.ok(graph.nodes.find(n => n.name === 'Plan').parameters.jsCode.includes(plan.toString()));
});

test('the five-person verifier has no write nodes and exact membership', () => {
    const ctx = setup();
    const [p] = execute(preview, 'Plan', ctx);
    const [r] = execute(preview, 'Check five attendees', ctx, p);
    assert.equal(r.result, 'Verified');
    assert.equal(r.writes, 0);
    assert.ok(preview.nodes.filter(n => n.parameters.url).every(n => n.parameters.method === 'GET'));
});

test('portal, list, incomplete pages and header changes stop the preview', () => {
    for (const change of [x => x['Read portal'].portalId = 'wrong', x => x['Read segment'].list.processingType = 'DYNAMIC',
        x => x['Read scans'].values[0] = [], x => x['Read companies'].paging = { next: {} }, x => x['Read contacts'].paging = { next: {} },
        x => x['Read attendance'].paging = { next: {} }]) {
        const ctx = setup();
        change(ctx);
        assert.throws(() => execute(preview, 'Plan', ctx));
    }
});

test('one missing membership leaves one pending, without creating a contact', () => {
    const ctx = setup();
    ctx['Read attendance'].results.pop();
    const [p] = execute(preview, 'Plan', ctx);
    const [r] = execute(preview, 'Check five attendees', ctx, p);
    assert.equal(r.result, 'Review differences');
    assert.equal(r.proposedMemberships, 1);
    assert.equal(p.create, null);
});

test('the approved six-person batch cannot recreate a missing contact', () => {
    const [cfg] = execute(workflow, 'Event settings');
    const ctx = setup();
    ctx['Event settings'] = cfg;
    ctx['Read scans'].values = [cfg.headers, ...cfg.source];
    ctx['Read segment'].list.listId = cfg.listId;
    ctx['Read segment'].list.name = cfg.listName;
    cfg.apply = true;
    assert.throws(() => execute(workflow, 'Plan', ctx), /receipt/);
});

test('the original receipt balances across twelve scans and six verified IDs', () => {
    const [cfg] = execute(workflow, 'Event settings');
    const verified = receipt.results.slice(1).filter(x => x[5] === 'Membership verified');
    assert.deepEqual(verified.map(x => x[6]).sort(), receipt.confirmed.slice().sort());
    assert.deepEqual(verified.filter(x => x[2] === 'New').map(x => x[6]), [receipt.newId]);
    assert.equal(receipt.tasksForJamie, 1);
    assert.equal(cfg.receipt.length, 12);
    assert.deepEqual(receipt.after.map((v, i) => v - receipt.before[i]), [1, 1, 0]);
    assert.equal(receipt.replay.writes, 0);
});

test('mismatched creation response cannot add someone to a list', () => {
    assert.throws(() => execute(workflow, 'Collect missing IDs', { Plan: { add: [], create: { email: 'qa@example.com' } } }, { id: 1, properties: { email: 'other@example.com' } }), /Inspect create/);
});
