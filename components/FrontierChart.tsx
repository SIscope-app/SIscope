import { LabMark } from "@/components/LabMark";
import type { FrontierSeries } from "@/lib/frontier";
import { orgColor, orgName } from "@/lib/orgs";

function day(iso: string): number {
  return Date.parse(`${iso}T12:00:00Z`);
}

export function FrontierChart({ series }: { series: FrontierSeries[] }) {
  const points = series.flatMap((s) => s.points);
  if (points.length < 2) return <p className="note">Not enough dated models in this snapshot to draw the chart.</p>;
  const W = 720;
  const H = 340;
  const m = { l: 36, r: 118, t: 18, b: 36 };
  const xs = points.map((p) => day(p.date));
  const ys = points.map((p) => p.score);
  const xmin = Math.min(...xs);
  const xmax = Math.max(...xs);
  const ymin = Math.max(0, Math.floor((Math.min(...ys) - 4) / 5) * 5);
  const ymax = 100;
  const lx = (t: number) => m.l + ((t - xmin) / Math.max(1, xmax - xmin)) * (W - m.l - m.r);
  const ly = (v: number) => m.t + (1 - (v - ymin) / Math.max(1, ymax - ymin)) * (H - m.t - m.b);
  const yTicks = [ymin, Math.round((ymin + ymax) / 2), ymax];
  const xTicks = [xmin, xmin + (xmax - xmin) / 2, xmax];
  const fmt = (t: number) =>
    new Intl.DateTimeFormat("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(t));

  const labels: { x: number; y: number; text: string; color: string }[] = [];
  const ends = series
    .map((s) => {
      const last = s.points[s.points.length - 1];
      return last ? { org: s.org, last, y: ly(last.score) } : null;
    })
    .filter((row): row is { org: string; last: FrontierSeries["points"][number]; y: number } => !!row)
    .sort((a, b) => a.y - b.y);
  let cursor = m.t + 10;
  for (const row of ends) {
    const y = Math.max(cursor, row.y);
    labels.push({ x: W - m.r + 8, y, text: row.last.name.replace(/ \(.*\)$/, ""), color: orgColor(row.org) });
    cursor = y + 14;
  }

  return (
    <figure className="chart-fig">
      <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Current score by release date for the leading companies">
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={m.l} x2={W - m.r} y1={ly(v)} y2={ly(v)} stroke="var(--line)" />
            <text x={m.l - 6} y={ly(v) + 4} textAnchor="end" fill="var(--faint)" fontSize="11" fontFamily="var(--font-mono)">
              {v}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <text key={t} x={lx(t)} y={H - 10} textAnchor="middle" fill="var(--faint)" fontSize="11" fontFamily="var(--font-mono)">
            {fmt(t)}
          </text>
        ))}
        {series.map((s) => {
          const color = orgColor(s.org);
          const d = s.points
            .map((p, i) => {
              const x = lx(day(p.date));
              const y = ly(p.score);
              if (i === 0) return `M${x} ${y}`;
              const prev = s.points[i - 1];
              return `H${x} V${ly(prev.score)} H${x} V${y}`;
            })
            .join(" ");
          return (
            <g key={s.org}>
              <path d={d} fill="none" stroke={color} strokeWidth="1.6" />
              {s.points.map((p) => (
                <circle key={p.slug} cx={lx(day(p.date))} cy={ly(p.score)} r="3" fill={color} />
              ))}
            </g>
          );
        })}
        {labels.map((lab) => (
          <text key={lab.text} x={lab.x} y={lab.y + 4} fill={lab.color} fontSize="11" fontFamily="var(--font-sans)">
            {lab.text}
          </text>
        ))}
      </svg>
      <div className="chart-legend">
        {series.map((s) => (
          <span key={s.org}>
            <LabMark org={s.org} size={14} decorative />
            {orgName(s.org)}
          </span>
        ))}
      </div>
      <p className="note">Each line is a company’s best current score as its models appear, using Epoch release dates when present, otherwise the first Arena history day or the OpenRouter listing day. Scores are today’s snapshot, not a reconstructed historical index.</p>
    </figure>
  );
}
