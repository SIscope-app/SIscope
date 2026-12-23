"use client";
import { useMemo, useState } from "react";
import { Scatter, type ScatterPt } from "./Scatter";
import { FilterSeg } from "./HomeShell";
import { fmtPrice } from "@/lib/format";
import { orgColor, orgName } from "@/lib/orgs";
import { blendPrice, DEFAULT_MIX, TOKEN_MIXES, mixNote, type TokenMixId } from "@/lib/token-mix";
import Link from "next/link";

type F = "all" | "open" | "closed";

export function HomePareto({ pts, scored, priced }: { pts: ScatterPt[]; scored: number; priced: number }) {
  const [f, setF] = useState<F>("all");
  const [mix, setMix] = useState<TokenMixId>(DEFAULT_MIX);
  const [labs, setLabs] = useState<string[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const providers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of pts) counts.set(p.org, (counts.get(p.org) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || orgName(a[0]).localeCompare(orgName(b[0]))).map(([id]) => id);
  }, [pts]);
  const shown = pts.filter((p) => (f === "all" || (f === "open" ? p.open : !p.open)) && (!labs.length || labs.includes(p.org)));
  const toggleLab = (id: string) => setLabs((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  return (
    <div className="card pareto-card">
      <div className="pareto-head">
        <div>
          <h2 className="h2">Overall Index versus price</h2>
          <p className="sub">Y-axis: Overall Index (0–100). X-axis: blended API price for the selected token mix. The dashed line is the Pareto frontier: the highest index at each price. Dashed median lines mark the Best value quadrant.</p>
        </div>
        <FilterSeg value={f} onChange={setF} size="sm" />
      </div>
      <div className="mix-row" role="group" aria-label="Workload token mix">
        {TOKEN_MIXES.map((m) => (
          <button key={m.id} type="button" className="preset" aria-pressed={mix === m.id} onClick={() => setMix(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
      <div className="lab-pills" role="group" aria-label="Filter by lab">
        <button type="button" className="lab-pill" aria-pressed={labs.length === 0} onClick={() => setLabs([])}>
          All labs
        </button>
        {providers.map((id) => (
          <button key={id} type="button" className="lab-pill" aria-pressed={labs.includes(id)} onClick={() => toggleLab(id)}>
            <i className="lab-dot" style={{ background: orgColor(id) }} />
            {orgName(id)}
          </button>
        ))}
      </div>
      <div className="legend" style={{ marginBottom: 8 }}>
        <span className="lg"><i className="swatch closed" /> Closed</span>
        <span className="lg"><i className="swatch open" /> Open weights</span>
        <span className="lg"><i className="swatch line" /> Highest index at that price</span>
        <span className="lg"><i className="swatch sweet" /> Best value quadrant</span>
      </div>
      {shown.length >= 2 ? <Scatter pts={pts} filter={f} mix={mix} orgs={labs} selected={sel} onSelect={setSel} /> : <p className="note">Not enough priced models in this filter to draw the chart.</p>}
      <p className="note">
        Showing {shown.length} of {scored} scored models. {priced} have an OpenRouter list price. Price is blended $/1M at {mixNote(mix)}.
        Models without a list price are left off. Unknown is not free.
      </p>
      <details className="chart-fallback">
        <summary>Same models as a table</summary>
        <table>
          <thead>
            <tr><th>Model</th><th>Weights</th><th>Overall Index</th><th>Blended $/1M</th></tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.slug}>
                <td><Link href={`/models/${p.slug}`}>{p.name}</Link></td>
                <td>{p.open ? "Open" : "Closed"}</td>
                <td className="tnum">{p.y.toFixed(0)}</td>
                <td className="tnum">{fmtPrice(blendPrice(p.xin, p.xout, mix) ?? p.x)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
