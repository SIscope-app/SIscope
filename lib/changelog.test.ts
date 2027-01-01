import assert from "node:assert/strict";
import test from "node:test";
import { buildChangelog } from "./changelog";
import { frontierByLab } from "./frontier";
import { modelReleaseDate } from "./release";
import { fixtureModel } from "./fixture-model";

test("changelog groups snapshot changes by date, newest first", () => {
  const entries = buildChangelog([
    { kind: "up", date: "2026-12-28", text: "Gemini 3.6 Flash climbs 2 places" },
    { kind: "new_entry", date: "2026-12-29", text: "Claude Opus 5.6 joins the coding board at #2" },
    { kind: "holds_leader", date: "2026-12-28", text: "GPT-6.3 Astra holds #1" },
  ]);
  assert.equal(entries[0].date, "2026-12-29");
  assert.match(entries[0].lines[0], /Claude Opus 5.6/);
  assert.equal(entries[1].date, "2026-12-28");
  assert.equal(entries[1].lines[0], "GPT-6.3 Astra holds #1");
});

test("release date prefers Epoch, then Arena history, then OpenRouter listing", () => {
  const epoch = fixtureModel({
    slug: "ace",
    base: "Ace",
    epoch: [{ benchmark: "gpqa_diamond", score: 0.5, stderr: 0.01, tested_as: "Ace", approx: false, run_date: "2026-09-01", release_date: "2026-11-02", log_url: null, source: "epoch", license: "CC-BY-4.0", fetched_at: "2026-11-01T00:00:00Z" }],
    history: { text: [["2026-12-01", 1400, 10]] },
  });
  assert.equal(modelReleaseDate(epoch), "2026-11-02");
  const hist = fixtureModel({ slug: "hist", base: "Hist", history: { text: [["2026-12-01", 1400, 10]] } });
  assert.equal(modelReleaseDate(hist), "2026-12-01");
});

test("frontier keeps a lab's running maximum", () => {
  const a = fixtureModel({ slug: "a", base: "A", org: "openai", si: 70, history: { text: [["2026-11-01", 1400, 4]] } });
  const b = fixtureModel({ slug: "b", base: "B", org: "openai", si: 80, history: { text: [["2026-12-01", 1500, 1]] } });
  const c = fixtureModel({ slug: "c", base: "C", org: "openai", si: 75, history: { text: [["2026-12-10", 1490, 2]] } });
  const series = frontierByLab([a, b, c], ["openai"]);
  assert.deepEqual(series[0].points.map((p) => p.slug), ["a", "b"]);
});
