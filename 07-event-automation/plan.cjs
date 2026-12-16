// Pure planning function shared by the CLI and the n8n Code node.
// One event per workbook. Treat all IDs as text. Never update existing properties.

function plan({ rows, contacts, companies, members }) {
    const clean = x => String(x ?? '').normalize('NFC').trim().replace(/\s+/g, ' ');
    const lower = x => clean(x).toLowerCase();
    const company = x => lower(x).replace(/^\[test\]\s*/, '');
    const person = x => clean(x).replace(/\b[A-Z]{2,}\b/g, w => w[0] + w.slice(1).toLowerCase());
    const byId = new Map(companies.map(({ id, properties: p }) => [String(id), p]));
    const emails = new Map(), domains = new Map(), attended = new Set(members.map(String));
    function add(map, k, val) {
        if (!k)
            return;
        if (!map.has(k))
            map.set(k, []);
        map.get(k).push(val);
    }
    for (const c of contacts) {
        const p = c.properties;
        for (const e of new Set([p.email, ...(p.hs_additional_emails || '').split(';')].map(lower)))
            add(emails, e, c);
    }
    for (const [id, c] of byId)
        add(domains, lower(c.verified_routing_domain), id);
    function route(p) {
        if (p.type === 'PARTNER')
            return 'Partner';
        if (p.lifecyclestage === 'customer')
            return 'Customer';
        if (+p.hs_num_open_deals > 1)
            return 'Multiple deals';
        if (+p.hs_num_open_deals === 1)
            return 'Open deal';
        return 'Account';
    }
    const ids = new Set(), groups = new Map();
    const data = rows.filter(r => r.some(clean)).map(r => {
        const [key, first, last, email, org, title, status] = Array.from({ length: 7 }, (_, i) => clean(r[i]));
        if (!/^[A-Za-z0-9_-]{1,40}$/.test(key) || ids.has(key))
            throw Error('Missing or repeated input ID. Fix the source before running.');
        ids.add(key);
        const item = {
            key, email: lower(email), first: person(first), last: person(last), org, title, status
        };
        if (status === 'Attended')
            add(groups, item.email, item);
        return item;
    });
    if (data.length > 200)
        throw Error('Batch exceeds 200 rows. Split the input.');
    return data.map(a => {
        const { key, first, last, email, org, title, status } = a;
        const out = {
            key, email, account: '', route: '', id: '', companyId: '', action: 'Review', reason: ''
        };
        const finish = (action, reason) => ({ ...out, action, reason });
        const hold = reason => finish('Review', reason);
        if (status === 'Registered' || status === 'No show')
            return finish('Skipped', 'Attendance unconfirmed');
        if (status !== 'Attended')
            return hold('Confirm attendance status');
        if ([first, last, email, org, title].some(x => /^[=+@-]/.test(x) || x.length > 150))
            return hold('Check unsafe or oversized input');
        if (!/^[a-z0-9][a-z0-9._%+-]*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(email) || email.includes('..') || email.includes('.@'))
            return hold('Correct the email address');
        if (!first || !last || !org)
            return hold('Supply name and company');
        const same = groups.get(email);
        if (same.some(b => lower(b.first) !== lower(first) || lower(b.last) !== lower(last) || company(b.org) !== company(org) || lower(b.title) !== lower(title)))
            return hold('Conflicting rows for this email');
        if (same[0] !== a)
            return finish('Duplicate', 'Already listed on ' + same[0].key);
        const matches = emails.get(email) || [], ids = domains.get(email.split('@')[1]) || [];
        if (matches.length > 1 || ids.length > 1)
            return hold('Ambiguous CRM match');
        const contact = matches[0], p = contact?.properties;
        if (p && (lower(p.firstname) !== lower(first) || lower(p.lastname) !== lower(last)))
            return hold('Check existing contact name');
        const cid = String(p?.associatedcompanyid || '');
        if (contact && !cid)
            return hold('Verify existing company link');
        if (cid && ids.length && cid !== ids[0])
            return hold('Domain conflicts with CRM link');
        const companyId = cid || ids[0], account = byId.get(companyId);
        if (!account)
            return hold('Verify account and email domain');
        if (company(account.name) !== company(org))
            return hold('Resolve company mismatch');
        out.companyId = companyId;
        out.account = clean(account.name).replace(/^\[TEST\] /, '');
        out.route = route(account);
        if (contact) {
            out.id = String(contact.id);
            if (attended.has(out.id))
                return finish('Recorded', 'Already in the event segment');
            return finish('Existing', 'Add attendance only');
        }
        if (account.type === 'PARTNER')
            return hold('Verify new partner manually');
        return { ...finish('New', 'Create Lead and add attendance'), properties: {
                firstname: first, lastname: last, email, ...(title ? { jobtitle: title } : {}), lifecyclestage: 'lead'
            } };
    });
}

function resultRows(items) {
    return items.map(x => [x.key, x.email, x.action, x.account, x.route, x.reason, x.id]);
}
module.exports = { plan, resultRows };
