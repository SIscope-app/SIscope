import Link from "next/link";
import { budgetPicks } from "@/lib/advice";
import { Avatar, OpenTag } from "@/components/Avatar";
import { HomePareto } from "@/components/HomePareto";
import { Icon } from "@/components/Icons";
import { JsonLd } from "@/components/JsonLd";
import { ScoreHint } from "@/components/ScoreHint";
import { ScoreNote } from "@/components/ScoreNote";
import { Section, SectionHeader } from "@/components/ui";
import type { ScatterPt } from "@/components/Scatter";
import { AGENTS, CHANGES, ensureData, siRanked } from "@/lib/data";
import { headlineEligible } from "@/lib/score";
import { buildDecisions, type DecisionCard } from "@/lib/decisions";
import { formatScore } from "@/lib/facts";
import { fmtDate, fmtInOut, fmtPrice, shownGap } from "@/lib/format";
import { changeNatureLabel, materialChanges, priceChangeCopy } from "@/lib/home-layout";
import { formatElo, formatTaskValue, onePerFamily } from "@/lib/leaders";
import { orgName } from "@/lib/orgs";
import { scoreScaleSentence } from "@/lib/score-copy";
import { LIVE_TASKS, taskRanking } from "@/lib/tasks";
import { SITE, og } from "@/lib/site";

export const metadata = { alternates: { canonical: "/" }, openGraph: og("/") };

