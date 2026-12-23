import type { Metadata } from "next";
import Link from "next/link";
import { Avatar, OpenTag } from "@/components/Avatar";
import { JsonLd } from "@/components/JsonLd";
import { ScoreNote } from "@/components/ScoreNote";
import { SectionHeader } from "@/components/ui";
import { allModels, ensureData, type Enriched } from "@/lib/data";
import { formatContext, formatListPrice, formatScore } from "@/lib/facts";
import { scoreWithRank } from "@/lib/score-copy";
import { weightClass, weightClassLabel } from "@/lib/license";
import { orgName } from "@/lib/orgs";
import { headlineEligible } from "@/lib/score";
import { og } from "@/lib/site";
import { LIVE_TASKS, taskRanking } from "@/lib/tasks";

export const metadata: Metadata = {
  title: "Open models",
  description: "The best open-weight model for each job, with licence and context window. Parameter count is unknown when the sources do not publish one.",
  alternates: { canonical: "/open-models" },
  openGraph: og("/open-models"),
};

function contextLabel(m: Enriched): string {
  if (m.price?.context_length == null) return "Unknown";
  return formatContext(m.price.context_length);
}

export default async function Page() {
  await ensureData();
  const open = allModels().filter((m) => m.open);
  const scored = allModels().filter((m) => m.si != null).length;
  const ranked = [...open].sort((a, b) => (b.si ?? -1) - (a.si ?? -1) || a.name.localeCompare(b.name));
  const jobs = LIVE_TASKS.map((t) => {
    const rows = taskRanking(t).filter((x) => x.m.open);
    const lead = rows.find((x) => headlineEligible(x.m.comp)) ?? rows[0];
    return { task: t, lead, value: lead ? (t.scale === "elo" ? `${Math.round(lead.v)} Elo` : lead.v.toFixed(0)) : null };
  });
  const best = jobs.find((j) => j.task.slug === "open")?.lead?.m ?? ranked.find((m) => m.si != null) ?? null;
  const faqs = [
    {
      q: "What is the best open-weight model?",
      a: best?.si != null ? `${best.name} by ${orgName(best.org)} has the highest Overall Index among models with downloadable weights (${formatScore(best.si)}).` : "No open-weight model has an Overall Index in this snapshot.",
    },
    {
      q: "How many parameters do these models have?",
      a: "Unknown. None of the sources in this snapshot publish a verified parameter count, and a number in a model name is not treated as one.",
    },
    {
      q: "Will an open-weight model fit on my hardware?",
      a: "SIscope does not say. A hardware fit needs a verified parameter count and a stated formula. This snapshot has no verified parameter count, so there is no memory estimate.",
    },
  ];
  return (
    <div className="wrap">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
      <div className="page-head">
        <SectionHeader as="h1" kicker="Open weights" title="Open models you can download" sub="The leading open-weight model for each job. Licence and context come from the snapshot. Parameter count is unknown." href="/best/open" link="Best open" />
      </div>

      <div className="task-grid">
        {jobs.map(({ task, lead, value }) => (
          <article key={task.slug} className="card task">
            <h2 className="h3">{task.label}</h2>
            {lead && value ? (
              <>
                <Link href={`/models/${lead.m.slug}`} className="nm">
                  <Avatar org={lead.m.org} size={22} />
                  <span className="n">{lead.m.name}</span>
                  <OpenTag open />
                </Link>
                <p className="alt">{task.metric} {value}. {weightClassLabel(weightClass(true, lead.m.model_license))}.</p>
                <p className="alt">Context {contextLabel(lead.m)}. Parameters unknown.</p>
              </>
            ) : (
              <p className="nodata">Unknown. No open-weight model has this result.</p>
            )}
          </article>
        ))}
      </div>
      <ScoreNote />

      <section className="section">
        <h2 className="h2">Every open-weight model in the snapshot</h2>
        <p className="sub">Context is the OpenRouter listing when this model has one. A missing listing is unknown, not a short window. Parameters stay unknown.</p>
        <div className="card scroll-x open-table">
          <table className="tbl">
            <thead>
              <tr>
                <th>Model</th>
                <th>Licence</th>
                <th>Parameters</th>
                <th>Context</th>
                <th>Overall Index</th>
                <th>List price</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((m) => {
                const klass = weightClass(true, m.model_license);
                return (
                  <tr key={m.slug}>
                    <td>
                      <Link href={`/models/${m.slug}`} className="nm">
                        <Avatar org={m.org} size={20} decorative />
                        <span className="n">{m.name}</span>
                      </Link>
                      <div className="note" style={{ marginTop: 2 }}>{orgName(m.org)}</div>
                    </td>
                    <td>{weightClassLabel(klass)}{m.model_license && klass !== "unknown" ? ` · ${m.model_license}` : klass === "unknown" ? "" : ""}</td>
                    <td>Unknown</td>
                    <td className="tnum">{contextLabel(m)}</td>
                    <td className="tnum">{m.si == null ? "Unknown" : scoreWithRank(m.si, m.siRank, scored)}</td>
                    <td>{m.price ? formatListPrice(m.price) : "Unknown"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="open-cards">
          {ranked.map((m) => (
            <Link key={m.slug} href={`/models/${m.slug}`} className="card open-card">
              <span className="nm">
                <Avatar org={m.org} size={22} />
                <span className="n">{m.name}</span>
              </span>
              <span className="open-card-meta">
                <b className="tnum">{m.si == null ? "Unknown" : scoreWithRank(m.si, m.siRank, scored)}</b>
                <span>{weightClassLabel(weightClass(true, m.model_license))}</span>
                <span>Context {contextLabel(m)}</span>
                <span>Parameters unknown</span>
              </span>
            </Link>
          ))}
        </div>
        <p className="note">{ranked.length} open-weight models. {ranked.filter((m) => m.si == null).length} have no Overall Index. A missing index is not zero.</p>
      </section>

      <section className="section prose">
        <h2>What this page does not claim</h2>
        <ul>
          {faqs.map((f) => (
            <li key={f.q}><b>{f.q}</b> {f.a}</li>
          ))}
        </ul>
        <p>
          The <Link href="/best/open">open-weight ranking</Link> uses the same score. The download is on the <Link href="/api">API page</Link>.
        </p>
      </section>
    </div>
  );
}
