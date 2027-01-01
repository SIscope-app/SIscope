"use client";
import { useState } from "react";
import { Scatter, type ScatterPt } from "./Scatter";
import { FilterSeg } from "./HomeShell";
import { fmtPrice } from "@/lib/format";
import { blendPrice, DEFAULT_MIX, TOKEN_MIXES, mixNote, type TokenMixId } from "@/lib/token-mix";
import Link from "next/link";

type F = "all" | "open" | "closed";

export function HomePareto({ pts, scored, priced }: { pts: ScatterPt[]; scored: number; priced: number }) {
  const [f, setF] = useState<F>("all");
  const [mix, setMix] = useState<TokenMixId>(DEFAULT_MIX);
  const [sel, setSel] = useState<string | null>(null);
  const shown = pts.filter((p) => f === "all" || (f === "open" ? p.open : !p.open));

  return (
    <div className="pareto-card">
      <div className="pareto-controls">
        <FilterSeg value={f} onChange={setF} size="sm" />
        <div className="seg" role="group" aria-label="Workload token mix">
          {TOKEN_MIXES.map((item) => (
            <button key={item.id} type="button" aria-pressed={mix === item.id} onClick={() => setMix(item.id)}>
              {item.short}
            </button>
          ))}
        </div>
      </div>
      <div className="legend" style={{ marginBottom: 8 }}>
        <span className="lg"><i className="swatch filled" /> Closed, filled</span>
        <span className="lg"><i className="swatch hollow" /> Open weights, hollow</span>
        <span className="lg"><i className="swatch line" /> Highest score at that price</span>
      </div>
      {shown.length >= 2 ? <Scatter pts={pts} filter={f} mix={mix} selected={sel} onSelect={setSel} /> : <p className="note">Not enough priced models in this filter to draw the chart.</p>}
      <p className="note">
        Showing {shown.length} of {scored} scored models. {priced} have an OpenRouter list price. Price is blended $/1M at {mixNote(mix)}.
        Models without a list price are left off. Unknown is not free.
      </p>
      <details className="chart-fallback">
        <summary>Same models as a table</summary>
        <table>
          <thead>
            <tr><th>Model</th><th>Weights</th><th>Score (0–100)</th><th>Price / 1M</th></tr>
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
