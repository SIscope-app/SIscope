import assert from "node:assert/strict";
import test from "node:test";
import { fixtureArena, fixturePrice } from "./fixture-model";
import {
  bestScoreLabel,
  buildLabStandings,
  companyScoreOf,
  labViews,
  lineupLabel,
  preferenceLabel,
  rankedReleases,
  sortLabs,
  topLabs,
  weightLabel,
  type LabModel,
  type LabSort,
} from "./labs";

function row(partial: Partial<LabModel> & Pick<LabModel, "slug" | "base" | "org">): LabModel {
  return {
    name: partial.name ?? partial.base,
    open: false,
    si: 80,
    ...partial,
  };
}

function assertFiniteStanding(lab: ReturnType<typeof buildLabStandings>[number]) {
  for (const value of [lab.peak, lab.top3Avg, lab.top3Count, lab.top25Count, lab.top100Count, lab.rankedReleases, lab.companyScore, lab.flagship.si]) {
    assert.equal(Number.isFinite(value), true, `${lab.org} has a non-finite metric`);
  }
  assert.equal(lab.companyScore >= 0 && lab.companyScore <= 100, true);
  assert.equal(lab.companyScore, Math.round(lab.companyScore * 10) / 10);
  if (lab.bestElo != null) assert.equal(Number.isFinite(lab.bestElo), true);
  if (lab.flagship.elo != null) assert.equal(Number.isFinite(lab.flagship.elo), true);
  if (lab.flagship.price != null) assert.equal(Number.isFinite(lab.flagship.price), true);
  assert.equal(lab.flagship.slug.length > 0, true);
  assert.equal(lab.flagship.name.length > 0, true);
}

test("effort variants of one release count once toward a lab's depth", () => {
  const models = [
    row({ slug: "nova-max", base: "Nova", org: "acme", name: "Nova (Max)", si: 91 }),
    row({ slug: "nova-high", base: "Nova", org: "acme", name: "Nova (High)", si: 88 }),
    row({ slug: "nova-low", base: "Nova", org: "acme", name: "Nova (Low)", si: 70 }),
    row({ slug: "pulse", base: "Pulse", org: "acme", name: "Pulse", si: 84 }),
  ];
  const releases = rankedReleases(models);
  assert.deepEqual(
    releases.map((m) => m.slug),
    ["nova-max", "pulse"],
  );
  const [lab] = buildLabStandings(models);
  assert.equal(lab.rankedReleases, 2);
  assert.equal(lab.flagship.slug, "nova-max");
  assert.equal(lab.peak, 91);
  assert.equal(lab.top3Count, 2);
  assert.equal(lab.top3Avg, (91 + 84) / 2);
  assert.equal(lab.top100Count, 2);
});

test("a lab with fewer than three releases still gets a finite top-3 average", () => {
  const models = [row({ slug: "solo", base: "Solo", org: "solo-lab", si: 77 })];
  const [lab] = buildLabStandings(models);
  assert.equal(lab.top3Count, 1);
  assert.equal(lab.top3Avg, 77);
  assert.equal(lab.top100Count, 1);
  assertFiniteStanding(lab);
});

test("open, closed, and mixed weight classes follow the ranked releases", () => {
  const models = [
    row({ slug: "a1", base: "A1", org: "open-lab", open: true, si: 80 }),
    row({ slug: "a2", base: "A2", org: "open-lab", open: true, si: 70 }),
    row({ slug: "b1", base: "B1", org: "closed-lab", open: false, si: 81 }),
    row({ slug: "c1", base: "C1", org: "mixed-lab", open: true, si: 82 }),
    row({ slug: "c2", base: "C2", org: "mixed-lab", open: false, si: 79 }),
  ];
  const byOrg = Object.fromEntries(buildLabStandings(models).map((lab) => [lab.org, lab.weights]));
  assert.equal(byOrg["open-lab"], "Open");
  assert.equal(byOrg["closed-lab"], "Closed");
  assert.equal(byOrg["mixed-lab"], "Mixed");
});

