import unittest
from forecast import forecast, snapshot


class ForecastTests(unittest.TestCase):
    def test_baseline(self):
        count, booked, deals, missing = forecast(*snapshot())
        self.assertEqual((count, len(deals), len(missing)), (5, 4, 1))
        self.assertEqual(booked, {"2026-12": 90000})
        self.assertEqual(sum(d[2] for d in deals), 278000)
        self.assertEqual(sum(d[3] for d in deals), 168950)
        self.assertIn("Warehouse migration", missing[0])

    def test_move_largest_deal_to_next_quarter(self):
        deals, stages = snapshot()
        freight = next(d for d in deals if "Freight audit" in d["dealname"])
        freight["closedate"] = "2027-04-01"
        count, _, priced, gaps = forecast(deals, stages)
        self.assertEqual(sum(d[3] for d in priced), 72950)
        self.assertEqual((count, len(gaps)), (5, 1))
