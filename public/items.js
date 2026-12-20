// RightReason — item bank and the three-tier classifier.
// Shared by the browser, the Worker (input validation) and the simulation script.

// Confidence tier. 1-2 = low, 3-4 = high. Kept as one constant so a pilot can move it.
export const CONFIDENCE = [
  { v: 1, label: "Just guessing" },
  { v: 2, label: "Not very sure" },
  { v: 3, label: "Fairly sure" },
  { v: 4, label: "Certain" },
];
export const HIGH_CONFIDENCE_FROM = 3;

// Misconception tags. `nudge` is shown to the student, `move` to the teacher.
export const TAGS = {
  impetus: {
    name: "Stored force (impetus)",
    belief: "A push gets stored inside a moving object and carries it along, then runs out.",
    nudge: "Nothing is stored. Once the push stops, the object keeps its velocity until some other force changes it.",
    move: "Air-track or ice demo: push once, then ask what force acts after contact ends. Have students draw a force diagram for the moment after release.",
  },
  forceVelocity: {
    name: "Force causes speed",
    belief: "Motion needs a force in its direction; a constant force gives a constant speed.",
    nudge: "Force changes velocity. No net force means steady motion; a steady net force means steadily changing speed.",
    move: "Contrast two carts on a smooth track, one with a constant pull and one coasting. Plot speed against time for both before running it.",
  },
  heavierFaster: {
    name: "Heavier falls faster",
    belief: "Heavier objects fall faster because gravity pulls them harder.",
    nudge: "Gravity does pull harder on the heavier object, but it also has more mass to speed up. The two effects cancel.",
    move: "Drop two different masses together, then ask for the force on each AND the acceleration of each. Students must reconcile 'more force' with 'same fall'.",
  },
  sameGravity: {
    name: "Gravity pulls everything equally",
    belief: "Objects fall together because gravity puts the same force on everything.",
    nudge: "The forces are different (5 kg is pulled 5 times as hard). The accelerations match because force and mass grow together.",
    move: "This is the hidden one: these students get the drop question right. Ask them to calculate the weight of each ball, then F = ma for each.",
  },
  newton3: {
    name: "Bigger object pushes harder",
    belief: "In an interaction, the heavier, faster or less-damaged object exerts the bigger force.",
    nudge: "The two forces in an interaction are always equal and opposite. Different damage comes from different masses and structures, not different forces.",
    move: "Two students on wheeled chairs push off each other with force sensors or bathroom scales. Vary who pushes and who is heavier.",
  },
  restForces: {
    name: "No forces at rest",
    belief: "Objects at rest have no forces on them, or a table can't push because it isn't alive.",
    nudge: "A resting book has two forces on it: gravity down and the table pushing up. Balanced forces, not missing forces.",
    move: "Press a book onto a spring or a foam block, then a table. Ask where the upward push comes from when the bend is too small to see.",
  },
  balance: {
    name: "Balance rule without its condition",
    belief: "Up and down forces are always equal (or one must win whenever something is held or moving).",
    nudge: "Forces balance only when the acceleration is zero. Check the motion first: steady or at rest means balanced, speeding up or slowing down means not.",
    move: "Elevator sequence: speeding up, constant speed, slowing down. Students sort which phase has tension greater than, equal to, or less than weight.",
  },
  centrifugal: {
    name: "Outward force in circles",
    belief: "A real outward 'centrifugal' force acts on things moving in circles or orbits.",
    nudge: "In circular motion the only real horizontal force points inward. Remove it and the object goes straight, along the direction it was already moving.",
    move: "Ball on a string over a sheet of paper: release at marked points and trace the paths. Ask what force would be needed to throw it outward.",
  },
  circularImpetus: {
    name: "Circular memory",
    belief: "An object that was moving in a circle keeps curving for a while after the force is gone.",
    nudge: "Objects have no memory of past paths. Without a sideways force, the path is a straight line from the moment the force stops.",
    move: "Marble rolled out of a curved tube on a table. Predict, then watch where it exits.",
  },
  spaceGravity: {
    name: "No gravity in space",
    belief: "There is little or no gravity in orbit because space is far away or has no air.",
    nudge: "At the station's height gravity is still about 90% of its surface value. Astronauts float because they and the station fall together.",
    move: "Calculate g at 400 km with the inverse-square law, then ask: if gravity is that strong, why do they float? Introduce orbit as falling around the Earth.",
  },
};

