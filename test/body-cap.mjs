// 請求內容的大小上限：沒附長度的照實際大小算，超過就停、回 413；一般請求、上傳照片、Mac 上傳照常，內容原樣交給 hub。不上網。執行：node test/body-cap.mjs
import { handlePush, handleSocial, handleFeedback, handleSync, handleMac } from "../web/push.js";
let bad = 0; const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `：${JSON.stringify(a)}，應該是 ${JSON.stringify(b)}`}`); };
// Node 送串流要多寫 duplex，Cloudflare 不用
const Req = Request; globalThis.Request = class extends Req { constructor(u, o) { super(u, o && o.body instanceof ReadableStream ? { ...o, duplex: "half" } : o); } };
let got = null; const KEY = "k".repeat(20), SHOT = "s".repeat(20);
const env = { MAC_KEY: KEY, SHOT_KEY: SHOT, PUSH: { idFromName: () => 0, get: () => ({ fetch: async (r) => { got = Buffer.from(await r.arrayBuffer()); return Response.json({ ok: true }); } }) } };
let pulled = 0;
/** 沒附長度的請求：一塊一塊送（block 大小故意不整除） */
const chunked = (buf) => { let at = 0; pulled = 0; return new ReadableStream({ pull(c) { if (at >= buf.length) return c.close(); const p = buf.subarray(at, at + 7001); at += p.length; pulled = at; c.enqueue(new Uint8Array(p)); } }); };
const hit = async (fn, path, buf, { len, auth, method = "POST" } = {}) => { got = null; const r = await fn(new Request("https://x" + path, { method, headers: { ...(auth ? { authorization: "Bearer " + auth } : {}), ...(len ? { "content-length": String(buf.length) } : {}) }, body: len ? buf : chunked(buf) }), env, path); return r.status; };
const fill = (n) => Buffer.from("片刻".repeat(Math.ceil(n / 6))).subarray(0, n);
const CASES = [["push", handlePush, "/api/push/subscribe", 60000], ["social", handleSocial, "/api/social/me", 20000], ["上傳照片", handleSocial, "/api/social/gift-upload", 5e6], ["feedback", handleFeedback, "/api/feedback/send", 8000], ["sync", handleSync, "/api/sync/put", 150000],
  ["Mac 單份", handleMac, "/api/mac/put/vs-1", 1900000, KEY], ["場次圖", handleMac, "/api/mac/put/yl-s1", 1900000, SHOT], ["testers", handleMac, "/api/mac/testers", 2000, KEY], ["fbdiff", handleMac, "/api/mac/fbdiff", 300000, KEY], ["readfail", handleMac, "/api/mac/readfail", 2000, KEY], ["zero", handleMac, "/api/mac/zero", 50000, KEY], ["todo", handleMac, "/api/mac/todo", 300000, KEY]];
for (const [n, fn, path, max, auth] of CASES) {
  const ok = fill(max), over = fill(max + 1), out = [];
  for (const len of [true, false]) { out.push(await hit(fn, path, ok, { len, auth })); out.push(!!got && got.equals(ok)); out.push(await hit(fn, path, over, { len, auth })); out.push(got === null); }
  eq(`${n}：剛好 ${max} 收下、內容一樣，多 1 就 413（有附、沒附長度）`, out, [200, true, 413, true, 200, true, 413, true]);
}
await hit(handleFeedback, "/api/feedback/send", fill(3e6)); eq("超過就停，不會整份讀完", pulled < 40000, true);
{ const big = fill(100), r = await handleSocial(new Request("https://x/a", { method: "POST", headers: { "content-length": "99999" }, body: big }), env, "/api/social/me"); eq("附的長度就超過：不讀，直接 413", r.status, 413); }
{ const r = await handleSync(new Request("https://x/a", { method: "POST" }), env, "/api/sync/qr-new"); eq("沒有內容的請求照常", [r.status, Object.keys(JSON.parse(got))], [200, ["ip", "ua"]]); }
{ const f = (h, body) => handleMac(new Request("https://x/a", { method: "POST", headers: { authorization: "Bearer " + KEY, "content-type": "multipart/form-data; boundary=x", ...h }, body }), env, "/api/mac/batch").then((r) => r.status), b = fill(5000);
  eq("Mac 整批：有附長度照常，沒附、太大都 413", [await f({ "content-length": "5000" }, b), got.equals(b), await f({}, chunked(b)), await f({ "content-length": "12000001" }, b)], [200, true, 413, 413]); }
console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
