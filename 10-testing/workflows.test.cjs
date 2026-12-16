const test = require('node:test'), assert = require('node:assert/strict');
const graphs = [
    require('../07-event-automation/check-attendance.n8n.json'),
    require('../07-event-automation/event-import.n8n.json'),
    require('../08-enrichment/company-city.n8n.json'),
    require('../09-buying-signals/account-review.n8n.json')
];
for (const graph of graphs) {
    test(graph.name + ' | connected manual graph, no bindings', () => {
        const nodes = new Map(graph.nodes.map(n => [n.name, n]));
        assert.equal(graph.active, false);
        assert.equal(nodes.size, graph.nodes.length);
        assert.equal(new Set(graph.nodes.map(n => n.id)).size, nodes.size);
        const triggers = graph.nodes.filter(n => n.type.endsWith('.manualTrigger'));
        assert.equal(triggers.length, 1);
        const seen = new Set();
        function visit(name) {
            if (seen.has(name))
                return;
            const node = nodes.get(name);
            assert.ok(node, name);
            seen.add(name);
            assert.ok(!node.credentials);
            if (node.parameters.url) {
                const url = node.parameters.url.replace(/^=/, '');
                assert.match(url, /^https:\/\/(api\.hubapi\.com|sheets\.googleapis\.com)\//);
            }
            if (node.parameters.jsCode) {
                assert.doesNotMatch(node.parameters.jsCode, /"apply":\s*true/);
                for (const match of node.parameters.jsCode.matchAll(/\$\('([^']+)'\)/g)) {
                    assert.ok(nodes.has(match[1]), match[1]);
                }
            }
            for (const edge of (graph.connections[name]?.main || []).flat())
                visit(edge.node);
        }
        visit(triggers[0].name);
        assert.equal(seen.size, nodes.size);
    });
}

test('readable code samples stay identical to the corresponding n8n nodes', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const samples = [
        [1, 'Reconcile', '07-event-automation/reconcile.js'],
        [2, 'Decide city update', '08-enrichment/decide-city-update.js'],
        [3, 'Assess ERP evidence', '09-buying-signals/assess-erp-evidence.js']
    ];
    for (const [index, name, file] of samples) {
        const code = graphs[index].nodes.find(n => n.name === name).parameters.jsCode;
        assert.equal(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), code);
    }
});
