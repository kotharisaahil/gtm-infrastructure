from clean import read, clean, usd
from reconcile import compare
from collections import Counter
import unittest

class Tests(unittest.TestCase):

    def setUp(self):
        self.raw = read('source.json')
        (self.plan, self.log) = clean(self.raw)
        self.rows = {r['id']: r for r in self.plan}

    def test_coverage(self):
        self.assertEqual(Counter((r[1] for r in self.log)), {'Ready': 20, 'Hold': 10, 'Duplicate': 5})
        self.assertEqual(sum((len(r['links']) for r in self.plan)), 29)
        self.assertEqual(len(set((r[0] for r in self.log))), 35)

    def test_normalize(self):
        self.assertEqual(self.rows['A1']['properties']['domain'], 'northwind-foods.test')
        self.assertEqual(self.rows['C1']['properties']['email'], 'maya.vale.northwind@example.com')
        self.assertEqual(self.rows['D4']['links'], [['A1', 'Primary'], ['C1', 'Champion'], ['C2', 'Technical evaluator'], ['A5', 'Implementation partner']])
        self.assertEqual(self.rows['A1']['properties']['primary_erp'], 'sap')
        self.assertEqual(self.rows['D4']['properties']['erp_in_scope'], 'netsuite')

    def test_role_change(self):
        actual = read('observed.json')
        self.assertEqual(set(compare(self.plan, actual).values()), {'Skip'})
        next((x for x in actual if x['source'] == 'D4'))['labels'][0][1] = 'Invalid'
        self.assertIn('role labels', compare(self.plan, actual)['D4'])

    def test_safe_money(self):
        self.assertEqual(usd('75k'), usd('$75,000'))
        for a in ('75,0', '0', '1.5M', '-80', '??'):
            with self.assertRaises(ValueError):
                usd(a)

    def test_missing(self):
        self.assertEqual({x[0] for x in self.log if x[1] == 'Hold'}, set('A8 A9 C11 C12 C13 D9 D10 D11 D12 D13'.split()))
        self.assertNotIn('amount', self.rows['D1']['properties'])

    def test_collision(self):
        self.raw['deals'][7]['amount'] = '80k'
        with self.assertRaisesRegex(ValueError, 'Key conflict'):
            clean(self.raw)

    def test_missing_fields(self):
        for (j, k) in [(1, 'description'), (2, 'erp'), (2, 'kind'), (3, 'criteria'), (3, 'target'), (3, 'technical'), (4, 'close'), (5, 'amount'), (5, 'close'), (6, 'loss')]:
            raw = read('source.json')
            raw['deals'][j][k] = ''
            self.assertIn('D' + str(j + 1), [x[0] for x in clean(raw)[1] if x[1] == 'Hold'])

    def test_replay(self):
        actual = [dict(source=x['id'], object=x['object'], record=str(i), properties=dict(x['properties']), labels=x['links'], targets=[t[0] for t in x['links']]) for (i, x) in enumerate(self.plan)]
        self.assertEqual(set(compare(self.plan, actual).values()), {'Skip'})
        actual[-1]['targets'].clear()
        actual[-2]['properties']['amount'] = '1'
        self.assertEqual(compare(self.plan, actual)['D7'], 'Review relationships')
        self.assertEqual(compare(self.plan, actual)['D6'], 'Review amount')
        with self.assertRaises(ValueError):
            compare(self.plan, actual + actual[:1])
if __name__ == '__main__':
    unittest.main()
