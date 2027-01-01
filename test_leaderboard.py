"""Check the published v0.2 downloads without accessing any private tasks."""

import csv
import json
from collections import Counter, defaultdict
from decimal import Decimal
from hashlib import sha256
from pathlib import Path
from unittest import TestCase

DOCS = Path(__file__).resolve().parent / "docs"
# Fresh, cache read, cache write and output, in USD per million tokens.
RATES = {
    "Claude Opus 5.6 · medium": (4, 0.20, 5, 20),
    "GPT-6.3 Astra · medium": (8, 0.4, 0, 40),
    "GPT-6.2 Sol · medium": (2, 0.1, 0, 10),
    "GPT-6 Luna · max": (0.1, 0.01, 0, 0.5),
    "Mistral 5 Flash": (0.21, 0.025, 0, 0.60),
    "Mistral 5 Nano": (0.105, 0.0125, 0, 0.30),
    "SWE-2.1 Medium": (2, 0.2, 0, 10),
    "Composer 2.5": (0.5, 0.2, 0, 2.5),
    "Grok 4.7": (2, 0.5, 0, 6),
}
LIMITS = {"Claude Opus 5.6 · medium": 66}


class LeaderboardTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = json.loads((DOCS / "results.json").read_bytes())

    def test_coverage(self):
        expected = {
            (m, f"QL-{n:03d}") for m in RATES for n in range(1, LIMITS.get(m, 150) + 1)
        }
        keys = [(r["model"], r["task"]) for r in self.rows]
        self.assertEqual(len(keys), 1266)
        self.assertEqual(len(keys), len(set(keys)))
        self.assertEqual(set(keys), expected)
        suites = defaultdict(set)
        tasks = {}
        for r in self.rows:
            t = r["task"]
            suites[r["suite"]].add(t)
            identity = (r["suite"], r["topic"])
            self.assertEqual(tasks.setdefault(t, identity), identity)
        self.assertEqual(len(suites), 15)
        self.assertEqual({len(group) for group in suites.values()}, {10})
        self.assertEqual(suites["Dislocation"], {f"QL-{i}" for i in range(141, 151)})

    def test_history(self):
        old = self.rows[:1116]
        self.assertEqual(len(old), 1116)
        raw = (json.dumps(old, indent=2, allow_nan=False) + "\n").encode()
        self.assertEqual(
            sha256(raw).hexdigest(),
            "b3a803b767eee1941c4994229cc63d2ea5bfccd5daa21de2068003660eb78e84",
        )
        self.assertEqual(
            [(r["model"], r["task"]) for r in self.rows if r["status"] != r["replay"]],
            [("Composer 2.5", "QL-077")],
        )

    def test_dislocation(self):
        new = [r for r in self.rows if r["suite"] == "Dislocation"]
        self.assertEqual(len(new), 80)
        self.assertEqual(
            Counter(r["stop"] for r in new),
            {"completed": 65, "timeout": 12, "cancelled": 3},
        )
        self.assertEqual(
            Counter(r["model"] for r in new if r["status"] == "passed"),
            {
                "GPT-6.3 Astra · medium": 10,
                "GPT-6.2 Sol · medium": 6,
                "GPT-6 Luna · max": 1,
                "Mistral 5 Nano": 1,
                "Mistral 5 Flash": 2,
            },
        )
        self.assertEqual(
            [(r["model"], r["task"]) for r in new if r["retry"]],
            [("Grok 4.7", "QL-141")],
        )
        for r in new:
            self.assertEqual(r.keys(), self.rows[0].keys())
            self.assertEqual(r["target_met"], r["status"] == "passed")
            self.assertEqual(r["completed"], r["stop"] == "completed")
            self.assertEqual(r["partial"], r["stop"] == "timeout")
            self.assertTrue(0 <= r["seconds"] <= 2700)

    def test_nano(self):
        rows = [r for r in self.rows if r["model"] == "Mistral 5 Nano"]
        self.assertEqual(sum(r["status"] == "passed" for r in rows), 101)
        self.assertEqual(sum(r["tokens"] for r in rows), 467506948)
        self.assertEqual(
            [r["task"] for r in rows if r["partial"]], ["QL-120", "QL-148"]
        )

    def test_mistral_comparison(self):
        rows = {(r["model"], r["task"]): r for r in self.rows}
        with (DOCS / "mistral-high.csv").open(newline="") as f:
            pairs = list(csv.DictReader(f))
        self.assertEqual(
            [r["task"] for r in pairs], [f"QL-{i:03d}" for i in range(1, 151)]
        )
        for row in pairs:
            for m in ("nano", "flash"):
                source = rows["Mistral 5 " + m.title(), row["task"]]
                for k, v in row.items():
                    if k.startswith(m + "_") or k in ("topic", "suite"):
                        self.assertEqual(v, str(source[k.removeprefix(m + "_")]))
        self.assertEqual(sum(r["flash_status"] == "passed" for r in pairs), 109)
        self.assertEqual(sum(int(r["flash_tokens"]) for r in pairs), 714784032)
        self.assertEqual(sum(r["flash_partial"] == "True" for r in pairs), 15)
        self.assertEqual(
            [r["task"] for r in pairs if r["flash_retry"] == "True"], ["QL-113"]
        )

    def test_counters(self):
        missing = []
        for row in self.rows:
            if row["tokens"] is None:
                missing.append((row["model"], row["task"]))
                self.assertIsNone(row["usd"])
                self.assertTrue(row["partial"])
                continue
            buckets = [row[k] for k in ("fresh", "cached", "cache_write", "output")]
            self.assertTrue(all(type(n) is int and n >= 0 for n in buckets))
            self.assertEqual(sum(buckets), row["tokens"])
            rates = RATES[row["model"]]
            self.assertTrue(rates[2] or buckets[2] == 0)
            price = (
                sum(
                    n * Decimal(str(rate))
                    for n, rate in zip(buckets, rates, strict=True)
                )
                / 1_000_000
            )
            self.assertEqual(
                price, Decimal(str(row["usd"])), (row["task"], row["model"])
            )
        self.assertEqual(missing, [("Grok 4.7", "QL-128")])

    def test_downloads_match(self):
        with (DOCS / "results.csv").open(newline="") as f:
            for obj, record in zip(self.rows, csv.DictReader(f), strict=True):
                data = obj.copy()
                checkpoints = data.pop("checkpoints") or {}
                for minute in ("5", "15", "30", "45"):
                    data["at_" + minute] = checkpoints.get(minute)
                self.assertEqual(
                    record, {k: "" if v is None else str(v) for k, v in data.items()}
                )
