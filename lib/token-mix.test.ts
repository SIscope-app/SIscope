import assert from "node:assert/strict";
import test from "node:test";
import { blendPrice, mixById, mixNote } from "./token-mix";
import { dominatedBy, killZoneCount, median, paretoFrontier } from "./value";

test("the default mix matches the published 3:1 blend", () => {
  assert.equal(blendPrice(1.5, 7.5, "3:1"), 3);
  assert.equal(blendPrice(8, 40, "3:1"), 16);
  assert.equal(blendPrice(1, 3, "1:1"), 2);
  assert.equal(blendPrice(1, 11, "10:1"), 21 / 11);
  assert.equal(blendPrice(null, 1, "3:1"), null);
  assert.equal(mixById("nope").id, "3:1");
  assert.match(mixNote("10:1"), /10 input tokens per 1 output token/);
});

test("a kill zone is every model that scores lower and costs more", () => {
  const pick = { slug: "pick", si: 78, price: 3 };
  const rows = [
    pick,
    { slug: "dearer-weaker", si: 70, price: 8 },
    { slug: "cheaper-weaker", si: 50, price: 1 },
    { slug: "dearer-stronger", si: 90, price: 16 },
    { slug: "same-score-dearer", si: 78, price: 4 },
  ];
  assert.equal(dominatedBy(pick, rows[1]), true);
  assert.equal(dominatedBy(pick, rows[2]), false);
  assert.equal(killZoneCount(pick, rows), 1);
});

test("median and Pareto stay stable when the mix changes prices", () => {
  assert.equal(median([1, 3, 2]), 2);
  assert.equal(median([1, 2, 3, 4]), 2.5);
  const rows = [
    { slug: "a", si: 40, price: 0.4 },
    { slug: "b", si: 80, price: 1.5 },
    { slug: "c", si: 70, price: 3 },
    { slug: "d", si: 90, price: 8 },
  ];
  assert.deepEqual(paretoFrontier(rows).map((r) => r.slug), ["a", "b", "d"]);
});
