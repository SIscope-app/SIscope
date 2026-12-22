import { og } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, OpenTag } from "@/components/Avatar";
import { Icon } from "@/components/Icons";
import { JsonLd } from "@/components/JsonLd";
import { BarRows } from "@/components/rows";
import { fmtDate } from "@/lib/format";
import { formatListPrice, formatScore } from "@/lib/facts";
import { orgName } from "@/lib/orgs";
import { headlineEligible } from "@/lib/score";
import { TASKS, taskBySlug, taskRanking, CHEAP_MAX } from "@/lib/tasks";
import { AGENTS, ensureData, siRanked, textPublishDate } from "@/lib/data";
import { ScoreNote } from "@/components/ScoreNote";
import { bandLeaders, paretoFrontier } from "@/lib/value";
import { categorySources } from "@/lib/trust";

export const instant = false;

function ValueBands() {
  const rows = siRanked()
    .filter((m) => m.price && m.price.blended_per_m > 0 && m.si != null)
    .map((m) => ({ slug: m.slug, name: m.name, si: m.si!, price: m.price!.blended_per_m }));
  const frontier = paretoFrontier(rows);
  const bands = bandLeaders(rows);
  return (
    <section className="section">
      <h2 className="h2">Best score in each price band</h2>
      <p className="sub">Blended list price, three input tokens per output token. A model is on the frontier when no other model is both cheaper and higher on the Overall Index. The band leader is the highest Overall Index at or under that cap.</p>
      <ul>
        {bands.map((b) => (
          <li key={b.cap}>
            <Link href={`/models/${b.model.slug}`}>At or under ${b.cap < 1 ? b.cap.toFixed(2) : b.cap}/1M: {b.model.name}</Link>
            {` · Overall Index ${formatScore(b.model.si)} · $${b.model.price.toFixed(2)} blended`}
          </li>
        ))}
      </ul>
      <p className="note">{frontier.length} models sit on the frontier in this snapshot. A missing price is left off. It is not treated as free.</p>
    </section>
  );
}

