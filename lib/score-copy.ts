import { formatScore } from "./facts";

/** Headline score with its place among models that have a score. The number itself is unchanged. */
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
 * One explanation for the scale. `leader` is the live top score, already formatted.
 * 100 is the ceiling of the percentile average, not a score anyone has posted.
 */
export function scoreScaleSentence(leader: string): string {
  return `The SIscope score is a 0–100 composite of how a model ranks on public votes and Epoch tests against today's leading models. 100 would mean first on every test, which no model achieves; the current leader scores ${leader}. Arena Elo is a separate rating and is never mixed into this number.`;
}
