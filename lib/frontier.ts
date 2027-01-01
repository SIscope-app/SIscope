import { onePerFamily } from "./leaders";
import { modelReleaseDate } from "./release";
import type { Enriched } from "./data";

export type FrontierPoint = {
  date: string;
  score: number;
  name: string;
  slug: string;
};

export type FrontierSeries = {
  org: string;
  points: FrontierPoint[];
};

/** Running max of current scores, plotted on each model's snapshot release date. */
export function frontierByLab(models: Enriched[], orgs: string[]): FrontierSeries[] {
  const releases = onePerFamily(
    models
      .filter((m) => m.si != null && orgs.includes(m.org))
      .sort((a, b) => (b.si ?? 0) - (a.si ?? 0) || a.slug.localeCompare(b.slug)),
  );
  return orgs.map((org) => {
    const rows = releases
      .filter((m) => m.org === org)
      .map((m) => {
        const date = modelReleaseDate(m);
        return date && m.si != null ? { date, score: m.si, name: m.name, slug: m.slug } : null;
      })
      .filter((p): p is FrontierPoint => !!p)
      .sort((a, b) => a.date.localeCompare(b.date) || b.score - a.score);
    const points: FrontierPoint[] = [];
    let best = -Infinity;
    for (const row of rows) {
      if (row.score > best) {
        best = row.score;
        points.push(row);
      }
    }
    return { org, points };
  }).filter((s) => s.points.length > 0);
}
