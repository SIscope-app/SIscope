/** Workload token mixes for blended list price. Default matches the snapshot 3:1 blend. */

export type TokenMixId = "3:1" | "1:1" | "10:1";

export type TokenMix = {
  id: TokenMixId;
  label: string;
  short: string;
  input: number;
  output: number;
};

export const TOKEN_MIXES: TokenMix[] = [
  { id: "3:1", label: "3:1 Standard", short: "3:1", input: 3, output: 1 },
  { id: "1:1", label: "1:1 Balanced", short: "1:1", input: 1, output: 1 },
  { id: "10:1", label: "10:1 Heavy Input (RAG)", short: "10:1 RAG", input: 10, output: 1 },
];

export const DEFAULT_MIX: TokenMixId = "3:1";

export function mixById(id: string | null | undefined): TokenMix {
  return TOKEN_MIXES.find((m) => m.id === id) ?? TOKEN_MIXES[0];
}

/** Blended $/1M for a token mix. Unknown input or output stays unknown. */
export function blendPrice(input: number | null | undefined, output: number | null | undefined, mix: TokenMixId | TokenMix = DEFAULT_MIX): number | null {
  if (input == null || output == null || !Number.isFinite(input) || !Number.isFinite(output)) return null;
  const m = typeof mix === "string" ? mixById(mix) : mix;
  const total = m.input + m.output;
  if (!(total > 0)) return null;
  return (m.input * input + m.output * output) / total;
}

export function mixNote(mix: TokenMixId | TokenMix = DEFAULT_MIX): string {
  const m = typeof mix === "string" ? mixById(mix) : mix;
  return `${m.input} input token${m.input === 1 ? "" : "s"} per ${m.output} output token`;
}
