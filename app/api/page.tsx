import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeader } from "@/components/ui";
import { ensureData, SOURCES } from "@/lib/data";
import { SCORE_VERSION } from "@/lib/score";
import { og } from "@/lib/site";

export const metadata: Metadata = {
  title: "API",
  description: "Download the SIscope leaderboard as JSON or CSV. Licences, attribution, score version, and the method.",
  alternates: { canonical: "/api" },
  openGraph: og("/api"),
};

export default async function Page() {
  await ensureData();
  return (
    <div className="wrap">
      <div className="page-head">
        <SectionHeader as="h1" kicker="Data" title="Download the snapshot" sub="Static files. No key. They are rebuilt with the site. A null, or a blank CSV cell, is unknown. It is not zero." href="/methodology" link="Method" />
      </div>
      <section className="prose">
        <h2>Files</h2>
        <ul>
          <li><a href="/api/v1/models.json">/api/v1/models.json</a> — every tracked model.</li>
          <li><code>/api/v1/models/&lt;slug&gt;.json</code> — one model. The slug is the path on its model page.</li>
          <li><a href="/data/siscope-latest.csv">/data/siscope-latest.csv</a> — the same rows as a spreadsheet. Blank cells are unknown.</li>
          <li><a href="/api/v0/models.json">/api/v0/models.json</a> — the previous file, still updated, so older downloads keep working.</li>
        </ul>
        <pre className="card" style={{ padding: 16, overflow: "auto" }}>{`curl -s https://siscope.app/api/v1/models.json | head -c 400`}</pre>
        <h2>Score and method</h2>
        <p>
          Index version <Link href="/methodology">v{SCORE_VERSION}</Link>. The Overall Index is a percentile composite of public votes and written tests, stored as <code>siscope.score</code> so existing downloads keep working. The <Link href="/methodology">method page</Link> is the definition. Arena rank is a different number and is stored separately.
        </p>
        <h2>Licence and attribution</h2>
        <p>Credit SIscope and the upstream sources. Republish only with those attributions. Do not present the numbers as your own measurement.</p>
        <ul>
          {SOURCES.sources.map((s) => (
            <li key={s.id}>
              <a href={s.home} rel="noopener">{s.name}</a>
              {s.license_url ? <> · <a href={s.license_url} rel="noopener license">{s.license}</a></> : <> · {s.license}</>}
              . {s.attribution}
            </li>
          ))}
        </ul>
        <p>
          Arena and Epoch AI rows are CC BY 4.0. The Open Agent Leaderboard file is CDLA-Permissive-2.0 and is not copied into the model download. OpenRouter fields are the list price and the context length, cited under the OpenRouter API terms. Artificial Analysis data is not included.
        </p>
        <p>
          <code>parameters</code> is null on every model. No source here publishes a verified parameter count. Do not fill it from the model name.
        </p>
        <h2>Caching</h2>
        <p>Fetch the files at most a few times a day. Cache them for at least an hour. The files change when the daily refresh succeeds, not on a timer you can poll.</p>
      </section>
    </div>
  );
}
