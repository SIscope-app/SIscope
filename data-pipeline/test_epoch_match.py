"""Epoch runs stay on the effort that was tested. A sibling effort is not a match."""
import os
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ.setdefault("SISCOPE_RETRY_SLEEP_S", "0")

from epoch_match import accept  # noqa: E402


class EpochMatchTest(unittest.TestCase):
    def test_xhigh_run_does_not_attach_to_high(self):
        ok, why = accept("Gemini 4 Neon (High)", "High", "gemini-4-neon_xhigh", True, False)
        self.assertFalse(ok)
        self.assertEqual(why, "different effort")

    def test_max_run_stays_on_max(self):
        ok, why = accept("Claude Fable 5.2 (Max)", "Max", "claude-fable-5-2_max", True, False)
        self.assertTrue(ok)
        self.assertEqual(why, "same effort")

    def test_undated_default_run_can_attach_to_the_base_entry(self):
        ok, why = accept("Plain Model", None, "plain-model", False, False)
        self.assertTrue(ok)
        self.assertEqual(why, "both default")

    def test_named_effort_does_not_attach_to_a_base_entry_that_names_no_effort(self):
        ok, why = accept("Plain Model", None, "plain-model_high", True, False)
        self.assertFalse(ok)
        self.assertIn("named effort", why)


if __name__ == "__main__":
    unittest.main()
