"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LabMark } from "@/components/LabMark";
import { orgColor, orgName } from "@/lib/orgs";

export type BoardRow = {
  slug: string;
  name: string;
  org: string;
  meta: string;
  score: number;
  scoreLabel: string;
  href: string;
};

export type BoardTab = {
  id: string;
  label: string;
  rows: BoardRow[];
  max: number;
  axis: [string, string, string];
};

export function HomeBoard({ tabs, caption }: { tabs: BoardTab[]; caption?: string }) {
  const [id, setId] = useState(tabs[0]?.id ?? "");
  const tab = useMemo(() => tabs.find((t) => t.id === id) ?? tabs[0], [tabs, id]);
  if (!tab) return null;
  return (
    <div className="board">
      <div className="board-tabs" role="tablist" aria-label="Leaderboard category">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === tab.id} onClick={() => setId(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {caption ? <p className="note" style={{ marginTop: 0 }}>{caption}</p> : null}
      <div className="board-head">
        <span>Model</span>
        <span>Score</span>
      </div>
      {tab.rows.map((row, i) => {
        const width = tab.max > 0 ? Math.max(2, Math.min(100, (row.score / tab.max) * 100)) : 0;
        return (
          <div key={row.slug} className={`board-row${i === 0 ? " lead" : ""}`}>
            <div className="board-name">
              <LabMark org={row.org} size={16} decorative />
              <Link href={row.href}>{row.name}</Link>
              <span className="board-meta">{row.meta || orgName(row.org)}</span>
            </div>
            <div className="board-score">{row.scoreLabel}</div>
            <div className="board-bar" aria-hidden="true">
              <span style={{ width: `${width}%`, background: orgColor(row.org) }} />
            </div>
          </div>
        );
      })}
      <div className="board-axis" aria-hidden="true">
        <span>{tab.axis[0]}</span>
        <span>{tab.axis[1]}</span>
        <span>{tab.axis[2]}</span>
      </div>
    </div>
  );
}
