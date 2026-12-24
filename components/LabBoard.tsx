"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { fmtPrice } from "@/lib/format";
import {
  LAB_SORTS,
  bestScoreLabel,
  lineupLabel,
  preferenceLabel,
  weightLabel,
  type LabSort,
  type LabStanding,
} from "@/lib/labs";
import { orgName } from "@/lib/orgs";

type PublicSort = (typeof LAB_SORTS)[number]["id"];

function WeightTag({ weights }: { weights: LabStanding["weights"] }) {
  const label = weightLabel(weights);
  const cls = weights === "Open" ? "tag-open" : weights === "Closed" ? "tag-closed" : "tag-mixed";
  const title =
    weights === "Open"
      ? "Every ranked model from this company has downloadable weights"
      : weights === "Closed"
        ? "Every ranked model from this company is available through an API"
        : "This company ships both open-weight and closed API models";
  return (
    <span className={cls} title={title}>
      {label}
    </span>
  );
}

function ScoreCell({ lab, lead, labeled }: { lab: LabStanding; lead: boolean; labeled?: boolean }) {
  const score = bestScoreLabel(lab.peak);
  return (
    <span className={`lab-peak ${lead ? "lead" : ""}`}>
      {labeled ? <span className="lab-peak-label">Best Model Score</span> : null}
      <span className="lab-peak-row">
        <span className="barw lab-peak-bar" aria-hidden="true">
          <span className="bar" style={{ width: `${Math.max(4, Math.min(100, lab.peak))}%` }} />
        </span>
        <b className="tnum">{score}</b>
      </span>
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
      <small className="tnum">{lab.flagship.price == null ? "No list price" : `${fmtPrice(lab.flagship.price)} / 1M`}</small>
    </span>
  );
}

export function LabBoard({
  views,
  showLimitToggle = false,
}: {
  views: Record<LabSort, LabStanding[]>;
  showLimitToggle?: boolean;
}) {
  const [sort, setSort] = useState<PublicSort>("overall");
  const [scope, setScope] = useState<"top" | "all">(showLimitToggle ? "all" : "top");
  const rows = useMemo(() => {
    const allRows = views[sort] ?? [];
    return scope === "top" && showLimitToggle ? allRows.slice(0, 10) : allRows;
  }, [views, sort, scope, showLimitToggle]);
  const active = LAB_SORTS.find((item) => item.id === sort) ?? LAB_SORTS[0];

  return (
    <div className="lab-board">
      <div className="lab-toolbar">
        <div className="presets lab-sorts" role="group" aria-label="Company ranking views">
          {LAB_SORTS.map((item) => (
            <button key={item.id} type="button" className="preset" aria-pressed={sort === item.id} onClick={() => setSort(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        {showLimitToggle ? (
          <div className="presets lab-scope" role="group" aria-label="How many companies to show">
            <button type="button" className="preset" aria-pressed={scope === "top"} onClick={() => setScope("top")}>
              Top 10
            </button>
            <button type="button" className="preset" aria-pressed={scope === "all"} onClick={() => setScope("all")}>
              All companies
            </button>
          </div>
        ) : null}
      </div>
      <p className="lab-caption">{active.caption}</p>
      <div className="card lab-table-wrap">
        <table className="lab-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Company</th>
              <th>Best Model</th>
              <th>Best Score</th>
              <th>Human Preference</th>
              <th>Lineup</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((lab, i) => (
              <tr key={lab.org}>
                <td className="tnum rk">{i + 1}</td>
                <td>
                  <CompanyLink lab={lab} />
                </td>
                <td>
                  <ModelLink lab={lab} />
                </td>
                <td>
                  <ScoreCell lab={lab} lead={i < 3} />
                </td>
                <td className="tnum">{preferenceLabel(lab)}</td>
                <td className="tnum">{lineupLabel(lab)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ol className="lab-cards">
          {rows.map((lab, i) => (
            <li key={lab.org} className="lab-card">
              <div className="lab-card-top">
                <span className="tnum rk">{i + 1}</span>
                <CompanyLink lab={lab} />
              </div>
              <div className="lab-card-model">
                <span className="lab-card-k">Best Model</span>
                <ModelLink lab={lab} />
              </div>
              <ScoreCell lab={lab} lead={i < 3} labeled />
              <dl className="lab-card-grid">
                <div>
                  <dt>Human Preference</dt>
                  <dd className="tnum">{preferenceLabel(lab)}</dd>
                </div>
                <div>
                  <dt>Lineup</dt>
                  <dd className="tnum">{lineupLabel(lab)}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
        {rows.length === 0 ? <p className="nodata lab-empty">No ranked companies in this snapshot.</p> : null}
      </div>
      <p className="note">
        Best Score is the company’s strongest model on the 0–100 scale. Human Preference is that company’s highest Arena Elo. Lineup counts distinct model releases. A missing Arena Elo is left blank, not scored as zero.
      </p>
    </div>
  );
}
