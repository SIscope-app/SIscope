"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { formatScore } from "@/lib/facts";
import { fmtPrice } from "@/lib/format";
import { LAB_SORTS, type LabSort, type LabStanding } from "@/lib/labs";
import { orgName } from "@/lib/orgs";

function eloLabel(lab: LabStanding): string {
  if (lab.bestElo == null) return "—";
  const elo = Math.round(lab.bestElo).toLocaleString("en-US");
  return lab.bestEloRank != null ? `${elo} · #${lab.bestEloRank}` : elo;
}

function top3Label(lab: LabStanding): { value: string; note: string | null } {
  return {
    value: formatScore(lab.top3Avg),
    note: lab.top3Count < 3 ? `${lab.top3Count} ${lab.top3Count === 1 ? "model" : "models"}` : null,
  };
}

function WeightTag({ weights }: { weights: LabStanding["weights"] }) {
  const cls = weights === "Open" ? "tag-open" : weights === "Closed" ? "tag-closed" : "tag-mixed";
  return (
    <span className={cls} title={weights === "Open" ? "This lab's ranked releases are open weights" : weights === "Closed" ? "This lab's ranked releases are closed" : "This lab ships both open and closed ranked releases"}>
      {weights}
    </span>
  );
}

function PeakCell({ lab, lead }: { lab: LabStanding; lead: boolean }) {
  return (
    <span className={`lab-peak ${lead ? "lead" : ""}`}>
      <span className="barw lab-peak-bar" aria-hidden="true">
        <span className="bar" style={{ width: `${Math.max(4, Math.min(100, lab.peak))}%` }} />
      </span>
      <b className="tnum">{formatScore(lab.peak)}</b>
    </span>
  );
}

function CompanyLink({ lab }: { lab: LabStanding }) {
  const name = orgName(lab.org);
  return (
    <Link href={`/leaderboard?org=${encodeURIComponent(lab.org)}`} className="lab-company" title={`See ${name} on the leaderboard`}>
      <Avatar org={lab.org} size={22} decorative />
      <span className="lab-company-name">{name}</span>
      <WeightTag weights={lab.weights} />
    </Link>
  );
}

function ModelLink({ lab }: { lab: LabStanding }) {
  return (
    <span className="lab-model">
      <Link href={`/models/${lab.flagship.slug}`}>{lab.flagship.name}</Link>
      <small className="tnum">{lab.flagship.price == null ? "No list price" : `${fmtPrice(lab.flagship.price)} /1M`}</small>
    </span>
  );
}

export function LabBoard({ views }: { views: Record<LabSort, LabStanding[]> }) {
  const [sort, setSort] = useState<LabSort>("peak");
  const rows = views[sort] ?? [];

  return (
    <div className="lab-board">
      <div className="presets lab-sorts" role="group" aria-label="Company ranking views">
        {LAB_SORTS.map((item) => (
          <button key={item.id} type="button" className="preset" aria-pressed={sort === item.id} onClick={() => setSort(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="card lab-table-wrap">
        <table className="lab-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Company</th>
              <th>Best model</th>
              <th>Peak Index</th>
              <th>Top-3 Avg</th>
              <th>Best Arena Elo</th>
              <th>In Top 25</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((lab, i) => {
              const top3 = top3Label(lab);
              return (
                <tr key={lab.org}>
                  <td className="tnum rk">{i + 1}</td>
                  <td>
                    <CompanyLink lab={lab} />
                  </td>
                  <td>
                    <ModelLink lab={lab} />
                  </td>
                  <td>
                    <PeakCell lab={lab} lead={i < 3} />
                  </td>
                  <td className="tnum">
                    {top3.value}
                    {top3.note ? <small>{top3.note}</small> : null}
                  </td>
                  <td className="tnum">{eloLabel(lab)}</td>
                  <td className="tnum">
                    {lab.top25Count} of {lab.rankedReleases}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <ol className="lab-cards">
          {rows.map((lab, i) => {
            const top3 = top3Label(lab);
            return (
              <li key={lab.org} className="lab-card">
                <div className="lab-card-top">
                  <span className="tnum rk">{i + 1}</span>
                  <CompanyLink lab={lab} />
                </div>
                <ModelLink lab={lab} />
                <PeakCell lab={lab} lead={i < 3} />
                <dl className="lab-card-grid">
                  <div>
                    <dt>Top-3 Avg</dt>
                    <dd className="tnum">
                      {top3.value}
                      {top3.note ? ` · ${top3.note}` : ""}
                    </dd>
                  </div>
                  <div>
                    <dt>Best Arena Elo</dt>
                    <dd className="tnum">{eloLabel(lab)}</dd>
                  </div>
                  <div>
                    <dt>In Top 25</dt>
                    <dd className="tnum">
                      {lab.top25Count} of {lab.rankedReleases}
                    </dd>
                  </div>
                </dl>
              </li>
            );
          })}
        </ol>
        {rows.length === 0 ? <p className="nodata lab-empty">No ranked labs in this snapshot.</p> : null}
      </div>
      <p className="note">One row per model release. Peak Index is the lab’s highest Overall Index. Top-3 average is the mean of up to three distinct releases. A missing Arena Elo is left blank, not scored as zero.</p>
    </div>
  );
}
