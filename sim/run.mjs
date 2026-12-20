// node sim/run.mjs — classifier self-check + simulation sanity check (SIMULATED data only).
import assert from "node:assert/strict";
import { ITEMS, ITEM_BY_ID, classify, validAnswers } from "../public/items.js";
import { simulateClass, evaluate } from "../public/sim.js";

// 1. Item bank integrity.
for (const it of ITEMS) {
  assert.equal(it.reasons[it.correctReason].tag, null, `${it.id}: correct reason must be untagged`);
  assert.equal(it.reasons[it.correctReason].fits, it.correct, `${it.id}: correct reason must fit correct answer`);
  assert.equal(it.reasons.filter((x) => x.tag === null).length, 1, `${it.id}: exactly one correct reason`);
  assert.ok(it.reasons.some((x) => x.tag && x.fits === it.correct), `${it.id}: needs a right-answer-wrong-reason option`);
}

// 2. All seven categories.
const d = ITEM_BY_ID.drop; // correct answer 2, correct reason 1, sameGravity reason 0
assert.equal(classify(d, { a: 2, r: 1, c: 4 }), "solid");
assert.equal(classify(d, { a: 2, r: 1, c: 2 }), "fragile");
assert.equal(classify(d, { a: 2, r: 0, c: 3 }), "hidden");
assert.equal(classify(d, { a: 2, r: 0, c: 1 }), "lucky");
assert.equal(classify(d, { a: 1, r: 1, c: 4 }), "slip");
assert.equal(classify(d, { a: 1, r: 2, c: 4 }), "misconception");
assert.equal(classify(d, { a: 1, r: 2, c: 2 }), "gap");

// 3. Validation rejects malformed attempts.
const good = ITEMS.map((it) => ({ item: it.id, a: it.correct, r: it.correctReason, c: 4 }));
assert.equal(validAnswers(good).length, ITEMS.length);
assert.equal(validAnswers(good.slice(1)), null);
assert.equal(validAnswers([...good.slice(1), good[1]]), null);
assert.equal(validAnswers(good.map((x, i) => (i ? x : { ...x, r: 9 }))), null);
assert.equal(validAnswers(good.map((x, i) => (i ? x : { ...x, c: 0 }))), null);

// 4. Simulation (labelled as such in every output line).
const res = evaluate(simulateClass(2026, 2000));
const pct = (x) => (x * 100).toFixed(1) + "%";
console.log("SIMULATION — 2000 synthetic students, not real learners");
console.log("  mean answer-only score      ", pct(res.meanAnswerOnly));
console.log("  mean reason-aware score     ", pct(res.meanReasonAware));
console.log("  right answers on wrong reason", pct(res.shareOfRightAnswersWithWrongReason));
console.log("  misconception recall        ", pct(res.tagRecall));
console.log("  misconception precision     ", pct(res.tagPrecision));
assert.ok(res.meanReasonAware < res.meanAnswerOnly);
console.log("all checks passed");
