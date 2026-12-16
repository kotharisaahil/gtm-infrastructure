const test = require('node:test'), assert = require('node:assert/strict');
const w = require('./event-import.n8n.json');
const node = name => w.nodes.find(x => x.name === name);
const run = (name, ctx = {}, input = {}) => new Function('$', '$input', node(name).parameters.jsCode)(n => ({ first: () => ({ json: ctx[n] }) }), { first: () => ({ json: input }) })[0].json;

function fixture(apply = true) {
    const cfg = run('Event settings');
    cfg.apply = apply;
    const co = new Map(), contacts = [], members = [];
    for (const a of cfg.approved) {
        const row = cfg.source.find(r => r[3].toLowerCase().trim() === a.email);
        const action = cfg.receipt.find(r => r[6] === a.id);
        const route = action[4];
        co.set(a.companyId, { id: a.companyId, properties: {
                name: action[3], type: route === 'Partner' ? 'PARTNER' : 'PROSPECT', lifecyclestage: route === 'Customer' ? 'customer' : 'opportunity', hs_num_open_deals: route === 'Multiple deals' ? 2 : 1, verified_routing_domain: route === 'Partner' ? '' : a.email.split('@')[1]
            } });
        contacts.push({ id: a.id, properties: {
                email: a.email, firstname: row[1].trim(), lastname: row[2].trim(), associatedcompanyid: a.companyId
            } });
        members.push({ recordId: a.id });
    }
    const source = [cfg.headers, ...cfg.source];
    const values = structuredClone(cfg.receipt).map(row => row[6] ? row : row.slice(0, 6));
    const batch = { spreadsheetId: cfg.sheetId, valueRanges: [{ range: 'Attendees!B5:H1000', values: structuredClone(source) }, { range: 'Review!C5', values: [['Verified']] }, { range: 'Results!B6:H17', values }] };
    const ctx = {
        'Event settings': cfg, 'Read portal': { portalId: cfg.portal }, 'Read segment': { list: {
                listId: cfg.listId, name: cfg.listName, objectTypeId: '0-1', processingType: 'MANUAL'
            } }, 'Read scans': { values: structuredClone(source) }, 'Read contacts': { results: contacts }, 'Read companies': { results: [...co.values()] }, 'Read attendance': { results: structuredClone(members) }, 'Check attendance': { results: members }
    };
    ctx.Plan = run('Plan', ctx);
    return { ctx, batch, cfg };
}

test('unchanged replay reads both systems and performs zero writes', () => {
    const { ctx, batch } = fixture();
    assert.equal(ctx.Plan.hasChanges, false);
    const r = run('Reconcile', ctx, batch);
    assert.deepEqual(r.changedRanges, []);
    assert.equal(r.needsSheetWrite, false);
    assert.equal(run('Inspect preview or replay', ctx, r).writes, 0);
    assert.equal(w.connections['Apply changes'].main[1][0].node, 'Check attendance');
    assert.equal(w.connections['Sheet needs repair'].main[0][0].node, 'Write verified results');
    assert.equal(w.connections['Sheet needs repair'].main[1][0].node, 'Inspect preview or replay');
});

test('lost final Sheets write repairs only the result ranges and preserves history', () => {
    const { ctx, batch, cfg } = fixture();
    delete batch.valueRanges[1].values;
    delete batch.valueRanges[2].values;
    const r = run('Reconcile', ctx, batch);
    assert.equal(ctx.Plan.hasChanges, false);
    assert.equal(r.needsSheetWrite, true);
    assert.equal(r.body.valueInputOption, 'RAW');
    assert.equal(r.body.data.length, 13);
    assert.deepEqual(r.body.data.slice(1).map(d => d.values[0]), cfg.receipt);
    assert.equal(cfg.receipt.filter(r => r[2] === 'New').length, 1);
    assert.equal(cfg.receipt.filter(r => r[2] === 'Existing').length, 5);
    ctx.Reconcile = r;
    assert.throws(() => run('Verify saved results', ctx, batch), /readback/);
    const fixed = fixture().batch;
    assert.equal(run('Verify saved results', ctx, fixed).crmWrites, 0);
    assert.equal(run('Reconcile', ctx, fixed).needsSheetWrite, false);
});

test('partial update repairs only changed rows, including blanks and stale status', () => {
    const { ctx, batch } = fixture();
    batch.valueRanges[2].values[11][2] = 'Recorded';
    batch.valueRanges[2].values[7][6] = 'stray';
    batch.valueRanges[1].values = [['Pending']];
    const r = run('Reconcile', ctx, batch);
    assert.deepEqual(r.changedRanges, ['Review!C5', 'Results!B13:H13', 'Results!B17:H17']);
    assert.equal(r.body.data[1].values[0][6], '');
    assert.equal(r.body.data[2].values[0][2], 'New');
});

test('preview flags drift without preparing a write', () => {
    const { ctx, batch } = fixture(false);
    batch.valueRanges[2].values = [];
    const r = run('Reconcile', ctx, batch);
    assert.equal(r.sheetState, 'Repair needed');
    assert.equal(r.needsSheetWrite, false);
    assert.equal(r.body, undefined);
});

test('changed input before planning or after planning stops the repair', () => {
    const { ctx, batch } = fixture();
    ctx['Read scans'].values[8][1] = 'Edited';
    assert.throws(() => run('Plan', ctx), /receipt/);
    batch.valueRanges[0].values[3][5] = 'Edited';
    assert.throws(() => run('Reconcile', ctx, batch), /Source changed/);
});

test('wrong sheet, wrong range, partial pages and missing membership fail closed', () => {
    const { ctx, batch } = fixture();
    assert.throws(() => run('Reconcile', ctx, { ...batch, spreadsheetId: 'other' }), /workbook/);
    const bad = structuredClone(batch);
    bad.valueRanges[2].range = 'Results!B6:H16';
    assert.throws(() => run('Reconcile', ctx, bad), /ranges/);
    ctx['Check attendance'].paging = { next: {} };
    assert.throws(() => run('Reconcile', ctx, batch), /Incomplete/);
    delete ctx['Check attendance'].paging;
    ctx['Check attendance'].results.pop();
    assert.throws(() => run('Reconcile', ctx, batch), /Membership/);
});

test('a partial membership proposes only the missing ID and waits for verification', () => {
    const { ctx, batch, cfg } = fixture();
    ctx['Read attendance'].results.pop();
    ctx.Plan = run('Plan', ctx);
    assert.deepEqual(ctx.Plan.add, [cfg.approved[5].id]);
    assert.equal(ctx.Plan.create, null);
    assert.equal(run('Reconcile', ctx, batch).sheetState, 'Verified');
});

test('an approved first import uses the ID returned by creation and verifies it', () => {
    const { ctx, batch, cfg } = fixture();
    let a = cfg.approved[5], id = a.id;
    cfg.receipt.find(r => r[6] === id)[6] = '';
    a.id = '';
    ctx['Read contacts'].results.pop();
    ctx['Read attendance'].results.pop();
    ctx.Plan = run('Plan', ctx);
    assert.equal(ctx.Plan.create.email, a.email);
    ctx['Create lead'] = { id };
    batch.valueRanges[2].values = [];
    const r = run('Reconcile', ctx, batch);
    assert.equal(r.body.data.at(-1).values[0][6], id);
});
