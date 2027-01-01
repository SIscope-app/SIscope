import Link from "next/link";
import { LabMark } from "@/components/LabMark";
import type { LabStanding } from "@/lib/labs";
import { orgColor, orgName } from "@/lib/orgs";

export function CompanyBoard({ labs }: { labs: LabStanding[] }) {
  const max = Math.max(1, ...labs.map((l) => l.companyScore));
  return (
    <div className="board">
      <div className="board-head">
        <span>Company</span>
        <span>Overall</span>
      </div>
      {labs.map((lab, i) => {
        const width = Math.max(2, Math.min(100, (lab.companyScore / max) * 100));
        return (
          <div key={lab.org} className={`board-row${i === 0 ? " lead" : ""}`}>
            <div className="board-name">
              <LabMark org={lab.org} size={16} decorative />
              <Link href={`/leaderboard?org=${encodeURIComponent(lab.org)}`}>{orgName(lab.org)}</Link>
              <span className="board-meta">{lab.flagship.name}</span>
            </div>
            <div className="board-score">{lab.companyScore.toFixed(1)}</div>
            <div className="board-bar" aria-hidden="true">
              <span style={{ width: `${width}%`, background: orgColor(lab.org) }} />
            </div>
          </div>
        );
      })}
      <div className="board-axis" aria-hidden="true">
        <span>0</span>
        <span>50</span>
        <span>100</span>
      </div>
    </div>
  );
}
