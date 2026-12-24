import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { LabBoard } from "@/components/LabBoard";
import { SectionHeader } from "@/components/ui";
import { ensureData, siRanked } from "@/lib/data";
import { labViews } from "@/lib/labs";
import { orgName } from "@/lib/orgs";
import { SITE, og } from "@/lib/site";

export const metadata: Metadata = {
  title: "AI companies",
  description: "Every ranked AI company, ordered by overall competitiveness, best model score, human preference, or how many models sit in the overall Top 25.",
  alternates: { canonical: "/companies" },
  openGraph: og("/companies"),
};

export default async function Page() {
  await ensureData();
  const ranked = siRanked();
  const views = labViews(ranked, Number.POSITIVE_INFINITY);
  const leaders = views.overall.slice(0, 10);
  return (
    <div className="wrap wrap-wide">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "SIscope AI companies",
          itemListOrder: "https://schema.org/ItemListOrderDescending",
          itemListElement: leaders.map((lab, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: orgName(lab.org),
            url: `${SITE.url}/leaderboard?org=${encodeURIComponent(lab.org)}`,
          })),
        }}
      />
      <div className="page-head">
        <SectionHeader
          as="h1"
          kicker="Companies"
          title="AI companies leaderboard"
          sub="One row per company. Overall ranks companies by best model score, human preference, and lineup depth. Best Score is the strongest model on the 0–100 scale. Human Preference is Arena Elo from public votes. Lineup is how many distinct models that company has ranked."
        />
      </div>
      <LabBoard views={views} showLimitToggle />
      <p className="note">
        The homepage keeps the same ranking as a Top 10. <Link href="/#companies">Back to the homepage Top 10</Link>
        {" · "}
        <Link href="/leaderboard">Full model leaderboard</Link>
      </p>
    </div>
  );
}