test("best Arena Elo is the highest text rating, with that model's rank", () => {
  const models = [
    row({
      slug: "flag",
      base: "Flag",
      org: "acme",
      si: 90,
      arena: { text: fixtureArena(4, { rating: 1400 }) },
    }),
    row({
      slug: "chat",
      base: "Chat",
      org: "acme",
      si: 70,
      arena: { text: fixtureArena(1, { rating: 1512 }) },
    }),
    row({ slug: "silent", base: "Silent", org: "acme", si: 60 }),
  ];
  const [lab] = buildLabStandings(models);
  assert.equal(lab.flagship.slug, "flag");
  assert.equal(lab.bestElo, 1512);
  assert.equal(lab.bestEloRank, 1);
});

test("top-25 and top-100 counts use distinct ranked releases, not effort copies", () => {
  const models: LabModel[] = [];
  for (let i = 0; i < 26; i++) {
    models.push(row({ slug: `m${i}`, base: `M${i}`, org: i < 3 ? "alpha" : `lab-${i}`, si: 100 - i }));
  }
  models.push(row({ slug: "m0-low", base: "M0", org: "alpha", si: 40 }));
  const labs = buildLabStandings(models);
  const alpha = labs.find((lab) => lab.org === "alpha")!;
  assert.equal(alpha.rankedReleases, 3);
  assert.equal(alpha.top25Count, 3);
  assert.equal(alpha.top100Count, 3);
  const last = labs.find((lab) => lab.org === "lab-25")!;
  assert.equal(last.top25Count, 0);
  assert.equal(last.top100Count, 1);
});

test("top-100 count stops at the 100th distinct ranked release", () => {
  const models: LabModel[] = [];
  for (let i = 0; i < 102; i++) {
    models.push(row({ slug: `m${i}`, base: `M${i}`, org: i < 4 ? "alpha" : `lab-${i}`, si: 200 - i }));
  }
  const labs = buildLabStandings(models);
  const alpha = labs.find((lab) => lab.org === "alpha")!;
  assert.equal(alpha.rankedReleases, 4);
  assert.equal(alpha.top25Count, 4);
  assert.equal(alpha.top100Count, 4);
  const outside = labs.find((lab) => lab.org === "lab-101")!;
  assert.equal(outside.top25Count, 0);
  assert.equal(outside.top100Count, 0);
});

test("companyScore is the rounded 35/35/30 mix of snapshot-relative pillars", () => {
  const models = [
    row({ slug: "lead", base: "Lead", org: "alpha", si: 90, arena: { text: fixtureArena(1, { rating: 1550 }) } }),
    row({ slug: "lead-2", base: "Lead2", org: "alpha", si: 80 }),
    row({ slug: "lead-3", base: "Lead3", org: "alpha", si: 70 }),
    row({ slug: "peer", base: "Peer", org: "beta", si: 45, arena: { text: fixtureArena(2, { rating: 1450 }) } }),
    row({ slug: "solo", base: "Solo", org: "gamma", si: 60, arena: { text: fixtureArena(3, { rating: 1400 }) } }),
  ];
  const labs = buildLabStandings(models);
  const maxPeak = Math.max(...labs.map((lab) => lab.peak));
  const maxElo = Math.max(...labs.map((lab) => lab.bestElo ?? -Infinity));
  for (const lab of labs) {
    assert.equal(lab.companyScore, companyScoreOf(lab, maxPeak, maxElo));
    assertFiniteStanding(lab);
  }
  const alpha = labs.find((lab) => lab.org === "alpha")!;
  const expected = companyScoreOf({ peak: 90, bestElo: 1550, top100Count: 3, top25Count: 3 }, 90, 1550);
  assert.equal(alpha.companyScore, expected);
});