export function generateStaticParams() {
  return TASKS.map((t) => ({ task: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/best/[task]">): Promise<Metadata> {
  await ensureData();
  const { task } = await params;
  const t = taskBySlug(task);
  if (!t) return {};
  const w = taskRanking(t)[0]?.m;
  return {
    title: t.question.replace(/\?$/, "") + ` (${fmtDate(textPublishDate(), { year: false })})`,
    description: t.soon ? `${t.question} SIscope is building its own speed tests.` : `${t.question} Right now it's ${w?.name}. See the top 10, the best open option and why, from human votes and independent tests.`,
    alternates: { canonical: `/best/${t.slug}` }, openGraph: og(`/best/${t.slug}`),
  };
}

export default async function Page({ params }: PageProps<"/best/[task]">) {
  await ensureData();
  const { task } = await params;
  const t = taskBySlug(task);
  if (!t) notFound();
  const r = taskRanking(t);
  const eligible = r.filter((x) => headlineEligible(x.m.comp));
  const ordered = [...eligible, ...r.filter((x) => !headlineEligible(x.m.comp))];
  const top = ordered.slice(0, 10);
  const w = eligible[0]?.m;
  const bestOpen = eligible.find((x) => x.m.open && x.m !== w)?.m;
  const bestCheap = r.find((x) => x.m.price && x.m.price.blended_per_m <= CHEAP_MAX && x.m !== w)?.m;
  const disp = (v: number) => (t.scale === "elo" ? `${Math.round(v)} Elo` : v.toFixed(0));
  const vals = top.map((x) => x.v);
  const floor = t.scale === "elo" ? Math.floor((Math.min(...vals) - 30) / 10) * 10 : 50;
  const answer = w ? `${w.name} by ${orgName(w.org)} is the best ${t.label.toLowerCase()} pick right now${bestOpen ? `, and ${bestOpen.name} is the best open option` : ""}.` : "";
  const others = TASKS.filter((x) => x.slug !== t.slug);

  return (
    <div className="wrap">
      {!t.soon && w && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              { "@type": "Question", name: t.question, acceptedAnswer: { "@type": "Answer", text: `${answer} Based on ${t.sourceNote}` } },
              ...(bestOpen ? [{ "@type": "Question", name: `What is the best open model for ${t.label.toLowerCase()}?`, acceptedAnswer: { "@type": "Answer", text: `${bestOpen.name} by ${orgName(bestOpen.org)}.` } }] : []),
            ],
          }}
        />
      )}
      <div className="page-head">
        <div className="crumbs">
          <Link href="/best">Best for…</Link> / {t.label}
        </div>
        <div className="eyebrow" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Icon name={t.icon} /> {t.label}
        </div>
        <h1 className="h1" style={{ marginTop: 8 }}>{t.question}</h1>
        <p className="lede">{t.soon ? t.intro : answer}</p>
      </div>

      {t.soon ? (
        <div className="card" style={{ padding: 28, borderStyle: "dashed", maxWidth: 720 }}>
          <span className="soon">Not measured yet</span>
          <h2 className="h2" style={{ marginTop: 12 }}>Speed is not listed yet</h2>
          <p className="sub" style={{ fontSize: 16 }}>
            We will time the first token and the stream from one fixed place. Until those runs exist, this page stays empty rather than borrow a number.
          </p>
          <p className="sub" style={{ fontSize: 16 }}>
            Meanwhile, the <Link className="link" href="/best/cheap">best cheap models</Link> are ranked on score and list price. That is not a speed ranking.
          </p>
        </div>
      ) : (
        <>
          <div className="grid3">
            {[
              { k: "Leads this job", m: w },
              { k: "Leading open weights", m: bestOpen },
              { k: t.slug === "cheap" ? "Next in line" : "Highest score under $1", m: t.slug === "cheap" ? top[1]?.m : bestCheap },
            ].map(({ k, m }) => (
              <div key={k} className="card" style={{ padding: 18, display: "grid", gap: 8 }}>
                <div className="eyebrow">{k}</div>
                {m ? (
                  <>
                    <Link href={`/models/${m.slug}`} className="nm" style={{ fontSize: 18, fontWeight: 680 }}>
                      <Avatar org={m.org} size={28} />
                      <span className="n">{m.name}</span>
                      <OpenTag open={m.open} />
                    </Link>
                    <div style={{ color: "var(--muted)", fontSize: 14 }}>
                      {t.metric}: <b style={{ color: "var(--text)" }}>{t.metric === "Overall Index" ? formatScore(m.si) : disp(t.get(m)!)}</b>
                      {` · ${formatListPrice(m.price)}`}
                    </div>
                    <div style={{ color: "var(--faint)", fontSize: 12.5 }}>
                      {t.slug === "agents"
                        ? `Arena Agent board, ${fmtDate(AGENTS.arena_agent.publish_date, { year: false })}. Not the Open Agent Leaderboard (${fmtDate(AGENTS.exgentic.dataset_last_modified, { year: false })}).`
                        : t.slug === "coding" && categorySources(m.comp, "coding").n === 1
                          ? `Single source. ${m.arena.webdev ? `Arena WebDev through ${fmtDate(m.arena.webdev.date, { year: false })}.` : ""}`
                          : m.arena.text
                            ? `Arena text through ${fmtDate(m.arena.text.date, { year: false })}.`
                            : null}
                    </div>
                  </>
                ) : (
                  <span className="nodata">No result yet</span>
                )}
              </div>
            ))}
          </div>
          <section className="section">
            <h2 className="h2">Ten leading models for {t.label.toLowerCase()}</h2>
            <p className="sub" style={{ marginBottom: 14 }}>
              {t.metric}
              {t.scale === "pct" ? ", 0 to 100 (percentile)" : ", a chess-style rating from blind human votes"}.
            </p>
            <div className="card lb">
              <BarRows items={top.map(({ m, v }) => ({ slug: m.slug, name: m.name, base: m.base, variant: m.variant, org: m.org, open: m.open, value: v, display: disp(v) }))} floor={floor} />
            </div>
            <p className="note">Based on {t.sourceNote} {floor === 0 ? "The bar axis starts at 0." : `The bar axis starts at ${floor}, not 0.`} {r.length} models have data for this task.</p>
            {t.metric === "Overall Index" ? <ScoreNote /> : null}
            {t.slug === "cheap" && (
              <ValueBands />
            )}
            {t.slug === "open" && (
              <p className="note">
                <Link className="link" href="/open-models">Licence, context window, and what is unknown</Link> for every open-weight model.
              </p>
            )}
          </section>
        </>
      )}

      <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>Other jobs</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {others.map((o) => (
            <Link key={o.slug} href={`/best/${o.slug}`} className="pill">
              <Icon name={o.icon} width={16} height={16} /> {o.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
