import { og } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { EPOCH_BENCHMARKS, SOURCES, currentStaleSources, ensureData, siRanked } from "@/lib/data";
import { formatScore } from "@/lib/facts";
import { fmtDate } from "@/lib/format";
import { scoreScaleSentence } from "@/lib/score-copy";
import { SectionHeader } from "@/components/ui";
import { CATEGORIES, COVERAGE_GATE, SCORE_DATE, SCORE_VERSION, STALE_AFTER_DAYS, effectiveSourceShares } from "@/lib/score";

export const metadata: Metadata = {
  title: "How the Overall Index is built",
  description: `How the Overall Index is built, version ${SCORE_VERSION}. Published weights, named sources, and no invented results.`,
  alternates: { canonical: "/methodology" }, openGraph: og("/methodology"),
};

export default async function Page() {
  await ensureData();
  const ranked = siRanked();
  const n = ranked.length;
  const leader = formatScore(ranked[0]?.si);
  const shares = effectiveSourceShares();
  const arenaShare = shares.find((s) => s.source === "arena")!.percent;
  const epochShare = shares.find((s) => s.source === "epoch")!.percent;
  const staleNow = [...currentStaleSources()];
  return (
    <div className="wrap">
      <div className="page-head">
        <SectionHeader as="h1" kicker={`Methodology · v${SCORE_VERSION} · ${fmtDate(SCORE_DATE)}`} title="How the Overall Index is built" sub={`${scoreScaleSentence(leader)} The comparison set is the Arena agent board, so older models on the text board do not pull every recent model toward 90.`} />
      </div>

      <section className="section" style={{ marginTop: 8 }}>
        <h2 className="h2" style={{ marginBottom: 14 }}>Weight of each category</h2>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: "flex", height: 44, borderRadius: 12, overflow: "hidden", gap: 3 }} role="img" aria-label="Weights per category">
            {CATEGORIES.map((c, i) => (
              <div key={c.id} title={`${c.label}: ${c.weight}%`} style={{ flex: c.weight, background: `color-mix(in srgb, var(--accent) ${90 - i * 12}%, var(--card2))`, display: "grid", placeItems: "center", color: i < 3 ? "var(--accent-ink)" : "var(--text)", fontSize: 13, fontWeight: 700, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden" }}>
                {c.weight >= 10 ? `${c.short} ${c.weight}%` : `${c.weight}%`}
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14, marginTop: 18 }}>
            {CATEGORIES.map((c) => (
              <div key={c.id} className="card" style={{ padding: 16, boxShadow: "none", background: "var(--card2)" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <b>{c.label}</b>
                  <b className="tnum" style={{ color: "var(--accent)" }}>{c.weight}%</b>
                </div>
                <div style={{ fontSize: 14, color: "var(--muted)", margin: "4px 0 8px" }}>{c.blurb}</div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: "var(--muted)" }}>
                  {c.components.map((k) => (
                    <li key={k.id}>{k.label}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section prose">
        <h2>What each source actually contributes</h2>
        <p>
          The {CATEGORIES.find((c) => c.id === "chat")?.weight}% next to chat is the chat category, not Arena&apos;s share of the score. Arena also feeds coding, agents, reasoning, math, and instructions. When every test in a category is present, this is each source&apos;s share of the final score. The category weights above are unchanged.
        </p>
        <table className="tbl">
          <thead>
            <tr><th>Source</th><th>Share of the score</th></tr>
          </thead>
          <tbody>
            <tr><td>Arena</td><td className="tnum">{arenaShare.toFixed(1)}%</td></tr>
            <tr><td>Epoch AI</td><td className="tnum">{epochShare.toFixed(1)}%</td></tr>
          </tbody>
        </table>
        <p>
          A measured result from Arena or Epoch older than {STALE_AFTER_DAYS} days is averaged halfway toward the reference 25th percentile before it enters its category. A missing test stays at that percentile. It is never treated as zero. {staleNow.length ? `Right now that applies to ${staleNow.join(" and ")}.` : "Arena and Epoch in this snapshot are inside 90 days, so the rule does not move current ranks."} The Open Agent Leaderboard is not an input to the Agents category. That category is the Arena Agent board.
        </p>
        <p>
          Pages pick different open models because each one uses its own measure. The homepage open card is the full score. A job page uses that job. The Arena gap uses text votes only.
        </p>
      </section>

      <section className="section prose">
        <h2>How a score is built</h2>
        <p>
          <b>1. Everything becomes a percentile against one reference cohort.</b> The cohort is the models on the Arena agent board, the small frontier set. On every board, a percentile is the share of that cohort with a lower raw result, not the share of the board&apos;s own population. Arena text has hundreds of older models, so a percentile of that whole board made almost every recent model look like a 90. The agent board did not. One cohort puts those numbers on the same scale.
        </p>
        <p>
          <b>2. Categories average every test they track.</b> A missing test inside a category counts at the reference 25th percentile before the average, unless another effort of the same base model measured that Epoch run. That sibling result is labelled “from” the effort, and this setting’s own result wins when it has one. Arena ratings stay on the setting Arena published. A different model is never used. A model with one high result does not outrank a model that has that result and another.
        </p>
        <p>
          <b>3. The overall score is a weighted average of categories</b>, using the weights above. We only show it when the categories with data carry at least {Math.round(COVERAGE_GATE * 100)}% of the total weight. Otherwise you&apos;ll see &quot;no score yet&quot;. Today {n} models pass. A missing category, one nobody in that base model measured, counts at the measured average minus 15 points and never below the reference 25th percentile. The score is labelled provisional. The fill stays under the measured average, and a score is shown only when measured categories cover at least {Math.round(COVERAGE_GATE * 100)}% of the weight, so a thin result cannot take first place. Homepage picks, the picker, Best-for tiles, and the best open model need every category measured, or at least two independent sources.
        </p>
        <p>
          <b>4. Your weights, your ranking.</b> On the <Link href="/leaderboard">ranking</Link> you can change the weights. That re-ranks models in your browser only, and the link keeps your settings.
        </p>
        <h2>Matching models across sources</h2>
        <p>
          Arena lists each model with its reasoning setting (for example &quot;High&quot; or &quot;Max&quot;), and we treat each one as its own entry. An Epoch AI result is attached only when it is clearly the same model and the same setting: same reasoning level, same thinking budget, and the same dated snapshot. If Epoch published more than one run, we keep the latest run and its mean score. If Epoch tested a different setting or snapshot, we leave it out rather than guess. A list price attaches only when the Arena date matches the OpenRouter id suffix or that listing&apos;s created date. An undated Arena name does not take a dated listing, and a version such as 4.20 is not read as a date. The matched price applies to every reasoning setting of that snapshot, because providers charge the same per token; higher settings just use more tokens. The figure on the page is input and output per 1M tokens. The blended price, three input tokens per output token, stays in the detail and in the budget filters.
        </p>
        <p>
          An overall rank and an Arena rank answer different questions. The Overall Index is the weighted composite of the categories we measured. Arena text, WebDev and agent are separate vote boards. One setting can lead the Overall Index while another setting of the same model leads WebDev, and neither result is wrong. The board date is when Arena published that ranking. The fetch date is when we copied the dataset. An Epoch run date is when that test was executed. Those are not the same day. The JSON download still stores this composite as <code>siscope.score</code>.
        </p>
        <h2>Price</h2>
        <p>
          Prices are list prices in US dollars per 1 million tokens, from the OpenRouter models API. The single &quot;blended&quot; price assumes 3 parts input to 1 part output, a typical chat mix. Free, batch-only and router listings are ignored. Open models are served by several providers on OpenRouter, so their price is OpenRouter&apos;s listed price, not the only one available. If a model isn&apos;t listed, we say &quot;No list price&quot;. That means unknown, not free, and we do not guess. A listed $0 stays $0.
        </p>
        <h2>Speed</h2>
        <p>
          Coming soon. We&apos;re building our own hourly speed tests. Until they run, we show no speed numbers at all.
        </p>
        <h2>Coverage</h2>
        <p>
          The coverage badge on model pages, the ranking and Compare counts how many of the six categories have at least one measured result for that model, and names the ones that don&apos;t. It is a plain count, separate from the weighted coverage the score uses for its {Math.round(COVERAGE_GATE * 100)}% rule, and it never changes a score. Low coverage means a score rests on fewer tests, not that the model is weak.
        </p>
        <h2>History and rank charts</h2>
        <p>
          We keep every Arena dataset update we have fetched. Model pages chart each model&apos;s text and WebDev rating and rank at those updates, and the home page charts today&apos;s top 8 by text rank. A line starts when a model first appears on the board; we never draw points between updates or before a model existed. The ratings come from the Arena dataset and can differ slightly from the live arena.ai page, which may use a different view or a newer update.
        </p>
        <h2>Cost calculator</h2>
        <p>
          The <Link href="/tools/cost">cost calculator</Link> estimates a monthly bill as: tokens per month ÷ 1,000,000 × (input share × input price + output share × output price). The input:output ratio sets the shares, so 3:1 means 75% input and 25% output. It uses only list prices for the exact model version, from OpenRouter. Reasoning tokens are billed as output, so thinking-heavy settings can cost more than the estimate. Prompt caching, batch discounts and taxes are not included.
        </p>
        <h2>Links to sources</h2>
        <p>
          Where a source has a stable public page, the number links to it: Arena leaderboards for human-vote ratings, Epoch AI benchmark pages (and the run log on model pages) for test results, and the OpenRouter model page for prices. Every link pattern was checked to load before we used it. When no stable page exists, we link to the dataset instead.
        </p>
        <h2>Sharing a view</h2>
        <p>
          The ranking keeps its weight preset (or your custom weights), filters and sort in the page address, and Compare and the cost calculator keep their picked models. Copy the link to share exactly what you see. Filters hide rows and number the rest from 1; they never change a score.
        </p>
        <h2>What we never do</h2>
        <ul>
          <li>Invent, estimate or fill in missing numbers. Missing means &quot;no data yet&quot;.</li>
          <li>Take paid placements. SIscope is free forever.</li>
          {SOURCES.blocked.map((b) => (
            <li key={b.name}>
              Use {b.name} data, directly or relayed through another feed. {b.reason}
            </li>
          ))}
          <li>Scrape websites. Every source is an open dataset or a public API.</li>
          <li>Add Terminal-Bench, Aider Polyglot, LiveBench, or the SWE-bench site leaderboard. Epoch already publishes its own SWE-bench Verified runs under CC BY. The others are a different licence, a page we would have to scrape, or a score we cannot tie to one Arena setting without guessing.</li>
        </ul>

        <h2>Sources and licences</h2>
        <p>
          The header date is the last refresh that finished deploying and checking the public site, in Chicago time. When that check is newer than the last Arena rank move, it says so. A failed refresh does not move it. The dates in the table, and in the footer, are when each source&apos;s own data was current, which can be earlier.
        </p>
      </section>
      <div className="card scroll-x">
        <table className="tbl">
          <thead>
            <tr>
              <th>Source</th>
              <th>Licence</th>
              <th>Used for</th>
              <th>Data as of</th>
            </tr>
          </thead>
          <tbody>
            {SOURCES.sources.map((s) => (
              <tr key={s.id}>
                <td>
                  <a className="link" href={s.home} rel="noopener">{s.name}</a>
                  <div style={{ fontSize: 12.5, color: "var(--faint)" }}>{s.attribution}</div>
                </td>
                <td>{s.license_url ? <a className="link" href={s.license_url} rel="noopener license">{s.license}</a> : s.license}</td>
                <td style={{ color: "var(--muted)" }}>{s.used_for}</td>
                <td className="tnum" style={{ whiteSpace: "nowrap" }}>{fmtDate(s.as_of)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="section prose">
        <h2>Epoch AI tests we use</h2>
        <ul>
          {Object.entries(EPOCH_BENCHMARKS).map(([k, b]) => (
            <li key={k}>
              <b>{b.label}</b>: {b.description}. {b.n} models tested.{b.in_score === false ? " Shown on model pages. Not in the score." : ""}
            </li>
          ))}
        </ul>
        <h2>Changelog</h2>
        <p>Score versions have their own page: <Link href="/methodology/changelog">score changelog</Link>.</p>
        <ul>
          <li>
            <b>Site update</b> (3 Nov 2026): Compare up to four models, leaderboard filters and shareable weight presets, coverage badges, rank-over-time charts, a cost calculator and links from numbers to their sources. Scores did not change.
          </li>
          <li>
            <b>v{SCORE_VERSION}</b> ({fmtDate(SCORE_DATE)}): Arena ratings stay on the setting Arena published. A missing Epoch run can be filled from another effort of the same base model and is labelled with that effort. Epoch host tags, quantization tags, and trailing snapshot dates join the matching Arena release. A missing category is the measured average minus 15 points, never below the reference 25th percentile. The {Math.round(COVERAGE_GATE * 100)}% coverage gate is unchanged.
          </li>
          <li>
            <b>v0.2.0</b> (3 Nov 2026): missing categories counted at the model&apos;s weakest measured category, and Epoch results attached only to an exact setting match.
          </li>
          <li>
            <b>v0.1.0</b> (3 Nov 2026): first public version. Six categories, Arena + Epoch AI inputs, {Math.round(COVERAGE_GATE * 100)}% coverage rule.
          </li>
        </ul>
        <p>
          Raw data is free to use: <a href="/api/v1/models.json">/api/v1/models.json</a>. Please keep the source attributions.
        </p>
      </section>
    </div>
  );
}
