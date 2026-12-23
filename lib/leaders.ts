import { formatContext } from "./facts";
import { fmtPrice } from "./format";

/** One row per model release: the highest Overall Index in that family. */
export function onePerFamily<T extends { base: string }>(rows: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const row of rows) {
    if (seen.has(row.base)) continue;
    seen.add(row.base);
    out.push(row);
  }
  return out;
}

export function formatElo(rating: number | null | undefined): string {
  if (rating == null || Number.isNaN(rating)) return "No Arena Elo";
  return `${Math.round(rating).toLocaleString("en-US")} Elo`;
}

export function formatTaskValue(scale: "pct" | "elo", value: number): string {
  return scale === "elo" ? formatElo(value) : value.toFixed(0);
}

type FactModel = {
  siRank?: number | null;
  arena?: { text?: { rank: number; rating?: number | null } | null };
  price?: { blended_per_m: number; context_length?: number | null } | null;
};

/** Rank, Arena Elo, blended price, and context — the facts a reader can check. */
export function modelFactLine(m: FactModel, opts?: { rank?: boolean }): string {
  const bits: string[] = [];
  if (opts?.rank !== false && m.siRank) bits.push(`#${m.siRank} overall`);
  const text = m.arena?.text;
  if (text?.rating != null) bits.push(`Arena #${text.rank} (${formatElo(text.rating)})`);
  else if (text) bits.push(`Arena #${text.rank}`);
  if (m.price) bits.push(`${fmtPrice(m.price.blended_per_m)}/1M blended`);
  if (m.price?.context_length) bits.push(`${formatContext(m.price.context_length)} context`);
  return bits.join(" · ");
}
