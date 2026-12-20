import { validAnswers } from "../public/items.js";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L
const rand = (n, chars) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => chars[b % chars.length]).join("");
async function sha(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const clean = (s, max) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, max);

async function body(req) {
  if ((req.headers.get("content-length") | 0) > 20000) return null;
  try { return await req.json(); } catch { return null; }
}

async function teacherClass(env, code, req) {
  const key = req.headers.get("x-teacher-key") || "";
  const row = await env.DB.prepare("SELECT code, name, key_hash, created FROM classes WHERE code = ?").bind(code).first();
  if (!row || row.key_hash !== (await sha(key))) return null;
  return row;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const parts = url.pathname.split("/").filter(Boolean); // ["api", "classes", code, ...]
    if (parts[0] !== "api" || parts[1] !== "classes") return json({ error: "not found" }, 404);
    const code = (parts[2] || "").toUpperCase();
    const sub = parts[3];

    // Create a class: returns the join code and a teacher key (shown once, stored hashed).
    if (req.method === "POST" && !code) {
      const b = await body(req);
      const name = clean(b?.name, 60);
      if (!name) return json({ error: "Give the class a name." }, 400);
      const key = rand(24, CODE_CHARS + "abcdefghjkmnpqrstuvwxyz");
      for (let i = 0; i < 5; i++) {
        const c = rand(6, CODE_CHARS);
        const ok = await env.DB.prepare("INSERT OR IGNORE INTO classes (code, name, key_hash, created) VALUES (?, ?, ?, ?)")
          .bind(c, name, await sha(key), Date.now()).run();
        if (ok.meta.changes) return json({ code: c, key, name });
      }
      return json({ error: "Try again." }, 503);
    }
    if (!/^[A-Z2-9]{6}$/.test(code)) return json({ error: "Unknown class code." }, 404);

    // Student: check a code exists (name only).
    if (req.method === "GET" && sub === "public") {
      const row = await env.DB.prepare("SELECT name FROM classes WHERE code = ?").bind(code).first();
      return row ? json({ name: row.name }) : json({ error: "Unknown class code." }, 404);
    }

    // Student: submit one attempt.
    if (req.method === "POST" && sub === "responses") {
      const b = await body(req);
      const nickname = clean(b?.nickname, 24);
      const answers = validAnswers(b?.answers);
      if (!nickname || !answers) return json({ error: "Incomplete attempt." }, 400);
      const exists = await env.DB.prepare("SELECT 1 FROM classes WHERE code = ?").bind(code).first();
      if (!exists) return json({ error: "Unknown class code." }, 404);
      const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM responses WHERE code = ?").bind(code).first();
      if (count.n >= 400) return json({ error: "This class is full." }, 409);
      const dup = await env.DB.prepare("SELECT 1 FROM responses WHERE code = ? AND lower(nickname) = lower(?)").bind(code, nickname).first();
      if (dup) return json({ error: "Someone in this class already used that nickname." }, 409);
      await env.DB.prepare("INSERT INTO responses (code, nickname, answers, created) VALUES (?, ?, ?, ?)")
        .bind(code, nickname, JSON.stringify(answers), Date.now()).run();
      return json({ ok: true });
    }

    // Teacher: read or delete the class.
    if (!sub && (req.method === "GET" || req.method === "DELETE")) {
      const cls = await teacherClass(env, code, req);
      if (!cls) return json({ error: "Class code or teacher key is wrong." }, 403);
      if (req.method === "DELETE") {
        await env.DB.batch([
          env.DB.prepare("DELETE FROM responses WHERE code = ?").bind(code),
          env.DB.prepare("DELETE FROM classes WHERE code = ?").bind(code),
        ]);
        return json({ ok: true });
      }
      const { results } = await env.DB.prepare("SELECT nickname, answers, created FROM responses WHERE code = ? ORDER BY created").bind(code).all();
      return json({ code, name: cls.name, responses: results.map((r) => ({ ...r, answers: JSON.parse(r.answers) })) });
    }
    return json({ error: "not found" }, 404);
  },
};
