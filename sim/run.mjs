// node sim/run.mjs — classifier self-check + simulation sanity check (SIMULATED data only).
import assert from "node:assert/strict";
import { ITEMS, ITEM_BY_ID, CHECKABLE, classify, profile, validAnswers } from "../public/items.js";
import { simulateClass, evaluate, MODEL } from "../public/sim.js";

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
assert.equal(classify(d, { a: 2, r: -1, c: 4, t: "x" }), "own"); // eighth group: own words, not scored
// Own words leave the reason-aware denominator instead of counting as a wrong reason.
const ownP = profile(ITEMS.map((it, i) => (i ? { item: it.id, a: it.correct, r: it.correctReason, c: 4 } : { item: it.id, a: it.correct, r: -1, c: 4, t: "x" })));
assert.equal(ownP.reasonAware, ITEMS.length - 1);
assert.equal(ownP.listed, ITEMS.length - 1);
assert.equal(ownP.pctReason, 1);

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

// 5. The numbers above follow from MODEL. What the confidence tier adds, and how that
// changes when students judge their own confidence badly (guessers who feel sure).
console.log(`SIMULATION — two-tier (reason only) vs three-tier (reason + confidence); model ${JSON.stringify(MODEL)}`);
console.log("  guessers sure | held sure | 2-tier prec | 3-tier prec | 2-tier recall | 3-tier recall");
let prev = null;
for (const [guessHigh, heldHigh] of [[0.2, 0.78], [0.4, 0.78], [0.6, 0.78], [0.78, 0.78], [0.2, 0.5], [0.6, 0.5]]) {
  const sim = simulateClass(2026, 2000, { ...MODEL, guessHigh, heldHigh });
  const two = evaluate(sim, { twoTier: true }), three = evaluate(sim);
  console.log(`  ${pct(guessHigh).padStart(13)} | ${pct(heldHigh).padStart(9)} | ${pct(two.tagPrecision).padStart(11)} | ${pct(three.tagPrecision).padStart(11)} | ${pct(two.tagRecall).padStart(13)} | ${pct(three.tagRecall).padStart(13)}`);
  assert.ok(three.tagRecall <= two.tagRecall, "the confidence filter can only drop flags");
  if (guessHigh === 0.2 && heldHigh === 0.78) assert.ok(three.tagPrecision > two.tagPrecision);
  if (prev && heldHigh === prev.heldHigh) assert.ok(three.tagPrecision < prev.prec, "worse calibration, less gain");
  prev = { heldHigh, prec: three.tagPrecision };
}
console.log("  -> the confidence tier only helps while students who guess feel less sure than students who hold an idea");
// 6. Test-wise students who never read the physics. Options are shuffled per student
// (check.html), so "always pick the first reason" lands on the correct one by chance only.
// Length is the other cue: "always pick the k-th longest reason" (k = 1 longest .. 4 shortest).
const byChance = ITEMS.reduce((s, it) => s + 1 / it.reasons.length, 0) / ITEMS.length;
console.log("TEST-WISE CHECK — strategies that ignore the content");
console.log("  always first reason (shuffled):", pct(byChance), "of correct reasons expected");
for (let k = 1; k <= 4; k++) {
  const hits = ITEMS.filter((it) => {
    const order = it.reasons.map((x, i) => [x.text.length, i]).sort((a, b) => b[0] - a[0]);
    return order[Math.min(k, order.length) - 1][1] === it.correctReason;
  }).length;
  console.log(`  always ${["longest", "2nd longest", "3rd longest", "shortest"][k - 1]} reason`.padEnd(33) + ":", hits, "of", ITEMS.length);
  assert.ok(hits <= 2, "no length rule may beat chance by more than half an item");
}

// 7. Cross-check. Ideas offered on two or more questions can be confirmed by a second pick.
const base = simulateClass(2026, 2000);
const flagAll = evaluate(base, { only: CHECKABLE }), flagConf = evaluate(base, { only: CHECKABLE, confirmedOnly: true });
console.log(`SIMULATION — cross-check on the ${CHECKABLE.length} ideas offered on two or more questions (${CHECKABLE.join(", ")})`);
console.log("  confident flag      : precision", pct(flagAll.tagPrecision), "| recall", pct(flagAll.tagRecall));
console.log("  confirmed by 2nd pick: precision", pct(flagConf.tagPrecision), "| recall", pct(flagConf.tagRecall));
assert.ok(flagConf.tagPrecision >= flagAll.tagPrecision && flagConf.tagRecall <= flagAll.tagRecall);
console.log("all checks passed");
