import Link from "next/link";
import { CompanyBoard } from "@/components/CompanyBoard";
import { FrontierChart } from "@/components/FrontierChart";
import { HomeBoard, type BoardRow, type BoardTab } from "@/components/HomeBoard";
import { HomePareto } from "@/components/HomePareto";
import { JsonLd } from "@/components/JsonLd";
import type { ScatterPt } from "@/components/Scatter";
import { Section } from "@/components/ui";
import { buildChangelog } from "@/lib/changelog";
import { CHANGES, PUBLISH, ensureData, siRanked } from "@/lib/data";
import { formatScore } from "@/lib/facts";
import { fmtDate, fmtPrice } from "@/lib/format";
import { frontierByLab } from "@/lib/frontier";
import { labViews } from "@/lib/labs";
import { formatElo, onePerFamily } from "@/lib/leaders";
import { orgName } from "@/lib/orgs";
import { homeMethodSummary } from "@/lib/score-copy";
import { SITE, og } from "@/lib/site";
import { CHEAP_MAX, VALUE_MIN_SI } from "@/lib/task-meta";

export const metadata = { alternates: { canonical: "/" }, openGraph: og("/") };

function heroStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Chicago" }).format(d);
}

function familyRows(models: ReturnType<typeof siRanked>) {
  return onePerFamily(models);
}

function scoreRows(
  models: ReturnType<typeof siRanked>,
  scoreOf: (m: (typeof models)[number]) => number | null,
  labelOf: (m: (typeof models)[number], score: number) => string,
  n = 12,
): BoardRow[] {
  return familyRows(models)
    .map((m) => {
      const score = scoreOf(m);
      return score == null ? null : { m, score };
    })
    .filter((row): row is { m: (typeof models)[number]; score: number } => !!row)
    .sort((a, b) => b.score - a.score || a.m.slug.localeCompare(b.m.slug))
    .slice(0, n)
    .map(({ m, score }) => ({
      slug: m.slug,
      name: m.name,
      org: m.org,
      meta: `${orgName(m.org)}${m.variant ? ` | ${m.variant}` : ""}`,
      score,
      scoreLabel: labelOf(m, score),
      href: `/models/${m.slug}`,
    }));
}

