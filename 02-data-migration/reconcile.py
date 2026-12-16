"""Compare an approved manifest with a read-only export of the migration cohort."""
from clean import read, clean, required
from decimal import Decimal
import json
from datetime import datetime, timezone


def canonical(k, v):
    if v is None or v == '':
        return ''
    if k == 'amount':
        return str(Decimal(v).quantize(Decimal('0.01')))
    if k in ('erp_poc_target_date', 'closedate'):
        t = datetime.fromtimestamp(int(v) / 1000, tz=timezone.utc) if str(v).isdigit() else datetime.fromisoformat(v.replace('Z', '+00:00'))
        return t.date().isoformat() if k == 'erp_poc_target_date' else t.astimezone(timezone.utc).isoformat()
    return str(v)


def compare(plan, actual):
    required(len(actual) == len({x['source'] for x in actual}), 'Duplicate source mapping')
    required(len(actual) == len({(x['object'], x['record']) for x in actual}), 'Record mapped twice')
    rows = {x['source']: x for x in actual}
    result = {}
    for item in plan:
        key = item['id']
        if key not in rows:
            result[key] = 'Missing from crosswalk. Check live identities before creating.'
            continue
        observed = rows.pop(key)
        problems = [k for (k, v) in item['properties'].items() if canonical(k, v) != canonical(k, observed['properties'].get(k))]
        if observed['object'] != item['object']:
            problems.append('object')
        if sorted((x[0] for x in item['links'])) != sorted(observed['targets']):
            problems.append('relationships')
        if sorted(item['links']) != sorted(observed['labels']):
            problems.append('role labels')
        result[key] = 'Review ' + ', '.join(problems) if problems else 'Skip'
    for k in rows:
        result[k] = 'Unexpected mapping'
    return result
if __name__ == '__main__':
    (plan, _) = clean(read('source.json'))
    required(plan == read('ready.json'), 'Plan and saved output differ')
    result = compare(plan, read('observed.json'))
    print(json.dumps(result, indent=2))
    if any((v != 'Skip' for v in result.values())):
        raise SystemExit(1)
