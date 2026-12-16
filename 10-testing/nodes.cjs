// Execute the checked-in Code nodes against local inputs. Never dispatch an HTTP node.

function execute(graph, name, context = {}, input = [], day = '2026-12-16') {
    const node = graph.nodes.find(n => n.name === name);
    if (node?.type !== 'n8n-nodes-base.code')
        throw Error('Expected a Code node: ' + name);
    function items(value) {
        const rows = (Array.isArray(value) ? value : [value]).map(json => ({ json }));
        return { first: () => rows[0], all: () => rows };
    }
    const now = { setZone: () => ({ toISODate: () => day }) };
    const run = new Function('$', '$input', '$now', node.parameters.jsCode);
    return run(key => items(context[key]), items(input), now).map(item => item.json);
}
module.exports = { execute };
