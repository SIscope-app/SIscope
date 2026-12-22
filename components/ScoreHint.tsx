import { scoreScaleSentence } from "@/lib/score-copy";

/** Tap or click the mark. The same sentence is used on every index label. */
export function ScoreHint({ leader }: { leader: string }) {
  return (
    <details className="hint">
      <summary aria-label="What the Overall Index means">
        <span aria-hidden="true">i</span>
      </summary>
      <p>{scoreScaleSentence(leader)}</p>
    </details>
  );
}
