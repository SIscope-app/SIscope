import { onePerFamily } from "./leaders";

/** Ranked-model fields needed to score a lab. Extra fields on a live row are ignored. */
export type LabModel = {
  slug: string;
  name: string;
  base: string;
  org: string;
  open: boolean;
  si: number | null;
  arena?: { text?: { rating?: number | null; rank?: number | null } | null };
  price?: { blended_per_m: number } | null;
};

export type WeightClass = "Open" | "Closed" | "Mixed";

export type LabSort = "peak" | "lineup" | "arena" | "top25";

export const LAB_SORTS: { id: LabSort; label: string }[] = [
  { id: "peak", label: "Peak model" },
  { id: "lineup", label: "Lineup depth" },
  { id: "arena", label: "Arena Elo" },
  { id: "top25", label: "Top-25 share" },
];

export type LabFlagship = {
  name: string;
  slug: string;
  si: number;
  elo: number | null;
  price: number | null;
};

export type LabStanding = {
  org: string;
  flagship: LabFlagship;
  peak: number;
  top3Avg: number;
  top3Count: number;
  bestElo: number | null;
  bestEloRank: number | null;
  top25Count: number;
  rankedReleases: number;
  weights: WeightClass;
};

function finite(n: number | null | undefined): number | null {
  return n != null && Number.isFinite(n) ? n : null;
}

function byIndexThenSlug<T extends { si: number | null; slug: string }>(a: T, b: T): number {
  return (b.si ?? -Infinity) - (a.si ?? -Infinity) || a.slug.localeCompare(b.slug);
}

/** Highest Overall Index setting of each model release. Effort copies never count twice. */
export function rankedReleases<T extends LabModel>(models: T[]): T[] {
  const ranked = models.filter((m) => finite(m.si) != null && m.base && m.org);
  ranked.sort(byIndexThenSlug);
  return onePerFamily(ranked);
}

function weightClass(rows: { open: boolean }[]): WeightClass {
  const open = rows.filter((m) => m.open).length;
  if (open === 0) return "Closed";
  if (open === rows.length) return "Open";
  return "Mixed";
}

function bestArena(rows: LabModel[]): { elo: number | null; rank: number | null } {
  let elo: number | null = null;
  let rank: number | null = null;
  for (const row of rows) {
    const rating = finite(row.arena?.text?.rating);
    if (rating == null) continue;
    if (elo == null || rating > elo || (rating === elo && (finite(row.arena?.text?.rank) ?? Infinity) < (rank ?? Infinity))) {
      elo = rating;
      rank = finite(row.arena?.text?.rank);
    }
  }
  return { elo, rank };
}

/** One standing per lab that has at least one ranked model release. */
export function buildLabStandings(models: LabModel[]): LabStanding[] {
  const releases = rankedReleases(models);
  const top25 = new Set(releases.slice(0, 25).map((m) => m.slug));
  const byOrg = new Map<string, LabModel[]>();
  for (const row of releases) {
    const list = byOrg.get(row.org) ?? [];
    list.push(row);
    byOrg.set(row.org, list);
  }
  const standings: LabStanding[] = [];
  for (const [org, list] of byOrg) {
    list.sort(byIndexThenSlug);
    const flagship = list[0];
    const peak = finite(flagship.si);
    if (peak == null) continue;
    const top = list.slice(0, 3);
    const top3Avg = top.reduce((sum, row) => sum + (finite(row.si) ?? 0), 0) / top.length;
    const arena = bestArena(list);
    standings.push({
      org,
      flagship: {
        name: flagship.name,
        slug: flagship.slug,
        si: peak,
        elo: finite(flagship.arena?.text?.rating),
        price: finite(flagship.price?.blended_per_m),
      },
      peak,
      top3Avg,
      top3Count: top.length,
      bestElo: arena.elo,
      bestEloRank: arena.rank,
      top25Count: list.filter((row) => top25.has(row.slug)).length,
      rankedReleases: list.length,
      weights: weightClass(list),
    });
  }
  return standings;
}

function desc(a: number | null, b: number | null): number {
  const av = a == null || !Number.isFinite(a) ? -Infinity : a;
  const bv = b == null || !Number.isFinite(b) ? -Infinity : b;
  return bv - av;
}

/** Deterministic lab order. Missing Elo sorts last. Org id breaks remaining ties. */
export function sortLabs(labs: LabStanding[], sort: LabSort): LabStanding[] {
  return [...labs].sort((a, b) => {
    if (sort === "lineup") return desc(a.top3Avg, b.top3Avg) || desc(a.peak, b.peak) || desc(a.bestElo, b.bestElo) || a.org.localeCompare(b.org);
    if (sort === "arena") return desc(a.bestElo, b.bestElo) || desc(a.peak, b.peak) || desc(a.top3Avg, b.top3Avg) || a.org.localeCompare(b.org);
    if (sort === "top25") return desc(a.top25Count, b.top25Count) || desc(a.peak, b.peak) || desc(a.top3Avg, b.top3Avg) || a.org.localeCompare(b.org);
    return desc(a.peak, b.peak) || desc(a.top3Avg, b.top3Avg) || desc(a.bestElo, b.bestElo) || a.org.localeCompare(b.org);
  });
}

export function topLabs(models: LabModel[], sort: LabSort = "peak", n = 10): LabStanding[] {
  return sortLabs(buildLabStandings(models), sort).slice(0, Math.max(0, n));
}

/** Top 10 for each homepage view, computed once from the snapshot. */
export function labViews(models: LabModel[], n = 10): Record<LabSort, LabStanding[]> {
  const all = buildLabStandings(models);
  return {
    peak: sortLabs(all, "peak").slice(0, n),
    lineup: sortLabs(all, "lineup").slice(0, n),
    arena: sortLabs(all, "arena").slice(0, n),
    top25: sortLabs(all, "top25").slice(0, n),
  };
}
