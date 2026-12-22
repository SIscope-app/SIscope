"""Epoch runs stay on the effort that was tested. A sibling effort is not a match."""
import os
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ.setdefault("SISCOPE_RETRY_SLEEP_S", "0")

from epoch_match import accept, epoch_parts, strip_release_tags  # noqa: E402
from common import base_key  # noqa: E402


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

    def test_together_host_and_fp8_are_the_same_release(self):
        name, suf, dates = epoch_parts("kimi-k3.1-pro-together_max")
        self.assertEqual(base_key(name), base_key("Kimi K3.1 Pro"))
        self.assertEqual(suf, "max")
        self.assertEqual(dates, set())
        name, suf, dates = epoch_parts("Llama-4-Maverick-17B-128E-Instruct-FP8")
        self.assertEqual(base_key(name), base_key("Llama 4 Maverick 17B 128E Instruct"))
        self.assertIsNone(suf)

    def test_mmdd_suffix_is_a_snapshot_date_not_part_of_the_key(self):
        name, suf, dates = epoch_parts("deepseek-v4-pro-0813_max")
        self.assertEqual(base_key(name), base_key("DeepSeek-V4-Pro"))
        self.assertEqual(suf, "max")
        self.assertEqual(dates, {"0813"})
        kept, dates = strip_release_tags("qwen3-30b-a3b-instruct-2507")
        self.assertEqual(kept, "qwen3-30b-a3b-instruct-2507")
        self.assertEqual(dates, set())

    def test_dated_epoch_run_does_not_attach_to_an_undated_arena_sibling(self):
        ok, why = accept("DeepSeek-V4-Pro", None, "deepseek-v4-pro-0813_none", True, False)
        self.assertFalse(ok)
        self.assertIn("dated snapshot", why)
        ok, why = accept("DeepSeek-V4.1-Flash-20261017 (Max)", "Max", "deepseek-v4.1-flash-1017_max", True, False)
        self.assertTrue(ok)


if __name__ == "__main__":
    unittest.main()