// Each item: three answers, three or four reasons. Every reason names the answer it
// naturally supports (`fits`), which the simulation uses. `tag` is null for the correct reason.
export const ITEMS = [
  {
    id: "puck",
    title: "Puck on ice",
    stem: "A hockey puck slides across perfectly frictionless ice after the stick stops touching it. What happens to its speed?",
    answers: ["It slows down and stops", "It stays the same", "It speeds up"],
    correct: 1,
    reasons: [
      { text: "With no force along the ice, nothing changes its speed.", tag: null, fits: 1 },
      { text: "The force from the stick stays inside the puck and keeps it moving at the same speed.", tag: "impetus", fits: 1 },
      { text: "The force from the stick gradually runs out, so the puck slows.", tag: "impetus", fits: 0 },
      { text: "Moving things naturally slow down, even when nothing acts on them.", tag: "forceVelocity", fits: 0 },
    ],
    correctReason: 0,
  },
  {
    id: "drop",
    title: "Two dropped balls",
    stem: "A 1 kg ball and a 5 kg ball are dropped together from 2 m. Ignore air resistance. Which lands first?",
    answers: ["The 1 kg ball", "The 5 kg ball", "They land at the same time"],
    correct: 2,
    reasons: [
      { text: "Gravity pulls on both balls with the same force.", tag: "sameGravity", fits: 2 },
      { text: "Five times the pull acts on five times the mass, so both speed up equally.", tag: null, fits: 2 },
      { text: "Gravity pulls harder on heavier objects, so they fall faster.", tag: "heavierFaster", fits: 1 },
      { text: "Heavier things do fall faster, but over only 2 m the difference is too small to notice.", tag: "heavierFaster", fits: 2 },
    ],
    correctReason: 1,
  },
  {
    id: "truck",
    title: "Truck meets car",
    stem: "A heavy truck crashes into a small parked car. During the collision, how does the force of the truck on the car compare with the force of the car on the truck?",
    answers: ["The truck's force is bigger", "They are equal", "The car's force is bigger"],
    correct: 1,
    reasons: [
      { text: "In any interaction, each object pushes on the other equally hard.", tag: null, fits: 1 },
      { text: "The truck is heavier, so it pushes harder.", tag: "newton3", fits: 0 },
      { text: "The car is damaged more, so it must have received the bigger force.", tag: "newton3", fits: 0 },
      { text: "They are equal only because the car was not moving; if both moved, the faster one would push harder.", tag: "newton3", fits: 1 },
    ],
    correctReason: 0,
  },
  {
    id: "string",
    title: "Ball on a string",
    stem: "A ball is swung in a horizontal circle on a string. The string snaps. Seen from above, which path does the ball take?",
    answers: ["A straight line along the direction it was moving", "A straight line directly away from the centre", "It keeps curving for a while, then straightens out"],
    correct: 0,
    reasons: [
      { text: "With no force left on it, it keeps going the way it was moving at that instant.", tag: null, fits: 0 },
      { text: "The centrifugal force that was holding it out flings it off along a straight line.", tag: "centrifugal", fits: 0 },
      { text: "The centrifugal force pushes it outward from the centre.", tag: "centrifugal", fits: 1 },
      { text: "It still has some circular motion left over from being swung.", tag: "circularImpetus", fits: 2 },
    ],
    correctReason: 0,
  },
  {
    id: "book",
    title: "Book on a table",
    stem: "A book is resting on a table. What is the net (total) force on the book?",
    answers: ["Zero", "Downward, equal to its weight", "Upward"],
    correct: 0,
    reasons: [
      { text: "The table pushes up exactly as hard as gravity pulls down.", tag: null, fits: 0 },
      { text: "Objects that are not moving have no forces on them.", tag: "restForces", fits: 0 },
      { text: "Gravity pulls it down; the table just gets in the way and cannot push.", tag: "restForces", fits: 1 },
      { text: "The table is holding the book up, so the upward force must be bigger.", tag: "balance", fits: 2 },
    ],
    correctReason: 0,
  },
  {
    id: "elevator",
    title: "Elevator going up",
    stem: "An elevator is pulled upward by its cable at a constant speed. Ignoring friction and air, how does the cable's upward force compare with the elevator's weight?",
    answers: ["The cable's force is bigger", "They are equal", "The cable's force is smaller"],
    correct: 1,
    reasons: [
      { text: "Steady speed means no acceleration, so the up and down forces balance.", tag: null, fits: 1 },
      { text: "The cable force always equals the weight, even when speeding up.", tag: "balance", fits: 1 },
      { text: "It is moving up, so the upward force has to win.", tag: "forceVelocity", fits: 0 },
    ],
    correctReason: 0,
  },
  {
    id: "orbit",
    title: "Floating astronauts",
    stem: "Astronauts on a space station about 400 km above Earth float inside it. Which best describes Earth's gravity on them?",
    answers: ["There is none", "About 90% as strong as on the ground", "Only about 10% as strong as on the ground"],
    correct: 1,
    reasons: [
      { text: "They and the station are falling around Earth together; gravity is what keeps them in orbit.", tag: null, fits: 1 },
      { text: "The station's speed makes a real outward force on them that cancels gravity.", tag: "centrifugal", fits: 1 },
      { text: "They are far enough away that most of Earth's pull is gone.", tag: "spaceGravity", fits: 2 },
      { text: "Space has no air, and without air there is no gravity.", tag: "spaceGravity", fits: 0 },
    ],
    correctReason: 0,
  },
  {
    id: "cart",
    title: "Constant push",
    stem: "A cart on a smooth, level track (no friction) is pushed by a constant horizontal force. What happens to its speed while the push continues?",
    answers: ["It stays constant", "It keeps increasing", "It increases, then levels off"],
    correct: 1,
    reasons: [
      { text: "A steady force keeps adding speed at a steady rate.", tag: null, fits: 1 },
      { text: "The push builds up inside the cart, so it goes faster and faster.", tag: "impetus", fits: 1 },
      { text: "A constant force produces a constant speed, not a rising one.", tag: "forceVelocity", fits: 0 },
      { text: "It speeds up until it is moving as fast as the push can go.", tag: "forceVelocity", fits: 2 },
    ],
    correctReason: 0,
  },
];

