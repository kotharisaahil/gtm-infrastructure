import csv
from pathlib import Path
import unittest
from review_tasks import review, instant

class TestOverdue(unittest.TestCase):
    def setUp(self):
        with Path(__file__).with_name('task-audit.csv').open() as f:
            self.rows = list(csv.DictReader(f))
        self.now = instant("2026-12-16T11:02:00-05:00")

    def test_six_tasks_five_deals(self):
        result = list(review(self.rows, self.now))
        self.assertEqual(len(result), 6)
        self.assertEqual(len({r[0] for r in result}), 5)
        self.assertEqual({r[2] for r in result if r[4] == 'Overdue task'},
                         {r['Task ID'] for r in self.rows if r['HubSpot overdue']=='true'})

    def test_deadline_and_offset(self):
        self.assertFalse(list(review(self.rows, instant("2026-12-16T15:00:00Z"))))
        self.assertEqual(len(list(review(self.rows, instant("2026-12-16T10:00:01-05:00")))), 6)

    def test_closed_completed_future_and_missing(self):
        row = next(r for r in self.rows if r["Tasks after"]=="1")
        def reasons(**changes):
            return [r[-1] for r in review([{**row, **changes}],self.now)]
        self.assertEqual(reasons(Closed="true"),[])
        self.assertEqual(reasons(**{"Task status":"COMPLETED"}),["No upcoming action"])
        self.assertEqual(reasons(**{"Task due (UTC)":"2026-12-16T19:00:00Z"}),[])
        self.assertEqual(reasons(**{"Task due (UTC)":""}),["Task needs a due date"])
        for status in ("NOT_STARTED","IN_PROGRESS","WAITING","DEFERRED"):
            self.assertEqual(reasons(**{"Task status":status}),["Overdue task"])

    def test_incomplete_or_duplicate_input_requires_review(self):
        row=next(r for r in self.rows if r["Tasks after"]=="2")
        for sample in ([row],[row,row]):
            self.assertEqual([r[-1] for r in review(sample,self.now)],["Inspect all linked tasks"])
