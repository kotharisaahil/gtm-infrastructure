"""Offline dry run for the fictional ERP migration. No network or write access to HubSpot."""
import csv
import json
import re
from pathlib import Path
from datetime import date
from urllib.parse import urlsplit
from collections import Counter

root = Path(__file__).resolve().parent


def read(name):
    return json.loads((root / name).read_text())

cfg = read('portal.json')


def required(ok, why):
    if not ok:
        raise ValueError(why)


def enum(s, options):
    key = s.lower().strip().replace(' ', '_')
    if key == 'dynamics':
        key = 'microsoft_dynamics'
    required(key in options, 'Unmapped value ' + s)
    return key


def usd(s):
    s = s.lower().strip().lstrip('$')
    required(re.fullmatch('(?:\\d{1,3}(?:,\\d{3})+|\\d+)k?', s), 'Review amount')
    n = int(s.rstrip('k').replace(',', '')) * (1000 if s.endswith('k') else 1)
    required(n > 0, 'Review amount')
    return str(n)


def clean(raw):
    (records, log, alias, seen, byid) = ([], [], {}, {}, {})
    ids = [r['id'] for group in raw.values() for r in group]
    required(len(ids) == len(set(ids)), 'Source IDs must be unique')

    def ref(key):
        required(key in alias, 'Unresolved association ' + key)
        return alias[key]
    for obj in ('companies', 'contacts', 'deals'):
        for row in raw[obj]:
            i = row['id']
            links = []
            try:
                p = {}
                if obj == 'companies':
                    d = row['domain'].lower().strip()
                    required(d, 'Missing domain')
                    domain = urlsplit(d if '://' in d else '//' + d).hostname or ''
                    domain = domain.removeprefix('www.')
                    required(re.fullmatch('[a-z0-9-]+\\.test', domain), 'Expected fictional domain')
                    key = domain
                    name = re.sub(' (Inc\\.|LLC)$', '', row['name'].strip())
                    p = dict(name='[TEST] ' + name, domain=domain, primary_erp=enum(row['erp'], cfg['erp']))
                    if row['type']:
                        p['type'] = enum(row['type'], ['partner', 'prospect']).upper()
                else:
                    a = ref(row['account'])
                    buyer = byid[a]['properties']
                    links = [[a, 'Primary']]
                    if obj == 'contacts':
                        key = row['email'].strip().lower()
                        required(re.fullmatch('[a-z]+\\.[a-z]+@[^@ ]+', key), 'Missing or shared email')
                        required(key.split('@')[1] == buyer['domain'], 'Employer mismatch')
                        required(key in cfg['approved_email_map'], 'Missing approved test email')
                        required(len(set(cfg['approved_email_map'].values())) == len(cfg['approved_email_map']), 'Email mapping collision')
                        p = dict(email=cfg['approved_email_map'][key], **{f: row[f].strip() for f in ('firstname', 'lastname', 'jobtitle')})
                    else:
                        stage = row['stage']
                        key = row['key']
                        required(key and stage in cfg['stages'], 'Invalid opportunity ID or stage')
                        p = dict(dealname=buyer['name'] + ' – ' + row['project'], pipeline=cfg['pipeline'], dealstage=cfg['stages'][stage], description=row['description'].strip(), erp_in_scope=enum(row['erp'], cfg['erp']), erp_project_type=enum(row['kind'], cfg['types']), erp_opportunity_source=enum(row['source'], cfg['sources']))
                        if row['amount']:
                            p['amount'] = usd(row['amount'])
                        if row['close']:
                            p['closedate'] = date.fromisoformat(row['close']).isoformat() + 'T17:00:00Z'
                        if row['next'].strip():
                            p['hs_next_step'] = row['next'].strip()
                        if stage == 'Qualified':
                            required(p['description'] and p.get('hs_next_step'), 'Missing description or next step')
                        if stage == 'POC':
                            required(row['criteria'].strip() and row['target'] and (row['technical'] == 'REP'), 'Incomplete POC criteria, date or technical owner')
                            p.update(erp_poc_success_criteria=row['criteria'], erp_poc_target_date=date.fromisoformat(row['target']).isoformat(), erp_technical_owner=cfg['owner'])
                        if stage in ('Commercial negotiation', 'Closed won'):
                            required('amount' in p and 'closedate' in p, 'Missing amount or close date')
                        if stage == 'Closed lost':
                            required(row['loss'].strip(), 'Missing loss reason')
                            p['closed_lost_reason'] = row['loss']
                        for (target, label) in row['roles']:
                            j = ref(target)
                            if label == 'Implementation partner':
                                required(j != a and byid[j]['properties'].get('type') == 'PARTNER', 'Invalid partner')
                            else:
                                required(label in ('Champion', 'Economic buyer', 'Technical evaluator') and [a, 'Primary'] in byid[j]['links'], 'Invalid buyer role')
                            links.append([j, label])
                required(row['owner'] in ('REP', ''), 'Unrecognized owner')
                p['hubspot_owner_id'] = cfg['owner']
                record = dict(id=i, object=obj, properties=p, links=links)
                previous = seen.get((obj, key))
                if previous:
                    required((p, links) == (byid[previous]['properties'], byid[previous]['links']), 'Key conflict. Review both rows before importing.')
                    alias[i] = previous
                    log.append([i, 'Duplicate', previous, 'Same normalized values and relationships'])
                else:
                    seen[obj, key] = alias[i] = i
                    records.append(record)
                    byid[i] = record
                    log.append([i, 'Ready', i, 'Owner assigned by test routing' if not row['owner'] else 'Validated'])
            except ValueError as e:
                if 'Key conflict' in str(e):
                    raise
                log.append([i, 'Hold', '', str(e)])
    return (records, log)
if __name__ == '__main__':
    (records, log) = clean(read('source.json'))
    (root / 'ready.json').write_text(json.dumps(records, indent=2, ensure_ascii=False) + '\n')
    with (root / 'decisions.csv').open('w', newline='') as out:
        w = csv.writer(out, lineterminator='\n')
        w.writerow(['Source ID', 'Decision', 'Canonical ID', 'Reason'])
        w.writerows(log)
    print(Counter((r[1] for r in log)))
