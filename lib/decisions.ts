/**
 * Homepage and compare defaults. Three distinct cards: overall, open-weight, and value.
 */
import { allModels, siRanked, type Enriched } from "./data";
import { measuredAndMissing, settingLabel, compareDefaultSlugs } from "./present";
import { fmtDate, fmtPrice } from "./format";
import { CHEAP_MAX, VALUE_MIN_SI } from "./tasks";
import { formatScore } from "./facts";
import { headlineEligible } from "./score";

export type DecisionCard = {
  kind: "overall" | "open" | "value" | "coding";
  kicker: string;
  rankKind: string;
  slug: string;
  href: string;
  base: string;
  variant: string | null;
  name: string;
  org: string;
  open: boolean;
  score: string;
  unit: string;
  reason: string;
  limit: string;
  /** One sentence shown on the card. The longer reason stays behind “Why”. */
  whyLine: string;
  /** Rank line. Kept short so it is not mistaken for the reason. */
  glance: string;
  /** Quiet source date. Empty when that card has no dated source. */
  asof: string;
};

export type Decisions = {
  overall: DecisionCard;
  open: DecisionCard;
  value: DecisionCard;
  coding: DecisionCard | null;
  compareSlugs: string[];
  compareHref: string;
  rankedCount: number;
  trackedCount: number;
};

const VALUE_CAPS = [CHEAP_MAX, 3, 10];
const VALUE_FLOORS = [VALUE_MIN_SI, 60];

function cardBase(kind: DecisionCard["kind"], m: Enriched, kicker: string, rankKind: string, score: string, unit: string, whyLine: string, glance: string, reason: string, limit: string, asof: string): DecisionCard {
  return {
    kind,
    kicker,
    rankKind,
    slug: m.slug,
    href: `/models/${m.slug}`,
    base: m.base,
    variant: m.variant,
    name: settingLabel(m.base, m.variant),
    org: m.org,
    open: m.open,
    score,
    unit,
    whyLine,
    glance,
    reason,
    limit,
    asof,
  };
}

function overallGlance(m: Enriched, total: number): string {
  const arena = m.arena.text ? `Arena text #${m.arena.text.rank}` : "no Arena text rank";
  return `#${m.siRank} of ${total} · ${arena}`;
}

function gapLimit(m: Enriched): string {
  const { missing } = measuredAndMissing(m.cats);
  if (!missing.length) return "Every score category has a measured result.";
  return `Not measured: ${missing.join(", ")}. A missing result is not a zero.`;
}

function capText(cap: number): string {
  return cap < 1 ? cap.toFixed(2) : String(cap);
}

function pickOpen(ranked: Enriched[], overall: Enriched): { m: Enriched; role: "best" | "next" | "fallback" } {
  const rest = ranked.filter((m) => m.slug !== overall.slug);
  const open = rest.find((m) => m.open && headlineEligible(m.comp)) ?? rest.find((m) => m.open);
  if (!open) return { m: rest[0] ?? overall, role: "fallback" };
  const absolute = ranked.find((m) => m.open && headlineEligible(m.comp)) ?? ranked.find((m) => m.open);
  return { m: open, role: absolute?.slug === open.slug ? "best" : "next" };
}

function pickCoding(ranked: Enriched[]): Enriched | null {
  const measured = ranked.filter((m) => m.cats.coding != null);
  const eligible = measured.filter((m) => headlineEligible(m.comp));
  const list = eligible.length ? eligible : measured;
  return [...list].sort((a, b) => b.cats.coding! - a.cats.coding! || (b.si ?? 0) - (a.si ?? 0))[0] ?? null;
}

function pickValue(ranked: Enriched[], taken: Set<string>): { m: Enriched; cap: number | null; floor: number } | null {
  const priced = ranked.filter((m) => m.price && m.price.blended_per_m > 0 && !taken.has(m.slug));
  const passes: { cap: number; floor: number }[] = [];
  for (const cap of VALUE_CAPS) for (const floor of VALUE_FLOORS) passes.push({ cap, floor });
  for (const cap of VALUE_CAPS) passes.push({ cap, floor: 0 });
  for (const { cap, floor } of passes) {
    const hits = priced.filter((m) => (m.si ?? 0) >= floor && m.price!.blended_per_m <= cap);
    hits.sort((a, b) => b.si! - a.si! || a.price!.blended_per_m - b.price!.blended_per_m);
    if (hits[0]) return { m: hits[0], cap, floor };
  }
  const cheapest = [...priced].sort((a, b) => a.price!.blended_per_m - b.price!.blended_per_m)[0];
  return cheapest ? { m: cheapest, cap: null, floor: 0 } : null;
}

