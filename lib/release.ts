import type { Enriched } from "./data";

/** Snapshot date for a model: Epoch release, else first Arena history day, else OpenRouter listing day. */
export function modelReleaseDate(m: Pick<Enriched, "epoch" | "history" | "price">): string | null {
  const epochDates = (m.epoch ?? [])
    .map((row) => row.release_date)
    .filter((d): d is string => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  if (epochDates[0]) return epochDates[0];
  const hist = m.history?.text?.[0]?.[0];
  if (hist && /^\d{4}-\d{2}-\d{2}$/.test(hist)) return hist;
  const created = m.price?.created;
  if (created && Number.isFinite(created) && created > 0) {
    const iso = new Date(created * 1000).toISOString().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  }
  return null;
}
