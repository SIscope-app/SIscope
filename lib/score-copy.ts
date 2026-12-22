import { formatScore } from "./facts";

/** User-facing name for the 0–100 composite. The JSON field remains `siscope.score`. */
export const INDEX_LABEL = "Overall Index";

/** Headline index with its place among models that have a score. The number itself is unchanged. */
export function scoreWithRank(score: number | null | undefined, rank: number | null | undefined, total: number): string {
  const shown = formatScore(score);
  if (score == null || rank == null || total < 1) return shown;
  return `${shown} · #${rank} of ${total}`;
}

/** Share of other ranked models this place beats. Rank 1 of 414 is 99%, not 100. */
export function higherThanPercent(rank: number, total: number): number | null {
  if (total <= 1 || rank < 1 || rank > total) return null;
  return Math.floor(((total - rank) / total) * 100);
}

export function higherThanLine(rank: number | null | undefined, total: number): string | null {
  if (rank == null) return null;
  const pct = higherThanPercent(rank, total);
  if (pct == null) return null;
  if (rank === 1) return "Higher than every other ranked model.";
  return `Higher than ${pct}% of ranked models.`;
}

/**
 * One explanation for the scale. `leader` is the live top index, already formatted.
 * 100 is the ceiling of the percentile average, not a score anyone has posted.
 */
export function scoreScaleSentence(leader: string): string {
  return `The Overall Index is a 0–100 composite of coding, agents, reasoning, math, chat, and instruction following, measured against today's leading models. 100 would mean first on every test; the current leader is ${leader}. Arena Elo is a separate human-preference rating and is not mixed into this number.`;
}