function Decision({ card }: { card: DecisionCard }) {
  return (
    <article className={`card decide ${card.kind === "overall" ? "decide-lead" : ""}`}>
      <div className="decide-top">
        <h2 className="decide-k">
          <Icon name={card.kind === "open" ? "open" : card.kind === "value" ? "value" : card.kind === "coding" ? "code" : "star"} /> {card.kicker}
        </h2>
        <details className="why">
          <summary>Why this pick</summary>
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
          <Avatar org={card.org} size={16} />
          <span>{orgName(card.org)}</span>
          <OpenTag open={card.open} showClosed />
        </p>
        <p className="decide-score">
          <b>{card.score}</b>
          <span className="decide-place">{card.rankKind}</span>
        </p>
      </div>
      <p className="decide-whyline">{card.whyLine}</p>
      <p className="decide-glance">{card.glance}</p>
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
  const openPreview = onePerFamily(ranked.filter((m) => m.open)).slice(0, 3);
  const gap = CHANGES.gap;
  const g1 = gap[gap.length - 1];
  const lastDate = g1.d;
  const gapNow = shownGap(g1.closed, g1.open);
  const shownChanges = materialChanges(CHANGES.changes, CHANGES.gap).slice(0, 4);
  const overall = ranked.find((m) => m.slug === picks.overall.slug);
  const priced = ranked.filter((m) => m.si != null && m.price && m.price.blended_per_m > 0);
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
      <section className="hero wrap" aria-label="Which model to use">
        <p className="eyebrow">Which model should you use?</p>
        <h1 className="h1 hero-answer">
          <Link href={picks.overall.href}>{picks.overall.name}</Link>
        </h1>
        <div className="hero-metrics">
          <div>
            <span className="hero-k hero-k-row">SIscope score <ScoreHint leader={leader} /></span>
            <span className="hero-score tnum">{formatScore(overall?.si)} <small>/ 100</small></span>
            <span className="hero-sub">#{overall?.siRank} of {picks.rankedCount}</span>
          </div>
          <div>
            <span className="hero-k">Arena text</span>
            <span className="hero-score tnum">{overall?.arena.text ? formatElo(overall.arena.text.rating) : "Not ranked"}</span>
            <span className="hero-sub">{overall?.arena.text ? `Rank #${overall.arena.text.rank}` : "No Elo on this board"}</span>
          </div>
          <div>
            <span className="hero-k">Blended price</span>
            <span className="hero-score tnum">{overall?.price ? fmtPrice(overall.price.blended_per_m) : "No list price"}</span>
            <span className="hero-sub">{overall?.price ? `${fmtInOut(overall.price.input_per_m, overall.price.output_per_m)} / 1M` : "Unknown is not free"}</span>
          </div>
        </div>
        <p className="lede">
          {orgName(picks.overall.org)} leads the current snapshot. The SIscope score is a 0–100 composite of public votes and Epoch tests. Arena Elo is a separate human-preference rating.
        </p>
        <div className="decide-actions">
          <Link className="btn primary" href={picks.overall.href}>Read the full profile</Link>
          <Link className="btn" href={picks.compareHref}>Compare the top picks</Link>
          <Link className="btn" href="/leaderboard">Open the leaderboard</Link>
        </div>
      </section>

      <Section label="Top picks">
        <SectionHeader title="Start with the job" sub="Overall quality, price, open weights, and coding. Every score here is on the 0–100 SIscope scale." href="/compare" link="Compare" />
        <div className="decisions">
          {answers.map((card) => (
            <Decision key={card.kind} card={card} />
          ))}
        </div>
        <div className="budgets">
          <span className="budgets-l">Best score under a blended price cap</span>
          {budgetPicks(ranked).map((b) => (
            <Link key={b.cap} href={b.href} className="budget">
              <b>At or under ${b.cap < 1 ? b.cap.toFixed(2) : b.cap} blended</b>
              <span>{b.name}</span>
              <span className="tnum">{b.score}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section label="Intelligence versus price">
        <HomePareto pts={scatter} scored={picks.rankedCount} priced={priced.length} />
      </Section>

      <Section label="Best for a task">
        <SectionHeader title="Best for a task" sub="Each card uses that job’s own measure. Arena writing and vision are Elo ratings, not 0–100 scores." href="/best" link="See all" />
        <div className="task-grid">
          {LIVE_TASKS.map((t) => {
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
        <SectionHeader title="Leaderboard" sub="One row per model release, using the highest-scoring effort. Arena Elo sits beside the 0–100 score so the two scales stay distinct." href="/leaderboard" link="Full table" />
        <ol className="preview">
          {preview.map((m, i) => (
            <li key={m.slug}>
              <Link href={`/models/${m.slug}`} className="preview-row">
                <span className="rk">{i + 1}</span>
                <Avatar org={m.org} />
                <span className="n">{m.name}</span>
                <OpenTag open={m.open} />
                <span className="preview-elo tnum">{m.arena.text ? formatElo(m.arena.text.rating) : "No Elo"}</span>
                <span className="preview-score tnum">{formatScore(m.si)}</span>
              </Link>
            </li>
          ))}
        </ol>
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
        <SectionHeader title="Open models" sub="The strongest downloadable weights on the SIscope score. Parameter counts are not published by our sources." href="/open-models" link="See all" />
        <div className="pick-row">
          {openPreview.map((m) => (
            <Link key={m.slug} href={`/models/${m.slug}`} className="card open-card">
              <span className="nm">
                <Avatar org={m.org} size={22} />
                <span className="n">{m.name}</span>
              </span>
              <span className="preview-score tnum">{formatScore(m.si)} / 100</span>
              <span className="alt">{orgName(m.org)} · {m.arena.text ? formatElo(m.arena.text.rating) : "No Arena Elo"}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section label="Methods and data">
        <SectionHeader title="How to read the numbers" sub={scoreScaleSentence(leader)} href="/methodology" link="Method" />
        <p className="quiet-stats">
          <span>{picks.rankedCount} scored settings · {onePerFamily(ranked).length} model releases · {picks.trackedCount} tracked · Arena history through {fmtDate(lastDate)}</span>
          <span>Open versus closed on Arena text: {gapNow} Elo ({Math.round(g1.closed)} closed, {Math.round(g1.open)} open).</span>
          {AGENTS.arena_agent.publish_date ? <span>Arena agents through {fmtDate(AGENTS.arena_agent.publish_date, { year: false })}.</span> : null}
        </p>
        <div className="link-row">
          <Link className="btn" href="/methodology">How the score is built</Link>
          <Link className="btn" href="/api">Download the data</Link>
          <Link className="btn" href="/benchmarks">How to read a benchmark</Link>
          <Link className="btn" href="/state-of-ai">State of AI</Link>
        </div>
        <ScoreNote coverage={`${picks.rankedCount} models have a listed score.`} />
      </Section>
    </>
  );
}
