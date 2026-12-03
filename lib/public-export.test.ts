import assert from "node:assert/strict";
import test from "node:test";
import { fixtureArena, fixtureModel, fixturePrice } from "./fixture-model";
import { assertPublishable, publicCatalog, toCsv, toPublicModel } from "./public-export";

test("the public record keeps measured facts and writes unknown as null", () => {
  const model = fixtureModel({
    slug: "ace",
    base: "Ace",
    org: "lab",
    open: true,
    model_license: "Apache 2.0",
    si: 88.24,
    siRank: 3,
    coverage: 0.833,
    cats: { coding: 70.14 },
    price: fixturePrice(1.5, { context_length: 128000, cache_read_per_m: 0.2 }),
    arena: { text: fixtureArena(4, { rating: 1400.2, votes: 20 }) },
    epoch: [{ benchmark: "gpqa_diamond", score: 0.5, stderr: 0.01, tested_as: "Ace", approx: false, run_date: "2026-09-01", release_date: null, log_url: null, source: "epoch", license: "CC-BY-4.0", fetched_at: "2026-11-01T00:00:00Z" }],
  });
  const row = toPublicModel(model);
  assert.equal(row.parameters, null);
  assert.equal(row.weight_class, "open-source");
  assert.equal(row.siscope.score, 88.2);
  assert.equal(row.siscope.categories.coding, 70.1);
  assert.equal(row.siscope.categories.math, null);
  assert.equal(row.arena.text?.rank, 4);
  assert.equal(row.price?.context_tokens, 128000);
  assert.equal(row.epoch[0]?.benchmark, "gpqa_diamond");
  assert.equal("benchmarks" in (row.price ?? {}), false);
  const catalog = publicCatalog([model], {
    built_at: "2026-12-02T00:00:00Z",
    last_success_at: "2026-12-02T00:00:00Z",
    sources: [{ id: "arena", name: "Arena", home: "https://arena.ai", license: "CC BY 4.0", license_url: "https://creativecommons.org/licenses/by/4.0/", attribution: "Arena", as_of: "2026-11-22" }],
  });
  assert.equal(catalog.score_version, "0.3.2");
  assert.match(catalog.method, /\/methodology$/);
  assert.equal(catalog.models[0]?.parameters, null);
  assertPublishable(catalog);
  const csv = toCsv(catalog.models);
  assert.match(csv.split("\n")[0] ?? "", /^slug,name,/);
  assert.match(csv, /^ace,/m);
  assert.equal(csv.split("\n")[1]?.split(",")[6], "");
});

test("a blocked source name cannot be published", () => {
  assert.throws(() => assertPublishable({ name: "Artificial Analysis" }), /Artificial Analysis/);
});
