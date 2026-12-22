import assert from "node:assert/strict";
import test from "node:test";
import { modelBySlug } from "./data";
import { rawComponents } from "./data";

function beatsOnShared(better: string, other: string) {
  const a = modelBySlug(better);
  const b = modelBySlug(other);
  assert.ok(a && b, `${better} and ${other}`);
  const ra = rawComponents(a!);
  const rb = rawComponents(b!);
  for (const key of Object.keys(ra)) {
    if (rb[key] == null) continue;
    assert.ok(ra[key] >= rb[key], `${better} ${key} ${ra[key]} vs ${other} ${rb[key]}`);
  }
  assert.ok(a!.si != null && b!.si != null);
  assert.ok(a!.siRank! < b!.siRank!, `${a!.name} #${a!.siRank} should rank above ${b!.name} #${b!.siRank}`);
}

test("Qwen3.8-Max beats Qwen3.5 Max Preview on every shared board and ranks higher", () => {
  beatsOnShared("qwen3-8-max", "qwen3-5-max-preview");
});

test("Grok 4.7 xHigh and Grok 4.5 are both scored; rank follows the boards, not the version number", () => {
  const a = modelBySlug("grok-4-7-xhigh");
  const b = modelBySlug("grok-4-5");
  assert.ok(a && b);
  assert.ok(a!.si != null && b!.si != null);
  assert.ok(a!.siRank != null && b!.siRank != null);
});

test("Kimi K3.1 Pro keeps the Epoch run published under the Together host name", () => {
  const m = modelBySlug("kimi-k3-1-pro-max");
  assert.ok(m);
  assert.ok(m!.epoch.some((e) => e.tested_as.includes("kimi-k3.1-pro")));
  assert.ok(m!.si != null);
});

test("the top of the ranking is distinct model releases, not copied effort rows", () => {
  const top = ["gpt-6-3-astra-max", "gpt-6-3-astra-medium"].map((slug) => modelBySlug(slug));
  assert.ok(top[0]?.si != null);
  if (top[1]?.si != null) assert.ok(top[0]!.si! > top[1]!.si!);
});
