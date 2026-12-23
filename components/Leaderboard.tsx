"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Slim } from "@/lib/data";
import { CATEGORIES, DEFAULT_WEIGHTS, composite, weightsFromQuery, weightsToQuery, type CategoryId } from "@/lib/score";
import { orgName } from "@/lib/orgs";
import { formatContext, formatScore } from "@/lib/facts";
import { fmtInOut, fmtInt, fmtPrice } from "@/lib/format";
import { onePerFamily } from "@/lib/leaders";
import { blendPrice, DEFAULT_MIX, TOKEN_MIXES, mixNote, type TokenMixId } from "@/lib/token-mix";
import { onPareto, paretoFrontier } from "@/lib/value";
import { Avatar, OpenTag } from "./Avatar";
import { ScoreNote } from "./ScoreNote";
import { FilterSeg } from "./HomeShell";
import { Icon } from "./Icons";
import { coverageOf } from "./Coverage";

type F = "all" | "open" | "closed";
type SortKey = "si" | "text" | "coding" | "agents" | "reasoning" | "math" | "price" | "ctx";
const SORTS: { id: SortKey; label: string }[] = [
  { id: "si", label: "Overall Index" },
  { id: "text", label: "Arena text Elo" },
  { id: "coding", label: "Coding" },
  { id: "agents", label: "Agents" },
  { id: "reasoning", label: "Reasoning" },
  { id: "math", label: "Math" },
  { id: "price", label: "Blended price" },
  { id: "ctx", label: "Context" },
];
const ASC = new Set<SortKey>(["price"]);
const PRESETS: { id: string; label: string; w?: Record<CategoryId, number>; sort?: SortKey; open?: F }[] = [
  { id: "default", label: "Overall", w: DEFAULT_WEIGHTS, sort: "si" },
  { id: "coder", label: "Coding", w: { coding: 55, agents: 30, reasoning: 5, math: 5, chat: 0, instructions: 5 }, sort: "si" },
  { id: "agents", label: "Agents", w: { coding: 15, agents: 55, reasoning: 15, math: 5, chat: 5, instructions: 5 }, sort: "si" },
  { id: "thinker", label: "Reasoning", w: { coding: 5, agents: 5, reasoning: 45, math: 40, chat: 0, instructions: 5 }, sort: "si" },
  { id: "value", label: "Value", sort: "price" },
  { id: "open", label: "Open weights", open: "open", sort: "si" },
];
const PAGE = 40;
const PRICES = [
  { id: "", label: "Any blended price" },
  { id: "0.5", label: "At or under $0.50 blended / 1M" },
  { id: "1", label: "At or under $1 blended / 1M" },
  { id: "3", label: "At or under $3 blended / 1M" },
  { id: "10", label: "At or under $10 blended / 1M" },
];
const presetOf = (w: Record<CategoryId, number>) => PRESETS.find((p) => p.w && weightsToQuery(p.w) === weightsToQuery(w))?.id ?? null;
const TRAY_COLORS = ["var(--c-closed)", "var(--c-open)", "var(--c-good)", "var(--c-down)"];

function priceOf(m: Slim, mix: TokenMixId): number | null {
  return blendPrice(m.priceIn, m.priceOut, mix) ?? m.price;
}

function topSlugs(rows: Slim[], get: (m: Slim) => number | null, n = 5): Set<string> {
  return new Set(
    [...rows]
      .filter((m) => get(m) != null)
      .sort((a, b) => (get(b) ?? -Infinity) - (get(a) ?? -Infinity))
      .slice(0, n)
      .map((m) => m.slug),
  );
}

