import assert from "node:assert/strict";
import test from "node:test";
import { borrowMissing, effortIndex, type FamilyRow } from "./family";

test("effort order treats xHigh as above High and not as High", () => {
  assert.ok((effortIndex("xHigh") ?? -1) > (effortIndex("High") ?? -1));
  assert.equal(effortIndex("Max"), effortIndex("max"));
  assert.equal(effortIndex("20251101"), null);
});

test("a missing Epoch result is borrowed only from the same base, and Arena stays on its own setting", () => {
  const rows: FamilyRow[] = [
    { slug: "neon-high", base: "Neon", variant: "High", comp: { "arena.text.coding": 98, "arena.text": 96 } },
    { slug: "neon-xhigh", base: "Neon", variant: "xHigh", comp: { "arena.webdev": 98, "epoch.gpqa_diamond": 92 } },
    { slug: "other-xhigh", base: "Other", variant: "xHigh", comp: { "epoch.swe_bench_verified": 99 } },
  ];
  const borrowed = borrowMissing(rows);
  const high = borrowed.get("neon-high") ?? [];
  assert.deepEqual(
    high.map((b) => b.id).sort(),
    ["epoch.gpqa_diamond"],
  );
  assert.ok(high.every((b) => b.from === "xHigh"));
  assert.equal(high.find((b) => b.id === "epoch.swe_bench_verified"), undefined);
  assert.equal(high.find((b) => b.id === "arena.webdev"), undefined);
  const xhigh = borrowed.get("neon-xhigh") ?? [];
  assert.equal(xhigh.find((b) => b.id === "arena.text.coding"), undefined);
  assert.equal(xhigh.find((b) => b.id === "arena.webdev"), undefined);
});

test("the nearest effort lends Epoch, not the highest sibling score", () => {
  const rows: FamilyRow[] = [
    { slug: "m", base: "M", variant: "Max", comp: {} },
    { slug: "low", base: "M", variant: "Low", comp: { "epoch.gpqa_diamond": 99 } },
    { slug: "x", base: "M", variant: "xHigh", comp: { "epoch.gpqa_diamond": 40 } },
  ];
  const got = borrowMissing(rows).get("m") ?? [];
  assert.equal(got[0]?.from, "xHigh");
  assert.equal(got[0]?.value, 40);
});
