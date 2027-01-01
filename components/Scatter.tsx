"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { fmtPrice } from "@/lib/format";
import { orgColor, orgName } from "@/lib/orgs";
import { blendPrice, DEFAULT_MIX, mixNote, type TokenMixId } from "@/lib/token-mix";
import { dominatedBy, killZoneCount, paretoFrontier } from "@/lib/value";

/** Two decimal places so the server attribute and the hydrated number stringify the same. */
function px(v: number): number {
  return Math.round(v * 100) / 100;
}

export type ScatterPt = {
  slug: string;
  name: string;
  base: string;
  variant?: string | null;
  org: string;
  open: boolean;
  x: number;
  y: number;
  xin: number;
  xout: number;
};

type PlotPt = ScatterPt & { price: number };

export function Scatter({
  pts,
  filter,
  yLabel = "Score",
  mix = DEFAULT_MIX,
  orgs,
  selected,
  onSelect,
}: {
  pts: ScatterPt[];
  filter: "all" | "open" | "closed";
  yLabel?: string;
  mix?: TokenMixId;
  orgs?: string[];
  selected?: string | null;
  onSelect?: (slug: string | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(680);
  const [tip, setTip] = useState<{ p: PlotPt; x: number; y: number } | null>(null);
  const [innerSel, setInnerSel] = useState<string | null>(null);
  const sel = selected !== undefined ? selected : innerSel;
  const setSel = (slug: string | null) => {
    if (onSelect) onSelect(slug);
    else setInnerSel(slug);
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.round(el.getBoundingClientRect().width) || 680));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const plotted = useMemo<PlotPt[]>(
    () =>
      pts.flatMap((p) => {
        const price = blendPrice(p.xin, p.xout, mix) ?? p.x;
        return price > 0 ? [{ ...p, x: price, price }] : [];
      }),
    [pts, mix],
  );

  const show = (p: ScatterPt) =>
    (filter === "all" || (filter === "open" ? p.open : !p.open)) && (!orgs?.length || orgs.includes(p.org));

  const visible = plotted.filter(show);
  if (visible.length < 2) return <p className="note">Not enough priced models in this filter to draw the chart.</p>;

  const narrow = W < 520;
  const H = Math.round(narrow ? W * 0.95 : W * 0.56);
  const m = { l: narrow ? 48 : 64, r: 14, t: 22, b: 52 };
  const xsVals = visible.map((p) => p.price);
  const xmin = Math.max(0.02, Math.min(...xsVals) * 0.8),
    xmax = Math.max(...xsVals) * 1.25;
  const lx = (v: number) => px(m.l + ((Math.log10(v) - Math.log10(xmin)) / (Math.log10(xmax) - Math.log10(xmin))) * (W - m.l - m.r));
  const ymin = 0,
    ymax = 100;
  const ly = (v: number) => px(m.t + (1 - (v - ymin) / (ymax - ymin)) * (H - m.t - m.b));
  const sorted = [...visible].sort((a, b) => a.price - b.price);
  const fr = paretoFrontier(sorted.map((p) => ({ ...p, si: p.y, price: p.price })));
  const frSlugs = new Set(fr.map((p) => p.slug));
  const allTicks = [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 50];
  const ticks = allTicks.filter((t) => t >= xmin && t <= xmax).filter((_, i) => !narrow || i % 2 === 0);
  const yt = [0, 25, 50, 75, 100];
  const picked = sel ? visible.find((p) => p.slug === sel) ?? plotted.find((p) => p.slug === sel) ?? null : null;
  const killed = picked ? killZoneCount({ si: picked.y, price: picked.price, slug: picked.slug }, visible.map((p) => ({ si: p.y, price: p.price, slug: p.slug }))) : 0;
  const cands = [fr[fr.length - 1], visible.filter((p) => p.open).sort((a, b) => b.y - a.y)[0], fr[0], ...(narrow ? [] : [fr[Math.floor(fr.length / 2)]]), picked].filter(Boolean) as PlotPt[];
  const placed: { x: number; y: number; w: number }[] = [];
  const labelPos = new Map<string, { x: number; y: number; anchor: "start" | "end" }>();
  for (const p of cands) {
    if (!show(p) || labelPos.has(p.slug)) continue;
    const x = lx(p.price),
      y = ly(p.y);
    const anchor: "start" | "end" = x > W - 170 ? "end" : "start";
    const w = Math.min(168, p.name.length * 7.1);
    const slots = [y - 16, y + 22, y - 30, y + 36];
    const slot = slots.find((ly0) => {
      if (ly0 < m.t + 10 || ly0 > H - m.b - 4) return false;
      const left = anchor === "end" ? x - 12 - w : x + 12;
      const right = left + w;
      return !placed.some((q) => Math.abs(q.y - ly0) < 16 && left < q.x + q.w && right > q.x);
    });
    if (slot == null && p.slug !== picked?.slug) continue;
    const ly0 = slot ?? y - 12;
    const left = anchor === "end" ? x - 12 - w : x + 12;
    placed.push({ x: left, y: ly0, w });
    labelPos.set(p.slug, { x: anchor === "end" ? x - 12 : x + 12, y: ly0, anchor });
  }

  const pickPoint = (slug: string) => setSel(sel === slug ? null : slug);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div className="kill-slot">
        {picked ? (
          <p className="kill-banner" role="status">
            <b>{picked.name}</b> dominates {killed} model{killed === 1 ? "" : "s"} that cost more and score lower — click again to clear.{" "}
            <Link href={`/models/${picked.slug}`}>Open profile</Link>
          </p>
        ) : (
          <p className="kill-hint">Click a model to grey out its kill zone: every plotted model that scores lower and costs more.</p>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label={`Scatter chart: ${yLabel} against price`} onMouseLeave={() => setTip(null)}>
        {yt.map((v) => (
          <g key={v}>
            <line x1={m.l} x2={W - m.r} y1={ly(v)} y2={ly(v)} stroke="var(--line)" />
            <text x={m.l - 8} y={px(ly(v) + 4)} textAnchor="end" fill="var(--faint)" fontSize={12}>
              {v}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <text key={t} x={lx(t)} y={H - m.b + 20} textAnchor="middle" fill="var(--faint)" fontSize={12}>
            {fmtPrice(t)}
          </text>
        ))}
        <text x={px((W + m.l) / 2)} y={H - 6} textAnchor="middle" fill="var(--muted)" fontSize={13}>
          {narrow ? "Blended $/1M →" : `Blended API price ($ per 1M tokens, ${mixNote(mix)}, log scale) →`}
        </text>
        <text transform={`translate(13 ${px((H - m.b + m.t) / 2)}) rotate(-90)`} textAnchor="middle" fill="var(--muted)" fontSize={12}>
          Score
        </text>
        <path d={fr.map((p, i) => (i ? "L" : "M") + lx(p.price) + " " + ly(p.y)).join(" ")} fill="none" stroke="var(--muted)" strokeWidth={2} strokeDasharray="5 4" opacity={0.75} />
        {plotted.map((p) => {
          const x = lx(p.price),
            y = ly(p.y),
            on = frSlugs.has(p.slug),
            r = on ? 7.5 : 6;
          const c = orgColor(p.org);
          const shown = show(p);
          const inKill = !!(picked && shown && p.slug !== picked.slug && dominatedBy({ si: picked.y, price: picked.price }, { si: p.y, price: p.price }));
          const dim = !shown || inKill;
          const active = picked?.slug === p.slug;
          return (
            <g
              key={p.slug}
              opacity={dim ? (inKill ? 0.18 : 0.12) : 1}
              style={{ cursor: "pointer", transition: "opacity .2s" }}
              tabIndex={shown ? 0 : -1}
              role="button"
              aria-pressed={active}
              aria-label={`${p.name}, score ${p.y.toFixed(0)}, ${fmtPrice(p.price)} blended`}
              onMouseMove={(e) => {
                if (narrow || (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches)) return;
                setTip({ p, x: e.clientX, y: e.clientY });
              }}
              onClick={() => shown && pickPoint(p.slug)}
              onKeyDown={(e) => {
                if (!shown) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  pickPoint(p.slug);
                }
              }}
            >
              {p.open ? (
                <circle cx={x} cy={y} r={active ? r + 1.5 : r} fill="var(--bg)" stroke={c} strokeWidth={active ? 2.5 : 2} />
              ) : (
                <circle cx={x} cy={y} r={active ? r + 1.5 : r} fill={c} stroke={active ? "var(--text)" : "var(--bg)"} strokeWidth={active ? 2 : 1} />
              )}
              <circle cx={x} cy={y} r={14} fill="transparent" />
            </g>
          );
        })}
        {plotted
          .filter((p) => show(p) && labelPos.has(p.slug))
          .map((p) => {
            const lab = labelPos.get(p.slug)!;
            const w = Math.min(168, p.name.length * 7.1);
            const rx = lab.anchor === "end" ? lab.x - w : lab.x;
            return (
              <g key={"l" + p.slug} style={{ pointerEvents: "none" }}>
                <rect x={px(rx - 3)} y={px(lab.y - 12)} width={px(w + 6)} height={16} fill="var(--bg)" />
                <text x={px(lab.x)} y={px(lab.y)} textAnchor={lab.anchor} fill="var(--text)" fontSize={12.5} fontWeight={620}>
                  {p.name}
                </text>
              </g>
            );
          })}
      </svg>
      {tip && (
        <div className="tip" style={{ left: Math.min(tip.x + 14, (typeof window !== "undefined" ? window.innerWidth : 1200) - 270), top: tip.y + 14 }}>
          <b style={{ display: "block", fontSize: 15 }}>{tip.p.name}</b>
          <span style={{ color: "var(--muted)" }}>
            {orgName(tip.p.org)} · {tip.p.open ? "Open weights" : "Closed"}
          </span>
          <br />
          {yLabel} <b>{tip.p.y.toFixed(0)}</b> / 100
          <br />
          {fmtPrice(tip.p.price)} blended / 1M
          <br />
          {fmtPrice(tip.p.xin)} in · {fmtPrice(tip.p.xout)} out per 1M tokens
          <div style={{ color: "var(--faint)", fontSize: 12, marginTop: 4 }}>OpenRouter list price, {mixNote(mix)}</div>
        </div>
      )}
    </div>
  );
}
