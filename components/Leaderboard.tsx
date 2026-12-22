"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Slim } from "@/lib/data";
import { DEFAULT_WEIGHTS, composite, weightsFromQuery, weightsToQuery, type CategoryId } from "@/lib/score";
import { orgName } from "@/lib/orgs";
import { formatContext, formatScore } from "@/lib/facts";
import { fmtInOut, fmtPrice } from "@/lib/format";
import { onePerFamily } from "@/lib/leaders";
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
    window.history.replaceState(null, "", u.toString().replace(/%2C/gi, ","));
  }, [ready, f, org, q, sort, w, price, family]);

  const custom = weightsToQuery(w) !== weightsToQuery(DEFAULT_WEIGHTS);

  const rows = useMemo(() => {
    const val = (m: Slim): number | null => {
      if (sort === "si") return custom ? composite(m.cats, w).score : m.si;
      if (sort === "text") return m.text;
      if (sort === "price") return m.price;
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
        (maxP == null || (m.price != null && m.price <= maxP)),
    );
    const withV = base.map((m) => ({ m, v: val(m) }));
    const has = withV.filter((x): x is { m: Slim; v: number } => x.v != null);
    has.sort((a, b) => (ASC.has(sort) ? a.v - b.v || (b.m.si ?? 0) - (a.m.si ?? 0) : b.v - a.v || (b.m.si ?? 0) - (a.m.si ?? 0)));
    const listed = family ? onePerFamily(has.map((x) => x.m)).map((m) => has.find((x) => x.m.slug === m.slug)!) : has;
    return { has: listed, missing: withV.length - has.length };
  }, [models, f, org, q, sort, w, custom, price, family]);

  const togglePick = (slug: string) => {
    setPicked((cur) => (cur.includes(slug) ? cur.filter((s) => s !== slug) : cur.length >= 4 ? cur : [...cur, slug]));
  };

  return (
    <div>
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
        <span><b>{rows.has.length}</b> {family ? "model releases" : "settings"}</span>
        {picked.length >= 2 ? (
          <Link className="btn primary" href={`/compare?m=${picked.join(",")}`}>Compare {picked.length} selected</Link>
        ) : (
          <span className="note" style={{ margin: 0 }}>Select up to four models to compare.</span>
        )}
      </div>

      <div className="card lb-table-wrap">
        <table className="lb-table">
          <thead>
            <tr>
              <th> </th>
              <th>#</th>
              <th>Model</th>
              <th>Overall Index</th>
              <th>Coding</th>
              <th>Math</th>
              <th>Agents</th>
              <th>Arena Elo</th>
              <th>Blended $/1M</th>
              <th>Context</th>
            </tr>
          </thead>
          <tbody>
            {rows.has.slice(0, limit).map(({ m }, i) => (
              <tr key={m.slug}>
                <td>
                  <label className="cmp-check">
                    <input type="checkbox" checked={picked.includes(m.slug)} onChange={() => togglePick(m.slug)} aria-label={`Compare ${m.name}`} />
                  </label>
                </td>
                <td className="tnum rk">{i + 1}</td>
                <td>
                  <Link href={`/models/${m.slug}`} className="lb-model">
                    <Avatar org={m.org} />
                    <span>
                      <span className="n">{m.name}</span>
                      <span className="lb-lab">{orgName(m.org)} <OpenTag open={m.open} showClosed /></span>
                    </span>
                  </Link>
                </td>
                <td className="tnum">{m.si == null ? "—" : formatScore(custom ? composite(m.cats, w).score : m.si)}</td>
                <td className="tnum">{m.cats.coding == null ? "—" : formatScore(m.cats.coding)}</td>
                <td className="tnum">{m.cats.math == null ? "—" : formatScore(m.cats.math)}</td>
                <td className="tnum">{m.cats.agents == null ? "—" : formatScore(m.cats.agents)}</td>
                <td className="tnum">{m.text == null ? "No Elo" : Math.round(m.text).toLocaleString("en-US")}</td>
                <td className="tnum">
                  {m.price == null ? "No price" : (
                    <>
                      {fmtPrice(m.price)}
                      <small>{m.priceIn != null && m.priceOut != null ? fmtInOut(m.priceIn, m.priceOut) : ""}</small>
                    </>
                  )}
                </td>
                <td className="tnum">{formatContext(m.ctx)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="lb-cards">
          {rows.has.slice(0, limit).map(({ m }, i) => (
            <article key={m.slug} className="card lb-card">
              <div className="lb-card-top">
                <label className="cmp-check">
                  <input type="checkbox" checked={picked.includes(m.slug)} onChange={() => togglePick(m.slug)} aria-label={`Compare ${m.name}`} />
                </label>
                <span className="rk">{i + 1}</span>
                <Link href={`/models/${m.slug}`} className="lb-model">
                  <Avatar org={m.org} />
                  <span>
                    <span className="n">{m.name}</span>
                    <span className="lb-lab">{orgName(m.org)} <OpenTag open={m.open} showClosed /></span>
                  </span>
                </Link>
                <b className="tnum">{m.si == null ? "—" : formatScore(m.si)}</b>
              </div>
              <dl className="lb-card-grid">
                <div><dt>Overall Index</dt><dd className="tnum">{m.si == null ? "—" : formatScore(m.si)}</dd></div>
                <div><dt>Arena Elo</dt><dd className="tnum">{m.text == null ? "No Elo" : Math.round(m.text).toLocaleString("en-US")}</dd></div>
                <div><dt>Coding</dt><dd className="tnum">{m.cats.coding == null ? "—" : formatScore(m.cats.coding)}</dd></div>
                <div><dt>Math</dt><dd className="tnum">{m.cats.math == null ? "—" : formatScore(m.cats.math)}</dd></div>
                <div><dt>Agents</dt><dd className="tnum">{m.cats.agents == null ? "—" : formatScore(m.cats.agents)}</dd></div>
                <div><dt>Blended $/1M</dt><dd className="tnum">{m.price == null ? "No price" : fmtPrice(m.price)}</dd></div>
                <div><dt>Context</dt><dd className="tnum">{formatContext(m.ctx)}</dd></div>
              </dl>
              <p className="note">{coverageOf(m.cats).n}/6 categories measured{m.priceIn != null && m.priceOut != null ? ` · ${fmtInOut(m.priceIn, m.priceOut)}` : ""}</p>
            </article>
          ))}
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
        Overall Index, coding, math, and agents are 0–100. Arena Elo is a separate human-vote rating, usually between 1,000 and 1,600.
        Blended price is 3 input tokens per 1 output token. A missing value is unknown, not zero.
        {family ? " One row per release keeps the highest-scoring effort. Turn that off to see every setting." : " Every effort setting is listed."}
      </p>
    </div>
  );
}
