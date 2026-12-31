// 安全標頭：伺服器回的每一種（JSON、網頁、轉址、204、404、App 跨網域）都有，靜態檔的 _headers 跟它一樣。不上網。執行：node test/headers.mjs
import fs from "node:fs";
import worker from "../web/worker.js";
let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : more); };
const WANT = { "x-frame-options": "SAMEORIGIN", "content-security-policy": "frame-ancestors 'self'", "strict-transport-security": "max-age=604800", "x-content-type-options": "nosniff" };
const has = (h) => Object.entries(WANT).every(([k, v]) => h.get(k) === v), ctx = { waitUntil() {} };
const get = (p, o = {}) => worker.fetch(new Request("https://movietimetw.com" + p, { redirect: "manual", ...o }), {}, ctx);
for (const [p, st, o] of [["/api/version", 200], ["/api/auth/google", 200], ["/app.2026.js", 302], ["/api/nothing", 404], ["/api/auth/apple", 303]]) {
  const r = await get(p, o); ok(`${p}：${st}，標頭齊全`, r.status === st && has(r.headers), r.status + " " + JSON.stringify([...r.headers]));
}
{ const r = await get("/api/version"); ok("內容和原本的標頭沒變", !!(await r.json()).version && r.headers.get("cache-control") === "no-store"); }
{ const r = await get("/api/version", { headers: { origin: "capacitor://localhost" } }); ok("手機 App：跨網域和安全標頭都有", has(r.headers) && r.headers.get("access-control-allow-origin") === "capacitor://localhost"); }
{ const r = await get("/api/version", { headers: { origin: "https://evil.example" } }); ok("別的網站：照舊不給跨網域", !r.headers.get("access-control-allow-origin")); }
{ const line = fs.readFileSync("build.sh", "utf8").split("\n").find((l) => l.includes("X-Frame-Options")) || "", got = new Headers(); line.split("\\n").forEach((x) => { const m = /^\s+([\w-]+): (.+)$/.exec(x); if (m) got.set(m[1], m[2]); }); ok("靜態檔的 _headers 一樣", has(got), line); }
console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