test("a one-model lab does not outrank a deeper frontier lab on companyScore", () => {
  const models: LabModel[] = [
    row({ slug: "hit", base: "Hit", org: "one-hit", si: 56, arena: { text: fixtureArena(20, { rating: 1475 }) } }),
  ];
  for (let i = 0; i < 8; i++) {
    models.push(
      row({
        slug: `deep-${i}`,
        base: `Deep${i}`,
        org: "frontier",
        si: 50 - i,
        arena: i === 0 ? { text: fixtureArena(8, { rating: 1506 }) } : undefined,
      }),
    );
  }
  for (let i = 0; i < 20; i++) {
    models.push(row({ slug: `fill-${i}`, base: `Fill${i}`, org: `fill-${i}`, si: 40 - i * 0.1 }));
  }
  const labs = buildLabStandings(models);
  const oneHit = labs.find((lab) => lab.org === "one-hit")!;
  const frontier = labs.find((lab) => lab.org === "frontier")!;
  assert.equal(oneHit.top100Count, 1);
  assert.equal(frontier.top100Count, 8);
  assert.ok(frontier.companyScore > oneHit.companyScore);
  assert.equal(sortLabs(labs, "overall")[0].org, "frontier");
});

test("each sort mode is deterministic and uses the published tie-breaks", () => {
  const models = [
    row({ slug: "a-peak", base: "APeak", org: "alpha", si: 90, arena: { text: fixtureArena(2, { rating: 1400 }) } }),
    row({ slug: "a-two", base: "ATwo", org: "alpha", si: 80 }),
    row({ slug: "a-three", base: "AThree", org: "alpha", si: 70 }),
    row({ slug: "b-peak", base: "BPeak", org: "beta", si: 90, arena: { text: fixtureArena(1, { rating: 1500 }) } }),
    row({ slug: "b-two", base: "BTwo", org: "beta", si: 88 }),
    row({ slug: "b-three", base: "BThree", org: "beta", si: 86 }),
    row({ slug: "c-peak", base: "CPeak", org: "gamma", si: 85, arena: { text: fixtureArena(3, { rating: 1490 }) } }),
    row({ slug: "c-two", base: "CTwo", org: "gamma", si: 84 }),
    row({ slug: "c-three", base: "CThree", org: "gamma", si: 83 }),
    row({ slug: "d-peak", base: "DPeak", org: "delta", si: 92, arena: { text: fixtureArena(8, { rating: 1300 }) } }),
  ];
  const labs = buildLabStandings(models);
  const order = (sort: LabSort) => sortLabs(labs, sort).map((lab) => lab.org);
  assert.deepEqual(order("peak"), ["delta", "beta", "alpha", "gamma"]);
  assert.deepEqual(order("lineup"), ["delta", "beta", "gamma", "alpha"]);
  assert.deepEqual(order("arena"), ["beta", "gamma", "alpha", "delta"]);
  assert.deepEqual(order("top25"), ["beta", "alpha", "gamma", "delta"]);
  assert.deepEqual(order("overall"), sortLabs(labs, "overall").map((lab) => lab.org));
  assert.deepEqual(
    order("overall"),
    [...labs].sort((a, b) => b.companyScore - a.companyScore || b.peak - a.peak || (b.bestElo ?? -Infinity) - (a.bestElo ?? -Infinity) || a.org.localeCompare(b.org)).map((lab) => lab.org),
  );
  assert.deepEqual(order("peak"), sortLabs(labs, "peak").map((lab) => lab.org));
  const views = labViews(models, 3);
  assert.deepEqual(
    views.peak.map((lab) => lab.org),
    ["delta", "beta", "alpha"],
  );
  assert.equal(views.lineup[0].org, "delta");
  assert.equal(views.overall.length, 3);
  assert.equal(views.overall[0].org, order("overall")[0]);
  assert.equal(topLabs(models, "arena", 1)[0].org, "beta");
  assert.equal(topLabs(models)[0].org, order("overall")[0]);
});

test("peak ties break by top-3 average, then Arena Elo, then org id", () => {
  const models = [
    row({ slug: "x1", base: "X1", org: "zeta", si: 90, arena: { text: fixtureArena(2, { rating: 1410 }) } }),
    row({ slug: "x2", base: "X2", org: "zeta", si: 70 }),
    row({ slug: "y1", base: "Y1", org: "alpha", si: 90, arena: { text: fixtureArena(1, { rating: 1500 }) } }),
    row({ slug: "y2", base: "Y2", org: "alpha", si: 70 }),
  ];
  assert.deepEqual(
    sortLabs(buildLabStandings(models), "peak").map((lab) => lab.org),
    ["alpha", "zeta"],
  );
});