function ExpandPanel({ m, mix, picked, onPick }: { m: Slim; mix: TokenMixId; picked: boolean; onPick: () => void }) {
  const blended = priceOf(m, mix);
  return (
    <div className="lb-expand">
      <div className="lb-expand-bars">
        {CATEGORIES.map((c) => {
          const v = m.cats[c.id];
          return (
            <div key={c.id} className="catbar">
              <span className="l">{c.short}</span>
              {v == null ? (
                <span className="nodata">No data yet</span>
              ) : (
                <span className="barw">
                  <span className={`bar ${m.open ? "open" : ""}`} style={{ width: `${Math.max(3, v)}%` }} />
                </span>
              )}
              <span className="v">{v == null ? "n/a" : Math.round(v)}</span>
            </div>
          );
        })}
      </div>
      <dl className="lb-expand-facts">
        <div>
          <dt>Arena text Elo</dt>
          <dd className="tnum">
            {m.text == null ? "No Elo" : Math.round(m.text).toLocaleString("en-US")}
            {m.textLo != null && m.textHi != null ? ` (${Math.round(m.textLo).toLocaleString("en-US")}–${Math.round(m.textHi).toLocaleString("en-US")})` : ""}
            {m.votes != null ? ` · ${fmtInt(m.votes)} votes` : ""}
          </dd>
        </div>
        <div>
          <dt>WebDev / Agent</dt>
          <dd className="tnum">
            {m.webdevRank != null ? `WebDev #${m.webdevRank}` : "No WebDev rank"}
            {" · "}
            {m.agentRank != null ? `Agent #${m.agentRank}` : "No Agent rank"}
          </dd>
        </div>
        <div>
          <dt>Price / 1M</dt>
          <dd className="tnum">
            {m.priceIn != null && m.priceOut != null ? `${fmtInOut(m.priceIn, m.priceOut)}` : "No list price"}
            {m.priceCache != null ? ` · cache ${fmtPrice(m.priceCache)}` : ""}
            {blended != null ? ` · ${fmtPrice(blended)} blended (${mix})` : ""}
          </dd>
        </div>
        <div>
          <dt>Context / license</dt>
          <dd>
            {formatContext(m.ctx)} · {m.license || "Unknown license"}
          </dd>
        </div>
      </dl>
      <div className="lb-expand-actions">
        <Link className="btn" href={`/models/${m.slug}`}>Full model page</Link>
        <button type="button" className={`btn ${picked ? "primary" : ""}`} onClick={onPick}>
          {picked ? "Remove from compare" : "Add to compare"}
        </button>
      </div>
    </div>
  );
}

