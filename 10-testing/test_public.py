"""Check public template boundaries. This cannot replace a manual release review."""
import csv
import json
from pathlib import Path
import re
import unittest


ROOT = Path(__file__).resolve().parents[1]


class ReleaseTests(unittest.TestCase):
    def test_document_links(self):
        for doc in ROOT.glob("**/*.md"):
            for target in re.findall(r"\]\(([^)]+)\)", doc.read_text()):
                self.assertFalse(target.startswith(("/", "http", "file:", "sandbox:")), target)
                path = (doc.parent / target).resolve()
                self.assertTrue(path.is_relative_to(ROOT) and path.exists(), (doc, target))

    def test_unbound_workflows(self):
        files = list(ROOT.glob("0*/*.n8n.json"))
        self.assertEqual(len(files), 4)
        for path in files:
            raw = path.read_text()
            graph = json.loads(raw)
            self.assertNotIn("pinData", graph)
            self.assertIn("DEMO_PORTAL", raw)
            for node in graph["nodes"]:
                self.assertNotIn("credentials", node)
                table = node["parameters"].get("dataTableId")
                if table:
                    self.assertIn(table["value"], ["ACCOUNT_REVIEW", "SOURCE_REGISTER", "JOB_INBOX"])

    def test_example_domains_and_ids(self):
        for path in ROOT.glob("**/*"):
            if not path.is_file() or ".git" in path.parts or path.suffix not in {
                    ".md", ".json", ".csv", ".cjs", ".js", ".py", ".yml"}:
                continue
            body = path.read_text()
            self.assertNotRegex(body, r"\b\d{11,}\b", str(path))
            for domain in re.findall(r"[\w.+-]+@([\w.-]+\.[a-zA-Z]+)", body):
                self.assertTrue(domain.lower().endswith((".test", ".example.com")) or
                                domain.lower() == "example.com", str(path))

    def test_cross_file_deal_identity(self):
        records = json.loads((ROOT / "02-data-migration/observed.json").read_text())
        deals = {r["record"]: r["properties"] for r in records if r["object"] == "deals"}
        with (ROOT / "04-pipeline-management/task-audit.csv").open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual(set(deals), {r["Deal ID"] for r in rows})
        for row in rows:
            deal = deals[row["Deal ID"]]
            self.assertEqual(row["Name"], deal["dealname"])
            self.assertEqual(row["Stage ID"], deal["dealstage"])
