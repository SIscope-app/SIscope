import { fmtDate } from "./format";

export type ChangeRow = {
  kind: string;
  date: string;
  text: string;
  model?: string;
  slug?: string;
};

export type ChangelogEntry = {
  date: string;
  label: string;
  lines: string[];
};

const KIND_ORDER = ["new_leader", "holds_leader", "new_entry", "up", "down", "gap", "price_cut", "price_new"];

function kindRank(kind: string): number {
  const i = KIND_ORDER.indexOf(kind);
  return i === -1 ? KIND_ORDER.length : i;
}

/** Group snapshot change rows by civil date, newest first. No manual copy. */
export function buildChangelog(changes: ChangeRow[], limit = 12): ChangelogEntry[] {
  const byDate = new Map<string, ChangeRow[]>();
  for (const row of changes) {
    if (!row.date) continue;
    const list = byDate.get(row.date) ?? [];
    list.push(row);
    byDate.set(row.date, list);
  }
  const dates = [...byDate.keys()].sort().reverse().slice(0, limit);
  return dates.map((date) => {
    const rows = [...(byDate.get(date) ?? [])].sort((a, b) => kindRank(a.kind) - kindRank(b.kind) || a.text.localeCompare(b.text));
    const lines: string[] = [];
    const seen = new Set<string>();
    for (const row of rows) {
      const line = row.text.trim();
      if (!line || seen.has(line)) continue;
      seen.add(line);
      lines.push(line);
      if (lines.length >= 6) break;
    }
    return { date, label: fmtDate(date), lines };
  });
}
