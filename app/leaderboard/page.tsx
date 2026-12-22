import type { Metadata } from "next";
import { Leaderboard } from "@/components/Leaderboard";
import { JsonLd } from "@/components/JsonLd";
import { allModels, ensureData, slim, siRanked, SOURCES } from "@/lib/data";
import { SectionHeader } from "@/components/ui";
import { formatScore } from "@/lib/facts";
import { SCORE_VERSION } from "@/lib/score";
import { SITE, og } from "@/lib/site";

export const metadata: Metadata = {
  title: "Leaderboard",
  description: "Compare AI models by overall rank, Arena Elo, coding, math, agents, blended price, and context. One row per release by default.",
  alternates: { canonical: "/leaderboard" }, openGraph: og("/leaderboard"),
};

export default async function Page() {
  await ensureData();
  const list = allModels().filter((m) => m.si != null || m.arena.text || m.price);
  const counts = new Map<string, number>();
  for (const m of list) counts.set(m.org, (counts.get(m.org) ?? 0) + 1);
  const orgs = [...counts.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, n }));
  const sorted = [...list].sort((a, b) => (b.si ?? -1) - (a.si ?? -1));
  const top = siRanked().slice(0, 10);
  return (
    <div className="wrap wrap-wide">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "ItemList",
              name: "SIscope model ranking",
              itemListOrder: "https://schema.org/ItemListOrderDescending",
              itemListElement: top.map((m, i) => ({ "@type": "ListItem", position: i + 1, name: m.name, url: `${SITE.url}/models/${m.slug}` })),
            },
            {
              "@type": "Dataset",
              name: "SIscope model leaderboard",
              description: `Public votes, written tests, and list prices behind the Overall Index, version ${SCORE_VERSION}. A missing value is unknown, not zero.`,
              url: `${SITE.url}/leaderboard`,
              version: SCORE_VERSION,
              creator: { "@type": "Organization", name: "SIscope" },
              isBasedOn: SOURCES.sources.map((s) => s.home),
              license: `${SITE.url}/api`,
              distribution: [
                { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${SITE.url}/api/v1/models.json` },
                { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${SITE.url}/data/siscope-latest.csv` },
              ],
            },
          ],
        }}
      />
      <div className="page-head">
        <SectionHeader as="h1" kicker="Leaderboard" title="Independent model rankings" sub={<>Ranked by overall rank, Arena Elo, coding, math, agents, blended price, and context. The Overall Index is a 0–100 composite used for sorting. Current leader: {formatScore(top[0]?.si)}. Index v{SCORE_VERSION}.</>} />
      </div>
      <Leaderboard models={sorted.map(slim)} orgs={orgs} />
    </div>
  );
}
