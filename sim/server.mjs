// node sim/server.mjs — runs the real Worker against a local SQLite database (Node's built-in node:sqlite)
// standing in for D1, and checks the API's access rules.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
import { ITEMS } from "../public/items.js";

const db = new DatabaseSync(":memory:");
db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  first: async () => db.prepare(sql).get(...args) ?? null,
  all: async () => ({ results: db.prepare(sql).all(...args) }),
  run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
});
const env = { DB: { prepare: (sql) => stmt(sql), batch: async (list) => Promise.all(list.map((s) => s.run())) } };

const call = async (method, path, data, headers = {}) => {
  const init = { method, headers: { "content-type": "application/json", ...headers } };
  if (data !== undefined) init.body = JSON.stringify(data);
  const res = await worker.fetch(new Request("https://x" + path, init), env);
  return { status: res.status, body: await res.json() };
};
const attempt = ITEMS.map((it) => ({ item: it.id, a: it.correct, r: it.correctReason, c: 4 }));

// Create a class; the key is returned once and stored only as a hash.
const made = await call("POST", "/api/classes", { name: "Period 3" });
assert.equal(made.status, 200);
const { code, key } = made.body;
assert.match(code, /^[A-Z2-9]{6}$/);
const stored = db.prepare("SELECT key_hash FROM classes WHERE code = ?").get(code);
assert.notEqual(stored.key_hash, key);
assert.equal(stored.key_hash.length, 64);
assert.equal((await call("POST", "/api/classes", { name: "" })).status, 400);

// Students: name lookup, valid and invalid attempts.
assert.equal((await call("GET", `/api/classes/${code}/public`)).body.name, "Period 3");
assert.equal((await call("GET", "/api/classes/ZZZZZZ/public")).status, 404);
assert.equal((await call("POST", `/api/classes/${code}/responses`, { nickname: "Ari", answers: attempt })).status, 200);
assert.equal((await call("POST", `/api/classes/${code}/responses`, { nickname: "ari", answers: attempt })).status, 409); // same nickname twice
assert.equal((await call("POST", `/api/classes/${code}/responses`, { nickname: "Bea", answers: attempt.slice(1) })).status, 400);
// "My reason isn't listed" (r = -1) needs the student's own words; it is stored, trimmed and capped.
const own = (t) => attempt.map((x, i) => (i === 0 ? { ...x, r: -1, t } : x));
assert.equal((await call("POST", `/api/classes/${code}/responses`, { nickname: "Dee", answers: own("" ) })).status, 400);
assert.equal((await call("POST", `/api/classes/${code}/responses`, { nickname: "Dee", answers: own("  it keeps going " + "x".repeat(300)) })).status, 200);
assert.equal((await call("POST", `/api/classes/${code}/responses`, { nickname: "", answers: attempt })).status, 400);
assert.equal((await call("POST", "/api/classes/ZZZZZZ/responses", { nickname: "Cal", answers: attempt })).status, 404);

// Teacher: wrong or missing key is refused; right key reads the class.
assert.equal((await call("GET", `/api/classes/${code}`, undefined, { "x-teacher-key": "wrong" })).status, 403);
assert.equal((await call("GET", `/api/classes/${code}`)).status, 403);
assert.equal((await call("DELETE", `/api/classes/${code}`, undefined, { "x-teacher-key": "wrong" })).status, 403);
const read = await call("GET", `/api/classes/${code}`, undefined, { "x-teacher-key": key });
assert.equal(read.status, 200);
assert.equal(read.body.responses.length, 2);
const dee = read.body.responses.find((x) => x.nickname === "Dee").answers[0];
assert.equal(dee.r, -1);
assert.equal(dee.t.length, 200);
assert.ok(dee.t.startsWith("it keeps going"));
assert.ok(read.body.responses.some((x) => x.nickname === "Ari"));

// A class holds at most 400 attempts.
for (let i = 2; i < 400; i++) db.prepare("INSERT INTO responses (code, nickname, answers, created) VALUES (?, ?, ?, ?)").run(code, "s" + i, "[]", i);
assert.equal((await call("POST", `/api/classes/${code}/responses`, { nickname: "Late", answers: attempt })).status, 409);

// Delete removes the class and every response.
assert.equal((await call("DELETE", `/api/classes/${code}`, undefined, { "x-teacher-key": key })).status, 200);
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM responses WHERE code = ?").get(code).n, 0);
assert.equal((await call("GET", `/api/classes/${code}/public`)).status, 404);

console.log("server checks passed");
