import { ITEMS, TAGS, CATEGORIES, CONFIDENCE, HIGH_CONFIDENCE_FROM, profile } from "./items.js";

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const chip = (cat) => `<span class="chip t-${CATEGORIES[cat].tone}">${CATEGORIES[cat].label}</span>`;
const pct = (x) => Math.round(x * 100) + "%";

// Student result page.
export function renderResults(answers, el) {
  const p = profile(answers);
  const hidden = p.rows.filter((x) => x.cat === "hidden" || x.cat === "lucky");
  const held = Object.entries(p.held);
  el.innerHTML = `
    <h1>Your reasoning check</h1>
    <p class="lead">Two scores. The first is what a normal quiz would give you. The second only counts an answer when your reason was right too.${p.listed < p.total ? ` Reasons you wrote in your own words are left out of it (${p.total - p.listed} of ${p.total}).` : ""}</p>
    <div class="scores">
      <div class="score"><div class="muted">Answer-only score</div><div class="n">${p.answerOnly} / ${p.total}</div><div class="bar"><i style="width:${pct(p.pctAnswer)}"></i></div></div>
      <div class="score reason"><div class="muted">Reason-aware score</div><div class="n">${p.reasonAware} / ${p.listed}</div><div class="bar"><i style="width:${pct(p.pctReason)}"></i></div></div>
    </div>
    ${hidden.length ? `<p><strong>${hidden.length} of your right answers rested on a reason that doesn't hold up.</strong> This is the most useful thing the check can show you: those ideas could trip you up on the next, slightly different question.</p>` : `<p>Every right answer you gave came with a sound reason.</p>`}
    ${held.length ? `<h2>Ideas worth re-checking</h2><div class="tags">${held.map(([t, ids]) => `
      <div class="card"><h3>${esc(TAGS[t].name)}</h3>
        <p class="muted small">You chose this idea with confidence on: ${ids.map((id) => esc(ITEMS.find((i) => i.id === id).title)).join(", ")}${p.confirmed.includes(t) ? ". You picked it on more than one question, so it is likely a real belief, not a one-off." : ""}</p>
        <p>${esc(TAGS[t].nudge)}</p></div>`).join("")}</div>` : ""}
    <h2>Question by question</h2>
    <div class="review">${p.rows.map((x) => `
      <div class="card">
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline;flex-wrap:wrap"><h3>${esc(x.item.title)}</h3>${chip(x.cat)}</div>
        <dl>
          <dt>Your answer</dt><dd>${esc(x.item.answers[x.a])} ${x.a === x.item.correct ? '<span class="mark-ok">right</span>' : '<span class="mark-no">not quite</span>'}</dd>
          <dt>Your reason</dt><dd>${x.r === -1 ? `“${esc(x.t)}” <span class="muted">(your own words: not scored, your teacher reads it)</span>` : `${esc(x.item.reasons[x.r].text)} ${x.r === x.item.correctReason ? '<span class="mark-ok">sound</span>' : '<span class="mark-no">doesn\'t hold</span>'}`}</dd>
          <dt>Confidence</dt><dd>${esc(CONFIDENCE[x.c - 1].label)}</dd>
          ${x.r !== x.item.correctReason || x.a !== x.item.correct ? `<dt>Better</dt><dd>${esc(x.item.answers[x.item.correct])}. ${esc(x.item.reasons[x.item.correctReason].text)}</dd>` : ""}
        </dl>
        <p class="small muted" style="margin:10px 0 0">${esc(CATEGORIES[x.cat].text)}</p>
      </div>`).join("")}</div>`;
}

// Teacher dashboard. `responses` = [{nickname, answers}].
export function renderDashboard(responses, el) {
  if (!responses.length) {
    el.innerHTML = `<p class="card">No attempts yet. Share the join link; this page updates when you press Refresh.</p>`;
    return;
  }
  const people = responses.map((r) => ({ name: r.nickname, p: profile(r.answers) }));
  const n = people.length;
  const meanA = people.reduce((s, x) => s + x.p.pctAnswer, 0) / n;
  const meanR = people.reduce((s, x) => s + x.p.pctReason, 0) / n;
  const all = people.flatMap((x) => x.p.rows);
  const right = all.filter((x) => x.a === x.item.correct);
  const hiddenCount = all.filter((x) => x.cat === "hidden").length;
  const rightListed = right.filter((x) => x.r !== -1);
  const wrongReasonShare = rightListed.length ? rightListed.filter((x) => x.r !== x.item.correctReason).length / rightListed.length : 0;
  const ownRows = people.flatMap((x) => x.p.rows.filter((r) => r.r === -1).map((r) => ({ ...r, name: x.name })));

  // Misconceptions: number of students who chose the tagged reason with high confidence,
  // and how many of those times the answer was still right (invisible to answer-only marking).
  const tags = Object.keys(TAGS).map((t) => {
    const rows = all.filter((x) => x.tag === t && x.c >= HIGH_CONFIDENCE_FROM);
    const students = new Set(people.filter((x) => x.p.held[t]).map((x) => x.name)).size;
    const masked = rows.filter((x) => x.a === x.item.correct).length;
    const confirmed = people.filter((x) => x.p.confirmed.includes(t)).length;
    return { t, students, masked, confirmed, uses: rows.length };
  }).filter((x) => x.students).sort((a, b) => b.students - a.students || b.masked - a.masked);

  const perItem = ITEMS.map((it) => {
    const rows = all.filter((x) => x.item.id === it.id);
    const ok = rows.filter((x) => x.a === it.correct).length;
    const solid = rows.filter((x) => x.cat === "solid" || x.cat === "fragile").length;
    const okListed = rows.filter((x) => x.a === it.correct && x.r !== -1).length;
    return { it, ok, solid, gap: okListed - solid };
  });
  const worstItem = [...perItem].sort((a, b) => b.gap - a.gap)[0];
  const focus = tags.slice(0, 2);

  el.innerHTML = `
    <p style="margin:0 0 14px"><button class="btn ghost" type="button" id="csv">Download all answers (CSV)</button></p>
    <div class="stats">
      <div class="stat"><div class="muted small">Students</div><div class="n">${n}</div></div>
      <div class="stat"><div class="muted small">Class answer-only score</div><div class="n">${pct(meanA)}</div></div>
      <div class="stat"><div class="muted small">Class reason-aware score</div><div class="n">${pct(meanR)}</div></div>
      <div class="stat"><div class="muted small">Right answers resting on a wrong reason</div><div class="n">${pct(wrongReasonShare)}</div></div>
    </div>
    <p>A normal quiz would report <strong>${pct(meanA)}</strong>. Counting only answers backed by a sound reason, the class is at <strong>${pct(meanR)}</strong>. The ${hiddenCount} amber cells below are answers that were right and confident but rested on a misconception.</p>

    <h2>Plan for the next lesson</h2>
    <div class="card plan"><ol>
      ${focus.map((f) => `<li><strong>${esc(TAGS[f.t].name)}</strong> — ${f.students} of ${n} students${f.confirmed ? ` (${f.confirmed} confirmed on a second question)` : ""}${f.masked ? `, ${f.masked} times behind a right answer` : ""}.<br><span class="muted">${esc(TAGS[f.t].belief)}</span><br>${esc(TAGS[f.t].move)}</li>`).join("")}
      ${worstItem && worstItem.gap > 0 ? `<li><strong>Re-open "${esc(worstItem.it.title)}"</strong> — ${worstItem.ok} students got it right but only ${worstItem.solid} for the right reason. Ask the class to argue for each reason before revealing the answer.</li>` : ""}
    </ol></div>

    <h2>Who thinks what</h2>
    <p class="muted small">Each cell is one student on one question. Letters repeat the colour so the chart works without colour. The last column is right answers / right answers with the right reason, out of 8.</p>
    <div class="legend">${Object.keys(CATEGORIES).map((c) => `<span class="chip t-${CATEGORIES[c].tone}">${CATEGORIES[c].short} · ${CATEGORIES[c].label}</span>`).join("")}</div>
    <div class="heat-wrap"><table class="heat">
      <thead><tr><th></th>${ITEMS.map((it) => `<th class="item" scope="col">${esc(it.title)}</th>`).join("")}<th>right / right + reason</th></tr></thead>
      <tbody>${people.map((x) => `<tr><th scope="row" style="text-align:right">${esc(x.name)}</th>${x.p.rows.map((r) => `<td class="c t-${CATEGORIES[r.cat].tone}" title="${esc(x.name)} · ${esc(r.item.title)}: ${CATEGORIES[r.cat].label}${r.tag ? " (" + esc(TAGS[r.tag].name) + ")" : ""}">${CATEGORIES[r.cat].short}</td>`).join("")}<td class="sum">${x.p.answerOnly} / ${x.p.reasonAware}</td></tr>`).join("")}</tbody>
    </table></div>

    <h2>Misconceptions in this class</h2>
    <div class="tags">${tags.map((x) => `
      <div class="card tagrow"><div><h3>${esc(TAGS[x.t].name)}</h3><div class="muted small">${esc(TAGS[x.t].belief)}</div></div><div class="count">${x.students} / ${n}</div>
      ${x.masked ? `<div class="hiddenline">Hidden ${x.masked} times behind a right answer.</div>` : ""}
      ${x.confirmed ? `<div class="muted small">Confirmed for ${x.confirmed}: they chose this idea on a second question too.</div>` : ""}</div>`).join("")}</div>

    <h2>By question</h2>
    <div class="heat-wrap"><table class="matrix"><thead><tr><th>Question</th><th>Right answer</th><th>Right answer and reason</th></tr></thead>
      <tbody>${perItem.map((x) => `<tr><td>${esc(x.it.title)}</td><td>${x.ok} / ${n}</td><td>${x.solid} / ${n}</td></tr>`).join("")}</tbody></table></div>

    <h2>Reasons in students' own words</h2>
    ${ownRows.length ? `<p class="muted small">These students said none of the listed reasons fitted. Read them: a new reason that keeps coming up is a new option for the question.</p>
    <div class="card"><dl>${ITEMS.map((it) => ownRows.filter((x) => x.item.id === it.id)).filter((g) => g.length).map((g) => `<dt>${esc(g[0].item.title)}</dt>${g.map((x) => `<dd>${esc(x.name)}: “${esc(x.t)}” <span class="muted small">(answer: ${esc(x.item.answers[x.a])})</span></dd>`).join("")}`).join("")}</dl></div>`
    : `<p class="muted small">Nobody needed to write their own reason yet.</p>`}`;
  el.querySelector("#csv").onclick = () => downloadCsv(people);
}

// One row per student per question, for a gradebook or a spreadsheet.
function downloadCsv(people) {
  // Quote every cell; a leading = + - @ is defused so a spreadsheet never runs student text as a formula.
  const cell = (v) => `"${String(v ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const head = ["nickname", "question", "answer", "answer_right", "reason", "reason_right", "confidence", "category", "misconception"];
  const lines = people.flatMap((x) => x.p.rows.map((r) => [x.name, r.item.title, r.item.answers[r.a], r.a === r.item.correct ? "yes" : "no",
    r.r === -1 ? `own words: ${r.t}` : r.item.reasons[r.r].text, r.r === -1 ? "not scored" : r.r === r.item.correctReason ? "yes" : "no",
    CONFIDENCE[r.c - 1].label, CATEGORIES[r.cat].label, r.tag ? TAGS[r.tag].name : ""].map(cell).join(",")));
  const blob = new Blob(["\ufeff" + [head.join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "rightreason-answers.csv" });
  a.click(); URL.revokeObjectURL(a.href);
}
