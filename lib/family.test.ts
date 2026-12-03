import assert from "node:assert/strict";
import test from "node:test";
import { borrowMissing, effortIndex, type FamilyRow } from "./family";

test("effort order treats xHigh as above High and not as High", () => {
  assert.ok((effortIndex("xHigh") ?? -1) > (effortIndex("High") ?? -1));
  assert.equal(effortIndex("Max"), effortIndex("max"));
  assert.equal(effortIndex("20251101"), null);
});

test("a missing component is borrowed only from the same base, and the variant's own value wins", () => {
  const rows: FamilyRow[] = [
    { slug: "neon-high", base: "Neon", variant: "High", comp: { "arena.text.coding": 98, "arena.text": 96 } },
    { slug: "neon-xhigh", base: "Neon", variant: "xHigh", comp: { "arena.webdev": 98, "epoch.gpqa_diamond": 92 } },
    { slug: "other-xhigh", base: "Other", variant: "xHigh", comp: { "epoch.swe_bench_verified": 99 } },
  ];
  const borrowed = borrowMissing(rows);
  const high = borrowed.get("neon-high") ?? [];
  assert.deepEqual(
    high.map((b) => b.id).sort(),
    ["arena.webdev", "epoch.gpqa_diamond"],
  );
  assert.ok(high.every((b) => b.from === "xHigh"));
  assert.equal(high.find((b) => b.id === "epoch.swe_bench_verified"), undefined);
  const xhigh = borrowed.get("neon-xhigh") ?? [];
  assert.ok(xhigh.some((b) => b.id === "arena.text.coding" && b.from === "High" && b.value === 98));
  assert.equal(xhigh.find((b) => b.id === "arena.webdev"), undefined);
});

test("the nearest effort lends, not the highest sibling score", () => {
  const rows: FamilyRow[] = [
    { slug: "m", base: "M", variant: "Max", comp: {} },
    { slug: "low", base: "M", variant: "Low", comp: { "arena.webdev": 99 } },
    { slug: "x", base: "M", variant: "xHigh", comp: { "arena.webdev": 40 } },
  ];
  const got = borrowMissing(rows).get("m") ?? [];
  assert.equal(got[0]?.from, "xHigh");
  assert.equal(got[0]?.value, 40);
});
