import assert from "node:assert/strict";
import test from "node:test";
import { buildDecisions } from "./decisions";
import { fmtPrice, fmtPriceExact } from "./format";
import { changeRangeLabel, lastRankChange, materialChanges, priceChangeCopy, visibleChangeCount } from "./home-layout";
import { fixtureArena, fixtureModel, fixturePrice } from "./fixture-model";
import { shownGap } from "./format";
import { LIVE_TASKS, TASKS } from "./tasks";

test("change grids hide a remainder so every row is full", () => {
  assert.equal(visibleChangeCount(9, 4), 8);
  assert.equal(visibleChangeCount(9, 3), 9);
  assert.equal(visibleChangeCount(9, 2), 8);
  assert.equal(visibleChangeCount(9, 1), 9);
  assert.equal(visibleChangeCount(7, 4), 4);
  assert.equal(visibleChangeCount(2, 4), 2);
  assert.equal(visibleChangeCount(0, 3), 0);
});

test("prices keep cents, including trailing zeros", () => {
  assert.equal(fmtPrice(0), "$0");
  assert.equal(fmtPrice(null), "n/a");
  assert.equal(fmtPrice(0.1), "$0.10");
  assert.equal(fmtPrice(0.5), "$0.50");
  assert.equal(fmtPrice(0.54), "$0.54");
  assert.equal(fmtPrice(0.5437), "$0.54");
  assert.equal(fmtPrice(0.025), "$0.03");
  assert.equal(fmtPrice(0.006), "$0.006");
  assert.equal(fmtPrice(1.2505), "$1.25");
  assert.equal(fmtPrice(8), "$8.00");
  assert.equal(fmtPrice(20), "$20.00");
  assert.equal(fmtPriceExact(0.5437), "$0.5437");
  assert.equal(fmtPriceExact(0.025), "$0.025");
  assert.equal(fmtPriceExact(1.2505), "$1.2505");
  assert.equal(fmtPriceExact(0.006), "$0.006");
});

test("a new OpenRouter listing is a blended price, not a made-up percent", () => {
  const fresh = priceChangeCopy("$0.1 in, $0.5 out per 1M tokens on OpenRouter");
  assert.equal(fresh.mode, "new");
  assert.equal(fresh.headline, "$0.10 in / $0.50 out");
  assert.match(fresh.detail, /\$0\.20 \/1M/);
  assert.match(fresh.detail, /new list price/);
  assert.doesNotMatch(`${fresh.headline} ${fresh.detail}`, /%|→/);
  const cut = priceChangeCopy("from $8 to $4 per 1M");
  assert.equal(cut.mode, "changed");
  assert.equal(cut.headline, "$8.00 → $4.00");
  assert.match(cut.detail, /down/);
  assert.match(cut.detail, /-50%/);
  const prose = priceChangeCopy("$0.5437 in, $1.2505 out per 1M tokens on OpenRouter");
  assert.equal(prose.headline, "$0.54 in / $1.25 out");
  assert.match(prose.detail, /\$0\.72 \/1M/);
  assert.doesNotMatch(`${prose.headline} ${prose.detail}`, /\d\.\d{3}/);
});

test("the change range is the dates on the cards, and an unchanged gap is dropped", () => {
  const changes = [
    { kind: "holds_leader", date: "2026-11-11", text: "holds" },
    { kind: "gap", date: "2026-11-11", text: "Open models 47 points behind", sub: "was 47" },
    { kind: "price_new", date: "2026-11-12", text: "price" },
    { kind: "price_new", date: "2026-11-10", text: "older price" },
  ];
  const gap = [
    { closed: 1538.3, open: 1491.7 },
    { closed: 1538.4, open: 1491.6 },
  ];
  assert.equal(shownGap(1538.4, 1491.6), 46);
  const shown = materialChanges(changes, gap);
  assert.equal(shown.some((c) => c.kind === "gap"), false);
  assert.equal(changeRangeLabel(shown, (d) => d.slice(5)), "3 updates from 11-10 to 11-12.");
  assert.equal(lastRankChange(shown), "2026-11-11");
  const moved = materialChanges(changes, [
    { closed: 1500, open: 1450 },
    { closed: 1510, open: 1450 },
  ]);
  assert.equal(moved.some((c) => c.kind === "gap"), true);
});

test("the homepage job grid leaves unmeasured categories for the methodology page", () => {
  assert.equal(TASKS.some((t) => t.slug === "fast" && t.soon), true);
  assert.equal(LIVE_TASKS.some((t) => t.slug === "fast"), false);
  assert.ok(LIVE_TASKS.length >= 1);
});