test("unranked, nameless, and non-finite rows never produce NaN standings", () => {
  const models: LabModel[] = [
    row({ slug: "ok", base: "Ok", org: "acme", si: 81, price: fixturePrice(1.25), arena: { text: fixtureArena(5, { rating: 1422 }) } }),
    row({ slug: "nan", base: "Nan", org: "acme", si: Number.NaN }),
    row({ slug: "none", base: "None", org: "acme", si: null }),
    row({ slug: "blank-org", base: "Blank", org: "", si: 99 }),
    row({ slug: "blank-base", base: "", org: "ghost", si: 98 }),
    {
      slug: "broken-elo",
      name: "Broken Elo",
      base: "Broken",
      org: "acme",
      open: false,
      si: 60,
      arena: { text: { rating: Number.NaN, rank: Number.NaN } },
      price: { blended_per_m: Number.POSITIVE_INFINITY },
    },
  ];
  const labs = buildLabStandings(models);
  assert.equal(labs.length, 1);
  assert.equal(labs[0].org, "acme");
  assert.equal(labs[0].rankedReleases, 2);
  assert.equal(labs[0].flagship.price, 1.25);
  assert.equal(labs[0].bestElo, 1422);
  for (const lab of labs) assertFiniteStanding(lab);
  assert.deepEqual(buildLabStandings([]), []);
  assert.deepEqual(topLabs([], "peak"), []);
  assert.deepEqual(topLabs([]), []);
  const views = labViews([]);
  for (const sort of ["overall", "peak", "lineup", "arena", "top25"] as LabSort[]) {
    assert.deepEqual(views[sort], []);
  }
});

test("public company labels stay plain and never print a zero Top-25 share", () => {
  assert.equal(weightLabel("Open"), "Open-weight");
  assert.equal(weightLabel("Closed"), "Closed API");
  assert.equal(weightLabel("Mixed"), "Open & Closed");
  assert.equal(bestScoreLabel(90.4), "90 / 100");
  assert.equal(preferenceLabel({ bestElo: 1548.2, bestEloRank: 1 }), "1,548 Elo · #1");
  assert.equal(preferenceLabel({ bestElo: null, bestEloRank: null }), "No Arena Elo");
  assert.equal(lineupLabel({ rankedReleases: 43, top25Count: 6, top100Count: 18 }), "43 models · 6 in Top 25");
  assert.equal(lineupLabel({ rankedReleases: 18, top25Count: 0, top100Count: 6 }), "18 models · 6 in Top 100");
  assert.equal(lineupLabel({ rankedReleases: 14, top25Count: 0, top100Count: 0 }), "14 models");
  assert.equal(lineupLabel({ rankedReleases: 1, top25Count: 0, top100Count: 0 }), "1 model");
  assert.doesNotMatch(lineupLabel({ rankedReleases: 18, top25Count: 0, top100Count: 6 }), /0 in Top 25/);
});

test("labs with no Arena Elo sort after labs that have one", () => {
  const models = [
    row({ slug: "quiet", base: "Quiet", org: "quiet", si: 95 }),
    row({ slug: "loud", base: "Loud", org: "loud", si: 70, arena: { text: fixtureArena(4, { rating: 1380 }) } }),
  ];
  assert.deepEqual(
    sortLabs(buildLabStandings(models), "arena").map((lab) => lab.org),
    ["loud", "quiet"],
  );
});

test("missing Arena Elo scores preference as zero, not as a guessed rating", () => {
  const withElo = companyScoreOf({ peak: 80, bestElo: 1450, top100Count: 2, top25Count: 1 }, 80, 1450);
  const withoutElo = companyScoreOf({ peak: 80, bestElo: null, top100Count: 2, top25Count: 1 }, 80, 1450);
  assert.ok(withElo > withoutElo);
  assert.equal(withoutElo, companyScoreOf({ peak: 80, bestElo: 1350, top100Count: 2, top25Count: 1 }, 80, 1450));
});
