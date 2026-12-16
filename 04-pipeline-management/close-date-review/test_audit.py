from contextlib import redirect_stderr, redirect_stdout
import csv
import io
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from audit import main


FIXTURES = Path(__file__).resolve().parent


class AuditTests(unittest.TestCase):
    def run_audit(self, *args):
        output, errors = io.StringIO(), io.StringIO()
        with redirect_stdout(output), redirect_stderr(errors):
            status = main(args)
        return status, list(csv.DictReader(io.StringIO(output.getvalue()))), errors.getvalue()

    def run_tidy(self, body):
        with TemporaryDirectory() as directory:
            history = Path(directory) / "history.csv"
            history.write_text("Record ID,Close Date,Change Date\n" + body, encoding="utf-8")
            return self.run_audit(str(history), "--all-deals")

    def test_wide_history_and_open_filter(self):
        status, rows, errors = self.run_audit(
            str(FIXTURES / "history-wide.csv"),
            "--current-deals", str(FIXTURES / "current-deals.csv"),
        )
        self.assertEqual((status, errors), (0, ""))
        self.assertEqual([row["record_id"] for row in rows], ["1001", "1002"])
        self.assertEqual(rows[0], dict(
            record_id="1001", latest_history_close_date="2027-05-15", pushes="2",
            pull_ins="1", pushed_days="19", pulled_in_days="5", flagged="True",
        ))
        self.assertEqual((rows[1]["pushes"], rows[1]["flagged"]), ("0", "False"))

    def test_tidy_sorts_normalizes_and_deduplicates(self):
        status, rows, errors = self.run_tidy(
            "A,2027-05-05,2027-04-03T00:00:00Z\n"
            "A,2027-05-01,2027-04-01\n"
            "A,2027-05-01,2027-04-02\n"
            "A,2027-05-05,2027-04-02T19:00:00-05:00\n"
            "A,2027-05-08,2027-04-04\n"
        )
        self.assertEqual((status, errors), (0, ""))
        self.assertEqual((rows[0]["pushes"], rows[0]["pushed_days"]), ("2", "7"))

    def test_bad_rows_exclude_entire_record(self):
        status, rows, errors = self.run_tidy(
            "A,2027-05-01,2027-04-01\n"
            "A,2027-05-02,2027-04-01\n"
            "B,2027-02-30,2027-04-01\n"
            "C,2027-05-02,2027-04-01\n"
            "D,2027-05-02\n"
        )
        self.assertEqual(status, 1)
        self.assertEqual([row["record_id"] for row in rows], ["C"])
        for message in ("(A): conflicting values", "(B): day is out of range", "(D): row has"):
            self.assertIn(message, errors)

    def test_structural_failure_suppresses_report(self):
        with TemporaryDirectory() as directory:
            history = Path(directory) / "history.csv"
            history.write_text(
                "Record ID,Close Date,Change Date,Previous Value (1)\n", encoding="utf-8",
            )
            status, rows, errors = self.run_audit(str(history), "--all-deals")
        self.assertEqual((status, rows), (2, []))
        self.assertIn("missing paired columns", errors)


if __name__ == "__main__":
    unittest.main()