test("homepage glances stay short and keep SIscope separate from Arena", () => {
  const overall = fixtureModel({
    slug: "overall-high",
    base: "Overall",
    variant: "High",
    si: 96,
    siRank: 1,
    cats: { coding: 70 },
    arena: { text: fixtureArena(27) },
    price: fixturePrice(8),
    comp: { "arena.text": 80, "arena.agent": 60, "arena.webdev": 50, "arena.text.coding": 50, "arena.text.math": 50, "arena.text.hard_prompts": 50, "arena.text.instruction_following": 50 },
  });
  const coding = fixtureModel({
    slug: "coder-max",
    base: "Coder",
    variant: "Max",
    si: 90,
    siRank: 4,
    cats: { coding: 99 },
    arena: { webdev: fixtureArena(3) },
    price: fixturePrice(6),
    comp: { "arena.text": 70, "arena.webdev": 90, "arena.agent": 60, "arena.text.coding": 90, "arena.text.math": 50, "arena.text.hard_prompts": 50, "arena.text.instruction_following": 50 },
  });
  const value = fixtureModel({
    slug: "value-pro",
    base: "Value",
    si: 82,
    siRank: 8,
    cats: { coding: 40 },
    price: fixturePrice(0.54),
    comp: { "arena.text": 60, "arena.webdev": 40, "arena.agent": 40, "arena.text.coding": 40, "arena.text.math": 40, "arena.text.hard_prompts": 40, "arena.text.instruction_following": 40 },
  });
  const pool = [overall, coding, value];
  const d = buildDecisions(pool, pool);
  assert.equal(d.overall.glance, "#1 of 3 · Arena text #27");
  assert.ok(d.overall.glance.length < 48);
  assert.ok(d.open.glance.length < 48);
  assert.equal(d.value.glance, "At or under $1/1M blended");
  assert.ok(d.value.glance.length < 48);
  assert.equal(d.coding?.slug, "coder-max");
  assert.match(d.overall.whyLine, /Leads the overall ranking/);
  assert.match(d.overall.metrics, /Arena #27/);
  assert.match(d.coding?.whyLine ?? "", /coding/i);
  assert.equal(d.overall.kicker, "Frontier Leader");
  assert.match(d.value.kicker, /Daily Driver/);
  assert.equal(d.coding?.kicker, "Top for Coding & Agents");
  assert.notEqual(d.open.whyLine, d.open.reason);
  assert.notEqual(d.value.whyLine, d.value.reason);
  assert.notEqual(d.overall.whyLine, d.overall.reason);
  assert.notEqual(d.coding?.whyLine, d.coding?.reason);
  assert.equal(d.overall.facts.rank, "#1");
  assert.equal(new Set([d.overall.slug, d.open.slug, d.value.slug]).size, 3);
  assert.doesNotMatch(d.value?.reason ?? "", /\$\d+\.\d{3}/);
});

test("the fourth leaders card names a distinct agents pick when coding already matches the frontier leader", () => {
  const overall = fixtureModel({
    slug: "overall-high",
    base: "Overall",
    variant: "High",
    si: 96,
    siRank: 1,
    cats: { coding: 90, agents: 90, reasoning: 90, math: 90, chat: 90, instructions: 90 },
    arena: { text: fixtureArena(1) },
    price: fixturePrice(8),
    comp: { "arena.text": 80, "arena.agent": 60, "arena.webdev": 50, "arena.text.coding": 50, "arena.text.math": 50, "arena.text.hard_prompts": 50, "arena.text.instruction_following": 50 },
  });
  const agents = fixtureModel({
    slug: "agent-max",
    base: "Agent",
    variant: "Max",
    si: 80,
    siRank: 4,
    cats: { coding: 40, agents: 99, reasoning: 70, math: 70, chat: 70, instructions: 70 },
    price: fixturePrice(6),
    comp: { "arena.text": 70, "arena.webdev": 40, "arena.agent": 99, "arena.text.coding": 40, "arena.text.math": 50, "arena.text.hard_prompts": 50, "arena.text.instruction_following": 50 },
  });
  const value = fixtureModel({
    slug: "value-pro",
    base: "Value",
    si: 82,
    siRank: 8,
    cats: { coding: 40, agents: 40 },
    price: fixturePrice(0.54),
    comp: { "arena.text": 60, "arena.webdev": 40, "arena.agent": 40, "arena.text.coding": 40, "arena.text.math": 40, "arena.text.hard_prompts": 40, "arena.text.instruction_following": 40 },
  });
  const open = fixtureModel({
    slug: "open-best",
    base: "Open",
    si: 70,
    siRank: 12,
    open: true,
    cats: { coding: 30, agents: 30 },
    price: fixturePrice(0.4),
    comp: { "arena.text": 50, "arena.webdev": 30, "arena.agent": 30, "arena.text.coding": 30, "arena.text.math": 40, "arena.text.hard_prompts": 40, "arena.text.instruction_following": 40 },
  });
  const d = buildDecisions([overall, agents, value, open], [overall, agents, value, open]);
  assert.equal(d.coding?.slug, "agent-max");
  assert.equal(d.coding?.kind, "agents");
  assert.equal(d.coding?.kicker, "Agents & Tools");
  assert.notEqual(d.coding?.slug, d.overall.slug);
});
