// Android App 的通知（Google 推播）：簽名、送出的內容、失效判斷、訂閱（不上網，Google 是假的）。執行：node test/fcm.mjs
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import { PushHub, fcmBody, fcmChannel, fcmSend } from "../web/push.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    要是 ${JSON.stringify(want)}`)); };
const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const env = { FCM_SA: JSON.stringify({ project_id: "demo", client_email: "x@demo.invalid", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) }), FCM_WAIT_TEST: 1 };
let sent = [], tokens = 0, reply = { status: 200, body: "{}" };
globalThis.fetch = async (u, o = {}) => {
  if (u === "https://oauth2.googleapis.com/token") {
    tokens++;
    const jwt = new URLSearchParams(o.body).get("assertion").split(".");
    const good = crypto.verify("sha256", Buffer.from(jwt[0] + "." + jwt[1]), publicKey, Buffer.from(jwt[2], "base64url"));
    const c = JSON.parse(Buffer.from(jwt[1], "base64url"));
    return good && c.scope.endsWith("firebase.messaging") ? Response.json({ access_token: "tk", expires_in: 3600 }) : new Response("no", { status: 400 });
  }
  sent.push({ u, auth: o.headers.authorization, b: JSON.parse(o.body) });
  return new Response(reply.body, { status: reply.status });
};
const TOK = "abc_DEF-1:" + "x".repeat(140), AT = "https://fcm.googleapis.com/app/" + TOK, sub = { endpoint: AT };
const note = { title: "《片》開放場次了", body: "點開看時刻", url: "/?m=1", tag: "open:片" };
eq("沒有金鑰：不送、回 0", await fcmSend(sub, note, {}), 0);
eq("送得出去", await fcmSend(sub, note, env), 200);
eq("送到自己的專案、帶通行證", [sent[0].u, sent[0].auth], ["https://fcm.googleapis.com/v1/projects/demo/messages:send", "Bearer tk"]);
eq("內容全是字串、只送資料", [sent[0].b.message.token, sent[0].b.message.data, "notification" in sent[0].b.message], [TOK, { title: note.title, body: note.body, url: note.url, tag: note.tag, ch: "films" }, false]);
await fcmSend(sub, note, env); eq("通行證重複用", tokens, 1);
const st = async (status, body) => { reply = { status, body }; return fcmSend(sub, note, env); };
eq("App 移除了：失效", await st(404, '{"error":{"details":[{"errorCode":"UNREGISTERED"}]}}'), 410);
eq("代號本身不對：失效", await st(400, '{"error":{"message":"The registration token is not a valid FCM registration token"}}'), 410);
eq("我們送錯內容、專案不對、沒權限：不可以刪訂閱", [await st(400, '{"error":{"message":"Invalid data"}}'), await st(404, "Not Found"), await st(403, "SENDER_ID_MISMATCH")], [400, 400, 403]);
reply = { status: 200, body: "{}" };
eq("類別", ["reply:a", "mention:a", "post:a", "social:digest", "news:1", "fb:1", "admin:x", "admin-todo", "news-test", "week:1", "rel:a", "test", "ppl:1"].map(fcmChannel), ["social", "social", "social", "social", "news", "news", "news", "news", "news", "films", "films", "films", "films"]);
eq("太長的切掉（整包 4 KB 以內）", Buffer.byteLength(JSON.stringify(fcmBody(TOK, { title: "字".repeat(999), body: "字".repeat(9999), url: "/", tag: "t" }).message.data)) < 4096, true);

const db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } };
const kv = new Map();
const storage = { sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)), delete: async (k) => kv.delete(k), setAlarm: async () => {}, list: async ({ prefix }) => new Map([...kv].filter(([k]) => k.startsWith(prefix))) };
const hub = new PushHub({ storage, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, env);
const call = async (p, b) => { const r = await hub.fetch(new Request("https://x.invalid" + p, { method: "POST", body: JSON.stringify(b) })); return { st: r.status, ...(await r.json()) }; };
eq("訂閱：不用網頁推播的金鑰", (await call("/subscribe", { subscription: { endpoint: AT, keys: {} }, prefs: { open: true } })).st, 200);
eq("位址不像裝置代號的不收", (await call("/subscribe", { subscription: { endpoint: "https://fcm.googleapis.com/app/abc", keys: {} }, prefs: {} })).st, 400);
sent = []; eq("測試通知送得到", [(await call("/test", { endpoint: AT })).ok, sent.length], [true, 1]);
reply = { status: 404, body: '"UNREGISTERED"' };
const subs = () => [...kv.keys()].filter((k) => k.startsWith("s:"));
sent = []; const early = await call("/test", { endpoint: AT });
eq("剛訂閱就說失效：再送一次、訂閱先留著", [early.ok, early.gone, sent.length, subs().length], [false, undefined, 2, 1]);
kv.set(subs()[0], { ...kv.get(subs()[0]), at: Date.now() - 3600e3 });
eq("失效的訂閱拿掉", [(await call("/test", { endpoint: AT })).gone, [...kv.keys()].filter((k) => k.startsWith("s:")).length], [true, 0]);
eq("同一台再開 App：照常收下", (await call("/subscribe", { subscription: { endpoint: AT, keys: {} }, prefs: { open: true } })).gone, undefined);
console.log(bad ? `\n${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
