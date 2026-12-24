/**
 * Homepage and compare defaults. Three distinct cards: overall, open-weight, and value.
 */
import { allModels, siRanked, type Enriched } from "./data";
import { measuredAndMissing, settingLabel, compareDefaultSlugs } from "./present";
import { fmtDate, fmtPrice } from "./format";
import { CHEAP_MAX, VALUE_MIN_SI } from "./tasks";
import { formatContext, formatScore } from "./facts";
import { headlineEligible } from "./score";
import { formatElo, modelFactLine } from "./leaders";

export type DecisionCard = {
  kind: "overall" | "open" | "value" | "coding" | "agents";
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
  /** Rank, Arena Elo, blended price, and context. */
  metrics: string;
  facts: { rank: string; elo: string; price: string; context: string };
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

function cardFacts(m: Enriched): DecisionCard["facts"] {
  return {
    rank: m.siRank ? `#${m.siRank}` : "Unranked",
    elo: m.arena.text?.rating != null ? formatElo(m.arena.text.rating) : "No Arena Elo",
    price: m.price ? `${fmtPrice(m.price.blended_per_m)}/1M` : "No list price",
    context: m.price?.context_length ? formatContext(m.price.context_length) : "Unknown context",
  };
}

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
    metrics: modelFactLine(m),
    facts: cardFacts(m),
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
  if (!missing.length) return "Every category has a measured result.";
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
  const both = ranked.filter((m) => m.cats.coding != null && m.cats.agents != null);
  const measured = both.length ? both : ranked.filter((m) => m.cats.coding != null);
  const eligible = measured.filter((m) => headlineEligible(m.comp));
  const list = eligible.length ? eligible : measured;
  const score = (m: Enriched) => (m.cats.coding != null && m.cats.agents != null ? (m.cats.coding + m.cats.agents) / 2 : (m.cats.coding ?? 0));
  return [...list].sort((a, b) => score(b) - score(a) || (b.si ?? 0) - (a.si ?? 0))[0] ?? null;
}