export function Leaderboard({ models, orgs }: { models: Slim[]; orgs: { id: string; n: number }[] }) {
  const [f, setF] = useState<F>("all");
  const [org, setOrg] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("si");
  const [w, setW] = useState<Record<CategoryId, number>>(DEFAULT_WEIGHTS);
  const [price, setPrice] = useState("");
  const [family, setFamily] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  const [limit, setLimit] = useState(PAGE);
  const [filters, setFilters] = useState(false);
  const [ready, setReady] = useState(false);
  const [mix, setMix] = useState<TokenMixId>(DEFAULT_MIX);
  const [openRow, setOpenRow] = useState<string | null>(null);

  useEffect(() => {
    const apply = () => {
      const p = new URLSearchParams(window.location.search);
      const s = p.get("show");
      setF(s === "open" || s === "closed" ? s : "all");
      setOrg(p.get("org") ?? "");
      setQ(p.get("q") ?? "");
      const so = p.get("sort") as SortKey | null;
      setSort(so && SORTS.some((x) => x.id === so) ? so : "si");
      const pr = PRESETS.find((x) => x.id === p.get("preset"));
      setW(pr?.w ?? weightsFromQuery(p.get("w")) ?? DEFAULT_WEIGHTS);
      const fp = PRICES.some((o) => o.id === p.get("price")) ? p.get("price")! : "";
      setPrice(fp);
      setFamily(p.get("effort") !== "all");
      const mx = p.get("mix");
      setMix(mx === "1:1" || mx === "10:1" || mx === "3:1" ? mx : DEFAULT_MIX);
      if (fp || p.get("org")) setFilters(true);
      setReady(true);
    };
    apply();
    window.addEventListener("popstate", apply);
    return () => window.removeEventListener("popstate", apply);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const u = new URL(window.location.href);
    const set = (k: string, v: string | null) => (v ? u.searchParams.set(k, v) : u.searchParams.delete(k));
    set("show", f === "all" ? null : f);
    set("org", org || null);
    set("q", q.trim() || null);
    set("sort", sort === "si" ? null : sort);
    const pid = presetOf(w);
    set("preset", pid && pid !== "default" ? pid : null);
    set("w", pid ? null : weightsToQuery(w));
    set("price", price || null);
    set("effort", family ? null : "all");
    set("mix", mix === DEFAULT_MIX ? null : mix);
    window.history.replaceState(null, "", u.toString().replace(/%2C/gi, ","));
  }, [ready, f, org, q, sort, w, price, family, mix]);

  const custom = weightsToQuery(w) !== weightsToQuery(DEFAULT_WEIGHTS);

  const rows = useMemo(() => {
    const val = (m: Slim): number | null => {
      if (sort === "si") return custom ? composite(m.cats, w).score : m.si;
      if (sort === "text") return m.text;
      if (sort === "price") return priceOf(m, mix);
      if (sort === "ctx") return m.ctx;
      return m.cats[sort as CategoryId] ?? null;
    };
    const ql = q.trim().toLowerCase();
    const words = ql.split(/\s+/).filter(Boolean);
    const maxP = price ? Number(price) : null;
    const base = models.filter(
      (m) =>
        (f === "all" || (f === "open" ? m.open : !m.open)) &&
        (!org || m.org === org) &&
        (!words.length || words.every((x) => `${m.name} ${orgName(m.org)}`.toLowerCase().includes(x))) &&
        (maxP == null || (priceOf(m, mix) != null && priceOf(m, mix)! <= maxP)),
    );
    const withV = base.map((m) => ({ m, v: val(m) }));
    const has = withV.filter((x): x is { m: Slim; v: number } => x.v != null);
    has.sort((a, b) => (ASC.has(sort) ? a.v - b.v || (b.m.si ?? 0) - (a.m.si ?? 0) : b.v - a.v || (b.m.si ?? 0) - (a.m.si ?? 0)));
    const listed = family ? onePerFamily(has.map((x) => x.m)).map((m) => has.find((x) => x.m.slug === m.slug)!) : has;
    return { has: listed, missing: withV.length - has.length };
  }, [models, f, org, q, sort, w, custom, price, family, mix]);

  const listed = rows.has.map((x) => x.m);
  const frontier = useMemo(() => {
    const priced = listed.filter((m) => m.si != null && priceOf(m, mix) != null && priceOf(m, mix)! > 0).map((m) => ({ slug: m.slug, si: m.si!, price: priceOf(m, mix)! }));
    return paretoFrontier(priced);
  }, [listed, mix]);
  const tops = useMemo(
    () => ({
      si: topSlugs(listed, (m) => (custom ? composite(m.cats, w).score : m.si)),
      coding: topSlugs(listed, (m) => m.cats.coding ?? null),
      agents: topSlugs(listed, (m) => m.cats.agents ?? null),
      math: topSlugs(listed, (m) => m.cats.math ?? null),
      reasoning: topSlugs(listed, (m) => m.cats.reasoning ?? null),
      text: topSlugs(listed, (m) => m.text),
    }),
    [listed, custom, w],
  );

  const togglePick = (slug: string) => {
    setPicked((cur) => (cur.includes(slug) ? cur.filter((s) => s !== slug) : cur.length >= 4 ? cur : [...cur, slug]));
  };
  const pickedModels = picked.map((slug) => models.find((m) => m.slug === slug)).filter((m): m is Slim => !!m);

  return (
    <div className={picked.length >= 2 ? "lb-has-tray" : undefined}>
      <div className="card lb-tools">
        <div className="presets" role="group" aria-label="Leaderboard views">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="preset"
              aria-pressed={(p.open ? f === p.open : true) && (p.sort ? sort === p.sort : true) && (p.w ? presetOf(w) === p.id || (p.id === "default" && !custom) : true) && (p.id !== "open" || f === "open") && (p.id !== "value" || sort === "price")}
              onClick={() => {
                if (p.w) setW(p.w);
                if (p.sort) setSort(p.sort);
                setF(p.open ?? "all");
                setLimit(PAGE);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="mix-row" role="group" aria-label="Workload token mix">
          {TOKEN_MIXES.map((item) => (
            <button key={item.id} type="button" className="preset" aria-pressed={mix === item.id} onClick={() => (setMix(item.id), setLimit(PAGE))}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="lb-toolbar">
          <FilterSeg value={f} onChange={(v) => (setF(v), setLimit(PAGE))} size="sm" />
          <label className="sr-only" htmlFor="lb-sort">Sort by</label>
          <select id="lb-sort" className="select" value={sort} onChange={(e) => (setSort(e.target.value as SortKey), setLimit(PAGE))}>
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>Sort by: {s.label}</option>
            ))}
          </select>
          <div className="lb-search">
            <span><Icon name="search" /></span>
            <input className="input" placeholder="Search models or labs" value={q} onChange={(e) => (setQ(e.target.value), setLimit(PAGE))} aria-label="Search models" />
          </div>
          <button type="button" className={`btn ${family ? "primary" : ""}`} aria-pressed={family} onClick={() => (setFamily((v) => !v), setLimit(PAGE))}>
            {family ? "One per model" : "All settings"}
          </button>
          <button type="button" className={`btn ${filters ? "primary" : ""}`} onClick={() => setFilters((x) => !x)} aria-expanded={filters}>
            Filters
          </button>
        </div>
        {filters && (
          <div className="filters">
            <label>
              Lab
              <select className="select" value={org} onChange={(e) => (setOrg(e.target.value), setLimit(PAGE))}>
                <option value="">All labs</option>
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>{orgName(o.id)} ({o.n})</option>
                ))}
              </select>
            </label>
            <label>
              Blended price
              <select className="select" value={price} onChange={(e) => (setPrice(e.target.value), setLimit(PAGE))}>
                {PRICES.map((o) => (
                  <option key={o.id} value={o.id}>{o.label}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>

      <div className="lb-status">
        <span><b>{rows.has.length}</b> {family ? "model releases" : "settings"} · {mixNote(mix)}</span>
        {picked.length >= 2 ? (
          <Link className="btn primary" href={`/compare?m=${picked.join(",")}`}>Compare {picked.length} selected</Link>
        ) : (
          <span className="note" style={{ margin: 0 }}>Select up to four models to compare. Open a row for the category breakdown.</span>
        )}
      </div>

      <div className="card lb-table-wrap">
        <table className="lb-table">
          <thead>
            <tr>
              <th> </th>
              <th> </th>
              <th>#</th>
              <th>Model</th>
              <th>Overall Index</th>
              <th>Coding</th>
              <th>Agents</th>
              <th>Math</th>
              <th>Reasoning</th>
              <th>Arena Elo</th>
              <th>Blended $/1M</th>
              <th>Context</th>
            </tr>
          </thead>
          <tbody>
            {rows.has.slice(0, limit).map(({ m }, i) => {
              const blended = priceOf(m, mix);
              const pareto = m.si != null && blended != null && onPareto({ slug: m.slug, si: m.si, price: blended }, frontier);
              const expanded = openRow === m.slug;
              return (
                <FragmentRow
                  key={m.slug}
                  m={m}
                  i={i}
                  mix={mix}
                  blended={blended}
                  pareto={pareto}
                  expanded={expanded}
                  picked={picked.includes(m.slug)}
                  custom={custom}
                  w={w}
                  tops={tops}
                  onToggle={() => setOpenRow(expanded ? null : m.slug)}
                  onPick={() => togglePick(m.slug)}
                />
              );
            })}
          </tbody>
        </table>
        <div className="lb-cards">
          {rows.has.slice(0, limit).map(({ m }, i) => {
            const blended = priceOf(m, mix);
            const pareto = m.si != null && blended != null && onPareto({ slug: m.slug, si: m.si, price: blended }, frontier);
            const expanded = openRow === m.slug;
            return (
              <article key={m.slug} className={`card lb-card ${expanded ? "open" : ""}`}>
                <div className="lb-card-top">
                  <label className="cmp-check">
                    <input type="checkbox" checked={picked.includes(m.slug)} onChange={() => togglePick(m.slug)} aria-label={`Compare ${m.name}`} />
                  </label>
                  <span className="rk">{i + 1}</span>
                  <Link href={`/models/${m.slug}`} className="lb-model">
                    <Avatar org={m.org} decorative />
                    <span>
                      <span className="n">{m.name}</span>
                      <span className="lb-lab">{orgName(m.org)} <OpenTag open={m.open} showClosed /></span>
                    </span>
                  </Link>
                  <b className="tnum">{m.si == null ? "—" : formatScore(m.si)}</b>
                </div>
                {pareto ? <span className="pareto-badge">Pareto</span> : null}
                <dl className="lb-card-grid">
                  <div><dt>Overall Index</dt><dd className={`tnum ${tops.si.has(m.slug) ? "top5" : ""}`}>{m.si == null ? "—" : formatScore(m.si)}</dd></div>
                  <div><dt>Arena Elo</dt><dd className={`tnum ${tops.text.has(m.slug) ? "top5" : ""}`}>{m.text == null ? "No Elo" : Math.round(m.text).toLocaleString("en-US")}</dd></div>
                  <div><dt>Coding</dt><dd className={`tnum ${tops.coding.has(m.slug) ? "top5" : ""}`}>{m.cats.coding == null ? "—" : formatScore(m.cats.coding)}</dd></div>
                  <div><dt>Agents</dt><dd className={`tnum ${tops.agents.has(m.slug) ? "top5" : ""}`}>{m.cats.agents == null ? "—" : formatScore(m.cats.agents)}</dd></div>
                  <div><dt>Math</dt><dd className={`tnum ${tops.math.has(m.slug) ? "top5" : ""}`}>{m.cats.math == null ? "—" : formatScore(m.cats.math)}</dd></div>
                  <div><dt>Reasoning</dt><dd className={`tnum ${tops.reasoning.has(m.slug) ? "top5" : ""}`}>{m.cats.reasoning == null ? "—" : formatScore(m.cats.reasoning)}</dd></div>
                  <div><dt>Blended $/1M</dt><dd className="tnum">{blended == null ? "No price" : fmtPrice(blended)}</dd></div>
                  <div><dt>Context</dt><dd className="tnum">{formatContext(m.ctx)}</dd></div>
                </dl>
                <button type="button" className="lb-expand-btn" aria-expanded={expanded} onClick={() => setOpenRow(expanded ? null : m.slug)}>
                  {expanded ? "Hide details" : "Show details"}
                </button>
                {expanded ? <ExpandPanel m={m} mix={mix} picked={picked.includes(m.slug)} onPick={() => togglePick(m.slug)} /> : null}
                <p className="note">{coverageOf(m.cats).n}/6 categories measured{m.priceIn != null && m.priceOut != null ? ` · ${fmtInOut(m.priceIn, m.priceOut)}` : ""}</p>
              </article>
            );
          })}
        </div>
        {rows.has.length === 0 && <p className="nodata" style={{ padding: 24, textAlign: "center" }}>Nothing matches these filters.</p>}
        {rows.has.length > limit && (
          <div style={{ textAlign: "center", padding: 12 }}>
            <button className="btn" onClick={() => setLimit((l) => l + 60)}>Show more ({rows.has.length - limit} left)</button>
          </div>
        )}
      </div>
      <ScoreNote />
      <p className="note">
        Overall Index, coding, math, agents, and reasoning are 0–100. Arena Elo is a separate human-vote rating, usually between 1,000 and 1,600.
        Blended price uses {mixNote(mix)}. A missing value is unknown, not zero. Pareto marks models that no listed model beats on both index and price.
        {family ? " One row per release keeps the highest-scoring effort. Turn that off to see every setting." : " Every effort setting is listed."}
      </p>
      {picked.length >= 2 ? (
        <div className="compare-tray" role="region" aria-label="Compare selected models">
          <div className="compare-tray-models">
            {pickedModels.map((m, idx) => (
              <span key={m.slug} className="compare-chip">
                <i className="lab-dot" style={{ background: TRAY_COLORS[idx % TRAY_COLORS.length] }} />
                {m.name}
                <button type="button" aria-label={`Remove ${m.name}`} onClick={() => togglePick(m.slug)}>×</button>
              </span>
            ))}
          </div>
          <div className="compare-tray-bars">
            {CATEGORIES.map((c) => (
              <div key={c.id} className="compare-tray-cat">
                <span>{c.short}</span>
                <div className="compare-tray-tracks">
                  {pickedModels.map((m, idx) => (
                    <i
                      key={m.slug}
                      style={{ width: `${Math.max(4, m.cats[c.id] ?? 0)}%`, background: TRAY_COLORS[idx % TRAY_COLORS.length] }}
                      title={`${m.name}: ${m.cats[c.id] == null ? "n/a" : Math.round(m.cats[c.id]!)}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <Link className="btn primary" href={`/compare?m=${picked.join(",")}`}>Compare selected ({picked.length}) →</Link>
        </div>
      ) : null}
    </div>
  );
}

function FragmentRow({
  m, i, mix, blended, pareto, expanded, picked, custom, w, tops, onToggle, onPick,
}: {
  m: Slim;
  i: number;
  mix: TokenMixId;
  blended: number | null;
  pareto: boolean;
  expanded: boolean;
  picked: boolean;
  custom: boolean;
  w: Record<CategoryId, number>;
  tops: Record<"si" | "coding" | "agents" | "math" | "reasoning" | "text", Set<string>>;
  onToggle: () => void;
  onPick: () => void;
}) {
  return (
    <>
      <tr className={expanded ? "lb-row-open" : undefined}>
        <td>
          <button type="button" className="lb-caret" aria-expanded={expanded} aria-label={`${expanded ? "Hide" : "Show"} details for ${m.name}`} onClick={onToggle}>
            {expanded ? "▾" : "▸"}
          </button>
        </td>
        <td>
          <label className="cmp-check">
            <input type="checkbox" checked={picked} onChange={onPick} aria-label={`Compare ${m.name}`} />
          </label>
        </td>
        <td className="tnum rk">{i + 1}</td>
        <td>
          <Link href={`/models/${m.slug}`} className="lb-model">
            <Avatar org={m.org} decorative />
            <span>
              <span className="n">{m.name} {pareto ? <span className="pareto-badge">Pareto</span> : null}</span>
              <span className="lb-lab">{orgName(m.org)} <OpenTag open={m.open} showClosed /></span>
            </span>
          </Link>
        </td>
        <td className={`tnum ${tops.si.has(m.slug) ? "top5" : ""}`}>{m.si == null ? "—" : formatScore(custom ? composite(m.cats, w).score : m.si)}</td>
        <td className={`tnum ${tops.coding.has(m.slug) ? "top5" : ""}`}>{m.cats.coding == null ? "—" : formatScore(m.cats.coding)}</td>
        <td className={`tnum ${tops.agents.has(m.slug) ? "top5" : ""}`}>{m.cats.agents == null ? "—" : formatScore(m.cats.agents)}</td>
        <td className={`tnum ${tops.math.has(m.slug) ? "top5" : ""}`}>{m.cats.math == null ? "—" : formatScore(m.cats.math)}</td>
        <td className={`tnum ${tops.reasoning.has(m.slug) ? "top5" : ""}`}>{m.cats.reasoning == null ? "—" : formatScore(m.cats.reasoning)}</td>
        <td className={`tnum ${tops.text.has(m.slug) ? "top5" : ""}`}>{m.text == null ? "No Elo" : Math.round(m.text).toLocaleString("en-US")}</td>
        <td className="tnum">
          {blended == null ? "No price" : (
            <>
              {fmtPrice(blended)}
              <small>{m.priceIn != null && m.priceOut != null ? fmtInOut(m.priceIn, m.priceOut) : ""}</small>
            </>
          )}
        </td>
        <td className="tnum">{formatContext(m.ctx)}</td>
      </tr>
      {expanded ? (
        <tr className="lb-expand-row">
          <td colSpan={12}>
            <ExpandPanel m={m} mix={mix} picked={picked} onPick={onPick} />
          </td>
        </tr>
      ) : null}
    </>
  );
}
