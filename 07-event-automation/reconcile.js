const cfg = $('Event settings').first().json;
const batch = $input.first().json;
const parts = batch.valueRanges;
if (batch.spreadsheetId !== cfg.sheetId || !Array.isArray(parts) || parts.length !== 3)
    throw Error('Incomplete or wrong workbook response');
const [src, status, result] = parts;
const range = r => String(r.range || '').replace(/['$]/g, '');
if (!/^Attendees!B5:H\d*$/.test(range(src)) || !/^Review!C5(?::C5)?$/.test(range(status)) || range(result) !== 'Results!B6:H17')
    throw Error('Unexpected verification ranges');
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
if (!equal(src.values, [cfg.headers, ...cfg.source]))
    throw Error('Source changed. Review inputs before any retry.');
const statusOK = status.values?.[0]?.[0] === 'Verified';
const batchPlan = $('Plan').first().json;
const expectedRows = cfg.receipt.map(([key, email, action, account, route, reason, id]) => {
    if (action === 'New' && !id) {
        const item = batchPlan.items.find(x => x.key === key);
        if (item.action === 'Recorded')
            id = item.id;
        else if (batchPlan.apply)
            id = String($('Create lead').first().json.id);
    }
    return [key, email, action, account, route, reason, id];
});
const updates = [];
if (!statusOK)
    updates.push({ range: 'Review!C5', values: [['Verified']] });
for (const [i, row] of expectedRows.entries()) {
    const found = Array.from({ length: 7 }, (_, j) => result.values?.[i]?.[j] ?? '');
    if (!equal(found, row))
        updates.push({ range: 'Results!B' + (6 + i) + ':H' + (6 + i), values: [row] });
}
const p = $('Plan').first().json;
const actual = $('Check attendance').first().json;
if (!Array.isArray(actual.results) || actual.paging?.next)
    throw Error('Incomplete membership verification');
const ids = actual.results.map(m => String(m.recordId)).sort();
const expected = expectedRows.map(r => r[6]).filter(Boolean).sort();
const verified = p.allowed === true && expected.length === 6 && new Set(expected).size === 6 && equal(ids, expected);
if (!verified && (p.apply || !p.hasChanges))
    throw Error('Membership differs from the approved batch. Check HubSpot before retrying.');
const needsSheetWrite = verified && p.apply === true && updates.length > 0;
const sheetState = !verified ? 'Awaiting membership' : updates.length ? 'Repair needed' : 'Verified';
return [{ json: {
            sheetState, needsSheetWrite, changedRanges: updates.map(d => d.range),
            ...(needsSheetWrite ? { body: { valueInputOption: 'RAW', data: updates } } : {})
        } }];
