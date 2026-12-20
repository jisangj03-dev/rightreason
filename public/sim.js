// SIMULATED students. Used for the demo class and for the sanity check in sim/run.mjs.
// Nothing here is data from real learners.
import { ITEMS, TAGS, HIGH_CONFIDENCE_FROM, profile } from "./items.js";

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// How often each misconception is held in the synthetic class (a modelling choice, not a measurement).
export const PREVALENCE = {
  impetus: 0.35, forceVelocity: 0.4, heavierFaster: 0.25, sameGravity: 0.3, newton3: 0.45,
  restForces: 0.2, balance: 0.3, centrifugal: 0.4, circularImpetus: 0.15, spaceGravity: 0.35,
};

const NAMES = ["Ari", "Bea", "Cal", "Dee", "Eli", "Fay", "Gus", "Hana", "Ivo", "Jun", "Kai", "Lia", "Mo", "Nia", "Oz", "Pia",
  "Quin", "Ravi", "Sol", "Tam", "Uma", "Vic", "Wren", "Xia", "Yan", "Zoe", "Ama", "Ben"];

const pick = (r, n) => Math.floor(r() * n);

// One synthetic student: latent misconceptions + general knowledge level.
export function makeStudent(r, name) {
  const held = Object.keys(TAGS).filter((t) => r() < PREVALENCE[t]);
  const know = 0.35 + r() * 0.6; // chance of reasoning correctly when no misconception applies
  return { name, held, know };
}

// Model parameters (modelling choices, not measurements). The headline numbers in sim/run.mjs
// follow from these, which is why run.mjs also varies them.
export const MODEL = { drive: 0.85, heldHigh: 0.78, guessHigh: 0.2 };

// Generative model: a held misconception drives the reason; the answer follows the reason
// most of the time; confidence is high for held beliefs and for real knowledge, low for guesses.
export function respond(r, st, item, M = MODEL) {
  const mine = item.reasons.map((x, i) => [x, i]).filter(([x]) => x.tag && st.held.includes(x.tag));
  let ri, driven = null;
  if (mine.length && r() < M.drive) {
    const [x, i] = mine[pick(r, mine.length)];
    ri = i; driven = x.tag;
  } else if (r() < st.know) {
    ri = item.correctReason;
  } else {
    ri = pick(r, item.reasons.length);
  }
  const guessing = driven === null && ri !== item.correctReason;
  const fit = item.reasons[ri].fits;
  const a = r() < (guessing ? 0.5 : 0.9) ? fit : pick(r, item.answers.length);
  const highP = driven ? M.heldHigh : ri === item.correctReason ? 0.75 : M.guessHigh;
  const c = r() < highP ? 3 + pick(r, 2) : 1 + pick(r, 2);
  return { item: item.id, a, r: ri, c, driven };
}

export function simulateClass(seed, n, M = MODEL) {
  const r = rng(seed);
  const out = [];
  for (let k = 0; k < n; k++) {
    const st = makeStudent(r, NAMES[k % NAMES.length] + (k >= NAMES.length ? ` ${Math.floor(k / NAMES.length) + 1}` : ""));
    out.push({ student: st, answers: ITEMS.map((it) => respond(r, st, it, M)) });
  }
  return out;
}

// Sanity check of the instrument against the simulation's own ground truth.
// twoTier: flag every tagged reason a student picked, ignoring confidence (a two-tier test).
// confirmedOnly: flag only ideas held with confidence and chosen on a second question too.
// only: score these tags only (default all).
export function evaluate(sim, { twoTier = false, confirmedOnly = false, only = Object.keys(TAGS) } = {}) {
  let correctAnswers = 0, correctButWrongReason = 0, tp = 0, fp = 0, fn = 0;
  let sumAnswer = 0, sumReason = 0;
  for (const { student, answers } of sim) {
    const p = profile(answers);
    sumAnswer += p.pctAnswer; sumReason += p.pctReason;
    for (const x of p.rows) {
      if (x.a === x.item.correct) {
        correctAnswers++;
        if (x.r !== x.item.correctReason) correctButWrongReason++;
      }
    }
    // A tag is flagged when the student chose a reason with that tag at high confidence.
    const flagged = twoTier ? new Set(p.rows.filter((x) => x.tag).map((x) => x.tag)) : new Set(confirmedOnly ? p.confirmed : Object.keys(p.held));
    for (const t of only) {
      const truth = student.held.includes(t);
      if (truth && flagged.has(t)) tp++;
      else if (!truth && flagged.has(t)) fp++;
      else if (truth && !flagged.has(t)) fn++;
    }
  }
  const n = sim.length;
  return {
    students: n,
    meanAnswerOnly: sumAnswer / n,
    meanReasonAware: sumReason / n,
    shareOfRightAnswersWithWrongReason: correctButWrongReason / correctAnswers,
    tagRecall: tp / (tp + fn),
    tagPrecision: tp / (tp + fp),
    highConfidenceFrom: HIGH_CONFIDENCE_FROM,
  };
}
