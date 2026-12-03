// Writes the static JSON API. Runs before `next build`, including the daily refresh.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PUBLISH, SOURCES, allModels, builtAt, siRanked } from "../lib/data";
import { popularMatchups } from "../lib/matchups";
import { orgName } from "../lib/orgs";
import { assertPublishable, publicCatalog, toCsv } from "../lib/public-export";
import { CATEGORIES, COVERAGE_GATE, SCORE_VERSION } from "../lib/score";

const out = join(process.cwd(), "public", "api", "v0");
mkdirSync(out, { recursive: true });
const models = allModels().map((m) => ({
  slug: m.slug,
  name: m.name,
  source_name: m.raw_name,
  base: m.base,
  variant: m.variant,
  org: m.org,
  open_weights: m.open,
  model_license: m.model_license,
  siscope: { score: m.si == null ? null : Math.round(m.si * 10) / 10, rank: m.siRank, coverage: Math.round(m.coverage * 100) / 100, categories: Object.fromEntries(Object.entries(m.cats).map(([k, v]) => [k, Math.round((v as number) * 10) / 10])) },
  arena: m.arena,
  epoch: m.epoch,
  price: m.price,
  url: `https://siscope.app/models/${m.slug}`,
}));
const doc = {
  name: "SIscope models API",
  version: "v0",
  built_at: builtAt(),
  last_success_at: PUBLISH.last_success_at,
  score: { version: SCORE_VERSION, coverage_gate: COVERAGE_GATE, weights: Object.fromEntries(CATEGORIES.map((c) => [c.id, c.weight])), docs: "https://siscope.app/methodology" },
  sources: SOURCES.sources.map(({ id, name, home, license, license_url, attribution, as_of }) => ({ id, name, home, license, license_url, attribution, as_of })),
  attribution: "Please credit SIscope and the original sources listed here.",
  count: models.length,
  models,
};
writeFileSync(join(out, "models.json"), JSON.stringify(doc));
console.log(`wrote public/api/v0/models.json (${models.length} models)`);

// Small index for the header quick search: [slug, name, provider, SIscope score or null, open (1/0)].
// Sorted by score so the best matches come first; fetched lazily the first time search opens.
const idx = [...allModels()]
  .sort((a, b) => (b.si ?? -1) - (a.si ?? -1))
  .map((m) => [m.slug, m.name, orgName(m.org), m.si == null ? null : Math.round(m.si), m.open ? 1 : 0]);
writeFileSync(join(process.cwd(), "public", "search.json"), JSON.stringify(idx));
console.log(`wrote public/search.json (${idx.length} entries)`);

// Compact slug list for the request proxy. Keeps unknown /models/:slug off the streamed shell.
const slugs = allModels().map((m) => m.slug).sort();
writeFileSync(join(process.cwd(), "data", "slugs.json"), JSON.stringify(slugs, null, 2) + "\n");
console.log(`wrote data/slugs.json (${slugs.length} slugs)`);

const pairs = popularMatchups(siRanked()).map((p) => p.key);
writeFileSync(join(process.cwd(), "data", "pairs.json"), JSON.stringify(pairs, null, 2) + "\n");
console.log(`wrote data/pairs.json (${pairs.length} pairs)`);

// Exgentic is CDLA and is not copied into this file. The other three sources are the rows below.
const sources = SOURCES.sources
  .filter((s) => s.id !== "exgentic")
  .map(({ id, name, home, license, license_url, attribution, as_of }) => ({ id, name, home, license, license_url, attribution, as_of }));
const catalog = publicCatalog(allModels(), { built_at: builtAt(), last_success_at: PUBLISH.last_success_at, sources });
assertPublishable(catalog);
const v1 = join(process.cwd(), "public", "api", "v1");
const v1models = join(v1, "models");
mkdirSync(v1models, { recursive: true });
writeFileSync(join(v1, "models.json"), JSON.stringify(catalog));
for (const model of catalog.models) {
  writeFileSync(
    join(v1models, `${model.slug}.json`),
    JSON.stringify({
      api: catalog.api,
      score_version: catalog.score_version,
      method: catalog.method,
      built_at: catalog.built_at,
      last_success_at: catalog.last_success_at,
      missing: catalog.missing,
      parameters_note: catalog.parameters_note,
      price_note: catalog.price_note,
      sources: catalog.sources,
      model,
    }),
  );
}
const csvDir = join(process.cwd(), "public", "data");
mkdirSync(csvDir, { recursive: true });
writeFileSync(join(csvDir, "siscope-latest.csv"), toCsv(catalog.models));
console.log(`wrote public/api/v1 (${catalog.count} models) and public/data/siscope-latest.csv`);