export function buildDecisions(ranked: Enriched[] = siRanked(), pool: Enriched[] = allModels()): Decisions {
  const eligible = ranked.filter((m) => headlineEligible(m.comp));
  const list = eligible.length ? eligible : ranked;
  const overallM = list[0];
  const n = ranked.length;
  const opened = pickOpen(list, overallM);
  const openM = opened.m;
  const taken = new Set([overallM.slug, openM.slug]);
  const valued = pickValue(list, taken) ?? pickValue(ranked, taken);
  const valueM = valued?.m ?? ranked.find((m) => !taken.has(m.slug)) ?? overallM;
  const valueCap = valued?.cap ?? null;
  const valueFloor = valued?.floor ?? 0;

  const overallBits = [`SIscope score ${formatScore(overallM.si)} out of 100, ranked #${overallM.siRank} of ${n}.`];
  if (overallM.arena.text) overallBits.push(`Arena text Elo is ${Math.round(overallM.arena.text.rating ?? 0)}, rank #${overallM.arena.text.rank} of ${overallM.arena.text.board_size}. Elo is a separate human-vote rating.`);
  else overallBits.push("This setting is not on the Arena text board.");

  const openKicker = opened.role === "best" ? "Best open weights" : opened.role === "next" ? "Next open weights" : "Next scored model";
  const openReason = opened.role === "fallback"
    ? `No other open-weight model cleared the headline rule, so this card shows the next scored model at ${formatScore(openM.si)}.`
    : opened.role === "next"
      ? `The overall pick is already open-weight, so this is the next open-weight model at ${formatScore(openM.si)}.`
      : `Highest open-weight SIscope score: ${formatScore(openM.si)}.`;

  const primary = valueCap === CHEAP_MAX && valueFloor === VALUE_MIN_SI;
  const capLabel = valueCap == null ? "Lowest list price" : `At or under $${capText(valueCap)}/1M blended`;
  const valueReason = primary
    ? `Highest SIscope score (${valueM.si!.toFixed(0)}) listed at or under $${CHEAP_MAX} blended per 1M, with a score of at least ${VALUE_MIN_SI}.`
    : `Nothing scored ${VALUE_MIN_SI} or higher is listed at $${CHEAP_MAX} or less blended per 1M, so this card uses ${valueCap == null ? "the lowest list price among scored models" : `a cap of $${capText(valueCap)} blended per 1M`}${valueFloor ? ` and a score of at least ${valueFloor}` : ""}.`;
  const priceBit = valueM.price ? ` Listed at ${fmtPrice(valueM.price.blended_per_m)} blended per 1M (${fmtPrice(valueM.price.input_per_m)} in / ${fmtPrice(valueM.price.output_per_m)} out).` : "";

  const codingM = pickCoding(list) ?? pickCoding(ranked);
  const codingReason = codingM
    ? `Highest coding score: ${formatScore(codingM.cats.coding)} out of 100. That score combines Arena WebDev, Arena coding prompts, and Epoch SWE-bench Verified. It is not the overall SIscope score.`
    : "";
  const compareSlugs = compareDefaultSlugs([overallM.slug, openM.slug, valueM.slug]);
  return {
    overall: cardBase("overall", overallM, "Best overall", "SIscope 0–100", formatScore(overallM.si), "", "Highest SIscope score in this snapshot.", overallGlance(overallM, n), overallBits.join(" "), gapLimit(overallM), overallM.arena.text ? `Arena text through ${fmtDate(overallM.arena.text.date, { year: false })}` : ""),
    value: cardBase(
      "value",
      valueM,
      "Best value",
      "SIscope 0–100",
      formatScore(valueM.si),
      "",
      valueCap == null ? "Lowest listed price among scored models." : `Best score at or under $${capText(valueCap)} blended per 1M.`,
      capLabel,
      `${valueReason}${priceBit}`,
      gapLimit(valueM),
      valueM.price?.as_of ? `OpenRouter price checked ${fmtDate(valueM.price.as_of, { year: false })}` : "",
    ),
    open: cardBase(
      "open",
      openM,
      openKicker,
      "SIscope 0–100",
      formatScore(openM.si),
      "",
      opened.role === "best" ? "Strongest open-weight model on the SIscope score." : opened.role === "next" ? "Next open-weight score. The overall pick is already open." : "Next scored setting. No separate open-weight model cleared the rule.",
      opened.role === "fallback" ? `Next score · #${openM.siRank}` : `Open weights · #${openM.siRank}`,
      openReason,
      gapLimit(openM),
      openM.arena.text ? `Arena text through ${fmtDate(openM.arena.text.date, { year: false })}` : "",
    ),
    coding: codingM
      ? cardBase("coding", codingM, "Best for coding", "Coding 0–100", formatScore(codingM.cats.coding), "", "Highest coding score, separate from the overall ranking.", codingM.si == null ? "No overall score" : `Overall score ${formatScore(codingM.si)}`, codingReason, gapLimit(codingM), codingM.arena.webdev ? `Arena WebDev through ${fmtDate(codingM.arena.webdev.date, { year: false })}` : "")
      : null,
    compareSlugs,
    compareHref: `/compare?m=${compareSlugs.join(",")}`,
    rankedCount: n,
    trackedCount: pool.length,
  };
}
