/** One row per model release: the highest SIscope score in that family. */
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
  return `${Math.round(rating)} Elo`;
}

export function formatTaskValue(scale: "pct" | "elo", value: number): string {
  return scale === "elo" ? formatElo(value) : value.toFixed(0);
}
