/**
 * Same-base variants may lend a missing Epoch result from the nearest effort.
 * Arena rows stay on the setting Arena published: a Max text rating is not
 * copied onto Medium. A different base never qualifies. The variant's own
 * measured value always wins.
 */
import { CATEGORIES, type CategoryId, type Components } from "./score";

const ORDER = ["minimal", "low", "medium", "high", "xhigh", "max"] as const;

export function effortIndex(variant: string | null | undefined): number | null {
  const v = (variant ?? "").toLowerCase().replace(/x-high/g, "xhigh");
  for (const name of ["xhigh", "max", "high", "medium", "low", "minimal"] as const) {
    if (new RegExp(`\\b${name}\\b`).test(v)) return ORDER.indexOf(name);
  }
  return null;
}

export type FamilyRow = { slug: string; base: string; variant: string | null; comp: Components };

export type BorrowedComponent = { id: string; from: string; value: number };

function distance(a: number | null, b: number | null): number {
  if (a == null && b == null) return 0;
  if (a == null || b == null) return 10;
  return Math.abs(a - b);
}

function nearest(self: FamilyRow, donors: FamilyRow[]): FamilyRow | null {
  if (!donors.length) return null;
  const mine = effortIndex(self.variant);
  return [...donors].sort((a, b) => {
    const gap = distance(mine, effortIndex(a.variant)) - distance(mine, effortIndex(b.variant));
    if (gap !== 0) return gap;
    const ea = effortIndex(a.variant) ?? -1;
    const eb = effortIndex(b.variant) ?? -1;
    if (ea !== eb) return ea - eb;
    return a.slug.localeCompare(b.slug);
  })[0];
}

/** Missing components only. Donors are other rows with the same base name. */
export function borrowMissing(rows: FamilyRow[]): Map<string, BorrowedComponent[]> {
  const byBase = new Map<string, FamilyRow[]>();
  for (const row of rows) {
    const list = byBase.get(row.base) ?? [];
    list.push(row);
    byBase.set(row.base, list);
  }
  const out = new Map<string, BorrowedComponent[]>();
  for (const row of rows) {
    const siblings = (byBase.get(row.base) ?? []).filter((s) => s.slug !== row.slug);
    if (siblings.length < 1) continue;
    const borrowed: BorrowedComponent[] = [];
    const keys = new Set(siblings.flatMap((s) => Object.keys(s.comp)));
    for (const id of [...keys].sort()) {
      if (!id.startsWith("epoch.")) continue;
      if (typeof row.comp[id] === "number") continue;
      const donors = siblings.filter((s) => typeof s.comp[id] === "number");
      const donor = nearest(row, donors);
      if (!donor) continue;
      borrowed.push({ id, from: donor.variant ?? "the base setting", value: donor.comp[id] });
    }
    if (borrowed.length) out.set(row.slug, borrowed);
  }
  return out;
}

/** Category label -> sibling variant, when any input to that category was borrowed. */
export function categoryBorrowedFrom(borrowed: BorrowedComponent[]): Partial<Record<CategoryId, string>> {
  const out: Partial<Record<CategoryId, string>> = {};
  for (const cat of CATEGORIES) {
    const froms = [...new Set(borrowed.filter((b) => cat.components.some((k) => k.id === b.id)).map((b) => b.from))];
    if (froms.length) out[cat.id] = froms.join(", ");
  }
  return out;
}
