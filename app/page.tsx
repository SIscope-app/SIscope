import Link from "next/link";
import { Avatar, OpenTag } from "@/components/Avatar";
import { HomePareto } from "@/components/HomePareto";
import { Icon } from "@/components/Icons";
import { JsonLd } from "@/components/JsonLd";
import { LabBoard } from "@/components/LabBoard";
import { Section, SectionHeader } from "@/components/ui";
import type { ScatterPt } from "@/components/Scatter";
import { AGENTS, CHANGES, PUBLISH, ensureData, siRanked } from "@/lib/data";
import { headlineEligible } from "@/lib/score";
import { buildDecisions, type DecisionCard } from "@/lib/decisions";
import { formatScore } from "@/lib/facts";
import { fmtDate, fmtInOut, fmtPrice, shownGap } from "@/lib/format";
import { changeNatureLabel, materialChanges, priceChangeCopy } from "@/lib/home-layout";
import { labViews } from "@/lib/labs";
import { formatElo, formatTaskValue, modelFactLine, onePerFamily } from "@/lib/leaders";
import { orgName } from "@/lib/orgs";
import { homeMethodSummary } from "@/lib/score-copy";
import { LIVE_TASKS, taskRanking } from "@/lib/tasks";
import { SITE, og } from "@/lib/site";

export const metadata = { alternates: { canonical: "/" }, openGraph: og("/") };

const HOME_TASKS = LIVE_TASKS.filter((t) => t.slug !== "open");

function heroStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "America/Chicago" }).format(d);
}

function decisionIcon(kind: DecisionCard["kind"]) {
  if (kind === "open") return "open";
  if (kind === "value") return "value";
  if (kind === "coding") return "code";
  if (kind === "agents") return "agent";
  return "star";
}

function Decision({ card }: { card: DecisionCard }) {
  return (
    <article className={`card decide ${card.kind === "overall" ? "decide-lead" : ""}`}>
      <div className="decide-top">
        <h2 className="decide-k">
          <Icon name={decisionIcon(card.kind)} /> {card.kicker}
        </h2>
        <details className="why">
          <summary>Why it leads</summary>
          <div className="why-pop">
            <p>{card.reason}</p>
            <p>{card.limit}</p>
          </div>
        </details>
      </div>
      <Link href={card.href} className="decide-name">
        <span>{card.name}</span>
      </Link>
      <div className="decide-mid">
        <p className="decide-org">
          <Avatar org={card.org} size={16} decorative />
          <span>{orgName(card.org)}</span>
          <OpenTag open={card.open} showClosed />
        </p>
        <p className="decide-score">
          <b>{card.rankKind}</b>
        </p>
      </div>
      <p className="decide-whyline">{card.whyLine}</p>
      <dl className="decide-facts">
        <div><dt>Rank</dt><dd className="tnum">{card.facts.rank}</dd></div>
        <div><dt>Arena Elo</dt><dd className="tnum">{card.facts.elo}</dd></div>
        <div><dt>Price / 1M</dt><dd className="tnum">{card.facts.price}</dd></div>
        <div><dt>Context</dt><dd className="tnum">{card.facts.context}</dd></div>
      </dl>
    </article>
  );
}

