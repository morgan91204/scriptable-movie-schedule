// 用手機登入電腦（QR Code）、登出其他裝置：不上網，用記憶體裡的資料庫跑伺服器。執行：node test/qr-login.mjs
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import { PushHub, handleSync } from "../web/push.js";
import { Pairs, pairDev, PAIR_KEEP } from "../web/pair.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const db = new DatabaseSync(":memory:"), kv = new Map();
const storage = {
  sql: { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } },
  get: async (k) => (Array.isArray(k) ? new Map(k.filter((x) => kv.has(x)).map((x) => [x, structuredClone(kv.get(x))])) : structuredClone(kv.get(k))),
  put: async (k, v) => void (typeof k === "object" ? Object.entries(k).forEach(([a, b]) => kv.set(a, structuredClone(b))) : kv.set(k, structuredClone(v))),
  delete: async (k) => (Array.isArray(k) ? k : [k]).forEach((x) => kv.delete(x)), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {},
  list: async ({ prefix = "", limit = 1000, startAfter = "" }) => new Map([...kv].filter(([k]) => k.startsWith(prefix) && k > startAfter).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(0, limit)),
};
const hub = new PushHub({ storage, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, { ADMIN_EMAILS: "boss@example.com" });
const env = { PUSH: { idFromName: () => "hub", get: () => hub } };
const WIN = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
let ip = "1.1.1.1";
const call = async (op, b = {}) => { const r = await handleSync(new Request("https://x.invalid/api/sync/" + op, { method: "POST", body: JSON.stringify(b), headers: { "user-agent": WIN, "cf-connecting-ip": ip } }), env, "/api/sync/" + op); return { http: r.status, ...(await r.json()) }; };
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex"), tok = (n) => sha("tok" + n), me = sha("me"), other = sha("other");
const sess = (n, uid, more = {}) => kv.set("t:" + sha(tok(n)), { uid, at: Date.now(), ...more });
sess("phone", me, { adm: "boss@example.com" }); sess("tab", me); sess("else", other); sess("key", me, { byKey: true });
const T = tok("phone"), numOf = (code) => hub.pairs.map.get(code).num;

const q = await call("qr-new", { ip: "9.9.9.9", ua: "假的" });
eq("代碼 8 個數字、祕密 64 碼", [/^\d{8}$/.test(q.code), /^[0-9a-f]{64}$/.test(q.secret)], [true, true]);
eq("來源、電腦種類由伺服器認，不收對方寫的", [hub.pairs.map.get(q.code).ip, hub.pairs.map.get(q.code).dev], ["1.1.1.1", "Windows・Chrome"]);
eq("還沒掃：等待中", (await call("qr-poll", q)).st, "wait");
eq("只有代碼、沒有祕密：問不到", (await call("qr-poll", { code: q.code, secret: "0".repeat(64) })).st, "gone");
eq("還沒打開確認頁不能直接同意", (await call("qr-ok", { token: T, code: q.code, pick: numOf(q.code) })).http, 404);
eq("沒登入不能看、不能同意", [(await call("qr-peek", { code: q.code })).http, (await call("qr-ok", { code: q.code })).http], [401, 401]);
const pk = await call("qr-peek", { token: T, code: q.code });
eq("手機看得到是哪種電腦、三個數字，不說哪個對", [pk.dev, pk.opts.length, new Set(pk.opts).size, "num" in pk, JSON.stringify(pk).includes(q.secret)], ["Windows・Chrome", 3, 3, false, false]);
const seen = await call("qr-poll", q);
eq("掃了之後電腦才拿到數字", [seen.st, pk.opts.includes(seen.num)], ["seen", true]);
eq("別的帳號不能接著用同一個", [(await call("qr-peek", { token: tok("else"), code: q.code })).http, (await call("qr-ok", { token: tok("else"), code: q.code, pick: seen.num })).http], [404, 404]);
const two = await Promise.all([1, 2].map(() => call("qr-ok", { token: T, code: q.code, pick: seen.num })));
eq("同時按兩次只發一張", two.map((r) => r.http).sort(), [200, 404]);
const got = await call("qr-poll", q), again = await call("qr-poll", q);
eq("電腦拿到登入憑證；回應掉了再問一次是同一張", [got.st, /^[0-9a-f]{64}$/.test(got.token), again.token === got.token], ["ok", true, true]);
const PC = got.token;
eq("電腦登入的是同一個帳號，資料庫只存雜湊", [kv.get("t:" + sha(PC)).uid === me, [...kv].some(([k, v]) => (k + JSON.stringify(v)).includes(PC))], [true, false]);
eq("管理員的手機、沒打開開關：電腦沒有管理員權限", [(await call("who", { token: T })).admin, (({ admin, ways, qr }) => [admin, ways, qr])(await call("who", { token: PC }))], [true, [false, null, 1]]);
eq("電腦進不了管理員功能", (await call("users", { token: PC, body: {} })).http, 403);
eq("電腦不能改登入方式、不能再同意別台", [(await call("link", { token: PC })).http, (await call("unlink", { token: PC })).http, (await call("qr-peek", { token: PC, code: "00000000" })).http, (await call("qr-ok", { token: PC, code: "00000000" })).http], [403, 403, 403, 403]);
eq("管理金鑰登入的也不能同意", (await call("qr-peek", { token: tok("key"), code: "00000000" })).http, 403);
eq("電腦可以讀寫設定", [(await call("put", { token: PC, data: { a: 1 } })).ok, (await call("get", { token: T })).data], [true, { a: 1 }]);

// 管理員在手機上打開「電腦也可以用管理員專區」
const pair = async (phone, more = {}) => { const n = await call("qr-new"), k = await call("qr-peek", { token: phone, code: n.code }), r = await call("qr-ok", { token: phone, code: n.code, pick: numOf(n.code), ...more }); return { can: k.adm, adm: r.adm, token: (await call("qr-poll", n)).token }; };
const social = async (token) => (await (await hub.fetch(new Request("https://hub/social/me", { method: "POST", body: JSON.stringify({ token }) }))).json()).admin === true;
const A = await pair(T, { adm: true }), AK = "t:" + sha(A.token);
eq("打開了：電腦有管理員權限，同步和社群兩邊都認", [A.can, A.adm, (await call("who", { token: A.token })).admin, await social(A.token), await social(PC)], [1, 1, true, true, false]);
eq("期限 12 小時", Math.round((kv.get(AK).admTill - kv.get(AK).at) / 60e3), 720);
eq("電腦可以看管理員名單，不能加人、移除", [(await call("admins", { token: A.token, body: { op: "list" } })).http, (await call("admins", { token: A.token, body: { op: "add", email: "x@example.com" } })).http, (await call("admins", { token: A.token, body: { op: "remove", email: "x@example.com" } })).http, kv.get("admins")], [200, 403, 403, undefined]);
eq("有管理員權限的電腦一樣不能改登入方式、不能同意別台", [(await call("link", { token: A.token })).http, (await call("qr-peek", { token: A.token, code: "00000000" })).http], [403, 403]);
kv.set(AK, { ...kv.get(AK), admTill: Date.now() - 1 });
eq("過了期限：管理員權限沒了，帳號還登入著", [(await call("who", { token: A.token })).ok, (await call("who", { token: A.token })).admin, await social(A.token), (await call("users", { token: A.token, body: {} })).http], [true, false, false, 403]);
const N = await pair(tok("tab"), { adm: true });
eq("不是管理員的手機：沒有開關，硬送也不給", [N.can, N.adm, (await call("who", { token: N.token })).admin, "adm" in kv.get("t:" + sha(N.token))], [undefined, undefined, false, false]);
kv.set("admins", ["helper@example.com"]); sess("helper", other, { adm: "helper@example.com" });
const H = await pair(tok("helper"), { adm: true }), before = (await call("who", { token: H.token })).admin; kv.set("admins", []);
eq("移出管理員名單：電腦的權限立刻沒了", [before, (await call("who", { token: H.token })).admin], [true, false]); kv.delete("admins");

const w = await call("qr-new"); await call("qr-peek", { token: T, code: w.code });
const wrong = hub.pairs.map.get(w.code).opts.find((n) => n !== numOf(w.code));
eq("選錯數字就作廢，改選對的也不行", [(await call("qr-ok", { token: T, code: w.code, pick: wrong })).http, (await call("qr-ok", { token: T, code: w.code, pick: numOf(w.code) })).http, (await call("qr-poll", w)).st], [409, 404, "no"]);
const c = await call("qr-new"); await call("qr-peek", { token: T, code: c.code });
await call("qr-no", { token: tok("else"), code: c.code });
eq("別人不能取消", (await call("qr-poll", c)).st, "seen");
await call("qr-no", { token: T, code: c.code });
eq("手機按取消，電腦看得到", (await call("qr-poll", c)).st, "no");

eq("登出其他裝置：這台留著，其他失效，別的帳號不動", [(await call("out-others", { token: T })).ok, (await call("who", { token: T })).ok, (await call("who", { token: PC })).http, (await call("who", { token: tok("tab") })).http, (await call("who", { token: tok("else") })).ok], [true, true, 401, 401, true]);
eq("登出其他裝置之後，還沒拿走的憑證也作廢", (await call("qr-poll", q)).st, "gone");
const z = await call("qr-new"); await call("qr-peek", { token: T, code: z.code });
await call("wipe", { token: T });
eq("刪除帳號：等待中的也作廢", (await call("qr-poll", z)).st, "gone");

// 期限、次數（直接問 Pairs，時間自己給）
const P = new Pairs(), t0 = 1e12, a = P.make("a", WIN, t0);
eq("2 分鐘前還能用、過了就不行", [P.poll(a.code, a.secret, t0 + PAIR_KEEP - 1).st, P.poll(a.code, a.secret, t0 + PAIR_KEEP).st, P.peek(a.code, "u", t0 + PAIR_KEEP).status], ["wait", "gone", 404]);
for (let i = 0; i < 8; i++) P.make("b", WIN, t0);
eq("同一個來源同時最多 8 組，過期後又可以", [P.make("b", WIN, t0), !!P.make("c", WIN, t0), !!P.make("b", WIN, t0 + PAIR_KEEP + 1)], [null, true, true]);
let last; for (let i = 0; i < 11; i++) last = P.peek("x" + i, "guess", t0);
eq("一直猜代碼：第 11 次擋下來，10 分鐘後恢復", [last.status, P.peek("x", "guess", t0 + 601e3).status], [429, 404]);
eq("認得出常見的電腦", [pairDev("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15"), pairDev(WIN + " Edg/140.0"), pairDev("<b>")], ["Mac・Safari", "Windows・Edge", "電腦"]);
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
