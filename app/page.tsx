import Link from "next/link";
import { budgetPicks } from "@/lib/advice";
import { Avatar } from "@/components/Avatar";
import { Icon } from "@/components/Icons";
import { JsonLd } from "@/components/JsonLd";
import { ScoreHint } from "@/components/ScoreHint";
import { ScoreNote } from "@/components/ScoreNote";
import { Section, SectionHeader } from "@/components/ui";
import { AGENTS, CHANGES, ensureData, siRanked } from "@/lib/data";
import { headlineEligible } from "@/lib/score";
import { buildDecisions, type DecisionCard } from "@/lib/decisions";
import { formatScore } from "@/lib/facts";
import { fmtDate, fmtInOut, shownGap } from "@/lib/format";
import { changeNatureLabel, materialChanges, priceChangeCopy } from "@/lib/home-layout";
import { orgName } from "@/lib/orgs";
import { scoreScaleSentence } from "@/lib/score-copy";
import { LIVE_TASKS, taskRanking } from "@/lib/tasks";
import { SITE, og } from "@/lib/site";

export const metadata = { alternates: { canonical: "/" }, openGraph: og("/") };

function Decision({ card, place }: { card: DecisionCard; place: string | null }) {
  return (
    <article className={`card decide ${card.kind === "overall" ? "decide-lead" : ""}`}>
      <div className="decide-top">
        <h2 className="decide-k">
          <Icon name={card.kind === "open" ? "open" : card.kind === "value" ? "value" : card.kind === "coding" ? "code" : "star"} /> {card.kicker}
        </h2>
        <details className="why">
          <summary>Why</summary>
          <div className="why-pop">
            <p>{card.reason}</p>
            <p>{card.limit}</p>
          </div>
        </details>
      </div>
      <Link href={card.href} className="decide-name">
        <span>{card.name}</span>
      </Link>
      <p className="decide-org">
        <Avatar org={card.org} size={16} />
        <span>{orgName(card.org)}</span>
      </p>
      <p className="decide-score">
        <b>{card.score}</b>
        <small>{card.rankKind}</small>
      </p>
      {place && card.kind !== "coding" ? <p className="decide-place">{place}</p> : null}
      <p className="decide-whyline">{card.whyLine}</p>
      {card.kind === "coding" ? <p className="decide-glance">{card.glance}</p> : null}
    </article>
  );
}

