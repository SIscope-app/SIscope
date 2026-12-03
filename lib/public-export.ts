/**
 * Public snapshot for /api/v1 and the CSV download.
 * Only fields our sources let us republish: Arena and Epoch (CC BY 4.0),
 * OpenRouter list prices and context length, and the SIscope score derived from those.
 * Parameter count is always null: no source in the snapshot publishes one.
 */
import type { Enriched } from "./data";
import { weightClass, type WeightClass } from "./license";
import { CATEGORIES, SCORE_VERSION, type CategoryId } from "./score";
import type { ArenaBlock, EpochResult } from "./types";

export type PublicSource = {
  id: string;
  name: string;
  home: string;
  license: string;
  license_url: string;
  attribution: string;
  as_of: string;
};

export type PublicBoard = {
  rank: number;
  rating: number | null;
  score: number | null;
  lo: number;
  hi: number;
  votes: number | null;
  sessions: number | null;
  date: string;
  board_size: number;
};

export type PublicModel = {
  slug: string;
  name: string;
  org: string;
  open_weights: boolean;
  weight_class: WeightClass;
  model_license: string | null;
  /** Always null. No source publishes a verified parameter count. */
  parameters: null;
  siscope: {
    score: number | null;
    rank: number | null;
    coverage: number | null;
    categories: Record<CategoryId, number | null>;
  };
  arena: {
    text: PublicBoard | null;
    webdev: PublicBoard | null;
    vision: PublicBoard | null;
    agent: PublicBoard | null;
    text_categories: Record<string, { rank: number; rating: number }>;
  };
  epoch: { benchmark: string; score: number; stderr: number | null; run_date: string | null; release_date: string | null; approx: boolean }[];
  price: {
    input_per_m: number;
    output_per_m: number;
    blended_per_m: number;
    /** Cache-read list price, when OpenRouter published one. Otherwise null. */
    cache_read_per_m: number | null;
    context_tokens: number | null;
    as_of: string;
  } | null;
  url: string;
};

export type PublicCatalog = {
  api: "v1";
  score_version: string;
  method: string;
  built_at: string;
  last_success_at: string;
  /** How a missing value is written. */
  missing: "null";
  parameters_note: string;
  price_note: string;
  sources: PublicSource[];
  count: number;
  models: PublicModel[];
};

const SITE = "https://siscope.app";

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function board(b: ArenaBlock | undefined): PublicBoard | null {
  if (!b) return null;
  return {
    rank: b.rank,
    rating: b.rating ?? null,
    score: b.score ?? null,
    lo: b.lo,
    hi: b.hi,
    votes: b.votes ?? null,
    sessions: b.sessions ?? null,
    date: b.date,
    board_size: b.board_size,
  };
}

function epochRow(row: EpochResult) {
  return {
    benchmark: row.benchmark,
    score: row.score,
    stderr: row.stderr,
    run_date: row.run_date,
    release_date: row.release_date ?? null,
    approx: row.approx,
  };
}

export function toPublicModel(m: Enriched): PublicModel {
  const license = (m.model_license ?? "").trim();
  const categories = Object.fromEntries(CATEGORIES.map((c) => [c.id, m.cats[c.id] == null ? null : round1(m.cats[c.id]!)])) as Record<CategoryId, number | null>;
  const cats: Record<string, { rank: number; rating: number }> = {};
  for (const [key, value] of Object.entries(m.arena.text_categories?.cats ?? {})) {
    if (value && typeof value.rating === "number" && typeof value.rank === "number") cats[key] = { rank: value.rank, rating: value.rating };
  }
  return {
    slug: m.slug,
    name: m.name,
    org: m.org,
    open_weights: m.open,
    weight_class: weightClass(m.open, m.model_license),
    model_license: license && license !== "-" ? license : null,
    parameters: null,
    siscope: {
      score: m.si == null ? null : round1(m.si),
      rank: m.siRank,
      coverage: m.si == null ? null : Math.round(m.coverage * 100) / 100,
      categories,
    },
    arena: {
      text: board(m.arena.text),
      webdev: board(m.arena.webdev),
      vision: board(m.arena.vision),
      agent: board(m.arena.agent),
      text_categories: cats,
    },
    epoch: m.epoch.map(epochRow),
    price: m.price
      ? {
          input_per_m: m.price.input_per_m,
          output_per_m: m.price.output_per_m,
          blended_per_m: m.price.blended_per_m,
          cache_read_per_m: m.price.cache_read_per_m ?? null,
          context_tokens: m.price.context_length,
          as_of: m.price.as_of,
        }
      : null,
    url: `${SITE}/models/${m.slug}`,
  };
}

export function publicCatalog(models: Enriched[], meta: { built_at: string; last_success_at: string; sources: PublicSource[] }): PublicCatalog {
  const rows = models.map(toPublicModel);
  return {
    api: "v1",
    score_version: SCORE_VERSION,
    method: `${SITE}/methodology`,
    built_at: meta.built_at,
    last_success_at: meta.last_success_at,
    missing: "null",
    parameters_note: "parameters is null on every model. No source in this snapshot publishes a verified parameter count. Do not infer one from the model name.",
    price_note: "Prices are OpenRouter list prices in USD per 1M tokens. blended_per_m assumes three input tokens per output token. A null price is unknown, not free.",
    sources: meta.sources,
    count: rows.length,
    models: rows,
  };
}

/** Throws if the document names a source we are not allowed to republish. */
export function assertPublishable(doc: unknown): void {
  const text = JSON.stringify(doc);
  if (/artificial analysis/i.test(text)) throw new Error("Refusing to publish Artificial Analysis data");
}

function csvCell(value: string | number | boolean | null): string {
  if (value == null) return "";
  const s = String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

const CSV_COLUMNS: { key: string; get: (m: PublicModel) => string | number | boolean | null }[] = [
  { key: "slug", get: (m) => m.slug },
  { key: "name", get: (m) => m.name },
  { key: "org", get: (m) => m.org },
  { key: "open_weights", get: (m) => m.open_weights },
  { key: "weight_class", get: (m) => m.weight_class },
  { key: "model_license", get: (m) => m.model_license },
  { key: "parameters", get: (m) => m.parameters },
  { key: "score", get: (m) => m.siscope.score },
  { key: "rank", get: (m) => m.siscope.rank },
  { key: "coverage", get: (m) => m.siscope.coverage },
  ...CATEGORIES.map((c) => ({ key: c.id, get: (m: PublicModel) => m.siscope.categories[c.id] })),
  { key: "arena_text_rank", get: (m) => m.arena.text?.rank ?? null },
  { key: "arena_text_rating", get: (m) => m.arena.text?.rating ?? null },
  { key: "price_input_per_m", get: (m) => m.price?.input_per_m ?? null },
  { key: "price_output_per_m", get: (m) => m.price?.output_per_m ?? null },
  { key: "price_blended_per_m", get: (m) => m.price?.blended_per_m ?? null },
  { key: "context_tokens", get: (m) => m.price?.context_tokens ?? null },
];

/** Blank cells are unknown, not zero. */
export function toCsv(models: PublicModel[]): string {
  const header = CSV_COLUMNS.map((c) => c.key).join(",");
  const lines = models.map((m) => CSV_COLUMNS.map((c) => csvCell(c.get(m))).join(","));
  return [header, ...lines].join("\n") + "\n";
}