function pickAgents(ranked: Enriched[]): Enriched | null {
  const measured = ranked.filter((m) => m.cats.agents != null);
  const eligible = measured.filter((m) => headlineEligible(m.comp));
  const list = eligible.length ? eligible : measured;
  return [...list].sort((a, b) => (b.cats.agents ?? 0) - (a.cats.agents ?? 0) || (b.si ?? 0) - (a.si ?? 0))[0] ?? null;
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

  const overallBits = [`Ranked #${overallM.siRank} of ${n} on the Overall Index.`];
  if (overallM.arena.text) overallBits.push(`Arena text is ${formatElo(overallM.arena.text.rating)}, rank #${overallM.arena.text.rank} of ${overallM.arena.text.board_size}. Elo is a separate human-vote rating.`);
  else overallBits.push("This setting is not on the Arena text board.");

  const openKicker = opened.role === "best" ? "Top open-weight" : opened.role === "next" ? "Next open-weight" : "Next ranked model";
  const openWhy = opened.role === "best" ? "Best downloadable weights on the Overall Index." : opened.role === "next" ? "Next open-weight model after the overall leader." : "Next ranked model with a listed index.";
  const openReason = opened.role === "fallback"
    ? `No other open-weight model cleared the headline coverage rule, so this card shows the next ranked model.`
    : opened.role === "next"
      ? `The overall leader already has downloadable weights, so this is the next open-weight model on the same Overall Index.`
      : `Among models whose weights you can download, this setting has the highest Overall Index. The index is the same 0–100 composite used for the frontier leader.`;

  const primary = valueCap === CHEAP_MAX && valueFloor === VALUE_MIN_SI;
  const capLabel = valueCap == null ? "Lowest list price" : `At or under $${capText(valueCap)}/1M blended`;
  const valueReason = primary
    ? `Highest Overall Index listed at or under $${CHEAP_MAX} blended per 1M, with an index of at least ${VALUE_MIN_SI}.`
    : `Nothing with an Overall Index of ${VALUE_MIN_SI} or higher is listed at $${CHEAP_MAX} or less blended per 1M, so this card uses ${valueCap == null ? "the lowest list price among ranked models" : `a cap of $${capText(valueCap)} blended per 1M`}${valueFloor ? ` and an index of at least ${valueFloor}` : ""}.`;
  const priceBit = valueM.price ? ` Listed at ${fmtPrice(valueM.price.blended_per_m)} blended per 1M (${fmtPrice(valueM.price.input_per_m)} in / ${fmtPrice(valueM.price.output_per_m)} out).` : "";

  const codingM = pickCoding(list) ?? pickCoding(ranked);
  const agentsM = pickAgents(list) ?? pickAgents(ranked);
  const useAgentsCard = !!(codingM && agentsM && codingM.slug === overallM.slug && agentsM.slug !== overallM.slug);
  const fourth = useAgentsCard ? agentsM : codingM;
  const fourthReason = useAgentsCard && agentsM
    ? `Highest Agents score among ranked models: ${formatScore(agentsM.cats.agents)}. Agents is the Arena Agent board of multi-step tool use. The coding-and-agents pair is already the frontier leader, so this card names the distinct agents leader.`
    : codingM
      ? `Strongest coding and agents pair: coding ${formatScore(codingM.cats.coding)} and agents ${codingM.cats.agents == null ? "unmeasured" : formatScore(codingM.cats.agents)}. Coding combines Arena WebDev, Arena coding prompts, and Epoch SWE-bench Verified.`
      : "";
  const compareSlugs = compareDefaultSlugs([overallM.slug, openM.slug, valueM.slug]);
  const valueKicker = valueCap == null ? "Daily Driver" : `Daily Driver · ≤$${capText(valueCap)}`;
  const valueWhy = valueCap == null ? "Lowest listed price among ranked models." : `Highest index at or under $${capText(valueCap)}/1M.`;
  return {
    overall: cardBase("overall", overallM, "Frontier Leader", overallM.siRank ? `#${overallM.siRank} overall` : "Unranked", formatScore(overallM.si), "", "Leads the overall ranking on public benchmarks and Arena votes.", overallGlance(overallM, n), overallBits.join(" "), gapLimit(overallM), overallM.arena.text ? `Arena text through ${fmtDate(overallM.arena.text.date, { year: false })}` : ""),
    value: cardBase(
      "value",
      valueM,
      valueKicker,
      valueM.siRank ? `#${valueM.siRank} overall` : "Ranked",
      formatScore(valueM.si),
      "",
      valueWhy,
      capLabel,
      `${valueReason}${priceBit}`,
      gapLimit(valueM),
      valueM.price?.as_of ? `OpenRouter price checked ${fmtDate(valueM.price.as_of, { year: false })}` : "",
    ),
    open: cardBase(
      "open",
      openM,
      openKicker,
      openM.siRank ? `#${openM.siRank} overall` : "Open weights",
      formatScore(openM.si),
      "",
      openWhy,
      opened.role === "fallback" ? `Next rank · #${openM.siRank}` : `Open weights · #${openM.siRank}`,
      openReason,
      gapLimit(openM),
      openM.arena.text ? `Arena text through ${fmtDate(openM.arena.text.date, { year: false })}` : "",
    ),
    coding: fourth
      ? cardBase(
          useAgentsCard ? "agents" : "coding",
          fourth,
          useAgentsCard ? "Agents & Tools" : "Top for Coding & Agents",
          fourth.siRank == null ? "Unranked" : `#${fourth.siRank} overall`,
          formatScore(fourth.si),
          "",
          useAgentsCard ? "Highest Agents score among ranked models." : "Highest combined coding and agents result.",
          fourth.siRank == null ? "No overall rank" : `#${fourth.siRank} overall`,
          fourthReason,
          gapLimit(fourth),
          useAgentsCard
            ? fourth.arena.agent ? `Arena agents through ${fmtDate(fourth.arena.agent.date, { year: false })}` : ""
            : fourth.arena.webdev ? `Arena WebDev through ${fmtDate(fourth.arena.webdev.date, { year: false })}` : "",
        )
      : null,
    compareSlugs,
    compareHref: `/compare?m=${compareSlugs.join(",")}`,
    rankedCount: n,
    trackedCount: pool.length,
  };
}