export default async function Home() {
  await ensureData();
  const ranked = siRanked();
  const picks = buildDecisions(ranked);
  const leader = formatScore(ranked[0]?.si);
  const placeOf = (slug: string) => {
    const m = ranked.find((x) => x.slug === slug);
    return m?.siRank ? `#${m.siRank} of ${picks.rankedCount}` : null;
  };
  const answers = [picks.value, picks.open, picks.coding].filter((card): card is DecisionCard => !!card);
  const seen = new Set<string>();
  const preview = ranked.filter((m) => (seen.has(m.base) ? false : (seen.add(m.base), true))).slice(0, 10);
  const gap = CHANGES.gap;
  const g1 = gap[gap.length - 1];
  const lastDate = g1.d;
  const gapNow = shownGap(g1.closed, g1.open);
  const shownChanges = materialChanges(CHANGES.changes, CHANGES.gap).slice(0, 4);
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
        <p className="eyebrow">Use this</p>
        <h1 className="h1 hero-answer">
          <Link href={picks.overall.href}>{picks.overall.name}</Link>
        </h1>
        <div className="hero-score tnum">
          <span>{formatScore(ranked.find((m) => m.slug === picks.overall.slug)?.si)}</span>
          <span className="hero-rank">{placeOf(picks.overall.slug)}</span>
          <ScoreHint leader={leader} />
        </div>
        <p className="lede">{picks.overall.whyLine} {orgName(picks.overall.org)}.</p>
        <div className="decide-actions">
          <Link className="btn primary" href={picks.overall.href}>See why</Link>
          <Link className="btn" href={picks.compareHref}>Compare these three</Link>
          <Link className="btn" href="/pick">Pick for a job</Link>
        </div>
      </section>

      <Section label="Other picks">
        <SectionHeader title="If the job is different" sub="Value, open weights, and coding. Each number is that pick’s own score." href="/compare" link="Compare" />
        <div className="decisions decisions-3">
          {answers.map((card) => (
            <Decision key={card.kind} card={card} place={placeOf(card.slug)} />
          ))}
        </div>
        <div className="budgets">
          <span className="budgets-l">Highest score at or under a cap</span>
          {budgetPicks(ranked).map((b) => (
            <Link key={b.cap} href={b.href} className="budget">
              <b>At or under ${b.cap < 1 ? b.cap.toFixed(2) : b.cap}</b>
              <span>{b.name}</span>
              <span className="tnum">{b.score}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section label="Best for a task">
        <SectionHeader title="Best for a task" sub="The leading model on that job’s own measure." href="/best" link="See all" />
        <div className="task-grid">
          {LIVE_TASKS.map((t) => {
            const eligible = taskRanking(t).filter((x) => headlineEligible(x.m.comp));
            const lead = eligible[0];
            const shown = lead ? (t.scale === "elo" ? Math.round(lead.v).toString() : lead.v.toFixed(0)) : "";
            return (
              <Link key={t.slug} href={`/best/${t.slug}`} className="card task">
                <span className="tl">
                  <Icon name={t.icon} /> {t.label}
                </span>
                {lead ? (
                  <>
                    <span className="nm">
                      <Avatar org={lead.m.org} size={20} />
                      <span className="n">{lead.m.name}</span>
                    </span>
                    <span className="alt">{t.metric} {shown}{t.slug === "cheap" && lead.m.price ? ` · ${fmtInOut(lead.m.price.input_per_m, lead.m.price.output_per_m)}` : ""}</span>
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
        <SectionHeader title="Leaderboard" sub="One setting per model family. Bars start at 50 so gaps near the top stay visible." href="/leaderboard" link="Full table" />
        <ol className="preview">
          {preview.map((m, i) => {
            const width = m.si == null ? 0 : Math.max(2, Math.min(100, ((m.si - 50) / 50) * 100));
            return (
              <li key={m.slug}>
                <Link href={`/models/${m.slug}`} className="preview-row">
                  <span className={`rk ${i === 0 ? "top" : ""}`}>{i + 1}</span>
                  <Avatar org={m.org} />
                  <span className="n">{m.name}</span>
                  <span className="barw preview-bar" aria-hidden="true">
                    <span className={`bar ${m.open ? "open" : ""}`} style={{ width: `${width.toFixed(1)}%` }} />
                  </span>
                  <span className="preview-score tnum">{formatScore(m.si)}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </Section>

      <Section label="What changed">
        <SectionHeader title="What changed" sub="The latest moves in the public data." href="/changes" link="See all" />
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

      <Section label="Methods and data">
        <SectionHeader title="Methods and data" sub={scoreScaleSentence(leader)} href="/methodology" link="Method" />
        <p className="quiet-stats">
          <span>{picks.rankedCount} scored · {picks.trackedCount} tracked · Arena history through {fmtDate(lastDate)}</span>
          <span>Open versus closed on Arena text: {gapNow} pts ({Math.round(g1.closed)} closed, {Math.round(g1.open)} open).</span>
          {AGENTS.arena_agent.publish_date ? <span>Arena agents through {fmtDate(AGENTS.arena_agent.publish_date, { year: false })}.</span> : null}
        </p>
        <div className="link-row">
          <Link className="btn" href="/methodology">How the score is built</Link>
          <Link className="btn" href="/api">Download the data</Link>
          <Link className="btn" href="/open-models">Open models</Link>
          <Link className="btn" href="/state-of-ai">State of AI</Link>
        </div>
        <ScoreNote coverage={`${picks.rankedCount} models have a listed score.`} />
      </Section>
    </>
  );
}
