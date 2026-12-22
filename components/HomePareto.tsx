"use client";
import { useState } from "react";
import { Scatter, type ScatterPt } from "./Scatter";
import { FilterSeg } from "./HomeShell";
import { fmtPrice } from "@/lib/format";
import Link from "next/link";

type F = "all" | "open" | "closed";

export function HomePareto({ pts, scored, priced }: { pts: ScatterPt[]; scored: number; priced: number }) {
  const [f, setF] = useState<F>("all");
  const shown = pts.filter((p) => f === "all" || (f === "open" ? p.open : !p.open));
  return (
    <div className="card pareto-card">
      <div className="pareto-head">
        <div>
          <h2 className="h2">Overall Index versus price</h2>
          <p className="sub">Y-axis: Overall Index (0–100), a composite of coding, agents, reasoning, math, chat, and instructions. X-axis: blended API price in dollars per 1M tokens. The line is the Pareto frontier: the highest index at each price.</p>
        </div>
        <FilterSeg value={f} onChange={setF} size="sm" />
      </div>
      <div className="legend" style={{ marginBottom: 8 }}>
        <span className="lg"><i className="swatch closed" /> Closed</span>
        <span className="lg"><i className="swatch open" /> Open weights</span>
        <span className="lg"><i className="swatch line" /> Highest index at that price</span>
      </div>
      {shown.length >= 2 ? <Scatter pts={pts} filter={f} /> : <p className="note">Not enough priced models in this filter to draw the chart.</p>}
      <p className="note">
        Showing {shown.length} of {scored} scored models. {priced} have an OpenRouter list price. Price is blended $/1M at 3 input tokens per 1 output token.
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
                <td className="tnum">{fmtPrice(p.x)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
