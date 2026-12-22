import type { Metadata } from "next";
import Link from "next/link";
import { fmtDate } from "@/lib/format";
import { COVERAGE_GATE, SCORE_DATE, SCORE_VERSION } from "@/lib/score";
import { og } from "@/lib/site";

export const metadata: Metadata = {
  title: "Score changelog",
  description: "What changed in each SIscope score version. The current version is still the one on the methodology page.",
  alternates: { canonical: "/methodology/changelog" },
  openGraph: og("/methodology/changelog"),
};

export default function Page() {
  return (
    <div className="wrap">
      <div className="page-head">
        <div className="crumbs"><Link href="/methodology">How we score</Link> / Changelog</div>
        <h1 className="h1" style={{ marginTop: 8 }}>Score changelog</h1>
        <p className="lede">One entry per score version. A site change that does not move a score is listed separately.</p>
      </div>
      <section className="prose">
        <h2>v{SCORE_VERSION}</h2>
        <p>{fmtDate(SCORE_DATE)}. An Arena result stays on the setting Arena published. A missing Epoch run can still be filled from the nearest effort of the same base model, and the model page names that effort. Epoch names that add a host tag, a quantization tag, or a trailing MMDD snapshot date now join the matching Arena release when the dates agree. A different model is never used. A category that nobody in the family measured is the measured average minus 15 points, and never below the reference 25th percentile. A score still needs measured categories covering at least {Math.round(COVERAGE_GATE * 100)}% of the weight.</p>
        <h2>v0.3.2</h2>
        <p>Dec 3, 2026. An Epoch or Arena result stayed on the effort that was tested. When one effort of a base model was missing a test that a sibling effort measured, the score used the sibling and the model page named that effort. A different model was never used. A category that nobody in the family measured was the measured average minus 15 points, and never below the reference 25th percentile. A score still needed measured categories covering at least {Math.round(COVERAGE_GATE * 100)}% of the weight.</p>
        <h2>v0.3.1</h2>
        <p>Nov 26, 2026. A measured Arena or Epoch result older than 90 days is averaged halfway toward the reference 25th percentile. A missing test still counts at that percentile, not as zero, and the category weights are unchanged. The Open Agent Leaderboard is not part of the Agents score.</p>
        <h2>v0.3.0</h2>
        <p>Nov 26, 2026. Percentiles are standing against the Arena agent cohort on every board, not against each board&apos;s own population. A missing category counted at the reference 25th percentile and was labelled provisional. A category average fills a missing test at that same percentile, so fewer sources cannot raise it. Homepage, picker, Best-for, and best-open picks need every category measured or two independent sources. An OpenRouter price matches the Arena date to the dated model id or the listing&apos;s created date. Duplicate Epoch runs keep the latest run and its mean score. A score is shown when measured categories cover at least {Math.round(COVERAGE_GATE * 100)}% of the weight.</p>
        <h2>v0.2.0</h2>
        <p>3 Nov 2026. Missing categories counted at the model&apos;s weakest measured category. Epoch results attached only to an exact setting match. MATH level 5, FrontierMath Tier 4, Chess Puzzles, and MirrorCode are shown on model pages and are not in the score.</p>
        <h2>v0.1.0</h2>
        <p>3 Nov 2026. First public version. Six categories, Arena and Epoch AI inputs, and the {Math.round(COVERAGE_GATE * 100)}% coverage rule.</p>
        <h2>Site updates that did not change the score</h2>
        <p>3 Nov 2026. Compare, leaderboard filters, coverage badges, rank charts, a cost calculator, and links from numbers to their sources.</p>
        <p><Link href="/methodology">Back to the method</Link></p>
      </section>
    </div>
  );
}