export default async function Home() {
  await ensureData();
  const ranked = siRanked();
  const families = familyRows(ranked);
  const companies = labViews(ranked);
  const stamp = heroStamp(PUBLISH.last_success_at);
  const leader = formatScore(ranked[0]?.si);
  const method = homeMethodSummary(leader);
  const lastDate = CHANGES.gap[CHANGES.gap.length - 1]?.d ?? "";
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

  const overall = scoreRows(ranked, (m) => m.si, (_m, s) => s.toFixed(0));
  const coding = scoreRows(ranked, (m) => m.cats.coding ?? null, (_m, s) => s.toFixed(0));
  const agents = scoreRows(ranked, (m) => m.cats.agents ?? null, (_m, s) => s.toFixed(0));
  const preference = scoreRows(
    ranked.filter((m) => m.arena.text?.rating != null),
    (m) => m.arena.text?.rating ?? null,
    (_m, s) => formatElo(s),
  );
  const valuePool = ranked.filter((m) => m.price && m.price.blended_per_m <= CHEAP_MAX && (m.si ?? 0) >= VALUE_MIN_SI);
  const value = scoreRows(valuePool.length ? valuePool : ranked.filter((m) => m.price), (m) => m.si, (m, s) => `${s.toFixed(0)} · ${fmtPrice(m.price!.blended_per_m)}`);
  const open = scoreRows(
    ranked.filter((m) => m.open),
    (m) => m.si,
    (_m, s) => s.toFixed(0),
  );

  const tabs: BoardTab[] = [
    { id: "overall", label: "Overall", rows: overall, max: 100, axis: ["0", "50", "100"] },
    { id: "coding", label: "Coding", rows: coding, max: 100, axis: ["0", "50", "100"] },
    { id: "agents", label: "Agents", rows: agents, max: 100, axis: ["0", "50", "100"] },
    {
      id: "preference",
      label: "Human preference",
      rows: preference,
      max: Math.max(1, ...preference.map((r) => r.score)),
      axis: ["", "Arena Elo", ""],
    },
    { id: "value", label: "Value", rows: value, max: 100, axis: ["0", "50", "100"] },
    { id: "open", label: "Open models", rows: open, max: 100, axis: ["0", "50", "100"] },
  ];

  const topOrgs = companies.overall.slice(0, 4).map((lab) => lab.org);
  const series = frontierByLab(ranked, topOrgs);
  const changelog = buildChangelog(CHANGES.changes);

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "SIscope", url: SITE.url, description: SITE.description }} />
      <section className="hero wrap" aria-label="Independent AI model rankings">
        <p className="hero-kicker">{stamp ? `Updated ${stamp}` : "Updated daily"} · {families.length} model releases</p>
        <h1 className="hero-word">SIscope</h1>
        <p className="lede">Independent AI Model Rankings. Which model leads on public tests, human votes, and list price, from Arena, Epoch AI, and OpenRouter.</p>
        <div className="hero-actions">
          <Link className="btn" href="/leaderboard">Leaderboard</Link>
          <Link className="btn" href="/compare">Compare</Link>
          <Link className="btn" href="/best">Best for</Link>
          <Link className="btn" href="/api">API</Link>
        </div>
      </section>

      <Section label="Leaderboard">
        <div className="section-head">
          <div>
            <h2 className="h2">Leaderboard</h2>
            <p className="sub">One row per model release. Overall, coding, agents, value, and open models use the 0–100 score. Human preference uses Arena Elo.</p>
          </div>
          <Link className="more" href="/leaderboard">Full table</Link>
        </div>
        <HomeBoard tabs={tabs} />
      </Section>

      <Section id="companies" label="Top AI companies">
        <div className="section-head">
          <div>
            <h2 className="h2">Top AI companies</h2>
            <p className="sub">Overall ranks companies by best model score, human preference, and lineup depth. The score is computed from this snapshot.</p>
          </div>
          <Link className="more" href="/companies">View all companies</Link>
        </div>
        <CompanyBoard labs={companies.overall} />
      </Section>

      <Section label="Frontier over time">
        <div className="section-head">
          <div>
            <h2 className="h2">Frontier over time</h2>
            <p className="sub">Each leading company’s best current score, stepped forward on the dates those models were released.</p>
          </div>
        </div>
        <FrontierChart series={series} />
      </Section>

      <Section label="Price vs performance">
        <div className="section-head">
          <div>
            <h2 className="h2">Price vs performance</h2>
            <p className="sub">Score against blended list price. The dashed line is the Pareto frontier: the highest score at each price. Price uses a log scale.</p>
          </div>
        </div>
        <HomePareto pts={scatter} scored={ranked.length} priced={priced.length} />
      </Section>

      <Section label="How we score">
        <div className="section-head">
          <div>
            <h2 className="h2">How we score</h2>
          </div>
          <Link className="more" href="/methodology">Full methodology</Link>
        </div>
        <div className="method-summary">
          {method.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <p className="quiet-stats">
          <span>{ranked.length} ranked settings · {families.length} model releases · Arena history through {fmtDate(lastDate)}</span>
        </p>
      </Section>

      <Section label="Changelog">
        <div className="section-head">
          <div>
            <h2 className="h2">Changelog</h2>
            <p className="sub">What moved in the public data after each refresh. Generated from the snapshot, not edited by hand.</p>
          </div>
          <Link className="more" href="/changes">See all</Link>
        </div>
        <div className="changelog">
          {changelog.map((entry) => (
            <article key={entry.date}>
              <time dateTime={entry.date}>{entry.label}</time>
              {entry.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </article>
          ))}
        </div>
      </Section>
    </>
  );
}