export const OWN_MAX = 200;
// Ideas offered on two or more questions; only these can be confirmed by a second question.
export const CHECKABLE = Object.keys(TAGS).filter((t) => ITEMS.filter((it) => it.reasons.some((x) => x.tag === t)).length >= 2);
export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export const CATEGORIES = {
  solid:      { label: "Solid",                 short: "S", tone: "good", text: "Right answer, right reason, confident." },
  fragile:    { label: "Fragile",               short: "F", tone: "okay", text: "Right answer and reason, but unsure. Worth a second look." },
  hidden:     { label: "Hidden misconception",  short: "H", tone: "hidden", text: "Right answer for a wrong reason, held with confidence. Answer-only marking scores this as understood." },
  lucky:      { label: "Lucky guess",           short: "L", tone: "okay", text: "Right answer, wrong reason, low confidence." },
  slip:       { label: "Slip",                  short: "P", tone: "okay", text: "Right reason, wrong answer. Usually a misread or a careless pick." },
  misconception: { label: "Confident misconception", short: "M", tone: "bad", text: "Wrong answer from a wrong reason, held with confidence." },
  gap:        { label: "Gap",                   short: "G", tone: "gap", text: "Wrong answer and reason, low confidence. Not yet taught or not yet learned." },
  own:        { label: "Own words",             short: "O", tone: "own", text: "None of the listed reasons fitted, so the reason is in the student's own words. A teacher reads it; it is not scored." },
};

// One response = { item, a, r, c }: answer index, reason index, confidence 1-4.
// r = -1 means "my reason isn't listed"; the student's words are in t.
export function classify(item, { a, r, c }) {
  if (r === -1) return "own";
  const ansOk = a === item.correct;
  const rsnOk = r === item.correctReason;
  const high = c >= HIGH_CONFIDENCE_FROM;
  if (ansOk && rsnOk) return high ? "solid" : "fragile";
  if (ansOk) return high ? "hidden" : "lucky";
  if (rsnOk) return "slip";
  return high ? "misconception" : "gap";
}

// Summary for one student: scores and the misconceptions they showed with confidence.
export function profile(answers) {
  const rows = answers.map((x) => {
    const item = ITEM_BY_ID[x.item];
    const cat = classify(item, x);
    const tag = x.r >= 0 ? item.reasons[x.r].tag : null;
    return { ...x, item, cat, tag };
  });
  const n = rows.length || 1;
  // Own-words reasons are read by the teacher, not scored, so they leave the reason-aware denominator.
  const listed = rows.filter((x) => x.r !== -1).length;
  const answerOnly = rows.filter((x) => x.a === x.item.correct).length;
  const reasonAware = rows.filter((x) => x.cat === "solid" || x.cat === "fragile").length;
  const held = {}, seen = {};
  for (const x of rows) if (x.tag) {
    (seen[x.tag] ||= []).includes(x.item.id) || seen[x.tag].push(x.item.id);
    if (x.c >= HIGH_CONFIDENCE_FROM) (held[x.tag] ||= []).push(x.item.id);
  }
  // Cross-check: a confident idea the student also chose on a second question is a pattern, not a one-off.
  const confirmed = Object.keys(held).filter((t) => seen[t].length >= 2);
  return { rows, answerOnly, reasonAware, total: rows.length, listed, pctAnswer: answerOnly / n, pctReason: listed ? reasonAware / listed : 0, held, seen, confirmed };
}

// Server-side shape check. Returns the clean list or null.
export function validAnswers(list) {
  if (!Array.isArray(list) || list.length !== ITEMS.length) return null;
  const seen = new Set();
  const out = [];
  for (const x of list) {
    const item = ITEM_BY_ID[x?.item];
    if (!item || seen.has(item.id)) return null;
    const { a, r, c } = x;
    if (![a, r, c].every(Number.isInteger)) return null;
    if (a < 0 || a >= item.answers.length || r < -1 || r >= item.reasons.length || c < 1 || c > 4) return null;
    const t = r === -1 ? String(x.t ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, OWN_MAX) : "";
    if (r === -1 && !t) return null;
    seen.add(item.id);
    out.push(r === -1 ? { item: item.id, a, r, c, t } : { item: item.id, a, r, c });
  }
  return out;
}