export default async function Home() {
  await ensureData();
  const ranked = siRanked();
  const picks = buildDecisions(ranked);
  const leader = formatScore(ranked[0]?.si);
  const answers = [picks.overall, picks.value, picks.open, picks.coding].filter((card): card is DecisionCard => !!card);
  const preview = onePerFamily(ranked).slice(0, 12);
  const companies = labViews(ranked);
  const openPreview = onePerFamily(ranked.filter((m) => m.open)).slice(0, 3);
  const gap = CHANGES.gap;
  const g1 = gap[gap.length - 1];
  const lastDate = g1.d;
  const gapNow = shownGap(g1.closed, g1.open);
  const shownChanges = materialChanges(CHANGES.changes, CHANGES.gap).slice(0, 4);
  const priced = ranked.filter((m) => m.si != null && m.price && m.price.blended_per_m > 0);
  const stamp = heroStamp(PUBLISH.last_success_at);
  const method = homeMethodSummary(leader);
  const scatter: ScatterPt[] = onePerFamily(priced)
    .slice(0, 80)
    .map((m) => ({
      slug: m.slug,
      name: m.name,
      base: m.base,
      variant: m.variant,
      org: m.org,
      open: m.open,
      x: m.price!.blended_per_m,
      y: m.si!,
      xin: m.price!.input_per_m,
      xout: m.price!.output_per_m,
    }));
  const ICON: Record<string, { c: string; s: string; k: string }> = {
    holds_leader: { c: "var(--accent)", s: "★", k: "Still #1" },
    new_leader: { c: "var(--accent)", s: "★", k: "New #1" },
    up: { c: "var(--c-good)", s: "↑", k: "Moved up" },
    down: { c: "var(--c-down)", s: "↓", k: "Moved down" },
    gap: { c: "var(--c-open)", s: "↔", k: "Open vs closed" },
    new_entry: { c: "var(--accent)", s: "+", k: "New on a board" },
    price_new: { c: "var(--c-good)", s: "$", k: "New price" },
    price_cut: { c: "var(--c-good)", s: "↓", k: "Price change" },
  };

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "SIscope", url: SITE.url, description: SITE.description }} />
      <section className="hero wrap" aria-label="Independent AI model rankings">
        <p className="eyebrow">Updated daily from open data{stamp ? ` · ${stamp}` : ""} · {picks.trackedCount} models</p>
        <h1 className="h1 hero-answer">Independent AI Model Rankings</h1>
        <p className="lede">Benchmarks, human preference, and live API pricing from Arena, Epoch AI, and OpenRouter.</p>
        <div className="decide-actions">
          <Link className="btn primary" href="/leaderboard">Full Leaderboard</Link>
          <Link className="btn" href="/compare">Compare Models</Link>
          <Link className="hero-quiet" href="#companies">Top 10 Companies</Link>
        </div>
      </section>

      <Section label="Leaders">
        <SectionHeader title="Leaders" sub="The frontier leader, a daily driver, the top open-weight model, and the coding or agents pick. Each card names the model and the public numbers." href="/compare" link="Compare" />
        <div className="decisions">
          {answers.map((card) => (
            <Decision key={card.kind} card={card} />
          ))}
        </div>
      </Section>

      <Section label="Capability versus price">
        <HomePareto pts={scatter} scored={picks.rankedCount} priced={priced.length} />
      </Section>

      <Section label="Best for a task">
        <SectionHeader title="Best for a task" sub="Each card uses that job’s own measure. Arena writing and vision are Elo ratings, not 0–100 indexes." href="/best" link="See all" />
        <div className="task-grid">
          {HOME_TASKS.map((t) => {
            const eligible = taskRanking(t).filter((x) => headlineEligible(x.m.comp));
            const lead = eligible[0];
            return (
              <Link key={t.slug} href={`/best/${t.slug}`} className={`card task ${t.scale === "elo" ? "task-elo" : ""}`}>
                <span className="tl">
                  <Icon name={t.icon} /> {t.label}
                </span>
                {lead ? (
                  <>
                    <span className="nm">
                      <Avatar org={lead.m.org} size={20} />
                      <span className="n">{lead.m.name}</span>
                    </span>
                    <span className="alt">
                      <b className="tnum">{formatTaskValue(t.scale, lead.v)}</b>
                      {" · "}
                      {t.metric}
                      {t.slug === "cheap" && lead.m.price ? ` · ${fmtInOut(lead.m.price.input_per_m, lead.m.price.output_per_m)}` : ""}
                    </span>
                  </>
                ) : (
                  <span className="nodata">No result yet</span>
                )}
              </Link>
            );
          })}
        </div>
      </Section>

      <Section label="Leaderboard preview">
        <SectionHeader title="Leaderboard" sub="One row per model release. Score is 0–100. Arena Elo is human preference. Price is the blended list price per 1M tokens." href="/leaderboard" link="Full table" />
        <div className="preview-head" aria-hidden="true">
          <span>#</span>
          <span />
          <span>Model</span>
          <span>Score (0–100)</span>
          <span>Arena Elo</span>
          <span>Price / 1M</span>
        </div>
        <ol className="preview">
          {preview.map((m, i) => (
            <li key={m.slug}>
              <Link href={`/models/${m.slug}`} className="preview-row">
                <span className="rk">{i + 1}</span>
                <Avatar org={m.org} decorative />
                <span className="n">{m.name} <OpenTag open={m.open} /></span>
                <span className="preview-index tnum" title="Score (0–100)">{formatScore(m.si)}</span>
                <span className="preview-elo tnum">{m.arena.text ? formatElo(m.arena.text.rating) : "No Elo"}</span>
                <span className="preview-score tnum">{m.price ? fmtPrice(m.price.blended_per_m) : "No price"}</span>
              </Link>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="companies" label="Top 10 AI companies">
        <SectionHeader title="Top 10 AI companies" sub="Each row is one company. Overall ranks companies by best model score, human preference, and lineup depth. Best Score is the strongest model on the 0–100 scale. Human Preference is Arena Elo. Lineup is how many models that company has ranked." href="/companies" link="View all companies →" />
        <LabBoard views={companies} />
      </Section>

      <Section label="What changed">
        <SectionHeader title="What changed" sub="The latest moves in Arena votes and OpenRouter prices." href="/changes" link="See all" />
        <div className="chg-grid">
          {shownChanges.map((c, i) => {
            const ic = ICON[c.kind] ?? { c: "var(--muted)", s: "•", k: "Update" };
            const price = c.kind === "price_new" || c.kind === "price_cut" ? priceChangeCopy(c.sub) : null;
            const source = c.source === "openrouter" ? "OpenRouter" : c.board === "webdev" ? "Arena WebDev" : "Arena text";
            const body = (
              <>
                <span className="ic" style={{ color: ic.c, background: `color-mix(in srgb, ${ic.c} 14%, transparent)` }} aria-hidden="true">{ic.s}</span>
                <span className="chg-body">
                  <span className="k">{ic.k}</span>
                  <span className="t">{price ? (c.model ?? c.text) : c.text}</span>
                  <span className="s">{price ? price.headline : c.sub}</span>
                  <span className="s chg-meta">{fmtDate(c.date, { year: false })} · {source}{changeNatureLabel(c.kind) ? ` · ${changeNatureLabel(c.kind)}` : ""}</span>
                </span>
              </>
            );
            return c.slug ? (
              <Link key={i} href={`/models/${c.slug}`} className="card chg">{body}</Link>
            ) : (
              <div key={i} className="card chg">{body}</div>
            );
          })}
        </div>
      </Section>

      <Section label="Open models">
        <SectionHeader title="Open models" sub="The strongest downloadable weights on the overall ranking. Parameter counts are not published by our sources." href="/open-models" link="See all" />
        <div className="pick-row">
          {openPreview.map((m) => (
            <Link key={m.slug} href={`/models/${m.slug}`} className="card open-card">
              <span className="nm">
                <Avatar org={m.org} size={22} />
                <span className="n">{m.name}</span>
              </span>
              <span className="preview-score tnum">{m.siRank ? `#${m.siRank} overall` : "Unranked"}</span>
              <span className="alt">{modelFactLine(m, { rank: false }) || `${orgName(m.org)} · ${m.arena.text ? formatElo(m.arena.text.rating) : "No Arena Elo"}`}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section label="Methods and data">
        <SectionHeader title="How to read the numbers" href="/methodology" link="Full methodology" />
        <div className="method-summary">
          {method.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <p className="quiet-stats">
          <span>{picks.rankedCount} ranked settings · {onePerFamily(ranked).length} model releases · {picks.trackedCount} tracked · Arena history through {fmtDate(lastDate)}</span>
          <span>Open versus closed on Arena text: {gapNow} Elo ({Math.round(g1.closed)} closed, {Math.round(g1.open)} open).</span>
          {AGENTS.arena_agent.publish_date ? <span>Arena agents through {fmtDate(AGENTS.arena_agent.publish_date, { year: false })}.</span> : null}
        </p>
        <div className="link-row">
          <Link className="btn" href="/api">Download the data</Link>
          <Link className="btn" href="/benchmarks">How to read a benchmark</Link>
          <Link className="btn" href="/state-of-ai">State of AI</Link>
        </div>
      </Section>
    </>
  );
}
