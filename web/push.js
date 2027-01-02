import { meetSweep } from "./meet.js";
import { Pairs } from "./pair.js";
import { DEPLOYED } from "./version.js";
import { flowState } from "./flows.js";
import { DATA_FLOWS, flowLate } from "../src/flows.ts";
import { stripEventWords } from "../src/event-name.ts";
import { evNote, evPlan, evRows, evScope } from "./push-ev.js";
import { monthPushLine } from "./month.js";
import { noTv, okShows } from "../tools/tv-core.mjs";
import { tvDue } from "./tv.js";
import { social, filmCan, wipeRows, noteOf, filmFresh, filmLate, tmdbSweep, holdFlush, growth, usageMore, adminCards, filmNames, socialAdmin, socialInit, filmAudit, fidApply, filmMove, moveNote, fidRetag, aliasDrop, mergePlan, mergeLogAdd, mergeLogOf, mergeLogList, mergeUndo, mergeForget } from "./social.js";
// 收藏電影通知（Web Push）：使用者在設定開啟後，瀏覽器會給一組「推送位址」，連同他開啟通知的那幾部片存在這裡；
// 每小時檢查一次（見 worker.js 的 scheduled），條件成立就推一則通知：
//   open  開放場次了：片單上出現這部片（之前沒有）
//   rel   上映了：這部片開始有「今天」的場次
//   end   快下檔了：曾經有十間以上的影城在放，現在剩三間以下
//   fest  影展開始了：收藏的影展片所屬的影展到了開始日
// 判斷用的資料是伺服器排程整理好的 notify.json（data 分支，見 tools/notify.mjs），這裡不自己讀影城網站。
// 存的東西只有：推送位址與金鑰（瀏覽器產生的，對應不到個人）、要通知的片名、通知種類、哪些通知已經發過。
// 推送本身照 Web Push 標準：內容用對方瀏覽器的公鑰加密（RFC 8291 aes128gcm），用我們的 VAPID 金鑰簽名（RFC 8292）。

export const VAPID_PUBLIC = "BDfhQ0EgMXZddvvO-aD_W2j2HfsITHXglfhaXNOJH0Xw8BYnKnhUSHwM5NUj1M1lISXr-d6V6WPFNKDfMVVddNk";
const SUBJECT = "https://movietimetw.com/about/"; // 推送服務出問題時可以找到我們的地方
const NOTIFY_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/notify.json";
// 只接受各家瀏覽器的推送服務，其他網址一律不送（不讓這個端點被拿去打別的網站）
const PUSH_HOSTS = [/\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^android\.googleapis\.com$/];
const QR_ADM = 12 * 3600e3; // 用 QR Code 登入的電腦，管理員權限給多久（使用者定的，2026-12-31）
const KINDS = ["open", "rel", "end", "fest", "favc", "ev", "fmt", "pre", "rate", "week", "flist", "cweek", "reply", "follow", "admin", "news", "ppl"]; // ppl = 收藏的影人有新片（見 peoplePlan）； news = 站長公告（沒特別關掉就算開著）； reply、follow = 有人回覆我的貼文、有人追蹤我（事情發生當下就推，見 socialPush）
// 跟著收藏的片走的通知（依序判斷）；week、flist 是不用收藏也會發的
const FAV_KINDS = ["open", "rel", "pre", "ev", "favc", "fmt", "rate", "end", "fest"];
const FORMATS = ["IMAX", "杜比", "4DX", "MX4D", "ScreenX", "巨幕", "LED", "頂級廳", "3D"];

const RATINGS_WAIT = 5 * 60e3; // 管理員認定歷年電影後等多久才啟動資料流程（這段時間內認定的一起查）
/** 這次認定要不要另外跑「歷年評分」（ratings.yml）：App 會說這部片在不在年度總表、編號有沒有變（yr）；舊版 App 沒帶的，上映年是今年以前的才跑 */
export const ratingsWant = (b, year = new Date().getUTCFullYear()) => !!(b && b.im) && (typeof b.yr === "boolean" ? b.yr : Number(b.im.ry) > 0 && Number(b.im.ry) < year);

const enc = new TextEncoder();
const b64u = (buf) => { let s = ""; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb64u = (s) => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const cat = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}

/** 把通知內容加密成推送服務要的格式（RFC 8291，aes128gcm）。p256dh、auth 是對方瀏覽器給的公鑰與驗證碼 */
export async function encryptPayload(text, p256dh, auth) {
  const ua = unb64u(p256dh), authSecret = unb64u(auth);
  const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, pair.privateKey, 256));
  const ikm = await hkdf(authSecret, shared, cat(enc.encode("WebPush: info\0"), ua, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(enc.encode(text), new Uint8Array([2])))); // 結尾的 2 = 最後一段
  const head = new Uint8Array(21);
  head.set(salt, 0);
  new DataView(head.buffer).setUint32(16, 4096);
  head[20] = asPub.length;
  return cat(head, asPub, body);
}
/** VAPID 簽名（RFC 8292）：告訴推送服務「這則是我們這個網站送的」。私鑰只存在 Worker 的密鑰 VAPID_JWK 裡 */
async function vapidHeader(endpoint, env) {
  const key = await crypto.subtle.importKey("jwk", JSON.parse(env.VAPID_JWK), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const part = (o) => b64u(enc.encode(JSON.stringify(o)));
  const unsigned = part({ typ: "JWT", alg: "ES256" }) + "." + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SUBJECT });
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(unsigned));
  return `vapid t=${unsigned}.${b64u(sig)}, k=${VAPID_PUBLIC}`;
}
// ── iOS App 的通知（Apple 推播，APNs）──
// App 交來的「推送位址」是 Apple 推播的網址（…/3/device/<裝置代號>），其他資料（要通知哪些、勿擾時段…）跟網頁推播存同一份。
// 金鑰（APNS_KEY_P8、APNS_KEY_ID、APNS_TEAM_ID）只存在 Worker 的加密設定，用 set-apns-key.yml 設定；沒設定就送不出去（回 0）。
const APNS_TOPIC = "com.movietimetw.app";
const APNS_RE = /^https:\/\/api\.push\.apple\.com\/3\/device\/[0-9a-f]{64,200}$/;
const isApns = (endpoint) => APNS_RE.test(String(endpoint || ""));
let apnsJwt = { t: "", at: 0, kid: "" };
let apnsStore = null; // PushHub 的儲存空間：簽名也存一份在那裡，伺服器重新啟動後接著用（Apple 規定 20 分鐘內不能換簽名）
const apnsReady = (env) => !!(env && env.APNS_KEY_P8 && env.APNS_KEY_ID && env.APNS_TEAM_ID);
/** Apple 要的簽名（ES256）；同一把至少用 20 分鐘才能換（Apple 的規定），這裡 40 分鐘換一次 */
async function apnsToken(env) {
  const kid = String(env.APNS_KEY_ID || ""), iss = String(env.APNS_TEAM_ID || ""), pem = String(env.APNS_KEY_P8 || "");
  if (!kid || !iss || !pem) return "";
  const fresh = (j) => j && j.t && j.kid === kid && Date.now() - j.at < 40 * 60e3;
  if (fresh(apnsJwt)) return apnsJwt.t;
  if (apnsStore) { const kept = await apnsStore.get("apns:jwt").catch(() => null); if (fresh(kept)) { apnsJwt = kept; return kept.t; } }
  const der = Uint8Array.from(atob(pem.replace(/-----[A-Z ]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const part = (o) => b64u(enc.encode(JSON.stringify(o)));
  const unsigned = part({ alg: "ES256", kid }) + "." + part({ iss, iat: Math.floor(Date.now() / 1000) });
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(unsigned));
  apnsJwt = { t: `${unsigned}.${b64u(sig)}`, at: Date.now(), kid };
  if (apnsStore) await apnsStore.put("apns:jwt", apnsJwt).catch(() => null);
  return apnsJwt.t;
}
/** 通知內容轉成 Apple 的格式：網址、種類放在自訂欄位，App 點通知時照它開頁（web/shim.ts） */
export function apnsBody(note) {
  const tag = String(note.tag || "");
  const aps = { alert: { title: String(note.title || "片刻"), body: String(note.body || "") }, sound: "default" };
  if (typeof note.badge === "number" && note.badge >= 0) aps.badge = Math.floor(note.badge);
  if (tag) aps["thread-id"] = tag.split(":")[0].slice(0, 40);
  return { aps, url: String(note.url || "/"), tag, ...(note.at ? { at: note.at } : {}) }; // at = 送出的時間：App 的通知紀錄用它當收到的時間、也用它認同一則
}
async function apnsSend(sub, note, env) {
  const jwt = await apnsToken(env);
  if (!jwt) return 0;
  const headers = { authorization: "bearer " + jwt, "apns-topic": APNS_TOPIC, "apns-push-type": "alert", "apns-priority": "10", "apns-expiration": String(Math.floor(Date.now() / 1000) + 86400), "content-type": "application/json" };
  const tag = String(note.tag || "");
  if (tag && enc.encode(tag).length <= 64) headers["apns-collapse-id"] = tag; // 同一種通知的新一則蓋掉舊的（跟網頁推播的 tag 一樣）
  const r = await fetch(sub.endpoint, { method: "POST", headers, body: JSON.stringify(apnsBody(note)) });
  if (r.status === 400 || r.status === 403) {
    // 裝置代號不對（重灌、換成開發版）當成失效；簽名過期就丟掉重簽，下次再送。
    // 金鑰或 App 代號設錯（InvalidProviderToken、DeviceTokenNotForTopic）是我們這邊的問題：不算裝置失效、也不重簽
    const why = await r.json().then((j) => String((j && j.reason) || ""), () => "");
    if (why === "BadDeviceToken") return 410;
    if (why === "ExpiredProviderToken") { apnsJwt = { t: "", at: 0, kid: "" }; if (apnsStore) await apnsStore.delete("apns:jwt").catch(() => null); }
  }
  return r.status;
}
// ── Android App 的通知（Google 推播，FCM）──
// App 交來的「推送位址」寫成 https://fcm.googleapis.com/app/<裝置代號>（只是記號，實際送到下面的 v1 介面），其他跟網頁推播存同一份。
// 只送資料、由 App 自己顯示（android/…/Notes.java）：名稱、圖示、類別都是片刻的，App 留得下紀錄。
// 金鑰（FCM_SA：Firebase 服務帳戶的 JSON，只有送推播的權限）只存在 Worker 的加密設定，用 set-fcm-key.yml 設定；沒設定就送不出去（回 0）。
const FCM_RE = /^https:\/\/fcm\.googleapis\.com\/app\/([A-Za-z0-9_:-]{100,400})$/;
const isFcm = (endpoint) => FCM_RE.test(String(endpoint || ""));
const isApp = (endpoint) => isApns(endpoint) || isFcm(endpoint); // 手機 App：沒有網頁推播的加密金鑰
const appReady = (endpoint, env) => (isApns(endpoint) ? apnsReady(env) : !!(env && env.FCM_SA));
let fcmAuth = { t: "", till: 0 };
/** Google 要的通行證：用服務帳戶的金鑰簽名（RS256）去換，一張用 1 小時 */
async function fcmToken(env, sa) {
  if (fcmAuth.t && fcmAuth.till > Date.now()) return fcmAuth.t;
  const der = Uint8Array.from(atob(String(sa.private_key).replace(/-----[A-Z ]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const part = (o) => b64u(enc.encode(JSON.stringify(o))), now = Math.floor(Date.now() / 1000);
  const unsigned = part({ alg: "RS256", typ: "JWT" }) + "." + part({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 });
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(unsigned));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${b64u(sig)}` }).toString() });
  const j = r.ok ? await r.json().catch(() => null) : null;
  if (!j || !j.access_token) return "";
  fcmAuth = { t: String(j.access_token), till: Date.now() + (Math.min(3600, Number(j.expires_in) || 3600) - 300) * 1000 };
  return fcmAuth.t;
}
/** 這一則放在 Android 的哪個通知類別（手機的設定裡可以各自開關）：社群、片刻公告，其餘都是電影 */
export const fcmChannel = (tag) => (/^(reply|mention|post|follow|request|accepted|invite|meet|social):|^digest$/.test(tag) ? "social" : /^(news|fb:|admin)/.test(tag) ? "news" : "films");
/** 通知內容轉成 Google 的格式：data 的值一律要是字串；整包上限 4 KB */
export function fcmBody(token, note) {
  const tag = String(note.tag || "").slice(0, 200);
  return { message: { token, data: { title: String(note.title || "片刻").slice(0, 200), body: String(note.body || "").slice(0, 900), url: String(note.url || "/").slice(0, 500), tag, ch: fcmChannel(tag) }, android: { priority: "HIGH", ttl: "86400s" } } };
}
export async function fcmSend(sub, note, env) {
  const st = await fcmOnce(sub, note, env);
  if (st !== 410 || !sub.at || Date.now() - sub.at > FCM_FRESH) return st;
  // 剛訂閱的裝置：代號是手機剛向 Google 要到的，Google 有時要過幾秒才認得。等一下再送一次，還是不行也先不當成失效（訂閱留著）
  await new Promise((r) => setTimeout(r, env.FCM_WAIT_TEST || 4000));
  const again = await fcmOnce(sub, note, env);
  return again === 410 ? 503 : again;
}
const FCM_FRESH = 10 * 60e3;
async function fcmOnce(sub, note, env) {
  if (!env || !env.FCM_SA) return 0;
  const sa = JSON.parse(env.FCM_SA), t = await fcmToken(env, sa);
  if (!t) return 0;
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/messages:send`, { method: "POST", headers: { authorization: "Bearer " + t, "content-type": "application/json" }, body: JSON.stringify(fcmBody(FCM_RE.exec(sub.endpoint)[1], note)) });
  if (r.status === 401) fcmAuth = { t: "", till: 0 };
  if (r.ok || r.status === 401 || r.status === 403 || r.status === 429 || r.status >= 500) return r.status; // 403 是我們的設定問題，不算裝置失效
  // 代號失效（移除 App、清掉資料）是 UNREGISTERED；代號本身不對是 400 指到 message.token。其他的 404、400 是我們送錯，不可以把訂閱刪掉
  const why = await r.text().catch(() => "");
  return /"UNREGISTERED"/.test(why) || (r.status === 400 && /message\.token|registration token/.test(why)) ? 410 : 400;
}
/** 送一則通知；回傳推送服務的狀態碼（404、410 = 這個位址已經失效，要刪掉） */
async function send(sub, note, env) {
  if (isApns(sub.endpoint)) return apnsSend(sub, note, env);
  if (isFcm(sub.endpoint)) return fcmSend(sub, note, env);
  const body = await encryptPayload(JSON.stringify(note), sub.keys.p256dh, sub.keys.auth);
  const r = await fetch(sub.endpoint, {
    method: "POST",
    headers: { "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: "86400", urgency: "normal", authorization: await vapidHeader(sub.endpoint, env) },
    body,
  });
  return r.status;
}

// env.PUSH_TEST_ORIGIN：只有本機測試時設（假的推送服務的網址開頭）；正式環境沒有這個變數，只收上面那幾家推送服務
const okEndpoint = (u, env) => { try { if (env && env.PUSH_TEST_ORIGIN && String(u).startsWith(env.PUSH_TEST_ORIGIN)) return true; const x = new URL(u); return x.protocol === "https:" && PUSH_HOSTS.some((re) => re.test(x.hostname)); } catch (_) { return false; } };
const idOf = async (endpoint) => b64u(await crypto.subtle.digest("SHA-256", enc.encode(endpoint))).slice(0, 32);
const GONE_KEEP = 7 * 864e5; // 失效位址的記號留幾天
const BC_DAY = 6; // 站長一天最多發幾則（對象不同的可以分開發）
const NOTE_KEEP = 30 * 864e5; // 送到 iPhone App 的通知紀錄最多留多久（隱私權政策寫的天數）
const SOCIAL_TAG = /^(reply|mention|post|follow|request|accepted|invite|meet|social):/; // 社群通知：另外存在 activity（跟 src/main.tsx 的 SOCIAL_TAG 同一套）
const BC_EACH = 2; // 同一台裝置一天最多收到幾則站長公告（跟使用者說好的上限）
const BC_NOTICE_DAYS = 7; // App 裡的公告卡片顯示幾天
const BC_TEST = "/?tab=apptest";
const BC_URLS = ["/", "/?tab=now", "/?tab=soon", "/?tab=past", "/?tab=fest", "/?tab=social", "/?tab=activity", "/?tab=diary", "/?tab=year", "/?tab=month", "/?tab=notify", "/?tab=log", "/test/"]; // 公告點了可以開的頁（要跟 App 的清單一樣）
const BC_AUDS = ["all", "in", "out", "diary", "empty", "year", "new", "fav"]; // 發給誰
// Cloudflare 官方的請求數（管理員專區「用量」）：伺服器自己數的會漏（計數先放記憶體，程式被回收時還沒寫進去的就不見了），
// 帳單照的是 Cloudflare 這份。金鑰 CF_STATS_TOKEN 只有「讀帳號統計」的權限（set-cf-stats-key.yml 設定），沒設就不顯示。讀到的記 10 分鐘
const CF_ACCOUNT = "817e94b26f15cb4cedfde46021b6f0fe";
// 免費方案每天的額度（世界標準時間換日＝台灣早上 8 點）：伺服器請求、資料庫（Durable Objects）請求、資料庫讀取列數、寫入列數。
// 用量頁的百分比和下面的用量提醒都照這一份（跟著 usage 的回應傳給 App，App 不另外寫一份）
// https://developers.cloudflare.com/durable-objects/platform/pricing/ ・ https://developers.cloudflare.com/workers/platform/limits/
const CF_LIMITS = { req: 100000, dobj: 100000, rr: 5000000, rw: 100000 };
const CF_WARN = 60, CF_URGENT = 80; // 用到額度的幾 % 發「提醒」、「緊急」
let cfStatsMem = { at: 0, data: null };
let cfRowsOff = 0; // 讀寫列數那一份查不到（金鑰沒有權限、欄位改名）：這個時間以前只查原本的請求數，舊的數字照常顯示
async function cfStats(env) {
  if (!env || !env.CF_STATS_TOKEN) return null;
  if (cfStatsMem.data && Date.now() - cfStatsMem.at < 10 * 60e3) return cfStatsMem.data;
  const from = new Date(Date.now() - 13 * 864e5).toISOString().slice(0, 10), to = new Date().toISOString().slice(0, 10);
  const f = `filter:{date_geq:"${from}",date_leq:"${to}"}`;
  // p＝各資料庫（namespace）每天讀、寫了幾列（SQLite）；d 多帶 scriptName、namespaceId，用來認 p 的那個資料庫是哪一支伺服器的
  const query = (rows) => `{viewer{accounts(filter:{accountTag:"${CF_ACCOUNT}"}){w:workersInvocationsAdaptive(limit:200,${f}){sum{requests} dimensions{date scriptName}} d:durableObjectsInvocationsAdaptiveGroups(limit:1000,${f}){sum{requests} dimensions{date scriptName namespaceId}}${rows ? ` p:durableObjectsPeriodicGroups(limit:1000,${f}){sum{rowsRead rowsWritten} dimensions{date namespaceId}}` : ""}}}}`;
  const ask = async (rows) => {
    const r = await fetch("https://api.cloudflare.com/client/v4/graphql", { method: "POST", headers: { authorization: "Bearer " + env.CF_STATS_TOKEN, "content-type": "application/json" }, body: JSON.stringify({ query: query(rows) }), signal: AbortSignal.timeout(8000) }); // 要有逾時：每小時發通知前會先問這裡，卡住的話整輪通知都跟著等
    if (!r.ok) return { a: null, no: false }; // 502、429 這類暫時的失敗：不算「查不到」
    const j = await r.json();
    const a = (j && j.data && j.data.viewer && j.data.viewer.accounts && j.data.viewer.accounts[0]) || null;
    // no＝Cloudflare 明確說這份查不了（回的格式正確，但 data 是空的或帶 errors：沒有權限、欄位改名）
    return { a, no: !a && !!j && typeof j === "object" && (j.data === null || (Array.isArray(j.errors) && j.errors.length > 0)) };
  };
  try {
    const rows = Date.now() > cfRowsOff;
    // 連不上、逾時、回的不是 JSON 都只是這一輪沒查到（丟例外 → 下面回上次的數字），下一輪照常帶列數再問；
    // 只有 Cloudflare 明確拒絕帶列數的那一份才退回原本的查法，6 小時後再試——不然一次斷線就 6 小時看不到讀寫列數、也不會提醒
    let { a, no } = await ask(rows);
    if (!a && rows && no) { cfRowsOff = Date.now() + 6 * 3600e3; a = (await ask(false)).a; }
    if (!a) return cfStatsMem.data;
    const out = {}; // 日期 → { app, ratings, other, dobj, rr, rw, rrA, rwA }（rr／rw＝讀、寫列數，查不到就沒有這幾欄；rrA／rwA＝其中網頁版這一支的）
    const day = (d) => out[d] || (out[d] = { app: 0, ratings: 0, other: 0, dobj: 0 });
    for (const x of a.w || []) { const o = day(x.dimensions.date), n = Number(x.sum.requests) || 0; if (x.dimensions.scriptName === "app") o.app += n; else if (x.dimensions.scriptName === "movie-ratings") o.ratings += n; else o.other += n; }
    const owner = {}; // 資料庫 → 哪一支伺服器的（照請求數最多的那一支）
    for (const x of a.d || []) { const n = Number(x.sum.requests) || 0, ns = x.dimensions.namespaceId, o = owner[ns] || (owner[ns] = {}); day(x.dimensions.date).dobj += n; o[x.dimensions.scriptName] = (o[x.dimensions.scriptName] || 0) + n; }
    const isApp = (ns) => { const o = owner[ns] || {}; return Object.keys(o).sort((x, y) => o[y] - o[x])[0] === "app"; };
    for (const x of a.p || []) {
      const o = day(x.dimensions.date), r = Number(x.sum.rowsRead) || 0, w = Number(x.sum.rowsWritten) || 0;
      o.rr = (o.rr || 0) + r; o.rw = (o.rw || 0) + w;
      if (isApp(x.dimensions.namespaceId)) { o.rrA = (o.rrA || 0) + r; o.rwA = (o.rwA || 0) + w; }
    }
    cfStatsMem = { at: Date.now(), data: out };
    return out;
  } catch (_) { return cfStatsMem.data; }
}
/** 某一天的四個用量各用了額度的幾 %（查不到的那一項不列） */
function cfUsage(c) {
  if (!c) return [];
  return [["req", "伺服器請求", "個", (c.app || 0) + (c.ratings || 0) + (c.other || 0)], ["dobj", "資料庫請求", "個", c.dobj], ["rr", "資料庫讀取", "列", c.rr], ["rw", "資料庫寫入", "列", c.rw]]
    .filter((x) => typeof x[3] === "number").map(([k, label, unit, n]) => ({ k, label, unit, n, pct: (n / CF_LIMITS[k]) * 100 }));
}
/** 開通知的裝置是哪一種：從推送服務的網址看（iPhone App 直接走 Apple 的推播，網頁版走 web.push） */
/** 收藏、待看的排行：同一個片名底下大家收的是不是同一部片。只認正式的電影編號（tt…／tm…），暫時的 k:片名｜年 不算 */
const favFilm = (o, x) => { const f = String((x && x.fid) || ""), y = Number(x && x.y) || 0; if (/^(tt\d{6,10}|tm\d{1,9})$/.test(f)) (o.ids || (o.ids = {}))[f] = y || (o.ids && o.ids[f]) || 0; };
/** 都是同一部才附編號（點得開）；混了不同的標 mix，畫面寫「同名的片合在一起算」 */
const favOne = (o) => { const ids = Object.keys(o.ids || {}), ys = new Set(ids.map((i) => o.ids[i])); if (!ids.length) return {}; if (ids.length > 1 && (ys.size > 1 || ys.has(0))) return { mix: 1 }; const fid = ids.find((i) => i.startsWith("tt")) || ids[0]; return { fid, ...(o.ids[fid] ? { y: o.ids[fid] } : {}) }; };
/** 排行上同一部片只列一筆，規則跟 App 的 favSame 一樣：電影編號相同，或片名只差「特別場」這類場次種類（兩邊編號不同的不併）。
 *  影展片、黑白版、連映各算各的。by＝片名鍵 → { label, who（哪幾個帳號，同一個人兩種片名都收只算一人）, ids, alone } */
export function favMerge(by) {
  const out = new Map(), byId = new Map(), idsOf = (o) => Object.keys(o.ids || {});
  // 片名鍵已經去掉標點，直接去掉場次種類的字；「元旦場」這種要有空格隔開才認得的，改從片名去
  const plainOf = (k, o) => { if (o.alone) return k; const p = stripEventWords(k); if (p !== k) return p; const t = stripEventWords(o.label); return t === o.label ? k : t.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase() || k; };
  const rows = [...by.entries()].map(([k, o]) => ({ k, o, plain: plainOf(k, o) })).sort((a, b) => Number(a.plain !== a.k) - Number(b.plain !== b.k) || b.o.who.size - a.o.who.size); // 不帶場次種類的、人多的當代表
  for (const { k, o, plain } of rows) {
    const ids = idsOf(o), one = !o.alone && ids.length === 1 ? ids[0] : "";
    let to = one && byId.has(one) ? byId.get(one) : "";
    if (!to && plain !== k && out.has(plain)) { const had = idsOf(out.get(plain)); if (!out.get(plain).alone && (!ids.length || !had.length || ids.some((i) => had.includes(i)))) to = plain; }
    if (!to) {
      to = plain !== k && !out.has(plain) ? plain : k;
      out.set(to, { label: to === k ? o.label : stripEventWords(o.label), who: new Set(), alone: o.alone, ...(o.fest ? { fest: o.fest } : {}) });
    }
    const g = out.get(to);
    for (const w of o.who) g.who.add(w);
    for (const i of ids) (g.ids || (g.ids = {}))[i] = o.ids[i] || (g.ids && g.ids[i]) || 0;
    if (one && !byId.has(one) && idsOf(g).length === 1) byId.set(one, to);
  }
  return out;
}
const pushPlat = (ep) => { if (isFcm(ep)) return "android"; try { const h = new URL(ep).hostname; return h === "api.push.apple.com" ? "ios" : /apple\.com$/.test(h) ? "apple" : /googleapis\.com$/.test(h) ? "google" : /mozilla\.com$/.test(h) ? "firefox" : /windows\.com$/.test(h) ? "windows" : "other"; } catch (_) { return "other"; } };
/** Mac Mini 連續幾輪讀不到要通知哪幾件（只算、不發；測試 test/mac-alert.mjs）。idx＝每個來源最後讀到的時間，sent＝已經通知過、還沒恢復的 { 代號: 通知時間 }。
 *  約 65 分鐘一輪：整台沒回報、用 Safari 讀的全部停了＝超過 4 小時（漏了三輪）；單獨一間＝超過 12 小時（偶爾幾輪讀不到很常見，不吵）。
 *  整批停了就不再一間一間列；同一件事恢復之前只通知一次，恢復後再壞會重新通知。從來沒讀到過的不管 */
const MAC_CURL = [["st", "秀泰"], ["sk", "新光"], ["lux", "樂聲"], ["ximen", "喜樂今日"]];
const MAC_SAFARI = [["vs", "威秀"], ["mn", "美麗新"], ["um", "高雄環球"], ["ucc", "全球"], ["ace", "王牌"], ["tt", "三重天台"], ["tfai", "國家影視聽中心"], ["es", "誠品"]];
export function macAlertPlan(idx, sent, now, night) {
  const keep = { ...(sent || {}) }, H = 3600e3;
  const last = (code) => Object.entries(idx || {}).reduce((a, [k, v]) => ((k === code || k.startsWith(code + "-")) && !k.endsWith("-diag") ? Math.max(a, Number(v && v.at) || 0) : a), 0);
  const all = Object.values(idx || {}).reduce((a, v) => Math.max(a, Number(v && v.at) || 0), 0);
  if (night || !all) return { note: null, sent: keep };
  const fresh = [];
  // at＝0：來源太久沒更新、已經從清單拿掉（或從來沒有過）：不算恢復，也不新通知
  const check = (key, at, hours, text) => { if (!at) return false; if (now - at <= hours * H) { delete keep[key]; return false; } if (!keep[key]) { keep[key] = now; fresh.push([text, at]); } return true; };
  if (!check("all", all, 4, "整台 Mac 沒有回報")) {
    const dead = check("safari", Math.max(...MAC_SAFARI.map(([c]) => last(c))), 4, "Safari 讀不到（威秀、美麗新等）");
    for (const [c, name] of [...MAC_CURL, ...(dead ? [] : MAC_SAFARI)]) check(c, last(c), 12, name);
  }
  if (!fresh.length) return { note: null, sent: keep };
  const tw = new Date(Math.min(...fresh.map((x) => x[1])) + 8 * H), p2 = (n) => String(n).padStart(2, "0");
  return { sent: keep, note: { title: "Mac Mini 抓不到場次", body: `${fresh.map((x) => x[0]).join("、")}，最後一次讀到是 ${tw.getUTCMonth() + 1}/${tw.getUTCDate()} ${p2(tw.getUTCHours())}:${p2(tw.getUTCMinutes())}`, url: "/?tab=admin", tag: "admin-mac" } };
}
/** 資料排程太久沒成功要通知哪幾個（只算、不發；測試 test/flow-alert.mjs）。states＝flowState 查到的現況，sent＝已經通知過、還沒恢復的 { 排程: 通知時間 }。
 *  清單和落後的標準在 src/flows.ts，跟「排程狀況」頁同一份。好幾個同時落後合成一則；同一個恢復之前只通知一次。
 *  問不到、沒有成功紀錄的不判斷，記著的也不動。通知之後成功過、又落後（中間恢復的那段沒看到，例如夜間）算新的一次 */
export function flowAlertPlan(states, sent, now, night) {
  const keep = { ...(sent || {}) }, fresh = [];
  if (night) return { note: null, sent: keep };
  for (const f of DATA_FLOWS) {
    const st = f.own ? null : (states || []).find((x) => x.id === f.id);
    if (!st || st.error !== undefined || !st.ok) continue;
    const late = flowLate(f, st.ok, now);
    if (!late || st.ok > keep[f.id]) delete keep[f.id];
    if (late && !keep[f.id]) { keep[f.id] = now; fresh.push([f.label, st.ok]); }
  }
  if (!fresh.length) return { note: null, sent: keep };
  const when = (at) => { const d = new Date(at + 8 * 3600e3), p2 = (n) => String(n).padStart(2, "0"); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`; };
  return { sent: keep, note: { title: fresh.length > 1 ? `有 ${fresh.length} 個資料排程落後` : `資料排程落後：${fresh[0][0]}`, body: `最後一次成功：${fresh.map(([name, at]) => (fresh.length > 1 ? name + " " : "") + when(at)).join("、")}`, url: "/?tab=admin", tag: "admin-flow" } };
}
/** 平常有場次的影城今天整天 0 場，要通知哪幾間（只算、不發；測試 test/spare.mjs）。資料流程每小時回報每間影城今天有幾場（tools/spare.mjs）。
 *  st＝{ days: 影城代碼 → 最近有場次的日期, sent: { 影城代碼: 通知時間 } }。
 *  平常有場次＝前 7 天裡至少 5 天有、而且上星期同一天也有（固定公休的不算）。今天只要有一輪看到場次就不算 0 場（晚場演完、來源把過了的拿掉）。
 *  早上 ZERO_FROM 點以後才判斷（開眼清晨常常還沒有今天的場次）；恢復有場次之前只通知一次，好幾間合成一則 */
export const ZERO_FROM = 10;
export function zeroPlan(cinemas, st, day, hour, now, night) {
  const days = { ...((st && st.days) || {}) }, sent = { ...((st && st.sent) || {}) }, fresh = [];
  const back = (n) => new Date(Date.parse(day + "T00:00:00Z") - n * 864e5).toISOString().slice(0, 10);
  for (const [id, c] of Object.entries(cinemas)) {
    const had = days[id] || [];
    if (c.n > 0) { if (had.indexOf(day) < 0) days[id] = [...had, day].slice(-8); delete sent[id]; continue; }
    if (night || hour < ZERO_FROM || sent[id] || had.indexOf(day) >= 0) continue;
    if (had.indexOf(back(7)) < 0 || had.filter((d) => d >= back(7) && d < day).length < 5) continue;
    sent[id] = now; fresh.push(c.name);
  }
  for (const id of Object.keys(days)) if (!cinemas[id] && !days[id].some((d) => d > back(30))) { delete days[id]; delete sent[id]; } // 從清單上消失很久的
  const note = fresh.length ? { title: fresh.length > 1 ? `有 ${fresh.length} 間影城今天沒有場次` : `${fresh[0]}今天沒有場次`, body: `${fresh.length > 1 ? fresh.slice(0, 5).join("、") + (fresh.length > 5 ? "等" : "") + "，" : ""}平常這天都有。可能是來源讀不到，也可能是公休或停業`, url: "/?tab=admin", tag: "admin-zero" } : null;
  return { note, st: { days, sent } };
}
/** Facebook 場次圖跟開眼對不上，要通知哪一則（只算、不發；測試 test/fbsched.mjs）。items＝資料流程每小時回報的現況（tools/fbsched.mjs）、seen＝{ 通知過的差異: 時間 }。
 *  同一種差異（不看日期：同一張圖常常連著好幾天一樣）7 天內只通知一次；夜間不發也不記，早上那一輪還對不上就會發 */
export function fbDiffPlan(items, seen, now, night) {
  const keep = {};
  for (const [k, t] of Object.entries(seen || {})) if (now - t < 7 * 864e5) keep[k] = t;
  if (night) return { note: null, seen: keep };
  const fresh = [];
  for (const it of items) {
    const sig = [it.code, ...it.onlyFb.map((x) => "f" + x), ...it.onlyAt.map((x) => "a" + x)].join("|").slice(0, 1500);
    if (!keep[sig]) { keep[sig] = now; fresh.push(it); }
  }
  if (!fresh.length) return { note: null, seen: keep };
  const f = fresh[0], md = `${Number(f.day.slice(5, 7))}/${Number(f.day.slice(8, 10))}`;
  return { seen: keep, note: { title: `${f.name}的場次圖跟開眼對不上`, body: `${md}：場次圖 ${f.fb} 場、開眼 ${f.at} 場，相同 ${f.same} 場${fresh.length > 1 ? `，另外還有 ${fresh.length - 1} 天` : ""}。趁舊圖還沒刪，看一下粉絲專頁置頂的場次圖`, url: "/?tab=admin", tag: "admin-fbsched" } };
}
/** 讀場次圖連續失敗要不要通知（只算、不發；測試 test/read-retry.mjs）。it＝{ code, name, run 連續失敗幾輪, why }（tools/readfail.mjs）、sent＝{ 來源: 通知時間 }。
 *  連續 3 輪才通知，恢復之前只通知一次；夜間不發也不記，早上那一輪還沒好就會發 */
export function readFailPlan(it, sent, now, night) {
  const keep = { ...(sent || {}) };
  if (!it.run) { delete keep[it.code]; return { note: null, sent: keep }; }
  if (night || it.run < 3 || keep[it.code]) return { note: null, sent: keep };
  keep[it.code] = now;
  return { sent: keep, note: { title: `${it.name}的場次圖讀不到`, body: `連續 ${it.run} 次失敗${it.why ? "：" + it.why : ""}。這段時間的新場次可能會缺`, url: "/?tab=admin", tag: "admin-readfail" } };
}
/** 用量提醒要發哪幾則（只算、不發，方便單獨測）。sent＝{ 日期: 已經發到第幾級 }（1 提醒、2 緊急），只留昨天和今天。
 *  同一天（世界標準時間）每一級最多一則；夜間不發——台灣早上 8 點剛好換日，夜裡超過的隔天早上用「昨天那一天」補發，標題寫日期 */
export function usageAlertPlan(cf, sent, now, night) {
  const today = new Date(now).toISOString().slice(0, 10), yest = new Date(now - 864e5).toISOString().slice(0, 10);
  const keep = {}, notes = [];
  for (const d of [yest, today]) if (sent && sent[d] > 0) keep[d] = sent[d];
  if (!cf || night) return { notes, sent: keep };
  // 大數字寫「310 萬」，1 萬以下照寫
  const num = (n) => (n >= 1e4 ? `${n >= 1e6 ? Math.round(n / 1e4) : Math.round(n / 1e3) / 10} 萬` : String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ","));
  for (const d of [yest, today]) {
    const over = cfUsage(cf[d]).filter((x) => x.pct >= CF_WARN).sort((x, y) => y.pct - x.pct);
    const lv = over.some((x) => x.pct >= CF_URGENT) ? 2 : over.length ? 1 : 0;
    if (lv <= (keep[d] || 0)) continue;
    keep[d] = lv;
    // 標題直接寫最滿的那一項用了幾 %，內文寫用了多少、額度多少
    const top = over[0], when = d === today ? "" : `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))} `;
    const line = (x) => `${num(x.n)}／${num(CF_LIMITS[x.k])}${x.unit}`;
    const rest = over.slice(1).map((x) => `${x.label} ${Math.floor(x.pct)}%（${line(x)}）`);
    notes.push({ title: `${lv === 2 ? "緊急：" : ""}${when}${top.label}用了 ${Math.floor(top.pct)}%`, body: [`${line(top)}，${d === today ? "早上 8 點重算" : "今天早上 8 點已經重算"}`, ...rest].join("；"), url: "/?tab=adminusage", tag: "admin-usage" + (d === today ? "" : "-" + d) });
  }
  return { notes, sent: keep };
}
const FLUSH_MAX = 20; // 一輪最多補送幾則勿擾時段裡先記著的社交通知
/** 固定時間比對兩個字串（避免用回應快慢猜金鑰）：長度不同直接不相等，相同長度時每個字元都比完才回 */
function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const todayTPE = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const hourTPE = () => new Date(Date.now() + 8 * 3600e3).getUTCHours();

/** 「快下檔」的設定：剩下幾間以下（max）、算哪些影城（scope：all 全台／city 指定的縣市，可以好幾個／fav 收藏影城／mix 縣市加上收藏影城，兩邊合起來算） */
function endConfig(raw) {
  const max = Math.min(30, Math.max(1, Math.round(Number(raw && raw.max) || 3)));
  const scope = raw && (raw.scope === "city" || raw.scope === "fav" || raw.scope === "mix") ? raw.scope : "all";
  const cities = scope === "city" || scope === "mix" ? (Array.isArray(raw.cities) ? raw.cities : []).slice(0, 25).map((c) => String(c).slice(0, 12)).filter(Boolean) : [];
  const cinemas = scope === "fav" || scope === "mix" ? (Array.isArray(raw.cinemas) ? raw.cinemas : []).slice(0, 80).map((c) => String(c).slice(0, 60)).filter(Boolean) : [];
  return { max, scope, cities, cinemas };
}
/** 其他細項：特殊廳要哪幾種（fmts）、上映前幾天提醒（preDays）、勿擾時段（quiet）、收藏影城（cinemas，給「收藏影城開始放映」用） */
function optConfig(raw) {
  raw = raw || {};
  const q = raw.quiet || {};
  const hour = (v, d) => (Number.isInteger(v) && v >= 0 && v <= 23 ? v : d);
  return {
    fmts: (Array.isArray(raw.fmts) ? raw.fmts : []).filter((f) => FORMATS.indexOf(f) >= 0),
    preDays: Math.min(14, Math.max(1, Math.round(Number(raw.preDays) || 3))),
    quiet: { on: false, from: hour(q.from, 22), to: hour(q.to, 9) }, // 勿擾時段這個功能拿掉了（站長決定）：以前開著的也一律當成關，之前先記著的通知下一個整點就送出
    cinemas: (Array.isArray(raw.cinemas) ? raw.cinemas : []).slice(0, 80).map((c) => String(c).slice(0, 60)).filter(Boolean),
    ev: evScope(raw.ev), // 特別場算哪些影城
  };
}
/** 夜間不發的時段：23:00–08:00（台灣時間，使用者定的）；每週新片星期四幾點以後發 */
const NIGHT_FROM = 23, NIGHT_TO = 8, DIGEST_HOUR = 9;
const isNight = (h) => h >= NIGHT_FROM || h < NIGHT_TO;
const inQuiet = (q, h) => q.on && q.from !== q.to && (q.from > q.to ? h >= q.from || h < q.to : h >= q.from && h < q.to);
const addDays = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
/** 這部片今天在「使用者選的範圍」裡有幾間影城放映；資料不夠判斷（片單上沒有、或沒有各影城的明細）回傳 null */
function countIn(m, cfg, data) {
  if (!m || m.s !== 1) return null;
  if (cfg.scope === "all") return m.c;
  if (!Array.isArray(m.i) || !Array.isArray(data.cs)) return null;
  return m.i.filter((x) => cfg.cities.indexOf((data.cc || [])[x]) >= 0 || cfg.cinemas.indexOf(data.cs[x]) >= 0).length; // 縣市和收藏影城合起來算（同一間不重複）
}
/** 現在這部片的各種條件成不成立（data = notify.json；mark = 這部片的紀錄，hi 是看過最多的影城數）。
 *  快下檔：在選的範圍裡，放映的影城曾經比門檻多、現在降到門檻以下（一開始就很少的片不會通知） */
const SLOT = /〔((?:19|20)\d\d)〕$/;
/** 收藏的這一部在通知資料裡是哪一筆：先照編號，沒對到才用片名鍵。跟 App 的 favApart 同一條規則：兩邊都有編號、不同、出品年差超過一年 = 別部片。
 *  wait = 那一筆還沒有編號、年份又差很多，先不判斷 */
export function entryOf(fav, data) {
  if (!data.ids) { data.ids = {}; for (const t of ["movies", "up"]) for (const [k, e] of Object.entries(data[t] || {})) if (e.id) (data.ids[e.id] ||= {})[t] = k; }
  const own = (t) => { const l = data[t] || {}; return fav.fid && l[fav.key] && l[fav.key].id === fav.fid ? l[fav.key] : null; }; // 同一部有兩種片名時，先用收藏的那個片名
  const hit = fav.fid && data.ids[fav.fid];
  if (hit) return { m: own("movies") || (hit.movies ? data.movies[hit.movies] : null), up: own("up") || (hit.up ? data.up[hit.up] : null) };
  let wait = false;
  const slot = (SLOT.exec(fav.key) || [])[1], y = fav.y || Number(slot) || 0;
  const ok = (e) => {
    if (!e) return null;
    const ey = e.y || Number(String(e.r || "").slice(0, 4)) || 0, far = !!y && !!ey && Math.abs(y - ey) > 1;
    if (!fav.fid) return slot && far ? null : e;
    if (!far) return e;
    if (!e.id) wait = true;
    return null;
  };
  const at = (t) => { const l = data[t] || {}; return ok(l[fav.key] || l[fav.key.replace(SLOT, "")]); };
  const m = at("movies"), up = at("up");
  return { m, up, wait };
}
/** 收藏裡同一部片有好幾筆（「特別場-跑趴男孩」「跑趴男孩 (特別場)」；舊版 App 會分開傳）：對到通知資料同一筆的只發一次。
 *  發過的紀錄合在一起（有一筆發過就算發過）、直接改 sent；回傳每部片一筆，same = 同一部的其他鍵。影展片、對不到的各算各的 */
export function favOnce(favs, sent, data) {
  const by = new Map(), out = [];
  for (const fav of favs) {
    const e = fav.fest ? null : entryOf(fav, data), at = e && (e.m || e.up), g = at && by.get(at);
    if (g) { g.push(fav); continue; }
    const l = [fav]; out.push(l);
    if (at) by.set(at, l);
  }
  return out.map((l) => {
    const same = [...new Set(l.map((f) => f.key))];
    if (same.length > 1) {
      const had = same.map((k) => sent[k]).filter(Boolean), old = had.some((m) => !m.wait) ? had.filter((m) => !m.wait) : had, mk = {};
      for (const m of old) for (const [k, v] of Object.entries(m)) mk[k] = k === "hi" ? Math.max(mk.hi || 0, v || 0) : k === "fmt" ? [...new Set([...(mk.fmt || []), ...(v || [])])] : k === "ev" ? { ...v, ...mk.ev } : mk[k] || v;
      if (old.length) for (const k of same) sent[k] = mk; // 共用同一份，這一輪發了哪幾種每個鍵都記到
    }
    return { fav: l.find((f) => stripEventWords(f.title) === f.title) || l[0], same };
  });
}
function conditions(fav, data, cfg, mark, opt) {
  const { m, up, wait } = entryOf(fav, data);
  const f = fav.fest && data.fests ? data.fests[fav.fest.id] : null;
  const n = countIn(m, cfg, data);
  opt = opt || optConfig(null);
  const today = todayTPE();
  const r = (m && m.r) || (up && up.r) || "";
  // 收藏影城裡，這幾天有這部片場次的
  const favAt = m && Array.isArray(m.j) && Array.isArray(data.cs) ? m.j.map((x) => data.cs[x]).filter((id) => opt.cinemas.indexOf(id) >= 0) : [];
  // 這幾天有場次的特殊廳裡，使用者要的那幾種
  const fmtNow = m && Array.isArray(m.f) ? opt.fmts.filter((x) => m.f.indexOf(x) >= 0) : [];
  const fmtNew = fmtNow.filter((x) => !(mark && Array.isArray(mark.fmt) && mark.fmt.indexOf(x) >= 0));
  // 特別場：這一輪場次沒讀齊（沒有 evAt）就不判斷也不記；wait 的那一筆還分不出是哪一部，也不判斷
  const evs = m && data.evAt ? evRows(m, data, opt.ev, opt.cinemas, today) : [], evp = data.evAt && !wait ? evPlan(evs, mark && mark.ev, today) : null;
  return {
    ev: !!evp && evp.fresh.length > 0, evs, evp,
    favc: favAt.length > 0, favAt,
    fmt: fmtNew.length > 0, fmtNow, fmtNew,
    pre: !!r && today < r && today >= addDays(r, -opt.preDays), r,
    rate: !!(m && m.g && (m.g.i || typeof m.g.t === "number")),
    open: !!m,
    rel: !!m && m.s === 1,
    end: n !== null && !!mark && (mark.hi || 0) > cfg.max && n <= cfg.max,
    fest: !!f && f.start <= todayTPE(),
    m, f, n, wait,
  };
}
function message(kind, fav, c, cfg) {
  const t = `《${fav.fest ? fav.title : stripEventWords(fav.title)}》`; // 片名不帶「特別場」這類場次種類，跟清單上一樣
  if (kind === "open") return { title: `${t}開放場次了`, body: "已經可以查場次，點這裡看哪些影城有放。" };
  if (kind === "rel") return { title: `${t}上映了`, body: c.m && c.m.c ? `今天有 ${c.m.c} 間影城放映，點這裡找場次。` : "點這裡找場次。" };
  if (kind === "end") {
    const cityText = cfg.cities.length > 2 ? `${cfg.cities.slice(0, 2).join("、")}等 ${cfg.cities.length} 個縣市` : cfg.cities.join("、");
    const where = cfg.scope === "city" ? cityText : cfg.scope === "fav" ? "你收藏的影城" : cfg.scope === "mix" ? `${cityText}和你收藏的影城` : "全台";
    return { title: `${t}快下檔了`, body: c.n > 0 ? `${where}只剩 ${c.n} 間影城還有場次，想看要把握。` : `${where}今天已經沒有場次了。` };
  }
  if (kind === "ev") return { title: `${t}有${c.evn.kind}了`, body: c.evn.body };
  if (kind === "favc") return { title: `${t}在你收藏的影城有場次了`, body: `你收藏的影城有 ${c.favAt.length} 間排了這部片，點這裡找場次。` };
  if (kind === "fmt") return { title: `${t}有 ${c.fmtNew.join("、")} 場次了`, body: "點這裡看哪些影城有放。" };
  if (kind === "pre") { const d = Math.round((Date.parse(c.r) - Date.parse(todayTPE())) / 864e5); return { title: `${t}${d <= 1 ? "明天" : `再 ${d} 天`}上映`, body: `${Number(c.r.slice(5, 7))}/${Number(c.r.slice(8, 10))} 上映${c.m ? "，已經可以查場次。" : "，影城還沒排場次。"}` }; }
  if (kind === "rate") { const g = c.m.g; return { title: `${t}有評分了`, body: [g.i ? `IMDb ${g.i}` : "", typeof g.t === "number" ? `番茄 ${g.t}%` : "", typeof g.p === "number" ? `爆米花 ${g.p}%` : ""].filter(Boolean).join("｜") }; }
  return { title: `${(c.f && c.f.name) || (fav.fest && fav.fest.name) || "影展"}開始了`, body: `${t}在這個影展放映，點這裡看場次。` };
}

/** 收藏影人的新片（notify.json 的 ppl）：這台現在該通知哪幾部。直接改 sub.pm（電影編號 → 1 = 有新片消息處理過、2 = 上映也處理過）和 sub.ppl 的 b（這位影人的現況記過了）。
 *  剛收藏的影人：當下已經有的片先記成處理過，不補發（之後上映了照樣通知）；那部片同時有以前就收藏的影人、還沒通知過的，留給通知 */
export function peoplePlan(sub, data) {
  const out = { news: [], rel: [], changed: false }, all = data && data.ppl;
  if (!Array.isArray(sub.ppl) || !sub.ppl.length || !all || !Object.keys(all).length) return out; // 沒有資料的那一輪什麼都不記
  const pm = (sub.pm ||= {}), of = new Map(sub.ppl.map((x) => [x.id, x]));
  const own = (f) => (sub.favs || []).some((x) => (f.i && x.fid ? x.fid === f.i : x.key === f.k)); // 收藏、待看的片：上映時電影的通知會發，這裡不重複
  for (const [tm, f] of Object.entries(all)) {
    const who = f.p.map((id) => of.get(id)).filter(Boolean);
    if (!who.length) continue;
    const old = who.filter((x) => x.b), dup = own(f) && !!(sub.prefs && sub.prefs.rel), names = who.map((x) => x.n);
    if (!pm[tm]) {
      if (!old.length || (f.s === 1 && dup)) { pm[tm] = f.s === 1 ? 2 : 1; out.changed = true; }
      else out.news.push({ tm, f, names: old.map((x) => x.n) });
    } else if (pm[tm] === 1 && f.s === 1) {
      if (dup) { pm[tm] = 2; out.changed = true; } else out.rel.push({ tm, f, names });
    }
  }
  for (const x of sub.ppl) if (!x.b) { x.b = 1; out.changed = true; }
  const gone = Object.keys(pm).filter((k) => !all[k]);
  if (Object.keys(pm).length > 500) for (const k of gone.slice(0, Object.keys(pm).length - 500)) { delete pm[k]; out.changed = true; }
  return out;
}
/** 影人新片的通知文字：同一部片好幾位合成一則，同一輪好幾部也合成一則 */
export function peopleNote(kind, list, data) {
  const who = (names) => names.slice(0, 2).join("、") + (names.length > 2 ? ` 等 ${names.length} 位` : "");
  const link = (f) => `/?${f.i ? `i=${f.i}&` : ""}m=${encodeURIComponent(f.t)}`;
  if (list.length > 1) return {
    title: kind === "rel" ? `你收藏的影人有 ${list.length} 部片上映了` : `你收藏的影人有 ${list.length} 部新片`,
    body: list.slice(0, 3).map((x) => `${who(x.names)}《${x.f.t}》`).join("、") + (list.length > 3 ? "…" : ""),
    tag: `ppls:${kind}:${todayTPE()}`, url: "/?fav=p",
  };
  const { tm, f, names } = list[0], m = data.movies && data.movies[f.k];
  const now = `《${f.t}》${m && m.c ? `今天有 ${m.c} 間影城放映` : "上映中"}，點這裡找場次。`;
  if (kind === "rel") return { title: `${who(names)}的新片上映了`, body: now, tag: `ppl:${tm}`, url: link(f) };
  const day = f.r.slice(0, 4) === todayTPE().slice(0, 4) ? md(f.r) : `${f.r.slice(0, 4)}/${md(f.r)}`;
  return { title: `${who(names)}有新片`, body: f.s === 1 ? now : `《${f.t}》${day} ${f.a ? "當週" : ""}在台灣上映，${f.s === 0 ? "已經可以查場次。" : "點這裡看介紹。"}`, tag: `ppl:${tm}`, url: link(f) };
}

const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
/** 這一週的代號（那一週星期一的日期，台灣時間） */
function weekId() {
  const t = todayTPE(), wd = (new Date(t + "T00:00:00Z").getUTCDay() + 6) % 7;
  return addDays(t, -wd);
}
/** 這一週（週一到週日）上映的片名：已經有場次的排前面 */
function weekFilms(data, today) {
  const from = weekId(), to = addDays(from, 6);
  const a = Object.values(data.movies || {}).filter((m) => m.r && m.r >= from && m.r <= to).sort((x, y) => (y.p || 0) - (x.p || 0)).map((m) => m.t);
  const b = Object.values(data.up || {}).filter((m) => m.r >= from && m.r <= to && !m.a).map((m) => m.t);
  return Array.from(new Set([...a, ...b]));
}
// ── 用 Google 登入同步設定 ──
// 伺服器只存：Google 帳號識別碼的雜湊（u:…）→ 設定；登入憑證的雜湊（t:…）→ 是哪一個帳號。不存 email、姓名、大頭貼。
export const GOOGLE_CLIENT_ID = "591652673833-vluv8bc246871jpv40ijqalpus3tm2ge.apps.googleusercontent.com";
const b64uBytes = (s) => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
// 用量統計收的功能事件：打開年度回顧、分享年度回顧、分享自己的個人頁、分享別人的個人頁
const USE_EVENTS = ["quick", "quickend", "ladd", "tvtab", "tvopen", "tvstream", "tvstreamgo", "tvshare", "tvtour", "tvfind", "wfilt", "textsize", "stream", "streamgo", "pick", "pickgo", "pkfilm", "pknow", "pknowgo", "festlog", "festabr", "mcard", "mshare", "year", "yshare", "pshare", "oshare", "ashare", "ivopen", "ivshare", "ivcopy", "ivqr", "ivcard", "ivlink", "mbopen", "mbcard", "mtheme", "mover", "mticket", "plink", "ylink", "nshare", "nlink", "nowchain", "nowpick", "nowshare", "nowlink", "nowfilm", "nowpickshare", "meetnew", "meetopen", "meetans", "meetlogin", "spage", "block", "bell", "stub", "stubrep", "badge", "badgeone", "badgeun", "badgeset", "bvideo", "bvshare", "tone", "month", "duo", "five", "pticket", "railweek", "railhot", "railoff", "railx", "apptest", "apptestgo", "apptestin", "favc", "favm", "favp", "favi", "os-app", "og-app", "oi-app", "oa-app", "op-app", "oi-web", "oa-web", "op-web", "lsfull-s", "lsfull-g", "lsfull-i", "lsfull-a", "lsfull-p", "lopen", "lshare", "lsave", "llink", "yrlist", "ncpush", "nccard", "nclist", "ntev", "ntfav", "ntppl", "ntweek", "ntfest", "ntsoc", "monthnews", "monthbox", "monthfilm", "monthpost", "railfilm", "railnext", "railpop", "railall", "pkall", "recsave", "lnew", "llike", "addrcopy", "evrep", "threads"]; // o…-app／o…-web = 這台今天從主畫面還是瀏覽器打開（s iPhone App、g Google Play 的 Android App、i iPhone／iPad、a Android、p 電腦；一天一次，只有這兩件事）。fav… = 這台裝置有收藏影城／電影／影人／發行商（一天回報一次，只有「有沒有」，沒有內容）。lsfull-… = 這台的瀏覽器暫存曾經存不下（一天一次，分裝置種類）
const USE_VER = /^v:[sg]:\d[\d.]{0,11}(\(\d{1,8}\))?$/; // App 版本：v:s:0.1.0(123) iPhone App、v:g:1.0.9 Android App（一天一次，只數幾台）
const USE_WEB = /^w:[sg]:20\d\d\.\d\d\.\d\d-\d{4}$/; // 手機 App 裡跑的是哪一版網頁程式（App 會自己換新版）：w:s:2026.12.25-1131，算法跟 App 版本一樣
const APP_NEW = /^(new|was)-[sg]$/; // 手機 App（s iPhone、g Android）裝好後第一次打開：new 新裝的、was 這項統計上線前就裝了的。一台只送一次，存在 app_new（不帶代號，不會過期）
const twDay = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const USE_TIMES = "(cat LIKE 'ev-%' OR cat LIKE 'act-%') AND cat NOT LIKE 'ev-%-d' AND cat NOT LIKE 'ev-%-u' AND cat NOT LIKE 'ev-o%-app' AND cat NOT LIKE 'ev-o%-web'"; // 能累計的：功能、互動的次數（台數、帳號數每天重算，不能相加）
const USE_VER_DAY = 30; // 一天最多記幾種版本（防有人亂送）
const sha256hex = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");
const oidcKeys = {}; // 對方公開的驗章金鑰（Google、Apple 各一份，一小時重拿一次）
/** 驗證身分憑證（ID token；Google 和 Apple 同一種格式）：簽章、發給誰（aud）、誰發的（iss）、有沒有過期、nonce；通過就回傳裡面的內容 */
async function verifyOidc(idToken, nonce, { name, keysUrl, aud, iss }, fetchKeys) {
  const parts = String(idToken || "").split(".");
  if (parts.length !== 3) throw new Error("bad token");
  const dec = (x) => JSON.parse(new TextDecoder().decode(b64uBytes(x)));
  const head = dec(parts[0]), body = dec(parts[1]);
  if (head.alg !== "RS256") throw new Error("bad alg");
  const kept = oidcKeys[name];
  if (!kept || Date.now() - kept.at > 3600e3) oidcKeys[name] = { v: await (fetchKeys ? fetchKeys() : fetch(keysUrl).then((r) => r.json())), at: Date.now() };
  const jwk = ((oidcKeys[name].v && oidcKeys[name].v.keys) || []).find((k) => k.kid === head.kid);
  if (!jwk) { delete oidcKeys[name]; throw new Error("unknown key"); }
  const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64uBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!ok) throw new Error("bad signature");
  if ([].concat(aud).indexOf(body.aud) < 0) throw new Error("bad audience");
  if (iss.indexOf(body.iss) < 0) throw new Error("bad issuer");
  if (!(Number(body.exp) * 1000 > Date.now())) throw new Error("expired");
  if (!nonce || body.nonce !== nonce) throw new Error("bad nonce");
  if (!body.sub) throw new Error("no subject");
  return body;
}
export async function verifyGoogle(idToken, nonce, fetchKeys, wantClaims = false) {
  const body = await verifyOidc(idToken, nonce, { name: "google", keysUrl: "https://www.googleapis.com/oauth2/v3/certs", aud: GOOGLE_CLIENT_ID, iss: ["https://accounts.google.com", "accounts.google.com"] }, fetchKeys);
  return wantClaims ? body : String(body.sub);
}
/** 用 Apple 登入：iPhone App 的憑證發給 App 代號，網頁版的發給 Services ID（在 Apple 後台登記、跟 App 同一組，所以同一個人拿到的識別碼一樣）。
 *  網頁版登入完回到 /api/auth/apple，網域要在 Apple 後台登記過；換權杖時要附上同一個網址，只收這幾個 */
export const APPLE_WEB_ID = "com.movietimetw.web";
const APPLE_BACK = ["https://movietimetw.com", "https://www.movietimetw.com", "https://app.twmovietime.workers.dev"].map((o) => o + "/api/auth/apple");
export const verifyApple = (idToken, nonce, fetchKeys) => verifyOidc(idToken, nonce, { name: "apple", keysUrl: "https://appleid.apple.com/auth/keys", aud: [APNS_TOPIC, APPLE_WEB_ID], iss: ["https://appleid.apple.com"] }, fetchKeys);
/** 向 Apple 的登入伺服器換／撤銷授權：App Store 規定刪除帳號時要一起撤銷。用推播那把金鑰（申請時也勾了 Sign In with Apple）簽名；沒設金鑰就不做，回 null */
async function appleAuth(env, path, form, client = APNS_TOPIC) {
  const kid = String(env.APNS_KEY_ID || ""), iss = String(env.APNS_TEAM_ID || ""), pem = String(env.APNS_KEY_P8 || "");
  if (!kid || !iss || !pem) return null;
  const der = Uint8Array.from(atob(pem.replace(/-----[A-Z ]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const part = (o) => b64u(enc.encode(JSON.stringify(o))), now = Math.floor(Date.now() / 1000);
  const unsigned = part({ alg: "ES256", kid }) + "." + part({ iss, iat: now, exp: now + 300, aud: "https://appleid.apple.com", sub: client });
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(unsigned));
  return fetch("https://appleid.apple.com/auth/" + path, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: client, client_secret: `${unsigned}.${b64u(sig)}`, ...form }).toString(), signal: AbortSignal.timeout(8000) });
}

// ── 管理員、意見回饋 ──
// 管理員名單不放在程式庫裡（程式庫是公開的）：
//   站長本人（根管理員）寫在這個 Worker 的加密設定 ADMIN_EMAILS（Cloudflare 的 secret：只能寫入、任何人都讀不出來，連後台也看不到內容）；
//   其他管理員由管理員在 App 的「管理員名單」新增、移除，存在這個 Durable Object 裡，只有管理員登入後讀得到。
// 登入只有一種：每個人登入時 Google 都會帶 email，伺服器只在登入那一刻拿來比對管理員名單——
// 不在名單裡的 email 不會被存下來。
const okEmail = (e) => typeof e === "string" && e.length <= 120 && /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(e);
const normEmail = (e) => String(e || "").trim().toLowerCase();
const FB_CATS = ["bug", "data", "idea", "other"];
const FB_STATUS = ["new", "doing", "done", "wont"];
const FB_LOG_MAX = 40; // 一則回饋最多幾筆紀錄（站長的處理＋使用者的補充）；最後 10 筆的位置留給站長
const FB_MORE = 3, FB_MORE_DAY = 10; // 站長回覆後可以接著補充幾次；一台裝置一天最多補充幾次（src/core.ts 的 FEEDBACK_MORE 要一樣）
/** 使用者現在可以補充嗎：站長寫過回覆，而且上一次站長處理之後補充還沒滿（log 裡 by = "u" 的是使用者寫的） */
const fbMore = (log) => { let n = 0; for (let i = log.length - 1; i >= 0 && log[i].by; i--) n++; return n < FB_MORE && log.length < FB_LOG_MAX - 10 && log.some((e) => !e.by && e.text); };
/** 一則回饋的處理紀錄（管理員每按一次多一筆：時間、狀態、回覆）。改版前的只有一個狀態和一則回覆：當成一筆 */
const fbLog = (f) => Array.isArray(f.log) ? f.log : (f.reply || (f.status && f.status !== "new")) ? [{ at: f.rat || f.at, status: f.status, text: f.reply || "" }] : [];
const FB_TEXT_MAX = 500, FB_PER_DAY = 5, FB_ALL_PER_DAY = 300 /* 沒登入的全部加起來；登入的另外算一份，也是這麼多 */, FB_KEEP = 2000;
/** 整理使用者打的字：去掉控制字元和看不見的字元（換行留著），連續三行以上的空行併成一行 */
const cleanText = (x) => String(x == null ? "" : x).normalize("NFC").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, "").replace(/\n{3,}/g, "\n\n").trim();
const okDev = (d) => typeof d === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(d);
/** 你收藏的影城這一週（週一到週日）新上的片：片名（排的影城多的在前），以及是哪幾間影城有新片 */
function cinemaWeekFilms(data, cinemas) {
  const from = weekId(), to = addDays(from, 6);
  const mineIdx = (data.cs || []).map((id, i) => (cinemas.indexOf(id) >= 0 ? i : -1)).filter((i) => i >= 0);
  if (!mineIdx.length) return { titles: [], names: [] };
  const hit = Object.values(data.movies || {}).filter((m) => m.r && m.r >= from && m.r <= to && Array.isArray(m.j) && m.j.some((x) => mineIdx.indexOf(x) >= 0));
  hit.sort((a, b) => (b.p || 0) - (a.p || 0));
  const names = mineIdx.filter((i) => hit.some((m) => m.j.indexOf(i) >= 0)).map((i) => (data.cn || [])[i] || "").filter(Boolean);
  return { titles: Array.from(new Set(hit.map((m) => m.t))), names };
}
/** 所有訂閱都存在這一個 Durable Object 裡（人數不多；每筆一個鍵） */
export class PushHub {
  constructor(state, env) {
    this.state = state; this.env = env; this.data = null; this.dataAt = 0; this.pairs = new Pairs();
    apnsStore = state.storage;
    socialInit(state.storage.sql); // 片單、個人頁、追蹤用的資料表（見 social.js）
    // 用量統計：每天各類請求幾次（usage）、當天出現過的匿名代號（usage_ids，過了當天只留人數、代號刪掉）
    state.storage.sql.exec("CREATE TABLE IF NOT EXISTS usage (day TEXT NOT NULL, cat TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, cat))");
    state.storage.sql.exec("CREATE TABLE IF NOT EXISTS usage_old (cat TEXT PRIMARY KEY, n INTEGER NOT NULL)"); // 功能、互動的次數：滿 60 天要刪的那幾天先加進來，累計才不會變少
    state.storage.sql.exec("CREATE TABLE IF NOT EXISTS app_new (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k))"); // 手機 App 每天新裝幾台（台灣日期；只有數字）
    state.storage.sql.exec("CREATE TABLE IF NOT EXISTS usage_ids (day TEXT NOT NULL, id TEXT NOT NULL, PRIMARY KEY (day, id))");
  }
  async notifyData() {
    if (this.data && Date.now() - this.dataAt < (this.env.NOTIFY_URL_TEST ? 0 : 10 * 60e3)) return this.data;
    const r = await fetch((this.env.NOTIFY_URL_TEST || NOTIFY_URL) + "?t=" + Math.floor(Date.now() / 600e3)); // NOTIFY_URL_TEST：只有本機測試時設
    if (!r.ok) throw new Error("notify.json " + r.status);
    this.data = await r.json();
    this.dataAt = Date.now();
    return this.data;
  }
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === "/run") return json(await this.run());
    if (path.startsWith("/mac/")) return this.mac(path, req);
    let b;
    try { b = await req.json(); } catch (_) { return json({ error: "bad json" }, 400); }
    if (path === "/__live") { await (b && b.op === "check" ? this.liveCheck() : this.liveAuto()); return json({ ok: true }); } // 一樣只有 worker.js 的排程會打
    if (path === "/__usage") return json(this.usageAdd(b || {})); // 只有 worker.js 自己會打（外面帶 __ 的路徑一律擋掉）
    if (path === "/notice") { if (b && Array.isArray(b.es) && b.es.length) await this.useEvent(b, req.headers.get("x-day") || ""); return this.notice(b || {}); } // 開機時的用量回報跟著問公告一起來（見 core.ts 的 queueUse）
    if (path === "/use") return json(await this.useEvent(b || {}, req.headers.get("x-day") || ""));
    if (path.startsWith("/sync/")) return this.sync(path, b || {});
    if (path.startsWith("/feedback/")) return this.feedback(path, b || {}, req.headers.get("x-ip") || "");
    if (path.startsWith("/social/")) {
      const r = await social(this, path, b || {}, req.headers.get("x-ip") || "");
      if (b && b.tv) return r;
      // 舊版 App（沒帶 tv）不認得影集，點了會開到別部片：清單的查詢已經只給電影，這裡是最後一道（通知、片單、討論區…）
      const text = await r.text();
      return new Response(text.includes('"tv:') ? JSON.stringify(noTv(JSON.parse(text))) : text, r);
    }
    const endpoint = String((b.subscription && b.subscription.endpoint) || b.endpoint || "");
    if (!okEndpoint(endpoint, this.env) || endpoint.length > 1000) return json({ error: "bad endpoint" }, 400);
    const id = "s:" + (await idOf(endpoint));
    if (path === "/log") return json({ ok: true, list: await this.noteTake(id, Number(b.got) || 0) });
    if (path === "/unsubscribe") { await this.state.storage.delete(id); await this.state.storage.delete("nl:" + id.slice(2)); await this.state.storage.delete("x:" + id.slice(2)); return json({ ok: true }); }
    // 這個推送位址之前送的時候已經被推送服務回報失效：不再收下（收了也送不到）。手機端看到 gone 會換一個新的位址再來
    // 手機 App 例外：裝置代號是 Apple、Google 給的，App 換不了；App 剛向系統拿到的代號就是有效的，把失效記號拿掉、照常收下
    if (path === "/subscribe" && isApp(endpoint)) await this.state.storage.delete("x:" + id.slice(2));
    else if (path === "/subscribe") { const dead = await this.state.storage.get("x:" + id.slice(2)); if (dead && Date.now() - dead < GONE_KEEP) return json({ ok: false, gone: true }); }
    if (path === "/test") {
      const sub = await this.state.storage.get(id);
      if (!sub) return json({ error: "not subscribed" }, 404);
      const status = await this.deliver(id, sub, { title: "「片刻」的通知設定好了", body: "收藏電影有新動態時，會像這樣通知你。", tag: "test", url: "/" });
      if (status === 404 || status === 410) await this.dropSub(id);
      return json({ ok: status >= 200 && status < 300, status, ...(status === 404 || status === 410 ? { gone: true } : {}) });
    }
    if (path !== "/subscribe") return json({ error: "not found" }, 404);
    const keys = (b.subscription && b.subscription.keys) || {};
    const apns = isApp(endpoint); // 手機 App：沒有網頁推播的加密金鑰
    if (!apns && (typeof keys.p256dh !== "string" || typeof keys.auth !== "string" || keys.p256dh.length > 200 || keys.auth.length > 100)) return json({ error: "bad keys" }, 400);
    const prefs = {};
    for (const k of KINDS) prefs[k] = !!(b.prefs && b.prefs[k]);
    if (!(b.prefs && typeof b.prefs.news === "boolean")) prefs.news = true; // 站長公告：App 沒說要關（舊版 App 不會帶這一項）就是開著
    const favs = (Array.isArray(b.favs) ? b.favs : []).slice(0, 400).map((f) => ({ // 收藏＋待看清單（App 已經去掉重複的）
      key: String((f && f.key) || "").slice(0, 120),
      title: String((f && f.title) || "").slice(0, 120),
      ...(/^tt\d{6,10}$/.test(String((f && f.fid) || "")) ? { fid: String(f.fid) } : {}),
      ...(Number.isInteger(f && f.y) && f.y > 1880 && f.y < 2100 ? { y: f.y } : {}),
      ...(f && f.fest && f.fest.id ? { fest: { id: String(f.fest.id).slice(0, 40), name: String(f.fest.name || "").slice(0, 60) } } : {}),
    })).filter((f) => f.key && f.title);
    // 已經成立的條件先記成「發過了」：只有之後才發生的變化才通知（剛收藏一部已經上映的片，不會馬上跳「上映了」）
    const old = (await this.state.storage.get(id)) || {};
    const data = await this.notifyData().catch(() => ({}));
    const endCfg = endConfig(b.endCfg);
    const cfgChanged = JSON.stringify(old.endCfg || null) !== JSON.stringify(endCfg); // 門檻或範圍改了：「快下檔」重新算起
    const opt = optConfig(b.opt), oldOpt = optConfig(old.opt);
    const sent = {};
    for (const f of favs) {
      const c = conditions(f, data, endCfg, null, opt);
      const base = { open: c.open, rel: c.rel, end: false, fest: c.fest, hi: c.n || 0, favc: c.favc, fmt: c.fmtNow, pre: c.pre, rate: c.rate, ...(c.evp ? { ev: c.evp.all } : {}) };
      if (c.wait) base.wait = 1;
      const was = (old.favs || []).find((o) => (o.fid && o.fid === f.fid) || o.key === f.key), a = was && entryOf(was, data), b = entryOf(f, data);
      const prevMark = was && a.m === b.m && a.up === b.up && !(was.fid && f.fid && was.fid !== f.fid) ? old.sent && old.sent[was.key] : null; // 對到的那一筆換了：以現在為準，不補發
      if (!prevMark) { sent[f.key] = base; continue; }
      const mk = { ...prevMark };
      if (cfgChanged) { mk.end = false; mk.hi = c.n || 0; }
      // 新增的通知種類（舊紀錄沒有），或相關設定改了：以現在的狀況為準重新算起，不補發已經成立的
      if (mk.favc === undefined || JSON.stringify(oldOpt.cinemas) !== JSON.stringify(opt.cinemas)) mk.favc = c.favc;
      if (!Array.isArray(mk.fmt) || JSON.stringify(oldOpt.fmts) !== JSON.stringify(opt.fmts)) mk.fmt = c.fmtNow;
      if (mk.pre === undefined || oldOpt.preDays !== opt.preDays) mk.pre = c.pre;
      if (mk.rate === undefined) mk.rate = c.rate;
      if (!mk.ev || JSON.stringify([oldOpt.ev, oldOpt.cinemas]) !== JSON.stringify([opt.ev, opt.cinemas])) { if (c.evp) mk.ev = c.evp.all; else delete mk.ev; }
      sent[f.key] = mk;
    }
    // 不用收藏的通知：現在已經公布片單的影展、這一週的新片摘要都算處理過
    const bc = old.bc || { week: weekId(), cweek: weekId(), fl: Object.fromEntries(Object.keys((data && data.fests) || {}).filter((k) => data.fests[k].n > 0).map((k) => [k, 1])) };
    // 收藏的影人（App 只有開著「收藏的影人有新片」才傳）：剛加的把現況記下來，不補發已經有的片
    const was = new Map((old.ppl || []).map((x) => [x.id, x]));
    const pp = { prefs, favs, pm: { ...(old.pm || {}) }, ppl: [...new Map((Array.isArray(b.ppl) ? b.ppl : []).slice(0, 200).map((x) => [Number(x && x.id), String((x && x.n) || "").replace(/\s+/g, " ").trim().slice(0, 60)])).entries()].filter(([n, name]) => Number.isInteger(n) && n > 0 && n < 1e9 && name).map(([n, name]) => ({ id: n, n: name, ...(was.get(n) && was.get(n).b ? { b: 1 } : {}) })) };
    peoplePlan(pp, data);
    // 這台裝置現在登入的是哪個帳號（有帶登入憑證才有）：有人回覆、追蹤這個帳號時，要推到這台。
    // 另外記一份「帳號 → 哪幾台裝置」的索引（pu:…），發的時候不用把所有訂閱翻一遍
    let u = "";
    if (/^[0-9a-f]{64}$/.test(String(b.token || ""))) { const sess = await this.state.storage.get("t:" + (await sha256hex(String(b.token)))); if (sess) u = String(sess.uid).slice(0, 40); }
    if ((old.u || "") !== u) {
      if (old.u) { const l = ((await this.state.storage.get("pu:" + old.u)) || []).filter((x) => x !== id); if (l.length) await this.state.storage.put("pu:" + old.u, l); else await this.state.storage.delete("pu:" + old.u); }
      if (u) { const l = ((await this.state.storage.get("pu:" + u)) || []).filter((x) => x !== id); await this.state.storage.put("pu:" + u, [id, ...l].slice(0, 10)); }
    }
    // 這台裝置的匿名代號（跟意見回饋同一個）：站長處理了這台送出的回饋時通知它。另外記一份「代號 → 訂閱」的索引（pd:…）
    const dev = okDev(b.d) ? b.d : old.d || "";
    if (dev && old.d !== dev) {
      if (old.d) { const l = ((await this.state.storage.get("pd:" + old.d)) || []).filter((x) => x !== id); if (l.length) await this.state.storage.put("pd:" + old.d, l); else await this.state.storage.delete("pd:" + old.d); }
      const l = ((await this.state.storage.get("pd:" + dev)) || []).filter((x) => x !== id); await this.state.storage.put("pd:" + dev, [id, ...l].slice(0, 5));
    }
    await this.state.storage.put(id, { endpoint, keys: apns ? { apns: 1 } : { p256dh: keys.p256dh, auth: keys.auth }, prefs, endCfg, opt, favs, sent, bc, ...(pp.ppl.length ? { ppl: pp.ppl, pm: pp.pm } : {}), ...(u ? { u } : {}), ...(dev ? { d: dev } : {}), at: Date.now() });
    return json({ ok: true, count: favs.length });
  }
  /** 盤點有使用者資料的片（片單、特典＋每個帳號同步資料裡的收藏電影）：只有片名和筆數。管理員的盤點頁和資料流程的待處理通知（/mac/audit）共用 */
  async auditRows() {
    const out = filmAudit(this.state.storage.sql);
    let users = 0, start = undefined;
    for (let page = 0; page < 20; page++) {
      const got = await this.state.storage.list({ prefix: "u:", limit: 500, ...(start ? { startAfter: start } : {}) });
      if (!got.size) break;
      for (const [k, v] of got) {
        start = k; users++;
        for (const f of (v && v.data && Array.isArray(v.data.favMovies) ? v.data.favMovies : [])) {
          if (!f || typeof f.key !== "string" || typeof f.title !== "string" || f.key.length > 120) continue;
          const o = (out[f.key] ||= { k: f.key, title: f.title.slice(0, 120), diary: 0, rated: 0, notes: 0, gifts: 0, favs: 0, fest: 0, idn: 0, tmp: 0, tmpAt: 0 });
          o.favs++; if (f.fest) o.fest = 1;
          if (typeof f.fid === "string" && f.fid) { if (f.fid.startsWith("k:")) { o.tmp++; const t = Number(f.at) || 0; if (t && (!o.tmpAt || t < o.tmpAt)) o.tmpAt = t; } else { o.idn++; (o.fids ||= {})[f.fid] = (o.fids[f.fid] || 0) + 1; } }
        }
      }
      if (got.size < 500) break;
    }
    return { out, users };
  }
  /** 「確認電影」的兩份清單，所有管理員共用：later = 先放著的（只有代號），done = 認定過是哪一部的（復原用：原本的類別和海報）。只記是哪一件，不記是誰按的、也沒有片友的資料。
   *  later＋on：放著／拿回來；add：記一筆認定過的（同時從 later 拿掉）；drop：復原後拿掉那一筆 */
  async auditMark(b) {
    const okC = (c) => typeof c === "string" && /^(none|merge|split|combo)\|/.test(c) && c.length <= 260;
    const m = (await this.state.storage.get("audit-mark")) || { later: [], done: [] };
    if (okC(b.later)) {
      m.later = m.later.filter((c) => c !== b.later);
      if (b.on) m.later = [b.later, ...m.later].slice(0, 300);
    } else if (b.add && okC(b.add.c)) {
      const x = b.add, txt = (v, n) => String(v || "").slice(0, n);
      if (!x.k || String(x.k).length > 120) return json({ error: "bad request" }, 400);
      const g = (Array.isArray(x.g) ? x.g : []).map(Number).filter((n) => Number.isInteger(n) && n > 0 && n < 1e5).slice(0, 12);
      m.later = m.later.filter((c) => c !== x.c);
      m.done = [{ c: x.c, k: String(x.k), t: txt(x.t, 120), name: txt(x.name, 120), ...(/^(tt|tm)\d{1,12}$/.test(x.i) ? { i: x.i } : {}), g, p: /^\/[\w.-]{5,60}$|^-$/.test(String(x.p || "")) ? String(x.p) : "", at: Date.now() }, ...m.done.filter((d) => d.c !== x.c)].slice(0, 100);
    } else if (okC(b.drop)) m.done = m.done.filter((d) => d.c !== b.drop);
    else return json({ error: "bad request" }, 400);
    await this.state.storage.put("audit-mark", m);
    return json({ ok: true, marks: m });
  }
  /** 資料流程每小時算一次「確認電影」頁上等管理員處理的項目（tools/todo.mjs），這裡只管通知：
   *  沒看過的項目才通知；一天最多一則、夜間不發（留到早上跟後來的併成一則）；第一次只記下來不通知。項目不在了 30 天後忘掉 */
  /** hold = 這次查不成的代號：不算新的，也不當成處理掉了 */
  async todo(items, hold = []) {
    const now = Date.now(), DAY = 86400e3;
    const st = (await this.state.storage.get("todo")) || null;
    // 特別場回報（評分伺服器的待審清單）也併進這一則。問不到時沿用還在等通知的，不當成處理掉了
    try {
      const r = await this.env.RATINGS.admin({ op: "shows" });
      if (!r || !Array.isArray(r.pend)) throw new Error("bad");
      items = [...items, ...r.pend.map((s) => `show|${s.c}|${s.d}|${s.t}|${s.k}|${s.l}`)];
    } catch (_) { items = [...items, ...((st && st.wait) || []).filter((x) => x.startsWith("show|"))]; }
    // TMDB 的資料快滿 6 個月、還沒重查成功的：資料流程那幾份由 tools/todo.mjs 帶來，片庫的在這裡加；清單留著給盤點頁列（auditRows）
    try { items = [...items, ...filmLate(this.state.storage.sql).map((t) => `tmdb|片庫|${t}`)]; } catch (_) {}
    const tl = items.filter((x) => x.startsWith("tmdb|")).slice(0, 500), tl0 = (await this.state.storage.get("tmdb-late")) || [];
    if (JSON.stringify(tl) !== JSON.stringify(tl0)) await this.state.storage.put("tmdb-late", tl);
    const seen = st ? st.seen || {} : {}, wait = st ? st.wait || [] : [];
    const fresh = [];
    for (const it of items) { if (!seen[it]) fresh.push(it); seen[it] = now; }
    for (const k of Object.keys(seen)) if (now - seen[k] > 30 * DAY) delete seen[k];
    const mk = await this.state.storage.get("audit-mark"), later = new Set((mk && mk.later) || []), off = (it) => later.has(it.startsWith("split|") ? it.replace(/\|[^|]*$/, "") : it); // 先放著的不通知（split 的代號多一個編號）
    let queue = st ? Array.from(new Set([...wait, ...fresh])).filter((it) => (items.indexOf(it) >= 0 || hold.indexOf(it) >= 0) && !off(it)).slice(0, 500) : []; // 等通知的；已經處理掉的不用再提
    const tw = new Date(now + 8 * 3600e3), day = tw.toISOString().slice(0, 10);
    let sent = 0;
    if (queue.length && !isNight(tw.getUTCHours()) && (!st || st.day !== day)) {
      const n = (re) => queue.filter((x) => re.test(x)).length;
      const parts = [[n(/^combo\|/), "個連映場要選片"], [n(/^merge\|/), "組可能是同一部"], [n(/^split\|/), "部同名的要分開"], [n(/^none\|/), "部認不出是哪一部"], [n(/^tmdb\|/), "筆 TMDB 資料快到期"], [n(/^show\|/), "場特別場回報待審"]].filter((x) => x[0]).map((x) => x[0] + " " + x[1]);
      const sh = n(/^show\|/), only = sh === queue.length; // 只有特別場回報 → 直接開那一頁；兩種都有 → 管理員專區
      await this.adminPush({ title: only ? "有新的特別場回報" : sh ? "管理員專區有新的待處理項目" : "有新的電影要確認", body: parts.join("、"), url: only ? "/?tab=adminshows" : sh ? "/?tab=admin" : "/?tab=adminaudit", tag: "admin-todo" });
      sent = queue.length; queue = [];
      await this.state.storage.put("todo", { seen, wait: queue, day });
    } else await this.state.storage.put("todo", { seen, wait: queue, day: st ? st.day || "" : "" });
    return json({ ok: true, fresh: fresh.length, wait: queue.length, sent, first: !st });
  }
  /** Mac Mini 傳上來的官網原始內容（見 handleMac）：每個來源只留最新一份；index 記每份的時間、大小。
   *  status 給「資料更新狀況」用（只有時間，不用金鑰，由 worker.js 自己呼叫）。
   *  省寫入（2026-12）：以前每傳一頁就寫兩列（內容＋整份 index），一輪 139 頁、一天六千多列，佔掉每天寫入額度的一大塊。現在：
   *  ・內容跟存著的一樣（比 index 裡記的雜湊 h，不用把存著的內容讀出來）就不重寫內容，只更新「最後讀到的時間」at；c 是內容上次真的寫進去的時間。
   *  ・index 放在記憶體（macIdx），不是每一頁都存：距離上次存超過 MAC_IDX_EVERY、傳到這一輪的最後一份（log）、或資料流程來拿 index 時才存。
   *    例外：內容有重寫的那一頁，index 跟內容同一次存（雜湊和內容一定對得上，見 macPut）；只有「沒變、只更新時間」的才晚點存。
   *    at 的用途（tools/mac.mjs）：6 小時內的才下載、26 小時沒更新的影城拿掉、狀況頁的「最後存到」——都是以小時計的門檻。
   *    這個物件在兩次存檔之間被換掉（部署、閒置回收）時，會少記還沒存的那幾頁（看起來是上一輪讀的）。為了不讓同一頁每一輪都剛好沒存到、
   *    時間越落越後面：某一頁「存著的時間」已經落後超過 MAC_AT_LAG（一輪半）就當場存。所以存著的 at 最多落後兩輪左右，離 6 小時的門檻還很遠。
   *  ・存著的內容每 MAC_REWRITE 至少重寫一次：萬一內容那一列不見了（index 還在），一天內會自己補回來。 */
  async macLoad() {
    if (!this.macIdxP) this.macIdxP = this.state.storage.get("mac:idx").then((v) => { this.macIdx = v && typeof v === "object" ? v : {}; this.macSaved = 0; this.macDirty = false; this.macKept = macAts(this.macIdx); }).catch((e) => { this.macIdxP = null; throw e; }); // 這次沒讀到：下一個請求重讀，不要一直記著失敗
    await this.macIdxP;
    return this.macIdx;
  }
  /** 把記憶體裡的 index 存起來（一列）。force：這一輪傳完了、或有來源被拿掉；不然隔 MAC_IDX_EVERY 才存一次 */
  async macSave(force) {
    if (!this.macDirty || (!force && Date.now() - this.macSaved < MAC_IDX_EVERY)) return;
    this.macDirty = false; this.macSaved = Date.now(); this.macKept = macAts(this.macIdx);
    try { await this.state.storage.put("mac:idx", this.macIdx); } catch (e) { this.macDirty = true; this.macSaved = 0; throw e; } // 沒存成：下一次再存
  }
  /** 存一份（單頁上傳、整批上傳共用）。回傳 { code, n } 或 { code, error }；index 由呼叫的人決定什麼時候存（macSave） */
  async macPut(id, buf) {
    const idx = await this.macLoad();
    if (!buf.byteLength || buf.byteLength > MAC_MAX) return { code: 413, error: "size" };
    // 捷徑上傳的場次圖（<代號>-s1～s4）：只收 JPEG、PNG（捷徑先轉成 JPEG），全部加起來每天最多 40 張
    if (/-s\d$/.test(id)) {
      const b = new Uint8Array(buf.slice(0, 12));
      const img = (b[0] === 0xff && b[1] === 0xd8) || (b[0] === 0x89 && b[1] === 0x50);
      if (!img) return { code: 415, error: "not an image" };
      const dk = "macshot:" + new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
      const n = (Number(await this.state.storage.get(dk)) || 0) + 1;
      if (n > 40) return { code: 429, error: "今天上傳太多次了" };
      await this.state.storage.put(dk, n);
    }
    const h = await macHash(buf);
    const at = Date.now(), was = idx[id];
    const same = !!(was && was.h && was.h === h && at - (Number(was.c) || 0) < MAC_REWRITE);
    idx[id] = { at, n: buf.byteLength, h, c: same ? was.c : at };
    if (same) this.macDirty = true;
    else if (was && was.h === h) { await this.state.storage.put("mac:" + id, { at, buf }); this.macDirty = true; } // 每天例行重寫（MAC_REWRITE）：雜湊沒變，存著的 index 本來就對得上，不用跟著存
    else {
      // 內容有重寫：新的雜湊要跟內容同一次寫進去（一次 put 兩列，要嘛都寫、要嘛都沒寫）。只寫內容、雜湊留在記憶體的話，
      // 這個物件在 index 存檔前被換掉（部署、閒置回收），存著的還是舊雜湊；下一輪頁面剛好變回舊內容就會被當成「沒變」而留著錯的那一版。
      const dirty = this.macDirty, kept = this.macKept;
      this.macDirty = false; this.macSaved = at; this.macKept = macAts(idx);
      try { await this.state.storage.put({ ["mac:" + id]: { at, buf }, "mac:idx": idx }); }
      catch (e) { if (was) idx[id] = was; else delete idx[id]; this.macDirty = dirty; this.macKept = kept; this.macSaved = 0; throw e; } // 沒寫成：記憶體裡也退回去，下一次照樣重寫
    }
    // 太久沒更新的來源（影城關了、改代號）一週後從清單拿掉
    let cut = false;
    for (const k of Object.keys(idx)) if (at - (Number(idx[k] && idx[k].at) || 0) > 7 * 86400e3) { delete idx[k]; await this.state.storage.delete("mac:" + k); cut = true; }
    if (cut || at - (this.macKept[id] || 0) > MAC_AT_LAG) await this.macSave(true);
    return { code: 200, n: buf.byteLength, same };
  }
  async mac(path, req) {
    const idx = await this.macLoad();
    if (path === "/mac/index") { await this.macSave(true); return json(idx); } // 資料流程每小時來拿一次：還沒存的順便存（沒有新的就不寫）
    // 資料流程每小時問一次 /mac/audit，auditRows 每次都把片單、特典、每個帳號的同步資料掃過一遍
    //    （帳號多了以後一次十幾萬列，算在每天的讀取額度裡）。算好的結果留 6 小時，期間直接給同一份；超過約 1 MB 就不存。
    //    管理員的「確認電影」（film-audit）不走這裡，照舊每次現算。
    if (path === "/mac/audit") {
      const AUDIT_KEEP = 6 * 3600e3, AUDIT_MAX = 500000; // 存的是字串，一個字最多佔 2 bytes：50 萬字 ≈ 1 MB（單一筆的上限是 2 MB）
      const hit = await this.state.storage.get("auditmem");
      if (hit && typeof hit.json === "string" && Date.now() - hit.at < AUDIT_KEEP) return new Response(`{"ok":true,"at":${hit.at},"list":${hit.json}}`, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
      const { out } = await this.auditRows();
      const list = Object.values(out).map((r) => ({ k: r.k, title: r.title, diary: r.diary, gifts: r.gifts, favs: r.favs }));
      const js = JSON.stringify(list);
      if (js.length <= AUDIT_MAX) await this.state.storage.put("auditmem", { at: Date.now(), json: js }).catch(() => 0); else await this.state.storage.delete("auditmem").catch(() => 0);
      return json({ ok: true, list });
    }
    if (path === "/mac/tv-due") return json({ ok: true, list: tvDue(this.state.storage.sql) }); // 評分流程要查分數的影集（tools/tv-ratings.mjs）
    if (path === "/mac/testers") return this.testersPut(await req.json().catch(() => null));
    if (path === "/mac/can") { const b = await req.json().catch(() => null); return json(await filmCan(this.env, this.state.storage.sql, b && b.list)); } // 待處理通知算「認不出來的有沒有得選」（tools/todo.mjs）
    if (path === "/mac/todo") {
      let b = null; try { b = await req.json(); } catch (_) {}
      if (!b || !Array.isArray(b.items) || b.items.length > 2000) return json({ error: "bad" }, 400);
      return this.todo(Array.from(new Set(b.items.filter((x) => typeof x === "string" && x.length > 5 && x.length <= 300 && /^(combo|merge|split|none|tmdb)\|/.test(x)))), (Array.isArray(b.hold) ? b.hold : []).filter((x) => typeof x === "string" && /^none\|/.test(x)).slice(0, 500));
    }
    if (path === "/mac/fbdiff") {
      let b = null; try { b = await req.json(); } catch (_) {}
      const n = (x) => Number.isInteger(x) && x >= 0 && x < 200, strs = (l) => Array.isArray(l) && l.length <= 120 && l.every((x) => typeof x === "string" && x.length <= 80);
      if (!b || !Array.isArray(b.items) || b.items.length > 20 || !b.items.every((x) => x && /^[a-z]{2,6}$/.test(x.code) && typeof x.name === "string" && x.name.length <= 20 && /^\d{4}-\d\d-\d\d$/.test(x.day) && n(x.fb) && n(x.at) && n(x.same) && strs(x.onlyFb) && strs(x.onlyAt))) return json({ error: "bad" }, 400);
      const old = (await this.state.storage.get("fbdiff")) || {};
      const plan = fbDiffPlan(b.items, old, Date.now(), !this.env.PUSH_ANY_HOUR && isNight(hourTPE()));
      if (JSON.stringify(plan.seen) !== JSON.stringify(old)) await this.state.storage.put("fbdiff", plan.seen); // 先記再發，有變才寫
      if (plan.note) await this.adminPush(plan.note);
      return json({ ok: true, sent: plan.note ? 1 : 0 });
    }
    if (path === "/mac/readfail") {
      let b = null; try { b = await req.json(); } catch (_) {}
      if (!b || !/^[a-z0-9]{2,8}$/.test(b.code) || typeof b.name !== "string" || !b.name || b.name.length > 20 || !Number.isInteger(b.run) || b.run < 0 || b.run > 1e5 || typeof b.why !== "string" || b.why.length > 40) return json({ error: "bad" }, 400);
      const old = (await this.state.storage.get("readfail")) || {};
      const plan = readFailPlan(b, old, Date.now(), !this.env.PUSH_ANY_HOUR && isNight(hourTPE()));
      if (JSON.stringify(plan.sent) !== JSON.stringify(old)) await this.state.storage.put("readfail", plan.sent); // 先記再發，有變才寫
      if (plan.note) await this.adminPush(plan.note);
      return json({ ok: true, sent: plan.note ? 1 : 0 });
    }
    if (path === "/mac/zero") {
      let b = null; try { b = await req.json(); } catch (_) {}
      const list = b && b.cinemas && typeof b.cinemas === "object" ? Object.entries(b.cinemas) : [];
      if (!list.length || list.length > 300 || !list.every(([id, c]) => /^[a-z0-9-]{2,60}$/.test(id) && c && Number.isInteger(c.n) && c.n >= 0 && typeof c.name === "string" && c.name.length <= 40)) return json({ error: "bad" }, 400);
      if (b.day !== todayTPE()) return json({ ok: true, sent: 0, skipped: "day" }); // 剛好跨過半夜：算的是昨天
      const old = (await this.state.storage.get("zero")) || {}, h = hourTPE();
      const plan = zeroPlan(b.cinemas, old, b.day, this.env.PUSH_ANY_HOUR ? 12 : h, Date.now(), !this.env.PUSH_ANY_HOUR && isNight(h));
      if (JSON.stringify(plan.st) !== JSON.stringify(old)) await this.state.storage.put("zero", plan.st); // 先記再發，有變才寫
      if (plan.note) await this.adminPush(plan.note);
      return json({ ok: true, sent: plan.note ? 1 : 0 });
    }
    if (path === "/mac/status") {
      const at = Object.values(idx).reduce((a, x) => Math.max(a, Number(x && x.at) || 0), 0);
      return json({ at, n: Object.keys(idx).length });
    }
    // 一次拿很多份（tools/mac.mjs fetch）：以前資料流程一份一個請求，一小時 139 個。?ids=a,b,c，照順序一份接一份送出去：
    // 每份是「4 bytes 的標頭長度（大端）＋標頭 JSON { id, at, n }＋原樣的內容 n bytes」，最後一筆標頭 { end: 1, k: 幾份 }（沒收到這一筆＝中途斷了）。
    // 內容跟 /mac/get/<id> 一個位元組都不差、at 跟它的 x-at 相同；沒有的、加起來會超過 MAC_BUNDLE_MAX 的那幾份不放，對方照舊一份一份拿。
    if (path === "/mac/bundle") {
      const ids = Array.from(new Set(String(new URL(req.url).searchParams.get("ids") || "").split(",").filter((x) => /^[a-z0-9-]{1,30}$/.test(x)))).slice(0, 300);
      const enc = new TextEncoder(), storage = this.state.storage;
      const rec = (head, body) => {
        const hb = enc.encode(JSON.stringify(head)), out = new Uint8Array(4 + hb.length + (body ? body.byteLength : 0));
        new DataView(out.buffer).setUint32(0, hb.length);
        out.set(hb, 4);
        if (body) out.set(new Uint8Array(body), 4 + hb.length);
        return out;
      };
      let i = 0, k = 0, sum = 0;
      // 一次只讀一份、送出去再讀下一份：不把幾 MB 的內容全部堆在記憶體裡
      const stream = new ReadableStream({
        async pull(ctl) {
          for (;;) {
            if (i >= ids.length) { ctl.enqueue(rec({ end: 1, k })); ctl.close(); return; }
            const id = ids[i++], e = idx[id];
            if (!e || sum + (Number(e.n) || 0) > MAC_BUNDLE_MAX) continue;
            const v = await storage.get("mac:" + id);
            if (!v || !v.buf) continue;
            sum += v.buf.byteLength; k++;
            ctl.enqueue(rec({ id, at: Math.max(Number(v.at) || 0, Number(e.at) || 0), n: v.buf.byteLength }, v.buf));
            return;
          }
        },
      });
      return new Response(stream, { headers: { "content-type": "application/octet-stream", "cache-control": "no-store" } });
    }
    // 一次傳很多份（Mac 端之後可以改用；現在的 run.sh 還是一頁一個請求）：multipart 表單，欄位名稱＝來源代號、內容＝跟單頁上傳一樣的 gzip。
    // 回純文字，一行一份「代號 結果代碼」（200＝存好了），shell 好讀；每一份的規則跟單頁上傳完全相同（macPut）。
    if (path === "/mac/batch") {
      let form = null; try { form = await req.formData(); } catch (_) {}
      if (!form) return json({ error: "bad form" }, 400);
      const lines = []; let k = 0, last = false;
      for (const [id, f] of form) {
        if (++k > MAC_BATCH_N) { lines.push(`${String(id).slice(0, 30).replace(/[^a-z0-9-]/g, "")} 413`); continue; }
        // 場次圖（-sN）是捷徑那把金鑰的事，不走整批
        if (!/^[a-z0-9-]{1,30}$/.test(id) || /-s\d$/.test(id) || typeof f === "string") { lines.push(`${String(id).slice(0, 30).replace(/[^a-z0-9-]/g, "")} 400`); continue; }
        const r = await this.macPut(id, await f.arrayBuffer());
        if (id === "log") last = true;
        lines.push(`${id} ${r.code}`);
      }
      await this.macSave(last);
      return new Response(lines.join("\n") + "\n", { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
    }
    const m = /^\/mac\/(put|get)\/([a-z0-9-]{1,30})$/.exec(path);
    if (!m) return json({ error: "not found" }, 404);
    if (m[1] === "get") {
      const v = await this.state.storage.get("mac:" + m[2]);
      if (!v || !v.buf) return json({ error: "not found" }, 404);
      // 內容沒變時那一列不重寫，裡面的 at 是內容寫進去的時間；「最後讀到」以 index 為準
      return new Response(v.buf, { headers: { "content-type": "application/octet-stream", "x-at": String(Math.max(Number(v.at) || 0, Number(idx[m[2]] && idx[m[2]].at) || 0)), "cache-control": "no-store" } });
    }
    const r = await this.macPut(m[2], await req.arrayBuffer());
    await this.macSave(m[2] === "log"); // run.sh 每一輪最後傳的是 log：這一輪讀到的時間到這裡一定存好
    if (r.code !== 200) return json({ error: r.error }, r.code);
    return json({ ok: true, n: r.n });
  }
  // ── 登入方式（Google、Apple）──
  // 帳號（uid）是第一次用的那種登入方式的識別碼雜湊。另一種可以連結進來：lk:<另一種的雜湊> → uid；lm:<uid> → { main 第一次用哪一種, alt 連結的那一種的雜湊 }。
  // 沒有 lm 的都是 Google 帳號（以前只有 Google）。ap:<Apple 的雜湊> 是刪除帳號時撤銷授權要用的權杖，不備份、不給任何人看
  /** 驗證送來的身分憑證（p = "apple" 或 Google），通過就回傳是哪一種和識別碼雜湊；沒通過回 null */
  async identity(b) {
    const apple = b.p === "apple", nonce = String(b.nonce || "");
    const test = (k) => (this.env[k] ? () => JSON.parse(this.env[k]) : null);
    try {
      const claims = apple ? await verifyApple(b.id_token, nonce, test("APPLE_KEYS_TEST")) : await verifyGoogle(b.id_token, nonce, test("GOOGLE_KEYS_TEST"), true);
      return { p: apple ? "apple" : "google", claims, idh: await sha256hex((apple ? "片刻|apple|" : "片刻|") + claims.sub) };
    } catch (_) { return null; }
  }
  /** 背景向 Apple 換一張權杖存起來（刪除帳號時撤銷用）；換不到不影響登入。網頁版拿到的前面加「web|」：撤銷時要用同一個代號 */
  appleKeep({ idh, claims }, { code, back }) {
    if (!code || typeof code !== "string" || code.length > 1000) return;
    this.state.waitUntil((async () => {
      const web = claims.aud === APPLE_WEB_ID;
      if (web && APPLE_BACK.indexOf(back) < 0) return;
      const r = await appleAuth(this.env, "token", { grant_type: "authorization_code", code, ...(web ? { redirect_uri: back } : {}) }, claims.aud);
      const d = r && r.ok ? await r.json() : null;
      if (d && d.refresh_token) await this.state.storage.put("ap:" + idh, (web ? "web|" : "") + d.refresh_token);
      else this.bump("apple-code-bad");
    })().catch(() => this.bump("apple-code-bad")));
  }
  async appleDrop(idh) {
    const t = await this.state.storage.get("ap:" + idh);
    if (!t) return;
    const web = t.startsWith("web|");
    const r = await appleAuth(this.env, "revoke", { token: web ? t.slice(4) : t, token_type_hint: "refresh_token" }, web ? APPLE_WEB_ID : APNS_TOPIC).catch(() => null);
    if (!r || !r.ok) this.bump("apple-drop-bad");
    await this.state.storage.delete("ap:" + idh);
  }
  async waysOf(uid) {
    const lm = (await this.state.storage.get("lm:" + uid)) || {}, main = lm.main === "apple" ? "apple" : "google";
    return { main, google: main === "google" || !!lm.alt, apple: main === "apple" || !!lm.alt };
  }
  /** 把另一種登入方式連結到現在這個帳號。那一種已經有自己的紀錄（個人檔案、看過的片、特典、追蹤）就擋下來，不自動合併；
   *  只有同步的設定：交回去由手機併進來，登入中的裝置改到這個帳號 */
  async link(uid, b) {
    const S = this.state.storage, sql = S.sql;
    const quota = (await S.get("lq:" + uid)) || { at: 0, n: 0 }, fresh = Date.now() - quota.at > 86400e3;
    if (!fresh && quota.n >= 10) return json({ error: "今天試太多次了，明天再試" }, 429);
    await S.put("lq:" + uid, fresh ? { at: Date.now(), n: 1 } : { at: quota.at, n: quota.n + 1 });
    const who = await this.identity(b);
    if (!who) return json({ error: "登入沒有通過驗證" }, 400);
    const NAME = who.p === "apple" ? "Apple" : "Google", lm = (await S.get("lm:" + uid)) || { main: "google", alt: "" };
    if (lm.main === who.p) return json({ error: `這個帳號本來就是用 ${NAME} 登入的` }, 409);
    if (lm.alt) return json({ error: lm.alt === who.idh ? "已經連結了" : `已經連結另一個 ${NAME} 帳號了，要先取消連結` }, 409);
    const theirs = await S.get("lm:" + who.idh);
    if ((await S.get("lk:" + who.idh)) || (theirs && theirs.alt)) return json({ error: `這個 ${NAME} 帳號已經連結到別的片刻帳號了` }, 409);
    const has = (q, ...a) => { try { return sql.exec(q + " LIMIT 1", ...a).toArray().length > 0; } catch (_) { return false; } }; // 社群資料表還沒建好＝沒有紀錄
    if (["users", "entries", "gifts", "year_tops", "year_grids", "uploads", "lists"].some((t) => has(`SELECT 1 FROM ${t} WHERE uid = ?`, who.idh)) || has("SELECT 1 FROM list_likes WHERE by = ?", who.idh) || has("SELECT 1 FROM follows WHERE a = ?", who.idh) || has("SELECT 1 FROM follow_reqs WHERE a = ?", who.idh))
      return json({ error: `這個 ${NAME} 帳號在片刻已經有自己的紀錄，不能連結。要連結的話，先用它登入，刪掉那邊的帳號資料` }, 409);
    const old = await S.get("u:" + who.idh);
    await S.put({ ["lk:" + who.idh]: uid, ["lm:" + uid]: { ...lm, alt: who.idh } });
    await S.delete(["u:" + who.idh, "lm:" + who.idh]);
    for (const [k, v] of await S.list({ prefix: "t:" })) if (v && v.uid === who.idh) await S.put(k, { ...v, uid });
    if (who.p === "apple") this.appleKeep(who, b);
    this.bump("link");
    return json({ ok: true, ways: await this.waysOf(uid), data: old ? old.data : null });
  }
  /** 取消連結：之後用那一種登入會是另一個新的帳號；紀錄都留在這個帳號 */
  async unlink(uid) {
    const S = this.state.storage, lm = await S.get("lm:" + uid);
    if (!lm || !lm.alt) return json({ error: "沒有連結其他登入方式" }, 409);
    await S.delete("lk:" + lm.alt);
    await S.put("lm:" + uid, { ...lm, alt: "" });
    await this.appleDrop(lm.alt);
    return json({ ok: true, ways: await this.waysOf(uid) });
  }
  /** 同步設定：login 用 Google 或 Apple 的身分憑證換一張登入憑證；get／put 讀寫設定；logout 登出這台；wipe 刪掉伺服器上的設定並登出所有裝置 */
  async sync(path, b) {
    // 管理金鑰登入：給「進不了 Google 登入的那台裝置」用的第二條管理員入口。公開寫在程式裡、可稽核、隨時能關：
    // 只有在 Cloudflare 的密鑰 ADMIN_KEY 有設定時才啟用（沒設＝這條路整個不存在）；比對用固定時間，不會因為前幾個字對了就比較快回應。
    // 金鑰只換到「管理員權限」，不是任何人的帳號：uid 是這條路專用的、固定的一組，不會動到真的使用者資料。
    if (path === "/sync/admin-key") {
      const want = String(this.env.ADMIN_KEY || "");
      if (want.length < 16) return json({ error: "not available" }, 404); // 沒設、或設得太短（不安全）：當作沒有這條路
      const got = String(b.key || "");
      if (!timingSafeEqual(got, want)) { this.bump("admin-key-bad"); return json({ error: "金鑰不對" }, 401); }
      const roots = this.rootAdmins();
      if (!roots.length) return json({ error: "伺服器沒有設管理員" }, 500);
      const email = roots[0];
      const uid = await sha256hex("片刻|管理金鑰");
      const raw = new Uint8Array(32); crypto.getRandomValues(raw);
      const token = Array.from(raw).map((x) => x.toString(16).padStart(2, "0")).join("");
      await this.state.storage.put("t:" + (await sha256hex(token)), { uid, at: Date.now(), adm: email, byKey: true });
      this.bump("admin-key");                                        // 記一筆：用量頁看得到今天用金鑰登入過幾次
      await this.state.storage.put("ak:last", Date.now());           // 最後一次用金鑰登入的時間
      return json({ ok: true, token, admin: true });
    }
    if (path === "/sync/login") {
      const who = await this.identity(b);
      if (!who) return json({ error: "登入沒有通過驗證" }, 401);
      const { idh, claims } = who;
      const uid = (await this.state.storage.get("lk:" + idh)) || idh; // 連結到別的帳號的登入方式：進那個帳號
      if (who.p === "apple") { if (uid === idh && !(await this.state.storage.get("lm:" + idh))) await this.state.storage.put("lm:" + idh, { main: "apple", alt: "" }); this.appleKeep(who, b); }
      this.bump("login");
      // 登入時帶的 email（Google 驗證過的）：在管理員名單裡才記在這張登入憑證上，不在名單裡的不存
      const email = claims.email && (claims.email_verified === true || claims.email_verified === "true") ? normEmail(claims.email) : "";
      const adm = who.p === "google" && email && (await this.isAdmin(email)) ? email : ""; // 管理員權限只認 Google 登入
      const raw = new Uint8Array(32); crypto.getRandomValues(raw);
      const token = Array.from(raw).map((x) => x.toString(16).padStart(2, "0")).join("");
      await this.state.storage.put("t:" + (await sha256hex(token)), adm ? { uid, at: Date.now(), adm } : { uid, at: Date.now() });
      return json({ ok: true, token, admin: !!adm });
    }
    // 用手機登入電腦（web/pair.js）：電腦這一頭還沒登入，只拿代碼、問手機同意了沒
    if (path === "/sync/qr-new") { const r = this.pairs.make(String(b.ip || ""), b.ua); return r ? json({ ok: true, ...r }) : json({ error: "太多次了，請過 2 分鐘再試" }, 429); }
    if (path === "/sync/qr-poll") return json({ ok: true, ...this.pairs.poll(b.code, b.secret) });
    const token = String(b.token || "");
    if (!/^[0-9a-f]{64}$/.test(token)) return json({ error: "not signed in" }, 401);
    const tkey = "t:" + (await sha256hex(token));
    const sess = await this.state.storage.get(tkey);
    if (!sess) { this.bump("sess-gone"); return json({ error: "not signed in" }, 401); } // 記一筆：有幾台裝置拿著已經失效的登入憑證（用量頁看得到，查「是不是很多人被登出」用）
    const ukey = "u:" + sess.uid;
    if (path === "/sync/get") { const u = await this.state.storage.get(ukey); return json({ ok: true, data: u ? u.data : null, at: u ? u.at : 0 }); }
    if (path === "/sync/put") {
      const text = JSON.stringify(b.data || {});
      if (text.length > 100000) return json({ error: "too large" }, 413);
      const data = JSON.parse(text);
      // 管理員「確認電影」補上的編號（fid-apply）只寫在伺服器這一份；裝置上那一份沒有，同步上來時不可以蓋掉：
      // 同一個片名鍵、裝置那筆沒有正式編號（沒有或暫時的 k:）的，沿用伺服器上已經有的正式編號
      const old = await this.state.storage.get(ukey), cur = (old && Number(old.at)) || 0;
      // 附了依據的版本、伺服器上已經有更新的：退回最新那一份，由裝置合併後再傳。沒附的是舊版 App，照舊收下
      if (b.at !== undefined && (Number(b.at) || 0) !== cur) return json({ ok: false, stale: 1, data: old ? old.data : null, at: cur }, 409);
      const had = {};
      for (const f of (old && old.data && Array.isArray(old.data.favMovies) ? old.data.favMovies : [])) if (f && !f.fest && typeof f.key === "string" && /^(tt\d{6,10}|tm\d{1,9})$/.test(String(f.fid || ""))) had[f.key] = f;
      if (Array.isArray(data.favMovies)) for (const f of data.favMovies) if (f && !f.fest && typeof f.key === "string" && had[f.key] && (!f.fid || String(f.fid).startsWith("k:")) && (Number(f.at) || 0) === (Number(had[f.key].at) || 0) /* 加入時間不同＝拿掉之後另外收的，可能是同名的另一部，不蓋 */) { f.fid = had[f.key].fid; if (had[f.key].y) f.y = had[f.key].y; }
      // 舊版 App 不認得影集，送來的整份裡沒有這兩項：沿用原有的，不可以清掉（docs/rules/tv.md）
      for (const f of ["favShows", "watchShows"]) { if (data[f] === undefined) { if (old && old.data && old.data[f] !== undefined) data[f] = old.data[f]; } else data[f] = okShows(data[f]); } // 送來的只留格式對的、最多 200 部
      const at = Math.max(Date.now(), cur + 1); // 同一毫秒兩次也要分得出來
      if (data.mt && typeof data.mt === "object") for (const k of Object.keys(data.mt)) data.mt[k] = Math.min(Number(data.mt[k]) || 0, at); // 時鐘快的裝置不可以一直算最後改的
      await this.state.storage.put(ukey, { data, at });
      return json({ ok: true, at });
    }
    // 是不是管理員：這張登入憑證登入時的 email 在管理員名單裡，而且現在還在名單裡（被移除就立刻失效）
    const admin = await this.adminSess(sess);
    if (path === "/sync/who") return json({ ok: true, admin, ways: sess.byKey || sess.qr ? null : await this.waysOf(sess.uid), ...(sess.qr ? { qr: 1 } : {}) });
    // 手機這一頭：看是哪一台電腦、同意、取消。電腦拿到的憑證記 qr：不能改登入方式、不能再同意別台；
    // 管理員權限預設沒有，管理員在手機上打開了才給（adm），admTill 過了就失效、帳號還登入著
    if (path === "/sync/qr-peek" || path === "/sync/qr-ok" || path === "/sync/qr-no") {
      if (sess.byKey || sess.qr) return json({ error: "這台不能用來登入別台裝置，請用手機操作" }, 403);
      if (path === "/sync/qr-no") { this.pairs.cancel(b.code, sess.uid); return json({ ok: true }); }
      const r = path === "/sync/qr-peek" ? this.pairs.peek(b.code, sess.uid) : this.pairs.approve(b.code, sess.uid, b.pick);
      if (r.error) return json({ error: r.error }, r.status);
      if (path === "/sync/qr-peek") return json(admin ? { ...r, adm: 1 } : r); // adm：手機才顯示那個開關
      const adm = admin && b.adm === true;
      await this.state.storage.put("t:" + (await sha256hex(r.token)), { uid: sess.uid, at: Date.now(), qr: 1, ...(adm ? { adm: sess.adm, admTill: Date.now() + QR_ADM } : {}) });
      r.done();
      this.bump("qr-login");
      return json({ ok: true, ...(adm ? { adm: 1 } : {}) });
    }
    // 登出其他裝置：這個帳號其他的登入憑證全部作廢，那些裝置的推播也不再連著帳號（這一台由 App 馬上重新連回來）
    if (path === "/sync/out-others") {
      if (sess.byKey) return json({ error: "forbidden" }, 403);
      this.pairs.drop(sess.uid);
      let n = 0;
      for (const [k, v] of await this.state.storage.list({ prefix: "t:" })) if (k !== tkey && v && v.uid === sess.uid) { await this.state.storage.delete(k); n++; }
      await this.pushUnlink(String(sess.uid).slice(0, 40));
      this.bump("out-others");
      return json({ ok: true, n });
    }
    if (path === "/sync/link" || path === "/sync/unlink") return sess.byKey || sess.qr ? json({ error: "forbidden" }, 403) : path === "/sync/link" ? this.link(sess.uid, b) : this.unlink(sess.uid);
    if (path === "/sync/admins" || path === "/sync/fb" || path === "/sync/users" || path === "/sync/usage") {
      if (!admin) return json({ error: "forbidden" }, 403);
      if (path === "/sync/usage") {
        const q = b.body || {};
        if (q.detail) return json({ ok: true, detail: await this.usageDetail() });
        if (q.more) { const more = usageMore(this.state.storage.sql, String(q.more)); return more ? json({ ok: true, more }) : json({ error: "bad kind" }, 400); } // 某一個數字的明細（點了才算）
        if (q.days) return json({ ok: true, ...this.usageDays() }); // 只要每日次數（「手機 App」頁）：不算總數，少讀很多列
        return json({ ok: true, ...(await this.usageRead()) });
      }
      if (path === "/sync/users" && b.body && b.body.op === "app-live") return this.appLive(String(b.body.go || ""));
      if (path === "/sync/users" && b.body && b.body.op === "broadcast") return this.broadcast(b.body, sess);
      if (path === "/sync/users" && b.body && b.body.op === "backup") {
        // 備份用的匯出（只有管理員；由「備份使用者資料」排程用管理金鑰登入後呼叫，存到不公開的程式庫）。只讀不寫。
        // 匯出：社群資料表（暱稱、片單、特典、追蹤、片庫…）和每個帳號同步的設定、意見回饋。
        // 不匯出：登入憑證、推播訂閱（裡面有推送金鑰）、管理員名單、各種快取和用量統計
        const sql = this.state.storage.sql, q = b.body;
        const HIDE = { activity: " AND kind NOT IN ('meet', 'meetset')" }; // 通知紀錄裡揪人看的那幾筆（片名、時間、參加的人）一樣不進備份
        const SKIP = { meets: 1, meet_ans: 1, meet_quota: 1 /* 揪人：7 天後要刪乾淨，不進備份 */, genre_find: 1, film_pick: 1, tv_cache: 1 /* TMDB 查到的暫存 */, write_quota: 1, usage: 1, usage_ids: 1, schema_ver: 1, push_hold: 1 /* 等著合併的推播，半小時就清掉 */ };
        const tables = sql.exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").toArray().map((r) => r.name).filter((n) => !SKIP[n] && /^[a-z_]+$/.test(n) && !n.startsWith("_cf_"));
        if (q.part === "tables") return json({ ok: true, tables, prefixes: ["u:", "f:", "fd:", "fu:", "lk:", "lm:"] });
        if (q.part === "sql") {
          if (tables.indexOf(q.table) < 0) return json({ error: "bad table" }, 400);
          const rows = sql.exec('SELECT rowid AS _rowid, * FROM "' + q.table + '" WHERE rowid > ?' + (HIDE[q.table] || "") + ' ORDER BY rowid LIMIT 500', Number(q.after) || 0).toArray();
          return json({ ok: true, rows, next: rows.length === 500 ? rows[rows.length - 1]._rowid : 0 });
        }
        if (q.part === "kv") {
          if (["u:", "f:", "fd:", "fu:", "lk:", "lm:"].indexOf(q.prefix) < 0) return json({ error: "bad prefix" }, 400);
          const got = await this.state.storage.list({ prefix: q.prefix, limit: 200, ...(q.after ? { startAfter: String(q.after) } : {}) });
          const items = Array.from(got);
          return json({ ok: true, items, next: items.length === 200 ? items[items.length - 1][0] : "" });
        }
        return json({ error: "bad part" }, 400);
      }
      if (path === "/sync/users" && b.body && b.body.op === "fid-apply") {
        // 把舊紀錄（片單、特典、收藏）補上電影編號：對照由管理員的 App 用認片規則算好送來，這裡只收格式正確的正式編號（tt…、tm…）。
        // 只補還沒有編號的；片名鍵、片名、其他欄位都不動。沒帶 go = 只回會改幾筆（不寫入）
        const map = (Array.isArray(b.body.map) ? b.body.map : []).slice(0, 2000).filter((m) => m && typeof m.k === "string" && m.k && m.k.length <= 120 && /^(tt\d{6,10}|tm\d{1,9})$/.test(String(m.fid || ""))).map((m) => ({ k: m.k, fid: String(m.fid) }));
        const dry = b.body.go !== true;
        const out = { ...fidApply(this.state.storage.sql, map, dry), favs: 0, dry };
        const of = {}; for (const m of map) of[m.k] = m.fid;
        let start = undefined;
        for (let page = 0; page < 20; page++) {
          const got = await this.state.storage.list({ prefix: "u:", limit: 500, ...(start ? { startAfter: start } : {}) });
          if (!got.size) break;
          for (const [k, v] of got) {
            start = k;
            const favs = v && v.data && Array.isArray(v.data.favMovies) ? v.data.favMovies : [];
            let n = 0;
            for (const f of favs) if (f && typeof f.key === "string" && of[f.key] && !f.fest && (!f.fid || String(f.fid).startsWith("k:"))) {
              n++;
              let row = out.list.find((x) => x.k === f.key);
              if (!row) out.list.push((row = { k: f.key, title: String(f.title || f.key).slice(0, 120), e: 0, g: 0, f: 0 }));
              row.f++;
              if (!dry) f.fid = of[f.key];
            }
            out.favs += n;
            if (n && !dry) await this.state.storage.put(k, v); // 只多了編號；同步時間（at）不動，各台裝置照常合併
          }
          if (got.size < 500) break;
        }
        return json({ ok: true, ...out });
      }
      if (path === "/sync/users" && b.body && b.body.op === "film-move") {
        // 管理員核可的合併／分開：把一部片的資料搬到另一個片名鍵底下。
        //   merge：from 底下全部搬到 to（同一部片有兩個片名）；fid 有給就順便記「這個編號存在 to」
        //   split：from 底下記著 fid 的那幾筆搬到 to（同名的兩部片分開；沒有編號的匿名評分留在原本那一部）
        // 沒帶 go = 只回會搬幾筆（不寫入）。可以重複執行：已經搬過的不會多出一份
        //   unsplit：復原一次分開——from（片名鍵〔年份〕）底下全部搬回 to，拿掉 fid 的那條例外；nf 有給就把這幾筆的編號改記成 nf
        //   retag：不搬資料——from 底下記著 fid 的那幾筆改記成 nf（管理員認定「這幾筆其實是另一部」）
        //   unmerge：復原一次合併——照合併時留的紀錄，把當時從 to（舊片名鍵）搬到 from 的那些搬回去，拿掉轉址。沒有紀錄的（這個功能之前合併的）不能復原
        const x = b.body, kind = ["split", "merge", "unsplit", "retag", "unmerge"].indexOf(x.kind) >= 0 ? x.kind : "";
        const okK = (k) => typeof k === "string" && k.length >= 1 && k.length <= 120;
        const okF = (f) => (/^(tt\d{6,10}|tm\d{1,9})$/.test(String(f || "")) ? String(f) : "");
        const fid = okF(x.fid), nf = okF(x.nf);
        if (kind === "retag" ? !okK(x.from) || !fid || !nf || fid === nf : !kind || !okK(x.from) || !okK(x.to) || x.from === x.to || ((kind === "split" || kind === "unsplit") && !fid) || (nf && nf === fid)) return json({ error: "bad request" }, 400);
        if (!this.env.RATINGS) return json({ error: "評分伺服器沒有連上" }, 502);
        const sql = this.state.storage.sql, dry = x.go !== true, only = kind === "split" ? fid : "";
        const rate = async (body) => { const r = await this.env.RATINGS.admin(body); if (!r || r.error) throw new Error("評分伺服器：" + ((r && r.error) || "沒有回應")); return r; };
        // 貼文搬過去會換編號：掛在貼文上的照片跟著改掛（要在片名鍵還沒換之前做；先記成負的，免得新舊編號撞在一起）
        const reImg = (moved) => {
          const map = (moved && moved.map) || {};
          for (const o of Object.keys(map)) sql.exec("UPDATE post_imgs SET note = ? WHERE k = ? AND note = ?", -Number(map[o]), x.from, Number(o));
          sql.exec("UPDATE post_imgs SET note = -note WHERE k = ? AND note < 0", x.from);
          if (moved) { delete moved.map; delete moved.vd; }
        };
        /** 收藏清單（每個帳號的同步資料）裡，片名鍵 k、記著 from 編號的改記成 to */
        const favRetag = async (k, from, to, write) => {
          let n = 0, start = undefined;
          for (let page = 0; page < 20; page++) {
            const got = await this.state.storage.list({ prefix: "u:", limit: 500, ...(start ? { startAfter: start } : {}) });
            if (!got.size) break;
            for (const [key, v] of got) {
              start = key;
              const list = v && v.data && Array.isArray(v.data.favMovies) ? v.data.favMovies : [];
              const hit = (f) => f && String(f.key || "").replace(SLOT, "") === k.replace(SLOT, "") && !f.fest && f.fid === from;
              if (!list.some(hit)) continue;
              n += list.filter(hit).length;
              if (write) { const both = list.some((f) => f && !hit(f) && !f.fest && f.fid === to && String(f.key || "").replace(SLOT, "") === k.replace(SLOT, "")); v.data.favMovies = list.filter((f) => !(both && hit(f))).map((f) => { if (!hit(f)) return f; const { y, ...rest } = f; return { ...rest, fid: to }; }); /* 換了編號：出品年跟著不算數，App 會重補 */ await this.state.storage.put(key, v); }
            }
            if (got.size < 500) break;
          }
          return n;
        };
        const retagAll = async (k, write) => {
          const r = fidRetag(sql, k, fid, nf, !write);
          const far = await rate({ op: "film-retag", m: k, fid, to: nf, ...(write ? { go: true } : {}) });
          return { entries: r.entries, gifts: r.gifts, favs: await favRetag(k, fid, nf, write), votes: far.votes || 0 };
        };
        if (kind === "unmerge") {
          const log = mergeLogOf(sql, x.to, x.from);
          if (!log) return json({ error: "這次合併沒有留下紀錄，不能自動復原" }, 409);
          try {
            const favBack = async (write) => {
              let n = 0;
              for (const key of log.favs) {
                const v = await this.state.storage.get(key);
                const list = v && v.data && Array.isArray(v.data.favMovies) ? v.data.favMovies : [];
                const hit = (f) => f && f.key === x.from && !f.fest;
                if (!list.some(hit) || list.some((f) => f && f.key === x.to)) continue;
                n += list.filter(hit).length;
                if (write) { v.data.favMovies = list.map((f) => (hit(f) ? { ...f, key: x.to } : f)); await this.state.storage.put(key, v); }
              }
              return n;
            };
            const some = log.devs.length || log.notes.length;
            const far = some ? await rate({ op: "film-move", from: x.from, to: x.to, devs: log.devs, notes: log.notes }) : { votes: 0, notes: 0 };
            const plan = mergeUndo(sql, log, x.to, x.from, true);
            const out = { kind, from: x.from, to: x.to, fid: log.fid, entries: plan.entries, gifts: plan.gifts, both: log.both, favs: await favBack(false), votes: far.votes || 0, notes: far.notes || 0, dry };
            if (dry) return json({ ok: true, ...out });
            // 先拿掉轉址（之後寫到舊片名的不再被帶去合併後那邊），再照紀錄搬回去
            await rate({ op: "fw-set", k: x.to, to: "" });
            if (log.fid) await rate({ op: "alias-set", fid: log.fid, k: "" });
            const back = some ? await rate({ op: "film-move", from: x.from, to: x.to, devs: log.devs, notes: log.notes, go: true }) : { moved: null };
            reImg(back.moved);
            mergeUndo(sql, log, x.to, x.from, false);
            await favBack(true);
            mergeForget(sql, x.to, x.from, log.fid);
            return json({ ok: true, ...out, moved: back.moved || null });
          } catch (e) { return json({ error: String((e && e.message) || e) }, 502); }
        }
        if (kind === "retag") {
          try {
            const r = await retagAll(x.from, !dry);
            return json({ ok: true, kind, from: x.from, fid, nf, ...r, both: 0, notes: 0, dry });
          } catch (e) { return json({ error: String((e && e.message) || e) }, 502); }
        }
        try {
          const plan = filmMove(sql, x.from, x.to, only, true);
          const favOf = (f) => f && f.key === x.from && !f.fest && (!only || f.fid === only);
          const apart = (a, b) => !!a.fid && !!b.fid && a.fid !== b.fid && a.y > 0 && b.y > 0 && Math.abs(a.y - b.y) > 1; // 跟 App 的 favApart 同一條
          const favKeys = []; // 這次搬了誰的收藏（復原合併用）
          const favs = async (write) => {
            let n = 0, start = undefined;
            for (let page = 0; page < 20; page++) {
              const got = await this.state.storage.list({ prefix: "u:", limit: 500, ...(start ? { startAfter: start } : {}) });
              if (!got.size) break;
              for (const [k, v] of got) {
                start = k;
                const list = v && v.data && Array.isArray(v.data.favMovies) ? v.data.favMovies : [];
                if (!list.some(favOf)) continue;
                n += list.filter(favOf).length;
                if (!write) continue;
                const at = list.find((f) => f && f.key === x.to); // 兩邊都收藏了：留原本在新位置的那一筆
                if (kind === "unsplit" && at && list.some((f) => favOf(f) && apart(f, at))) continue; // 真的是同名的兩部，兩筆都留著，代號不動
                const has = !!at;
                if (!has) favKeys.push(k);
                v.data.favMovies = list.filter((f) => !(favOf(f) && has)).map((f) => (favOf(f) ? { ...f, key: x.to } : f));
                await this.state.storage.put(k, v); // 同步時間（at）不動，各台裝置照常合併
              }
              if (got.size < 500) break;
            }
            return n;
          };
          const devs = only ? plan.devs : null;
          const far = await rate({ op: "film-move", from: x.from, to: x.to, ...(devs ? { devs, fid } : {}) });
          const out = { kind, from: x.from, to: x.to, fid, entries: plan.entries, gifts: plan.gifts, both: plan.both, favs: await favs(false), votes: far.votes || 0, notes: far.notes || 0, dry };
          if (dry) return json({ ok: true, ...out });
          if (kind === "unsplit") {
            // 先拿掉例外（之後寫進來的不再放到〔年份〕那邊），再全部搬回去，最後把編號改記
            await rate({ op: "alias-set", fid, k: "" });
            aliasDrop(sql, fid, x.from);
            const back = await rate({ op: "film-move", from: x.from, to: x.to, go: true });
            reImg(back.moved);
            filmMove(sql, x.from, x.to, "", false);
            await favs(true);
            const tag = nf ? await retagAll(x.to, true) : null;
            return json({ ok: true, ...out, moved: back.moved || null, retag: tag });
          }
          // 先把「之後寫進來的放哪裡」記好（兩邊伺服器都記），再搬：搬的期間有人寫入也不會落在舊位置
          if (fid) await rate({ op: "alias-set", fid, k: x.to });
          if (kind === "merge") await rate({ op: "fw-set", k: x.from, to: x.to });
          moveNote(sql, kind, fid, x.from, x.to);
          const moved = await rate({ op: "film-move", from: x.from, to: x.to, ...(devs ? { devs, fid } : {}), go: true });
          // 合併：記下這次搬了哪些，之後才有辦法「復原合併」
          const mp = kind === "merge" ? mergePlan(sql, x.from, x.to) : null;
          const got = moved.moved || {}, far2 = { devs: Array.isArray(got.vd) ? got.vd : [], notes: Object.values(got.map || {}).map(Number).filter(Boolean) };
          reImg(moved.moved);
          filmMove(sql, x.from, x.to, only, false);
          await favs(true);
          if (mp) mergeLogAdd(sql, x.from, x.to, fid, { ...mp, favs: favKeys, ...far2 });
          return json({ ok: true, ...out, moved: moved.moved || null });
        } catch (e) { return json({ error: String((e && e.message) || e) }, 502); }
      }
      if (path === "/sync/users" && b.body && b.body.op === "film-audit") {
        // 盤點有使用者資料的片：片單、特典（社群資料表）加上每個帳號同步資料裡的收藏電影。只回片名和筆數
        const { out, users } = await this.auditRows();
        return json({ ok: true, users, list: Object.values(out), marks: (await this.state.storage.get("audit-mark")) || { later: [], done: [] }, merges: mergeLogList(this.state.storage.sql), late: (await this.state.storage.get("tmdb-late")) || [] });
      }
      if (path === "/sync/users" && b.body && b.body.op === "film-can") return json(await filmCan(this.env, this.state.storage.sql, b.body.list)); // 認不出來的片現在有沒有得選
      if (path === "/sync/users" && b.body && b.body.op === "audit-mark") return this.auditMark(b.body);
      if (path === "/sync/users") return socialAdmin(this, b.body || {});
      // 用 QR Code 登入的電腦只能看名單：能加人的話，12 小時的期限就擋不住了
      if (path === "/sync/admins" && sess.qr && (b.body || {}).op !== "list") return json({ error: "這台是用 QR Code 登入的，要改名單請用手機操作" }, 403);
      return path === "/sync/admins" ? this.adminList(b.body || {}, sess.adm) : this.adminFeedback(b.body || {});
    }
    // 管理員專區：貼文的人工審核。轉給評分伺服器的管理入口（服務綁定，外面連不到）
    if (path === "/sync/admin") {
      if (!admin || !this.env.RATINGS) return json({ error: "forbidden" }, 403);
      try {
        const result = await this.env.RATINGS.admin(b.body || {});
        // 貼文管理：把每一則的帳號代號換成暱稱（by；不公開帳號加註），代號本身不往外送
        if (result && (result.recent || result.flagged)) {
          const sql = this.state.storage.sql, names = {};
          const nameOf = (a) => {
            if (!(a in names)) { const u = sql.exec("SELECT name, pub FROM users WHERE uid >= ? AND uid < ? LIMIT 1", a, a + "g").toArray()[0]; names[a] = u ? (u.name || "（還沒取暱稱）") + (u.pub ? "" : "（不公開）") : "（帳號已刪除）"; }
            return names[a];
          };
          const tag = (n) => { if (n && n.a) { try { n.by = nameOf(String(n.a)); } catch (_) {} delete n.a; } };
          for (const n of result.recent || []) tag(n);
          for (const k of Object.keys(result.flagged || {})) for (const n of result.flagged[k]) tag(n);
        }
        if (result && result.more) filmNames(this.state.storage.sql, [].concat(result.more.votes || [], result.more.notes || [])); // 用量的明細：片名鍵換成看得懂的片名
        // 管理員改了「這部片是哪一部」（IMDb 認定）或指定了連映內容：馬上請資料流程重跑一次，評分、海報幾分鐘內就換過來，不用等下一個整點
        const bd = b.body || {};
        if (result && !result.error && (((bd.op === "genre-apply" && bd.im) || bd.op === "ident-set") || (bd.op === "combo-set" && Array.isArray(bd.cb))) && this.env.GH_DISPATCH_TOKEN) {
          await this.startFlow("meta.yml");
          if (ratingsWant(bd)) await this.ratingsSoon().catch(() => {}); // 歷年電影：簡介、演職員、TMDB 評分在另一條流程
        }
        return json({ ok: true, result });
      } catch (e) { return json({ error: "評分伺服器沒有回應" }, 502); }
    }
    if (path === "/sync/logout") { if (!sess.byKey) this.bump("logout"); await this.state.storage.delete(tkey); return json({ ok: true }); }
    if (path === "/sync/wipe") {
      this.bump("wipe");
      this.pairs.drop(sess.uid);
      // 連結的登入方式一起拿掉；用過 Apple 登入的，向 Apple 撤銷授權
      const lm = await this.state.storage.get("lm:" + sess.uid);
      const ids = [sess.uid, lm && lm.alt].filter(Boolean).map(String), us = ids.map((x) => x.slice(0, 40));
      for (const idh of ids) await this.appleDrop(idh);
      for (const idh of ids) await this.state.storage.delete(["lk:", "lm:", "lq:", "u:"].map((p) => p + idh));
      // 登入後送過的意見回饋整則刪掉（使用者定的，2026-12-31）；要在 pushUnlink 前面，等著送的回饋通知才會一起拿掉
      await this.feedbackDrop((await this.feedbackAll()).filter((f) => us.indexOf(f.u) >= 0));
      const fq = await this.state.storage.get("fq"), au = await this.state.storage.get("au");
      if (fq && fq.by && us.some((u) => fq.by["u:" + u] || fq.by["r:u:" + u])) { for (const u of us) { delete fq.by["u:" + u]; delete fq.by["r:u:" + u]; } await this.state.storage.put("fq", fq); }
      if (au && us.some((u) => au[u])) { for (const u of us) delete au[u]; await this.state.storage.put("au", au); }
      for (const u of us) {
        await this.state.storage.delete("fu:" + u);
        await this.pushUnlink(u);
        // 今天的用量代號換成隨機的：人數照算，但不再是這個帳號
        this.state.storage.sql.exec("UPDATE usage_ids SET id = replace(id, ?, ?) WHERE instr(id, ?) > 0", u, crypto.randomUUID().replace(/-/g, ""), u);
      }
      if (ids[1]) wipeRows(this.state.storage.sql, ids[1]); // 連結之前用另一種登入留下的零星紀錄（這個帳號自己的在 /social/wipe 清過了）
      const all = await this.state.storage.list({ prefix: "t:" });
      for (const [k, v] of all) if (v && v.uid === sess.uid) await this.state.storage.delete(k);
      return json({ ok: true });
    }
    return json({ error: "not found" }, 404);
  }
  /** 用量統計：worker.js 每隔一陣子把累積的次數和新出現的匿名代號交過來（日期用 UTC，跟 Cloudflare 的每日額度同一個算法） */
  usageAdd(b) {
    const sql = this.state.storage.sql, day = new Date().toISOString().slice(0, 10);
    for (const [cat, n] of Object.entries(b.n || {}).slice(0, 100)) { // 以前只收前 20 項，種類一多會漏記；一次最多 100 項（每項一列寫入）
      if (!/^[a-z0-9-]{2,16}$/.test(cat) || cat === "devices" || cat === "accounts" || !(Number(n) > 0)) continue;
      sql.exec("INSERT INTO usage (day, cat, n) VALUES (?, ?, ?) ON CONFLICT(day, cat) DO UPDATE SET n = n + excluded.n", day, cat, Math.min(1e6, Math.round(Number(n))));
    }
    for (const id of (Array.isArray(b.ids) ? b.ids : []).slice(0, 3000)) if (/^[A-Za-z0-9]{10,20}$/.test(String(id))) sql.exec("INSERT OR IGNORE INTO usage_ids (day, id) VALUES (?, ?)", day, String(id));
    // 過了當天：只留「那天幾台裝置」，代號全部刪掉；統計最多留 60 天
    // （代號有兩種：裝置的是純英數；「a:」開頭的是那天有打開片刻的登入帳號，見 usageAccount）
    for (const [d, cs] of Object.entries(this.useEventCounts("day < ?", day))) for (const [k, n] of Object.entries(cs)) sql.exec("INSERT INTO usage (day, cat, n) VALUES (?, ?, ?) ON CONFLICT(day, cat) DO UPDATE SET n = excluded.n", d, k, n);
    for (const r of sql.exec("SELECT day, SUM(id NOT LIKE '%:%') AS c, SUM(id LIKE 'a:%') AS a FROM usage_ids WHERE day < ? GROUP BY day", day).toArray()) {
      sql.exec("INSERT INTO usage (day, cat, n) VALUES (?, 'devices', ?) ON CONFLICT(day, cat) DO UPDATE SET n = excluded.n", r.day, r.c);
      sql.exec("INSERT INTO usage (day, cat, n) VALUES (?, 'accounts', ?) ON CONFLICT(day, cat) DO UPDATE SET n = excluded.n", r.day, r.a);
      sql.exec("DELETE FROM usage_ids WHERE day = ?", r.day);
    }
    const cut = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
    sql.exec(`INSERT INTO usage_old (cat, n) SELECT cat, SUM(n) FROM usage WHERE day < ? AND ${USE_TIMES} GROUP BY cat ON CONFLICT(cat) DO UPDATE SET n = n + excluded.n`, cut);
    sql.exec("DELETE FROM usage WHERE day < ?", cut);
    return { ok: true };
  }
  /** 管理員專區的「用量」：最近 14 天，每天幾台裝置、各類請求幾次 */
  /** 伺服器自己數的事件（登入、評分、貼文、追蹤、送出的通知…）：直接加在今天的統計上 */
  bump(cat, n = 1) {
    try { this.state.storage.sql.exec("INSERT INTO usage (day, cat, n) VALUES (?, ?, ?) ON CONFLICT(day, cat) DO UPDATE SET n = n + excluded.n", new Date().toISOString().slice(0, 10), cat, n); } catch (_) {}
  }
  /** 用量統計：某個功能今天被用了幾次、幾台裝置、幾個登入的帳號（年度回顧、分享個人頁…）。
   *  只記次數；裝置、帳號的代號跟其他用量一樣過了當天只留人數（代號寫成 e:功能:d:裝置的當日代號／e:功能:u:帳號） */
  async useEvent(b, dayId) {
    // 一次可以回報好幾個（es）：一台裝置有收藏哪幾種，一個請求送完
    const got = (Array.isArray(b.es) ? b.es : [b.e]).slice(0, 20).map(String);
    const list = got.filter((e, i, l) => USE_EVENTS.indexOf(e) >= 0 && l.indexOf(e) === i).slice(0, 8), vers = [got.find((e) => USE_VER.test(e)), got.find((e) => USE_WEB.test(e))].filter(Boolean);
    const first = got.find((e) => APP_NEW.test(e));
    if (!list.length && !vers.length && !first) return { ok: false };
    const sql = this.state.storage.sql, day = new Date().toISOString().slice(0, 10);
    if (first && /^[A-Za-z0-9]{10,20}$/.test(dayId)) { // 手機沒收到回應會再送一次：同一台同一天只算一次
      const id = `n:${first}:${dayId}`;
      if (!sql.exec("SELECT 1 AS x FROM usage_ids WHERE day = ? AND id = ?", day, id).toArray().length) {
        sql.exec("INSERT INTO usage_ids (day, id) VALUES (?, ?)", day, id);
        sql.exec("INSERT INTO app_new (day, k, n) VALUES (?, ?, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1", twDay(), first);
      }
    }
    if (/^[A-Za-z0-9]{10,20}$/.test(dayId)) for (const ver of vers) {
      const kinds = new Set(sql.exec("SELECT id FROM usage_ids WHERE day = ? AND id LIKE ?", day, ver.slice(0, 2) + "%").toArray().map((r) => String(r.id).split(":").slice(0, 3).join(":")));
      if (kinds.has(ver) || kinds.size < USE_VER_DAY) sql.exec("INSERT OR IGNORE INTO usage_ids (day, id) VALUES (?, ?)", day, `${ver}:${dayId}`);
    }
    let uid = "";
    if (/^[0-9a-f]{64}$/.test(String(b.token || ""))) { const sess = await this.state.storage.get("t:" + (await sha256hex(String(b.token)))); if (sess) uid = String(sess.uid).slice(0, 40); }
    for (const e of list) {
      this.bump("ev-" + e);
      if (/^[A-Za-z0-9]{10,20}$/.test(dayId)) sql.exec("INSERT OR IGNORE INTO usage_ids (day, id) VALUES (?, ?)", day, `e:${e}:d:${dayId}`);
      if (uid) sql.exec("INSERT OR IGNORE INTO usage_ids (day, id) VALUES (?, ?)", day, `e:${e}:u:${uid}`);
    }
    return { ok: true };
  }
  /** 某一天各功能的裝置數、帳號數，和 App 各版本、網頁程式各版本的裝置數：{ "ev-year-d": 3, "ev-year-u": 2, "ver-s-0.1.0(123)": 5, "web-s-2026.12.25-1131": 4, … } */
  useEventCounts(where, arg) {
    const out = {};
    for (const r of this.state.storage.sql.exec(`SELECT day, id FROM usage_ids WHERE (id LIKE 'e:%' OR id LIKE 'v:%' OR id LIKE 'w:%') AND ${where}`, arg).toArray()) {
      const p = String(r.id).split(":");
      if (p[0] === "e" && (USE_EVENTS.indexOf(p[1]) < 0 || (p[2] !== "d" && p[2] !== "u"))) continue;
      const d = out[r.day] || (out[r.day] = {}), k = p[0] === "v" || p[0] === "w" ? `${p[0] === "v" ? "ver" : "web"}-${p[1]}-${p[2]}` : `ev-${p[1]}-${p[2]}`;
      d[k] = (d[k] || 0) + 1;
    }
    return out;
  }
  /** 記一筆「這個登入帳號今天有打開片刻」（社群的 me 每次開啟會打一次）。跟裝置代號一樣，過了當天只留人數 */
  usageAccount(uid) {
    this.state.storage.sql.exec("INSERT OR IGNORE INTO usage_ids (day, id) VALUES (?, ?)", new Date().toISOString().slice(0, 10), "a:" + String(uid).slice(0, 40));
  }
  /** 帳號的總數（評估規模用，只有數字）：登入過的帳號、取了暱稱的、公開的、有片單的；開通知的裝置 */
  async usageTotals() {
    const sql = this.state.storage.sql, st = this.state.storage;
    const ids = new Set();
    const scan = async (prefix, pick) => { let after; for (;;) { const page = await st.list({ prefix, limit: 1000, ...(after ? { startAfter: after } : {}) }); if (!page.size) break; for (const [k, v] of page) { after = k; pick(k, v); } if (page.size < 1000) break; } };
    let sessions = 0, subs = 0, linked = 0;
    await scan("t:", (_k, v) => { sessions++; if (v && v.uid) ids.add(v.uid); });   // 目前登入中的（一個帳號可以登入好幾台）
    // 收藏的統計：只算有登入、同步過設定的帳號（沒登入的收藏只存在手機裡，伺服器沒有）。
    // 每一種：幾個帳號有收藏、總共幾筆、最多人收藏的前 30 個（只有名稱和人數，不帶是誰）
    const fav = { synced: 0, watch: { users: 0, film: 1, by: new Map() }, cinemas: { users: 0, by: new Map() }, movies: { users: 0, film: 1, by: new Map() }, people: { users: 0, by: new Map() }, issuers: { users: 0, by: new Map() } };
    let who = 0; // 第幾個帳號（只用來不重複算人，不輸出）
    const tally = (g, list, keyOf, labelOf) => {
      const seen = new Set();
      for (const x of Array.isArray(list) ? list.slice(0, 500) : []) { const k = String(keyOf(x) || "").slice(0, 120); if (!k || seen.has(k)) continue; seen.add(k); const o = g.by.get(k) || { label: String(labelOf(x) || k).slice(0, 80), who: new Set() }; o.who.add(who); if (g.film) { favFilm(o, x); if (x && x.fest && typeof x.fest === "object") o.fest = { id: String(x.fest.id || "").slice(0, 40), film: String(x.fest.film || "").slice(0, 60), name: String(x.fest.name || "").slice(0, 60) }; if (o.fest || /黑白版|連映|馬拉松場|《[^》]+》.*《[^》]+》/.test(o.label)) o.alone = true; } g.by.set(k, o); }
      if (seen.size) g.users++;
    };
    await scan("u:", (k, v) => {
      ids.add(k.slice(2));                                                           // 有同步過設定的帳號
      const d = v && v.data; if (!d || typeof d !== "object") return;
      fav.synced++; who++;
      tally(fav.cinemas, d.favorites, (x) => (typeof x === "string" ? x : ""), (x) => x);
      tally(fav.movies, d.favMovies, (x) => x && x.key, (x) => x && x.title);
      tally(fav.people, d.favPeople, (x) => x && x.id, (x) => x && x.name);
      tally(fav.watch, d.watch, (x) => x && x.key, (x) => x && x.title);
      tally(fav.issuers, d.favIssuers, (x) => (typeof x === "string" ? x : ""), (x) => x);
    });
    const favOut = { synced: fav.synced };
    for (const g of ["watch", "cinemas", "movies", "people", "issuers"]) {
      const all = [...(fav[g].film ? favMerge(fav[g].by) : fav[g].by).entries()];
      favOut[g] = { users: fav[g].users, total: all.reduce((n, [, o]) => n + o.who.size, 0), top: all.sort((a, b) => b[1].who.size - a[1].who.size).slice(0, 30).map(([id, o]) => ({ id, label: o.label, n: o.who.size, ...(fav[g].film ? favOne(o) : {}), ...(o.fest ? { fest: o.fest } : {}) })) };
    }
    for (const r of sql.exec("SELECT uid FROM users UNION SELECT DISTINCT uid FROM entries").toArray()) ids.add(r.uid);
    const subsBy = { ios: 0, android: 0, apple: 0, google: 0, other: 0 }; // 開通知的裝置各幾台
    await scan("s:", (_k, v) => { subs++; if (v && v.u) linked++; const p = pushPlat(v && v.endpoint); subsBy[p in subsBy ? p : "other"]++; });
    // 用哪一種登入：lm: 記主要的（main，沒有記的是 Google）和連結的另一種（alt）
    let apple = 0, both = 0;
    await scan("lm:", (k, v) => { if (!v || !ids.has(k.slice(3))) return; if (v.alt) both++; else if (v.main === "apple") apple++; });
    const one = (q) => sql.exec(q).toArray()[0].c;
    const size = { bytes: Number(sql.databaseSize) || 0, entries: one("SELECT COUNT(*) AS c FROM entries"), follows: one("SELECT COUNT(*) AS c FROM follows"), reqs: one("SELECT COUNT(*) AS c FROM follow_reqs"), activity: one("SELECT COUNT(*) AS c FROM activity"), notes: one("SELECT COUNT(*) AS c FROM entries WHERE x != ''"), feedback: Number(await st.get("fn")) || 0 };
    return { size, accounts: ids.size, apple, both, sessions, named: one("SELECT COUNT(*) AS c FROM users"), pub: one("SELECT COUNT(*) AS c FROM users WHERE pub = 1 AND hidden = 0"), diary: one("SELECT COUNT(DISTINCT uid) AS c FROM entries"), subs, linked, subsBy, fav: favOut };
  }
  /** 用量頁點進去的明細（只有管理員讀得到）。帳號只有暱稱或一組匿名代號（帳號識別碼的前六碼），伺服器本來就沒有存 email、裝置型號 */
  async usageDetail() {
    const sql = this.state.storage.sql, st = this.state.storage;
    const scan = async (prefix, pick) => { let after; for (;;) { const page = await st.list({ prefix, limit: 1000, ...(after ? { startAfter: after } : {}) }); if (!page.size) break; for (const [k, v] of page) { after = k; pick(k, v); } if (page.size < 1000) break; } };
    const acc = {};
    const get = (uid) => acc[uid] || (acc[uid] = { id: String(uid).slice(0, 6), name: "", pub: false, hidden: false, devices: 0, last: 0, synced: false, entries: 0, notes: 0, subs: 0, way: "google", at: 0 /* 最近一次同步 */, ds: [] /* 每台登入：時間、是不是 QR Code */, dv: [] /* 開了通知的每一台 */ });
    const sessions = [], subs = [];
    await scan("t:", (_k, v) => { if (!v || !v.uid) return; const a = get(v.uid); a.devices++; a.last = Math.max(a.last, Number(v.at) || 0); sessions.push({ uid: v.uid, at: Number(v.at) || 0 }); a.ds.push({ at: Number(v.at) || 0, ...(v.qr ? { qr: 1 } : {}) }); });
    await scan("u:", (k, v) => { const a = get(k.slice(2)); a.synced = true; a.at = Number(v && v.at) || 0; });
    for (const r of adminCards(sql)) Object.assign(get(r.uid), r.card);
    for (const r of sql.exec("SELECT uid, COUNT(*) AS c, SUM(x != '') AS n FROM entries GROUP BY uid").toArray()) Object.assign(get(r.uid), { entries: r.c, notes: r.n || 0 });
    await scan("lm:", (k, v) => { const a = v && acc[k.slice(3)]; if (a) a.way = v.alt ? "both" : v.main === "apple" ? "apple" : "google"; }); // 用哪一種登入（沒有記的是 Google，跟 usageTotals 同一套）
    const plat = pushPlat;
    // 訂閱上記的是帳號識別碼的前 40 碼：對回完整的那一個
    const by40 = new Map(Object.keys(acc).map((k) => [k.slice(0, 40), k])), full = (u) => by40.get(u) || u;
    await scan("s:", (_k, v) => { if (!v) return; const x = { plat: plat(v.endpoint), favs: (v.favs || []).length, kinds: KINDS.filter((k) => v.prefs && v.prefs[k]), at: Number(v.at) || 0 }; if (v.u) { v = { ...v, u: full(v.u) }; const a = get(v.u); a.subs++; a.dv.push(x); } subs.push({ uid: v.u || "", ...x }); });
    for (const a of Object.values(acc)) { a.ds.sort((x, y) => y.at - x.at); a.dv.sort((x, y) => y.at - x.at); }
    const who = (uid) => (uid ? { id: acc[uid] ? acc[uid].id : String(uid).slice(0, 6), name: acc[uid] ? acc[uid].name : "" } : null);
    return {
      accounts: Object.values(acc).sort((a, b) => b.last - a.last || (a.name < b.name ? -1 : 1)),
      sessions: sessions.sort((a, b) => b.at - a.at).slice(0, 500).map((x) => ({ who: who(x.uid), at: x.at })),
      subs: subs.sort((a, b) => b.at - a.at).slice(0, 500).map((x) => ({ who: who(x.uid), plat: x.plat, favs: x.favs, kinds: x.kinds, at: x.at })),
    };
  }
  /** 功能、互動從開始統計到現在各幾次 */
  useAll() {
    const out = {};
    for (const q of ["SELECT cat, n FROM usage_old", `SELECT cat, SUM(n) AS n FROM usage WHERE ${USE_TIMES} GROUP BY cat`]) for (const r of this.state.storage.sql.exec(q).toArray()) out[r.cat] = (out[r.cat] || 0) + r.n;
    return out;
  }
  /** 手機 App 的測試人數：每天第一次打開的台數（app_new）、iPhone 測試群組的人數（tools/testers.mjs 每小時送來） */
  async appTest() {
    const days = {}, all = {}, from = new Date(Date.now() + 8 * 3600e3 - 13 * 864e5).toISOString().slice(0, 10);
    for (const r of this.state.storage.sql.exec("SELECT day, k, n FROM app_new").toArray()) { all[r.k] = (all[r.k] || 0) + r.n; if (r.day >= from) (days[r.day] || (days[r.day] = {}))[r.k] = r.n; }
    const t = await this.state.storage.get("testers"), today = twDay();
    const before = t ? Object.keys(t.days).filter((d) => d < today).sort().pop() : "";
    return { today, days, all, group: t ? { at: t.at, n: t.n, by: t.by, days: Object.fromEntries(Object.entries(t.days).filter(([d]) => d >= from)), ...(before ? { was: t.days[before], wasDay: before } : {}) } : null };
  }
  async testersPut(b) {
    const n = Number(b && b.n);
    if (!Number.isInteger(n) || n < 0 || n > 100000) return json({ error: "bad count" }, 400);
    const by = {};
    for (const [k, v] of Object.entries((b && b.by) || {}).slice(0, 12)) if (/^[A-Z_]{1,24}$/.test(k) && Number.isInteger(v) && v >= 0) by[k] = v;
    const old = (await this.state.storage.get("testers")) || { days: {} }, days = { ...old.days, [twDay()]: n };
    for (const d of Object.keys(days).sort().slice(0, -60)) delete days[d];
    await this.state.storage.put("testers", { at: Date.now(), n, by, days });
    return json({ ok: true });
  }
  /** 最近 14 天每天的次數（只讀 usage 這張小表和今天的代號） */
  usageDays() {
    const sql = this.state.storage.sql, today = new Date().toISOString().slice(0, 10);
    const days = {};
    for (const r of sql.exec("SELECT day, cat, n FROM usage WHERE day >= ? ORDER BY day DESC", new Date(Date.now() - 13 * 864e5).toISOString().slice(0, 10)).toArray()) {
      const d = days[r.day] || (days[r.day] = { day: r.day, devices: 0, accounts: 0, n: {} });
      if (r.cat === "devices") d.devices = r.n; else if (r.cat === "accounts") d.accounts = r.n; else d.n[r.cat] = r.n;
    }
    const live = sql.exec("SELECT COALESCE(SUM(id NOT LIKE '%:%'), 0) AS c, COALESCE(SUM(id LIKE 'a:%'), 0) AS a FROM usage_ids WHERE day = ?", today).toArray()[0];
    if (days[today] || live.c || live.a) { const d = days[today] || (days[today] = { day: today, devices: 0, accounts: 0, n: {} }); d.devices = live.c; d.accounts = live.a; }
    const evNow = this.useEventCounts("day = ?", today)[today];
    if (evNow && days[today]) Object.assign(days[today].n, evNow);
    return { today, days: Object.values(days).sort((a, b) => (a.day < b.day ? 1 : -1)) };
  }
  async usageRead() {
    const sql = this.state.storage.sql;
    return { ...this.usageDays(), totals: await this.usageTotals(), app: await this.appTest(), grow: growth(sql), all: this.useAll(), cf: await cfStats(this.env), cfLimit: CF_LIMITS, cfAlert: [CF_WARN, CF_URGENT] };
  }
  /** 有人回覆、追蹤某個帳號：對那個帳號登入的每一台裝置推一則（那台有開這種通知才推）。
   *  在對方的勿擾時段就先記著（pq:…），等每小時的排程在勿擾時段過後一起送 */
  /** 送一則到一台裝置，回傳推送服務的狀態碼（出錯是 0）。送到 iPhone App 的另外記下來（nl:…）：
   *  App 沒開著時系統不會叫它起來記，通知中心又只留同一種的最後一則、滑掉就沒了，App 打開時才來這裡補齊（noteTake）。
   *  網頁版（sw.js）、Android App（Notes.java）收到當下自己會記，不用。登入後的社群通知在 activity 那一份已經有了，也不記 */
  async deliver(id, sub, note) {
    const at = (this.noteAt = Math.max(Date.now(), (this.noteAt || 0) + 1)); // App 的紀錄用時間當編號：不重複
    const apple = isApns(sub.endpoint);
    const st = await send(sub, apple ? { ...note, at } : note, this.env).catch(() => 0);
    const tag = String(note.tag || "");
    if (apple && st >= 200 && st < 300 && !SOCIAL_TAG.test(tag)) {
      const k = "nl:" + id.slice(2), had = (await this.state.storage.get(k)) || [];
      await this.state.storage.put(k, [...had.filter((n) => n.at > at - NOTE_KEEP), { at, title: String(note.title || ""), body: String(note.body || ""), tag, url: String(note.url || "/") }].slice(-50)).catch(() => 0);
    }
    return st;
  }
  /** iPhone App 來拿還沒記到的通知；got = 手機已經拿到哪個時間，那之前的就刪掉 */
  async noteTake(id, got) {
    const k = "nl:" + id.slice(2), had = await this.state.storage.get(k);
    if (!had) return [];
    const left = had.filter((n) => n.at > got && n.at > Date.now() - NOTE_KEEP);
    if (!left.length) await this.state.storage.delete(k); else if (left.length < had.length) await this.state.storage.put(k, left);
    return left;
  }
  /** 很久沒打開 App 的：滿 30 天的也刪掉（一天看一次） */
  async noteSweep() {
    let after = "";
    for (;;) {
      const got = await this.state.storage.list({ prefix: "nl:", limit: 100, ...(after ? { startAfter: after } : {}) });
      for (const [k, had] of got) {
        after = k;
        const left = had.filter((n) => n.at > Date.now() - NOTE_KEEP);
        if (!left.length) await this.state.storage.delete(k); else if (left.length < had.length) await this.state.storage.put(k, left);
      }
      if (got.size < 100) return;
    }
  }
  /** 推送服務說這個位址失效了（404、410）：刪掉訂閱，另外留一個記號（x:…），同一個位址再來訂閱時告訴手機「這個已經失效，換一個」 */
  async dropSub(id) {
    await this.state.storage.delete(id);
    await this.state.storage.delete("bn:" + id.slice(2));
    await this.state.storage.delete("nl:" + id.slice(2));
    await this.state.storage.put("x:" + id.slice(2), Date.now());
    this.bump("push-gone");
  }
  /** 計時器：上一輪到上限還沒送完的，接著送下一輪（見 run 最後面） */
  async alarm() {
    // 計時器只有一個，四件事共用：歷年評分該啟動了、推播合併到期、公告還沒送完、上一輪還沒送完。一次執行對外連線有上限，所以合併的有送出去就先停，一秒後再做別的
    const st = this.state.storage;
    let next = 0, rt = 0;
    try { rt = await this.ratingsDue(); } catch (_) {}
    try {
      const h = await holdFlush(this, st.sql);
      next = h.next;
      if (h.sent && ((await st.get("bc:job")) || (await st.get("rq")))) { await this.wakeAt(Date.now() + 1000); return; }
    } catch (_) {}
    try {
      if (await st.get("bc:job")) await this.broadcastStep();
      else if (await st.get("rq")) await this.run(true);
    } catch (_) {}
    for (const t of [next, rt]) if (t) await this.wakeAt(Math.max(t, Date.now() + 1000)).catch(() => {});
  }
  /** 請 GitHub 跑一次某個資料流程 */
  startFlow(file, inputs) {
    return fetch(`https://api.github.com/repos/morgan91204/scriptable-movie-schedule/actions/workflows/${file}/dispatches`, {
      method: "POST",
      headers: { authorization: `Bearer ${this.env.GH_DISPATCH_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "scheduler", "content-type": "application/json" },
      body: JSON.stringify({ ref: "main", ...(inputs ? { inputs } : {}) }),
    }).catch(() => null);
  }
  /** 管理員：把現在的網站程式放給手機 App（go）、收回上一次放出的（back），或只看現在的狀況。真正做事的是 app-live.yml */
  async appLive(go) {
    if (!this.env.GH_DISPATCH_TOKEN) return json({ error: "伺服器還沒有設定啟動流程的權杖" }, 503);
    if (go === "auto-on" || go === "auto-off") { await this.state.storage.put("live:off", go === "auto-off"); return json({ ok: true, auto: go === "auto-on" }); }
    if (go && go !== "go" && go !== "back") return json({ error: "bad op" }, 400);
    const last = async () => {
      try {
        const r = await fetch("https://api.github.com/repos/morgan91204/scriptable-movie-schedule/actions/workflows/app-live.yml/runs?per_page=1", { headers: { authorization: `Bearer ${this.env.GH_DISPATCH_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "scheduler" } });
        const x = ((await r.json()).workflow_runs || [])[0];
        return x ? { at: Date.parse(x.created_at) || 0, state: x.status === "completed" ? String(x.conclusion || "") : "running" } : null;
      } catch (_) { return null; }
    };
    if (go) {
      const at = (await this.state.storage.get("live:at")) || 0, run = await last();
      if (Date.now() - at < 60e3 || (run && run.state === "running")) return json({ error: "上一次還在跑，跑完再按" }, 409);
      const r = await this.startFlow("app-live.yml", { op: go === "back" ? "收回" : "放出" });
      if (!r || !r.ok) return json({ error: "啟動不了，等一下再試" }, 502); // 204 或 200 都是成功
      await this.state.storage.put("live:at", Date.now());
      if (go === "back") await this.state.storage.put("live:off", true); // 收回了：自動放出先停，修好再由管理員打開
      return json({ ok: true });
    }
    let app = "";
    try { const r = await this.env.ASSETS.fetch(new Request("https://app/live/latest.json")); if (r.ok) app = String((await r.json()).v || ""); } catch (_) {}
    return json({ ok: true, site: DEPLOYED, app: app.startsWith("2000") ? "" : app, run: await last(), auto: !(await this.state.storage.get("live:off")) });
  }
  /** 每天清晨 5 點：啟動一次「自動」放出（真的要不要放由 tools/live-auto.mjs 判斷）。管理員關掉、或剛收回過就不啟動 */
  async liveAuto(now = Date.now()) {
    if (!this.env.GH_DISPATCH_TOKEN || (await this.state.storage.get("live:off"))) return false;
    const r = await this.startFlow("app-live.yml", { op: "自動" });
    await this.state.storage.put("live:auto", { at: now, ok: !!(r && r.ok) });
    return true;
  }
  /** 早上 8 點看清晨那一次有沒有成功，沒有就通知管理員一次（不放在 5 點通知：夜間不發） */
  async liveCheck(now = Date.now()) {
    const a = await this.state.storage.get("live:auto");
    if (!a || a.told || now - a.at > 12 * 3600e3) return false;
    let bad = !a.ok;
    if (a.ok) {
      try {
        const r = await fetch("https://api.github.com/repos/morgan91204/scriptable-movie-schedule/actions/workflows/app-live.yml/runs?per_page=10", { headers: { authorization: `Bearer ${this.env.GH_DISPATCH_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "scheduler" } });
        if (!r.ok) return false; // 問不到就不亂通知
        const x = ((await r.json()).workflow_runs || []).filter((y) => Date.parse(y.created_at) >= a.at - 60e3).pop(); // 清晨之後最早的那一次
        bad = !x || x.status !== "completed" || x.conclusion !== "success";
      } catch (_) { return false; }
    }
    await this.state.storage.put("live:auto", { ...a, told: true });
    if (bad) await this.adminPush({ title: "手機 App 今天沒有自動換新版", body: "清晨的自動放出沒有成功，App 還在用原本的版本。可以到管理員專區「手機 App」再放一次", tag: "admin:live", url: "/?tab=admin" });
    return bad;
  }
  /** 管理員認定了歷年電影：RATINGS_WAIT 後啟動「歷年評分」一次，這段時間內再認定的一起查（不往後延，也不會多跑） */
  async ratingsSoon(now = Date.now()) {
    const st = this.state.storage;
    let due = await st.get("rt:due");
    if (!due) await st.put("rt:due", (due = now + RATINGS_WAIT));
    await this.wakeAt(Math.max(due, now + 1000));
  }
  /** 計時器響時問：到了就啟動（先清掉再啟動，失敗就等平常的排程），回傳 0；還沒到回傳那個時間 */
  async ratingsDue(now = Date.now()) {
    const due = await this.state.storage.get("rt:due");
    if (!due || due > now) return due || 0;
    await this.state.storage.delete("rt:due");
    await this.startFlow("ratings.yml");
    return 0;
  }
  /** 計時器設在 t；已經設了更早的就不動 */
  async wakeAt(t) {
    const cur = await this.state.storage.getAlarm();
    if (!cur || cur > t) await this.state.storage.setAlarm(t);
  }
  // ── 站長公告：管理員發一則通知給開了通知、而且沒關掉「站長公告」的裝置 ──
  // 一次執行只能對外連幾十次，所以分批送：記下「送到哪一台」，用計時器一秒後接著送下一批。
  // 在勿擾時段裡的裝置先記著，時段過了由每小時那一輪補送。一天最多 BC_DAY 則（測試發給自己的不算）
  async broadcast(x, sess) {
    const clean = (v, n) => String(v || "").replace(/\s+/g, " ").trim().slice(0, n);
    const log = (await this.state.storage.get("bc:log")) || [];
    // 草稿：先寫好幾份，想發的時候再發（存在伺服器，換一台裝置也看得到；最多 20 份）
    let drafts = (await this.state.storage.get("bc:drafts")) || [];
    {
      // 預先放好的草稿（站長交代的）：每一份只放一次，之後要改要刪都可以
      const y = new Date(Date.now() + 8 * 3600e3), year = y.getUTCMonth() === 0 ? y.getUTCFullYear() - 1 : y.getUTCFullYear();
      const seeds = [
        { key: "year", title: `你的 ${year} 年度回顧出來了`, body: "這一年看了幾部、最愛哪幾部，做成一張圖分享給朋友。", url: "/?tab=year", aud: "year" },
        { key: "new", title: "你今年看了幾部電影？", body: "登入後把看過的片評個分、填上觀影日期，片刻就幫你做一張年度回顧，可以分享給朋友。", url: "/?tab=year", aud: "new" },
      ];
      const had = await this.state.storage.get("bc:seeded");
      const done = had || (drafts.length ? ["year"] : []); // 第一版只放過年度回顧那一份
      const add = seeds.filter((d) => done.indexOf(d.key) < 0);
      if (add.length || !had) {
        drafts = [...drafts, ...add.map((d, n) => ({ id: Date.now() + n, at: Date.now(), title: d.title, body: d.body, url: d.url, aud: d.aud }))].slice(0, 20);
        await this.state.storage.put("bc:drafts", drafts);
        await this.state.storage.put("bc:seeded", seeds.map((d) => d.key));
      }
    }
    const liveNotice = async () => { const n = await this.state.storage.get("bc:notice"); return n && n.until > Date.now() ? n : null; };
    const night = !this.env.PUSH_ANY_HOUR && isNight(hourTPE()); // 夜間不發：現在按發送會等到早上 8 點以後
    if (x.list) return json({ ok: true, log: log.map((l) => (l.done || !night ? l : { ...l, night: true })), drafts, notice: await liveNotice(), job: (await this.state.storage.get("bc:job")) || null });
    if (x.notice === "off") { await this.state.storage.delete("bc:notice"); return json({ ok: true }); } // 把 App 裡的那張卡片收掉
    if (x.draft === "del") { drafts = drafts.filter((d) => d.id !== Number(x.id)); await this.state.storage.put("bc:drafts", drafts); return json({ ok: true, drafts }); }
    const title = clean(x.title, 40), body = clean(x.body, 120);
    const url = BC_URLS.indexOf(x.url) >= 0 ? x.url : "/";
    const aud = BC_AUDS.indexOf(x.aud) >= 0 ? x.aud : "all";
    if (x.draft === "save") {
      if (!title && !body) return json({ error: "標題或內文至少要填一個" }, 400);
      const id = Number(x.id) || 0, old = drafts.find((d) => d.id === id);
      if (!old && drafts.length >= 20) return json({ error: "草稿最多 20 份，先刪掉幾份" }, 400);
      const d = { id: old ? id : Date.now(), at: Date.now(), title, body, url, aud, inapp: x.inapp !== false };
      drafts = [d, ...drafts.filter((y) => y.id !== d.id)];
      await this.state.storage.put("bc:drafts", drafts);
      return json({ ok: true, id: d.id, drafts });
    }
    if (!title || !body) return json({ error: "標題和內文都要填" }, 400);
    // 「App 測試頁」的推播打開片刻、跳出安裝的面板，不直接開 /test/：iPhone 主畫面版剛被通知叫醒就整頁換走，會變成空白（使用者遇到的，2026-12-24）
    const note = { title, body, url: url === "/test/" ? BC_TEST : url, tag: "news" };
    if (x.test) {
      // 先發給自己看看：只送到這個管理員自己的裝置，不管開關和勿擾時段
      let n = 0;
      for (const id of (await this.state.storage.get("pu:" + String(sess.uid).slice(0, 40))) || []) { const sub = await this.state.storage.get(id); if (!sub) continue; const st = await this.deliver(id, sub, { ...note, tag: "news-test" }); if (st >= 200 && st < 300) n++; }
      return json({ ok: true, test: true, sent: n });
    }
    const total = await this.broadcastCount(aud, url);
    const today = log.filter((l) => new Date(l.at + 8 * 3600e3).toISOString().slice(0, 10) === todayTPE()).length; // 今天發過幾則
    if (x.go !== true) return json({ ok: true, dry: true, total, today, max: BC_DAY, each: BC_EACH, night, notice: await liveNotice(), until: Date.now() + BC_NOTICE_DAYS * 864e5 });
    const inapp = x.inapp !== false; // 也顯示在 App 裡：沒開通知的人打開 App 時，首頁出現一張卡片（7 天）
    if (!total && !inapp) return json({ error: "沒有符合的裝置，沒有發送" }, 400);
    // 同樣的內容、對象 2 分鐘內又送來一次（沒收到回應時瀏覽器會自己重送、或又按一次）：當作同一則，不再發
    const twin = log[0];
    if (twin && Date.now() - twin.at < 120e3 && twin.title === title && twin.body === body && twin.url === url && twin.aud === aud) return json({ ok: true, total: twin.total, night, again: true, log });
    if (await this.state.storage.get("bc:job")) return json({ error: "上一則還在發送中，等它送完再發" }, 409);
    if (today >= BC_DAY) return json({ error: `今天已經發過 ${BC_DAY} 則了` }, 429);
    const job = { id: Date.now(), note: { ...note, tag: "news:" + Date.now() }, aud, after: "", sent: 0, held: 0, total, at: Date.now() };
    if (total) await this.state.storage.put("bc:job", job);
    if (inapp) await this.state.storage.put("bc:notice", { id: job.id, title, body, url, aud, until: job.at + BC_NOTICE_DAYS * 864e5 });
    if (x.id) await this.state.storage.put("bc:drafts", drafts.filter((d) => d.id !== Number(x.id))); // 這份草稿發出去了：從草稿拿掉
    await this.state.storage.put("bc:log", [{ at: job.at, title, body, url, aud, total, sent: 0, held: 0, done: !total, ...(inapp ? { inapp: 1 } : {}) }, ...log].slice(0, 20));
    if (total) await this.broadcastStep();
    return json({ ok: true, total, night, job: (await this.state.storage.get("bc:job")) || null, log: await this.state.storage.get("bc:log") });
  }
  /** 這台裝置收不收這一則：沒關掉站長公告；aud = year 時還要是登入的、今年片單有紀錄的人 */
  /** App 裡的公告卡片：打開 App 時來問「現在有沒有要給我看的公告」。帶登入憑證的照同一套對象規則判斷；
   *  不記誰問過、誰看過。fav（有收藏電影）伺服器不知道這台收藏了什麼，交給手機自己判斷 */
  async notice(b) {
    const n = await this.state.storage.get("bc:notice");
    if (!n || !(n.until > Date.now())) return json({ ok: true, notice: null });
    let uid = "";
    const token = String(b.token || "");
    if (/^[0-9a-f]{64}$/.test(token)) { const sess = await this.state.storage.get("t:" + (await sha256hex(token))); if (sess && sess.uid) uid = String(sess.uid).slice(0, 40); }
    if (!this.bcWants({ u: uid, favs: ["?"] }, n.aud)) return json({ ok: true, notice: null });
    return json({ ok: true, notice: { id: n.id, title: n.title, body: n.body, url: n.url, until: n.until, ...(n.aud === "fav" ? { fav: 1 } : {}) } });
  }
  bcWants(sub, aud, url = "") {
    if (!sub || (sub.prefs && sub.prefs.news === false)) return false;
    if ((url === "/test/" || url === BC_TEST) && isApp(sub.endpoint)) return false; // 請大家安裝 App 的公告：已經在用手機 App 的不送
    if (aud === "all" || BC_AUDS.indexOf(aud) < 0) return true;
    if (aud === "fav") return Array.isArray(sub.favs) && sub.favs.length > 0; // 這台裝置有收藏電影
    if (aud === "in") return !!sub.u;
    if (aud === "out") return !sub.u;
    const sql = this.state.storage.sql;
    if (aud === "diary" || aud === "empty") {
      if (!sub.u) return false;
      const any = sql.exec("SELECT 1 FROM entries WHERE substr(uid, 1, 40) = ? LIMIT 1", sub.u).toArray().length > 0;
      return aud === "diary" ? any : !any;
    }
    // year = 年度回顧有內容（今年有填了觀影日期的片；1 月看去年）；new = 另一半（沒登入的也算）
    if (!sub.u) return aud === "new";
    const t = todayTPE(), y = Number(t.slice(0, 4)) - (t.slice(5, 7) === "01" ? 1 : 0);
    const has = sql.exec("SELECT 1 FROM entries WHERE substr(uid, 1, 40) = ? AND seen LIKE ? AND substr(k, 1, 3) != 'tv:' LIMIT 1", sub.u, y + "-%").toArray().length > 0;
    return aud === "year" ? has : !has;
  }
  async broadcastCount(aud, url) {
    let n = 0, after = "";
    for (let page = 0; page < 40; page++) {
      const got = await this.state.storage.list({ prefix: "s:", limit: 500, ...(after ? { startAfter: after } : {}) });
      if (!got.size) break;
      for (const [id, sub] of got) { after = id; if (this.bcWants(sub, aud, url)) n++; }
      if (got.size < 500) break;
    }
    return n;
  }
  async broadcastStep() {
    const job = await this.state.storage.get("bc:job");
    if (!job) return;
    const h = hourTPE();
    // 夜間不發（使用者定的規範）：晚上發的公告先排著，早上 8 點（UTC 0 點）過兩分鐘接著送
    if (!this.env.PUSH_ANY_HOUR && isNight(h)) { const t = new Date(); await this.wakeAt(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + 1, 0, 2)); return; }
    let quota = 40, done = false;
    while (quota > 0 && !done) {
      const got = await this.state.storage.list({ prefix: "s:", limit: 50, ...(job.after ? { startAfter: job.after } : {}) });
      if (!got.size) { done = true; break; }
      for (const [id, sub] of got) {
        if (quota <= 0) break;
        job.after = id;
        if (!this.bcWants(sub, job.aud, job.note.url)) continue;
        // 同一台一天最多收 BC_EACH 則：站長一天發了好幾則、對象又重疊時，超過的這台就不送
        const day = todayTPE(), nkey = "bn:" + id.slice(2), had = await this.state.storage.get(nkey), got1 = had && had.day === day ? had.n : 0;
        if (got1 >= BC_EACH) { job.skip = (job.skip || 0) + 1; continue; }
        await this.state.storage.put(nkey, { day, n: got1 + 1 });
        if (!this.env.PUSH_ANY_HOUR && inQuiet(optConfig(sub.opt).quiet, h)) {
          const q = (await this.state.storage.get("pq:" + id)) || [];
          await this.state.storage.put("pq:" + id, [...q, job.note].slice(-20));
          job.held++;
          continue;
        }
        quota--;
        const st = await this.deliver(id, sub, job.note);
        if (st >= 200 && st < 300) { job.sent++; this.bump("push-news"); }
        if (st === 404 || st === 410) await this.dropSub(id);
      }
      if (got.size < 50 && quota > 0) done = true;
    }
    const more = !done;
    const log = (await this.state.storage.get("bc:log")) || [];
    const row = log.find((l) => l.at === job.at);
    if (row) { row.sent = job.sent; row.held = job.held; row.done = !more; if (job.skip) row.skip = job.skip; }
    await this.state.storage.put("bc:log", log);
    if (more) { await this.state.storage.put("bc:job", job); await this.state.storage.setAlarm(Date.now() + 1000); }
    else await this.state.storage.delete("bc:job");
  }
  /** 刪除帳號：登入這個帳號的每一台裝置，推播訂閱都不再連著它。訂閱本身和收藏電影的通知照舊（那是裝置的，不是帳號的） */
  async pushUnlink(u) {
    const st = this.state.storage, ids = new Set((await st.get("pu:" + u)) || []);
    // 索引最多記 10 台：滿了就可能還有更早登入、已經擠出索引的，整批找一次
    if (ids.size >= 10) for (let after = ""; ; ) {
      const got = await st.list({ prefix: "s:", limit: 200, ...(after ? { startAfter: after } : {}) });
      for (const [id, sub] of got) { after = id; if (sub && sub.u === u) ids.add(id); }
      if (got.size < 200) break;
    }
    for (const id of ids) {
      const sub = await st.get(id);
      if (!sub || sub.u !== u) continue; // 這台已經換別的帳號登入了
      const { u: _u, ...rest } = sub;
      await st.put(id, rest);
      await st.delete("pn:" + id); // 夜間先記著的「追蹤的片友發新貼文」
      // 勿擾時段先記著的（pq）、等 iPhone App 來拿的（nl）：社群、管理員的拿掉，合成一則的（digest，裡面混了什麼看不出來）也拿掉；公告留著；意見回饋的只留這台自己送出的
      for (const at of ["pq:" + id, "nl:" + id.slice(2)]) {
        const q = (await st.get(at)) || [], keep = [];
        for (const n of q) {
          const tag = String(n.tag || "");
          if (SOCIAL_TAG.test(tag) || /^(admin|digest$)/.test(tag)) continue;
          if (tag.startsWith("fb:")) { const f = await st.get("f:" + tag.slice(3)); if (!f || !sub.d || f.d !== sub.d) continue; }
          keep.push(n);
        }
        if (keep.length) { if (keep.length < q.length) await st.put(at, keep); } else if (q.length) await st.delete(at);
      }
    }
    await st.delete("pu:" + u);
  }
  async socialPush(to, kind, note, from = null) {
    const kept = from ? { ...note, ids: from } : note; // from = 通知紀錄的編號。要晚點送的只當記號：送出前用編號 照通知紀錄重寫（noteOf），這段時間刪掉的不送
    const ids = (await this.state.storage.get("pu:" + to)) || [];
    const h = hourTPE();
    let tried = 0;
    for (const id of ids) {
      const sub = await this.state.storage.get(id);
      if (!sub || sub.u !== to) continue;
      if (!sub.prefs || !sub.prefs[kind === "post" || kind === "meet" ? "reply" : kind]) continue; // meet = 揪人有人回覆、決定了場次；post = 開了鈴鐺的片友發新貼文：跟「有人回覆或提到我」同一個開關
      const opt = optConfig(sub.opt);
      if (kind === "post" && !this.env.PUSH_ANY_HOUR && isNight(h)) {
        // 不是有人直接找你：跟收藏、每週這類通知一樣，夜間（NIGHT_FROM～NIGHT_TO）先記著，早上再送
        const q = (await this.state.storage.get("pn:" + id)) || [];
        await this.state.storage.put("pn:" + id, [...q, kept].slice(-20));
        continue;
      }
      if (!this.env.PUSH_ANY_HOUR && inQuiet(opt.quiet, h)) {
        const q = (await this.state.storage.get("pq:" + id)) || [];
        await this.state.storage.put("pq:" + id, [...q, kept].slice(-20));
        continue;
      }
      const status = await this.deliver(id, sub, note);
      tried++;
      if (status >= 200 && status < 300) this.bump(kind === "admin" ? "push-admin" : "push-social");
      if (status === 404 || status === 410) await this.dropSub(id);
    }
    return tried; // 對外送了幾次（run() 要扣掉這一輪的額度）
  }
  /** 每小時：把勿擾時段裡先記著的社交通知送出去（一台最多一則；累積好幾則就合成「你有 N 則新通知」） */
  async flushSocial() {
    const h = hourTPE();
    const waiting = [...(await this.state.storage.list({ prefix: "pq:", limit: FLUSH_MAX }))];
    if (this.env.PUSH_ANY_HOUR || !isNight(h)) waiting.push(...(await this.state.storage.list({ prefix: "pn:", limit: FLUSH_MAX }))); // 夜間先記著的鈴鐺通知：早上才送
    let sent = 0;
    for (const [k, all] of waiting) {
      const id = k.slice(3);
      const sub = await this.state.storage.get(id);
      if (!sub) { await this.state.storage.delete(k); continue; }
      if (!this.env.PUSH_ANY_HOUR && inQuiet(optConfig(sub.opt).quiet, h)) continue;
      const list = all.map(({ ids, ...n }) => { if (!ids) return n; const m = sub.u ? noteOf(this.state.storage.sql, sub.u, ids) : null; return m && { ...n, ...m }; }).filter(Boolean);
      if (!list.length) { await this.state.storage.delete(k); continue; }
      const note = list.length === 1 ? list[0] : { title: `你有 ${list.length} 則新通知`, body: list.slice(-3).map((n) => n.title).join("\n"), tag: list.every((n) => SOCIAL_TAG.test(String(n.tag || ""))) ? "social:digest" : "digest" /* 混了公告、回饋、管理員通知的：通知頁要列出來（social: 開頭的登入後不列） */, url: "/?tab=activity", badge: Math.max(...list.map((n) => Number(n.badge) || 0), list.length) };
      const status = await this.deliver(id, sub, note);
      if (status === 404 || status === 410) await this.dropSub(id);
      await this.state.storage.delete(k);
      sent++;
    }
    return sent;
  }
  /** 根管理員（加密設定裡的，App 裡不能移除） */
  rootAdmins() { return String(this.env.ADMIN_EMAILS || "").split(/[\s,]+/).map(normEmail).filter(okEmail); }
  /** 記下「這個帳號是管理員」（管理員打開片刻時記一次）：有新的檢舉、意見回饋時才知道要通知誰 */
  async adminSeen(uid, email) {
    const m = (await this.state.storage.get("au")) || {}, k = String(uid).slice(0, 40);
    if (m[k] !== email) { m[k] = email; await this.state.storage.put("au", m); }
  }
  /** 通知所有管理員（有開通知、而且「管理員通知」沒關的裝置）。已經不是管理員的順手從名單拿掉 */
  async adminPush(note) {
    const m = (await this.state.storage.get("au")) || {};
    let changed = false, tried = 0;
    for (const [k, email] of Object.entries(m)) {
      if (!(await this.isAdmin(email))) { delete m[k]; changed = true; continue; }
      tried += (await this.socialPush(k, "admin", { url: "/?tab=admin", ...note })) || 0;
    }
    if (changed) await this.state.storage.put("au", m);
    return tried;
  }
  /** 用量提醒：今天（世界標準時間）的請求數、資料庫請求、讀寫列數任何一項超過免費額度的 60%／80% 就通知管理員（規則在 usageAlertPlan）。
   *  跟著每小時的 run() 跑，不另外排程；夜間整段不查（早上那一輪照昨天的數字補發）。發過哪一級記在 cfalert。回傳對外連了幾次 */
  async usageAlert() {
    if (!this.env.CF_STATS_TOKEN || (!this.env.PUSH_ANY_HOUR && isNight(hourTPE()))) return 0;
    const cached = !!cfStatsMem.data && Date.now() - cfStatsMem.at < 10 * 60e3;
    const cf = await cfStats(this.env);
    let used = cached ? 0 : 2; // 沒有暫存時查一次；列數那一份查不到會退回再查一次，所以算兩次
    if (!cf) return used;
    const old = (await this.state.storage.get("cfalert")) || {};
    const plan = usageAlertPlan(cf, old, Date.now(), false);
    if (!plan.notes.length) return used;
    await this.state.storage.put("cfalert", plan.sent); // 先記再發：發到一半出錯也不會下一輪又發一次
    for (const n of plan.notes) used += (await this.adminPush(n)) || 0;
    return used;
  }
  /** Mac Mini 連續幾輪讀不到就通知管理員（規則在 macAlertPlan）：跟用量提醒一樣跟著每小時的 run() 跑，夜間不發、早上補。回傳對外連了幾次 */
  async macAlert() {
    if (!this.env.PUSH_ANY_HOUR && isNight(hourTPE())) return 0;
    const old = (await this.state.storage.get("macalert")) || {};
    const plan = macAlertPlan(await this.macLoad(), old, Date.now(), false);
    if (JSON.stringify(plan.sent) !== JSON.stringify(old)) await this.state.storage.put("macalert", plan.sent); // 先記再發，有變才寫
    return plan.note ? (await this.adminPush(plan.note)) || 0 : 0;
  }
  /** 資料排程太久沒成功就通知管理員（規則在 flowAlertPlan）：一樣跟著每小時的 run() 跑，夜間不查、早上補。回傳對外連了幾次 */
  async flowAlert() {
    if (!this.env.PUSH_ANY_HOUR && isNight(hourTPE())) return 0;
    const got = await Promise.all(DATA_FLOWS.filter((f) => !f.own).map((f) => flowState(f.id, this.env)));
    const used = got.reduce((a, x) => a + x.asked, 0);
    const old = (await this.state.storage.get("flowalert")) || {};
    const plan = flowAlertPlan(got.map((x) => x.state), old, Date.now(), false);
    if (JSON.stringify(plan.sent) !== JSON.stringify(old)) await this.state.storage.put("flowalert", plan.sent); // 先記再發，有變才寫
    return used + (plan.note ? (await this.adminPush(plan.note)) || 0 : 0);
  }
  /** 這張登入憑證現在有沒有管理員權限（用 QR Code 登入的有期限）。判斷權限一律問這裡，不直接看 adm */
  async adminSess(sess) { return !!sess.adm && !(sess.qr && !(sess.admTill > Date.now())) && (await this.isAdmin(sess.adm)); }
  async isAdmin(email) {
    if (this.rootAdmins().indexOf(email) >= 0) return true;
    return ((await this.state.storage.get("admins")) || []).indexOf(email) >= 0;
  }
  /** 管理員名單：list 列出／add 新增／remove 移除（只能動 App 裡加的；根管理員要到 Cloudflare 的設定改） */
  async adminList(b, me) {
    let extra = (await this.state.storage.get("admins")) || [];
    const email = normEmail(b.email);
    if (b.op === "add") {
      if (!okEmail(email)) return json({ error: "email 格式不對" }, 400);
      if (extra.length >= 20) return json({ error: "名單最多 20 個" }, 400);
      if (extra.indexOf(email) < 0 && this.rootAdmins().indexOf(email) < 0) extra = [...extra, email];
      await this.state.storage.put("admins", extra);
    } else if (b.op === "remove") {
      extra = extra.filter((x) => x !== email);
      await this.state.storage.put("admins", extra);
    }
    return json({ ok: true, root: this.rootAdmins(), extra, me });
  }
  /** 沒登入的意見回饋：同一個來源 10 分鐘內是不是太多次了（裝置代號可以隨便編，所以照 IP；上限在評分伺服器的 ANON_IP.fb）。問不到就放行 */
  async fbFast(ip) {
    const rate = this.env.RATE;
    return !!ip && !!rate && (await Promise.resolve().then(() => rate.anonOk(ip, "fb")).catch(() => true)) === false;
  }
  /** 意見回饋的每日次數：沒登入的照裝置、登入的照帳號（換裝置代號也一樣），全站總數兩邊各算各的。超過回 null；可以就回加好一次的那一份，由呼叫的人跟內容一起存 */
  async fbQuota(kind, d, uid, max) {
    const day = new Date().toISOString().slice(0, 10), old = (await this.state.storage.get("fq")) || {};
    const q = old.day === day ? old : { day, all: 0, by: {} }, k = kind + (uid ? "u:" + uid : d), sum = uid ? "inn" : "all";
    if ((q.by[k] || 0) >= max || (q[sum] || 0) >= FB_ALL_PER_DAY) return null;
    q.by[k] = (q.by[k] || 0) + 1; q[sum] = (q[sum] || 0) + 1;
    return q;
  }
  /** 全部的意見回饋（刪除帳號、清以前留下的時候用；平常不要整批讀） */
  async feedbackAll() {
    const out = [];
    for (let after = ""; ; ) {
      const got = await this.state.storage.list({ prefix: "f:", limit: 500, ...(after ? { startAfter: after } : {}) });
      for (const [k, f] of got) { after = k; if (f && f.id) out.push(f); }
      if (got.size < 500) return out;
    }
  }
  /** 整則刪掉幾則意見回饋：內容、送出那台裝置的清單、等著送給那台裝置的處理通知、總數 */
  async feedbackDrop(list) {
    const st = this.state.storage, byDev = {};
    for (const f of list) { await st.delete("f:" + f.id); (byDev[f.d] ||= []).push(f.id); }
    for (const [d, gone] of Object.entries(byDev)) {
      const left = ((await st.get("fd:" + d)) || []).filter((x) => gone.indexOf(x) < 0);
      if (left.length) await st.put("fd:" + d, left); else await st.delete("fd:" + d);
      for (const id of (await st.get("pd:" + d)) || []) for (const at of ["pq:" + id, "nl:" + id.slice(2)]) {
        const q = (await st.get(at)) || [], keep = q.filter((n) => !gone.some((x) => n.tag === "fb:" + x));
        if (keep.length === q.length) continue;
        if (keep.length) await st.put(at, keep); else await st.delete(at);
      }
    }
    if (list.length) await st.put("fn", Math.max(0, ((await st.get("fn")) || 0) - list.length));
  }
  /** 以前刪掉的帳號留下的意見回饋（2026-12-31 之前刪帳號不會刪回饋）。gone = 那個帳號在伺服器上已經沒有任何紀錄；
   *  back = 帳號還在，但這一則不在它的清單裡（可能是刪掉後又用同一種登入回來，也可能是更早的回饋），只算不刪。go = 真的刪掉 gone 那些 */
  async feedbackGone(go) {
    const st = this.state.storage, sql = st.sql, all = (await this.feedbackAll()).filter((f) => f.u), live = {}, sess = new Set();
    for (const [, v] of await st.list({ prefix: "t:" })) if (v && v.uid) sess.add(String(v.uid).slice(0, 40));
    for (const u of new Set(all.map((f) => f.u))) {
      live[u] = sess.has(u) || ["users", "entries", "gifts"].some((t) => sql.exec(`SELECT 1 FROM ${t} WHERE uid >= ? AND uid < ? LIMIT 1`, u, u + "g").toArray().length > 0);
      for (const p of ["u:", "lm:", "lk:"]) if (!live[u]) live[u] = (await st.list({ prefix: p + u, limit: 1 })).size > 0;
    }
    const gone = all.filter((f) => !live[f.u]), lists = {};
    let back = 0;
    for (const f of all) if (live[f.u]) { const l = (lists[f.u] ||= (await st.get("fu:" + f.u)) || []); if (l.length < 60 && l.indexOf(f.id) < 0) back++; }
    if (go) { await this.feedbackDrop(gone); for (const u of new Set(gone.map((f) => f.u))) await st.delete("fu:" + u); }
    return { gone: gone.length, accounts: new Set(gone.map((f) => f.u)).size, back, deleted: go ? gone.length : 0 };
  }
  /** 意見回饋（使用者這一邊）：send 送出／mine 看自己送過的和回覆。用裝置的匿名代號認人（跟評分同一組），不用登入；有登入的另外記在帳號上（fu:…），換裝置也看得到 */
  async feedback(path, b, ip = "") {
    const d = b.d;
    if (!okDev(d)) return json({ error: "bad request" }, 400);
    let ids = (await this.state.storage.get("fd:" + d)) || [];
    // 有登入的話，回饋和站長的回覆跟著帳號走：這個帳號在別台裝置送過的也看得到
    let uid = "";
    if (/^[0-9a-f]{64}$/.test(String(b.token || ""))) { const sess = await this.state.storage.get("t:" + (await sha256hex(String(b.token)))); if (sess) uid = String(sess.uid).slice(0, 40); }
    if (path === "/feedback/send") {
      const text = cleanText(b.text);
      if (FB_CATS.indexOf(b.cat) < 0 || Array.from(text).length < 5 || Array.from(text).length > FB_TEXT_MAX) return json({ error: "bad request" }, 400);
      if (!uid && (await this.fbFast(ip))) return json({ error: "too fast" }, 429);
      ids = (await this.state.storage.get("fd:" + d)) || []; // 剛才問過評分伺服器，這段時間可能又送了一則：重讀再接
      const q = await this.fbQuota("", d, uid, FB_PER_DAY);
      if (!q) return json({ error: "too many" }, 429);
      const at = Date.now();
      const id = String(at) + "-" + Math.random().toString(36).slice(2, 8);
      const clip = (x, n) => String(x || "").replace(/[^\w .:+-]/g, "").slice(0, n);
      await this.state.storage.put({ ["f:" + id]: { id, d, cat: b.cat, text, ver: clip(b.ver, 24), plat: clip(b.plat, 16), ...(b.os ? { os: clip(b.os, 20) } : {}), at, status: "new", reply: "", rat: 0, ...(uid ? { u: uid } : {}) }, ["fd:" + d]: [id, ...ids].slice(0, 30), fq: q });
      // 太多了就清掉最舊、已經處理完的
      const n = ((await this.state.storage.get("fn")) || 0) + 1;
      await this.state.storage.put("fn", n);
      if (n > FB_KEEP) {
        const old = await this.state.storage.list({ prefix: "f:", limit: 200 });
        let cut = 0;
        for (const [k, v] of old) if (v && (v.status === "done" || v.status === "wont")) { await this.state.storage.delete(k); cut++; }
        await this.state.storage.put("fn", n - cut);
      }
      await this.adminPush({ title: "新的意見回饋：" + ({ bug: "問題回報", data: "資料有誤", idea: "功能建議" }[b.cat] || "其他"), body: Array.from(text).slice(0, 100).join(""), tag: "admin:fb", url: "/?tab=adminfb&fb=" + id }).catch(() => 0);
    } else if (path === "/feedback/reply") {
      // 接在站長的回覆後面補充：只能回自己送的；沒收到回應再按一次（內容一樣）不會多一筆
      const text = cleanText(b.text), id = String(b.id || "").slice(0, 40), n = Array.from(text).length;
      if (!n || n > FB_TEXT_MAX) return json({ error: "bad request" }, 400);
      if (!uid && (await this.fbFast(ip))) return json({ error: "too fast" }, 429);
      const own = ids.indexOf(id) >= 0 || (uid && ((await this.state.storage.get("fu:" + uid)) || []).indexOf(id) >= 0);
      const f = own ? await this.state.storage.get("f:" + id) : null;
      if (!f) return json({ error: "這則回饋已經不在了" }, 404);
      const log = fbLog(f).slice(), last = log[log.length - 1];
      if (!(last && last.by && last.text === text)) {
        if (!fbMore(log)) return json({ error: "等站長回覆後才能再補充" }, 409);
        const q = await this.fbQuota("r:", d, uid, FB_MORE_DAY);
        if (!q) return json({ error: "too many" }, 429);
        if (f.status === "done") f.status = "new"; // 處理完的又有補充：回到待處理；「暫不處理」維持，只通知
        log.push({ at: Math.max(Date.now(), last.at + 1), status: f.status, text, by: "u" });
        f.log = log;
        await this.state.storage.put({ ["f:" + id]: f, fq: q });
        await this.adminPush({ title: "使用者補充了意見回饋", body: Array.from(text).slice(0, 100).join(""), tag: "admin:fb", url: "/?tab=adminfb&fb=" + id }).catch(() => 0);
      }
    } else if (path !== "/feedback/mine") return json({ error: "not found" }, 404);
    let now = (await this.state.storage.get("fd:" + d)) || [];
    const mine = uid ? (await this.state.storage.get("fu:" + uid)) || [] : null;
    if (mine) now = [...new Set([...now, ...mine])].sort().reverse().slice(0, 60); // 代號開頭是送出時間：新的在前
    const got = now.length ? await this.state.storage.get(now.map((id) => "f:" + id)) : new Map();
    if (mine) {
      const live = now.filter((id) => got.get("f:" + id)); // 被刪掉的順手從帳號的清單拿掉
      if (live.join() !== mine.join()) { if (live.length) await this.state.storage.put("fu:" + uid, live); else await this.state.storage.delete("fu:" + uid); }
    }
    const list = now.map((id) => got.get("f:" + id)).filter(Boolean).map((f) => ({ id: f.id, cat: f.cat, text: f.text, at: f.at, status: f.status, reply: f.reply || "", rat: f.rat || 0, log: fbLog(f) }));
    return json({ ok: true, list });
  }
  /** 意見回饋（管理員這一邊）：list 列出（新的在前）／update 回覆、改狀態／delete 刪除。不會回傳裝置代號 */
  async adminFeedback(b) {
    let push = null;
    if (b.op === "gone") return json({ ok: true, ...(await this.feedbackGone(b.go === true)) }); // 以前刪掉的帳號留下的（tools/fb-gone.mjs）：先算筆數，go 才刪
    if (b.op === "update" || b.op === "delete") {
      const key = "f:" + String(b.id || "");
      const f = await this.state.storage.get(key);
      if (!f) return json({ error: "找不到這一則" }, 404);
      if (b.op === "delete") {
        await this.state.storage.delete(key);
        const ids = (await this.state.storage.get("fd:" + f.d)) || [];
        await this.state.storage.put("fd:" + f.d, ids.filter((x) => x !== f.id));
        await this.state.storage.put("fn", Math.max(0, ((await this.state.storage.get("fn")) || 1) - 1));
      } else {
        // 每按一次多一筆紀錄；unlog = 收回其中一筆。status、reply、rat 留著最新的那一筆（還沒更新的 App 照舊看得懂）
        let added = null;
        let log = fbLog(f).slice();
        if (b.unlog !== undefined) log = log.filter((e) => e.by || e.at !== Number(b.unlog)); // 使用者寫的不能收回
        else {
          const reply = cleanText(typeof b.reply === "string" ? b.reply : "");
          if (Array.from(reply).length > FB_TEXT_MAX) return json({ error: "回覆最多 500 字" }, 400);
          const status = FB_STATUS.indexOf(b.status) >= 0 ? b.status : f.status;
          // 正在寫回覆的時候對方又補充了：先看過再送，免得漏看就標成處理好了
          if (b.last !== undefined && log.some((e) => e.by && e.at > Number(b.last))) return json({ error: "對方剛剛又補充了，返回再點進來看" }, 409);
          if (!reply && status === f.status) return json({ error: "狀態沒有變，也沒有寫回覆" }, 400);
          if (log.length >= FB_LOG_MAX) return json({ error: `一則回饋最多 ${FB_LOG_MAX} 筆紀錄，先收回幾筆` }, 400);
          log.push({ at: Math.max(Date.now(), (log.length ? log[log.length - 1].at : 0) + 1), status, text: reply });
          added = { status, text: reply };
        }
        const last = log[log.length - 1], said = log.filter((e) => e.text && !e.by).pop();
        f.log = log; f.status = last ? last.status : "new"; f.reply = said ? said.text : ""; f.rat = last ? last.at : 0;
        await this.state.storage.put(key, f);
        if (added) push = await this.feedbackPush(f, added).catch(() => ({ sent: 0, held: 0 }));
      }
    }
    const all = await this.state.storage.list({ prefix: "f:", reverse: true, limit: 300 });
    const list = [];
    let open = 0;
    // 是誰送的：有登入的帶暱稱（沒取暱稱的 who 是空的、in = 1）；沒登入的認不出是誰（in = 0）。只給管理員看
    const names = {};
    const whoOf = (u) => { if (!u) return ""; if (names[u] === undefined) { const r = this.state.storage.sql.exec("SELECT name FROM users WHERE substr(uid, 1, 40) = ? LIMIT 1", String(u)).toArray()[0]; names[u] = (r && r.name) || ""; } return names[u]; };
    for (const [, f] of all) { list.push({ id: f.id, cat: f.cat, text: f.text, ver: f.ver, plat: f.plat, os: f.os || "", at: f.at, status: f.status, reply: f.reply || "", rat: f.rat || 0, log: fbLog(f), who: whoOf(f.u), in: f.u ? 1 : 0 }); if (f.status === "new" || f.status === "doing") open++; }
    return json({ ok: true, list, open, ...(push ? { push } : {}) });
  }
  /** 站長新增了一筆處理紀錄：通知送出這則回饋的人。送出的那台裝置（pd:…）加上當時登入的帳號的其他裝置（pu:…）；
   *  有開通知的才收得到，勿擾時段裡的先記著、時段過了再發（跟社交通知同一個佇列）。回傳送出幾台、先記著幾台 */
  async feedbackPush(f, e) {
    const ids = [...new Set([...((await this.state.storage.get("pd:" + f.d)) || []), ...(f.u ? (await this.state.storage.get("pu:" + f.u)) || [] : [])])];
    const label = { new: "已收到", doing: "處理中", done: "已處理", wont: "暫不處理" }[e.status] || "有新進度";
    const note = { title: "你的意見回饋：" + label, body: e.text ? Array.from(e.text).slice(0, 100).join("") : "處理狀態更新了，點進來看。", tag: "fb:" + f.id, url: "/?tab=feedback" };
    const h = hourTPE();
    let sent = 0, held = 0;
    for (const id of ids) {
      const sub = await this.state.storage.get(id);
      if (!sub || (sub.d !== f.d && !(f.u && sub.u === f.u))) continue; // 這個訂閱已經換人用了
      if (!this.env.PUSH_ANY_HOUR && inQuiet(optConfig(sub.opt).quiet, h)) {
        const q = (await this.state.storage.get("pq:" + id)) || [];
        await this.state.storage.put("pq:" + id, [...q, note].slice(-20));
        held++; continue;
      }
      const status = await this.deliver(id, sub, note);
      if (status >= 200 && status < 300) { sent++; this.bump("push-social"); }
      if (status === 404 || status === 410) await this.dropSub(id);
    }
    return { sent, held };
  }
  /** 每小時跑一次：條件新成立、使用者有開那一種通知、還沒發過 → 推送。晚上十點到早上九點不吵人（留到早上再發） */
  /** chained = 是計時器接著跑的下一輪（不是整點排程那一次） */
  async run(chained = false) {
    if (!chained) { try { meetSweep(this.state.storage.sql); } catch (_) {} } // 揪人看電影：最後一場過後 7 天的整筆刪掉（夜間也刪）
    const held0 = chained ? 0 : await holdFlush(this, this.state.storage.sql).then((x) => x.sent, () => 0); // 合併的推播：平常由計時器送，這裡是備援
    const flushed = held0 + await this.flushSocial().catch(() => 0); // 勿擾時段裡先記著的「有人回覆／追蹤」
    const h = hourTPE(), today = todayTPE();
    if (!chained && h === 4) await this.noteSweep().catch(() => 0);
    if (!chained && isNight(h)) { // 片庫的 TMDB 資料定期重查：放在夜間（這時候不送通知，不會佔掉一次執行只能對外連 50 次的額度）
      try { if (h === 4) tmdbSweep(this.state.storage.sql); await filmFresh(this.env, this.state.storage.sql); } catch (_) {}
    }
    const alertUsed = chained ? 0 : (await this.usageAlert().catch(() => 2)) + (await this.macAlert().catch(() => 2)) + (await this.flowAlert().catch(() => 6)); // Mac Mini 讀不到、資料排程落後、用量的提醒（管理員）：只在整點那一輪查；出錯不影響下面的通知
    // 夜間不發（使用者定的規範）：晚上 11 點到早上 8 點（台灣時間），收藏、影展、每週新片這些先不判斷，條件留著，8 點以後那一輪照常送；
    // 有人回覆、追蹤（上面的 flushSocial、social.js 的即時通知）不受影響。PUSH_ANY_HOUR 只有測試時設
    if (!this.env.PUSH_ANY_HOUR && isNight(h)) return { skipped: "night", flushed };
    const data = await this.notifyData();
    if (!data || !data.movies || Date.now() - (data.updated || 0) > 6 * 3600e3) return { skipped: "stale data" }; // 資料太舊（排程停了）就不判斷，免得誤報
    // 揪人看上線後的第一次每週新片通知提一句（使用者同意的，2026-12），只提那一週
    const meetWk = (await this.state.storage.get("meet-said")) || "", meetLine = !meetWk || meetWk === weekId() ? "新功能「揪人看」：挑幾場傳給朋友，看誰能去。" : "";
    const subs = await this.state.storage.list({ prefix: "s:" });
    let sentCount = 0, gone = 0, held = 0;
    // 一輪最多送幾則：免費方案一次執行只能對外連 50 次（扣掉讀資料的、上面補送社交通知的），超過的會整批失敗。
    // 到上限就先停，沒送的不記成送過；最後面會設計時器，一秒後接著跑下一輪（每一輪都是新的一次執行，各有自己的 50 次）。
    // 付費方案可以在環境變數 PUSH_MAX 把一輪的量調高
    let quota = Math.max(1, (Number(this.env.PUSH_MAX) || 44) - flushed - alertUsed);
    const push = async (id, sub, payload) => { if (isApp(sub.endpoint) && !appReady(sub.endpoint, this.env)) return 0; /* Apple、Google 推播的金鑰還沒設定：送不出去，不佔這一輪的額度 */ if (quota <= 0) { held++; return -1; } quota--; const st = await this.deliver(id, sub, payload); if (st >= 200 && st < 300) this.bump("push-fav"); return st; };
    // 每一輪從不同的人開始（照小時輪流），到上限時才不會永遠是排前面的人先收到
    const all = Array.from(subs);
    const start = all.length ? Math.floor(Date.now() / 3600e3) % all.length : 0;
    const order = all.slice(start).concat(all.slice(0, start));
    const dead = new Set();
    // 分兩趟：第一趟是跟著收藏電影走的（開放場次、特殊廳、快下檔…有時效）；第二趟才是每週摘要和影展片單（晚幾個小時沒關係）。
    // 額度不夠時，先顧有時效的
    for (const pass of [1, 2])
    for (const [id, sub] of order) {
      if (dead.has(id)) continue;
      let changed = false, budget = 4; // 一個人一趟最多四則
      const cfg = endConfig(sub.endCfg), opt = optConfig(sub.opt);
      if (!this.env.PUSH_ANY_HOUR && inQuiet(opt.quiet, h)) continue; // 這個人的勿擾時段：留到之後再發（PUSH_ANY_HOUR 只有測試時設）
      for (const { fav, same } of pass === 1 ? favOnce(sub.favs || [], sub.sent, data) : []) {
        const mark = (sub.sent[fav.key] ||= { open: false, rel: false, end: false, fest: false, hi: 0 });
        for (const k of same) sub.sent[k] = mark;
        const c = conditions(fav, data, cfg, mark, opt);
        if (c.wait) { if (!mark.wait) { mark.wait = 1; changed = true; } continue; }
        if (mark.wait) { delete mark.wait; for (const k of ["open", "rel", "pre", "rate", "favc"]) if (c[k]) mark[k] = true; mark.fmt = c.fmtNow; mark.hi = Math.max(mark.hi || 0, c.n || 0); delete mark.ev; changed = true; } // 剛分得出來：以現在為準，不補發
        // 舊的紀錄沒有新種類的欄位：以現在的狀況為準，不補發
        if (mark.favc === undefined) { mark.favc = c.favc; changed = true; }
        if (!Array.isArray(mark.fmt)) { mark.fmt = c.fmtNow; c.fmt = false; changed = true; }
        if (mark.pre === undefined) { mark.pre = c.pre; changed = true; }
        if (mark.rate === undefined) { mark.rate = c.rate; changed = true; }
        if (c.n !== null && c.n > (mark.hi || 0)) { mark.hi = c.n; changed = true; } // 記下看過最多的影城數
        if (c.evp) { // 特別場：沒有紀錄（舊訂閱、上次沒讀齊、剛分得出來）的以現在為準；沒開這一種的照樣記著，之後才開也不補發
          const quiet = !mark.ev || !sub.prefs.ev, next = quiet ? c.evp.all : c.evp.keep;
          if (JSON.stringify(mark.ev) !== JSON.stringify(next)) { mark.ev = next; changed = true; }
          if (quiet) c.ev = false;
          else if (c.ev) c.evn = evNote(c.evs.filter((x) => c.evp.fresh.indexOf(x.k) >= 0), data);
        }
        const evDone = () => { mark.ev = c.evp.all; mark.evd = today; c.ev = false; if (c.evn.mine) mark.favc = true; changed = true; }; // 寫過收藏影城的，這部片就不再發「收藏影城開始放映」
        // 一出現就已經在上映的片：只發「上映了」，不重複發「開放場次了」
        const order = FAV_KINDS.filter((k) => k !== (c.rel && !mark.rel ? "open" : "rel"));
        if (c.rel && !mark.rel && !mark.open) { mark.open = true; changed = true; }
        for (const kind of order) {
          const done = (v) => { if (kind === "fmt") mark.fmt = Array.from(new Set([...(mark.fmt || []), ...c.fmtNew])); else mark[kind] = v; changed = true; };
          // 上映前提醒：上映日改了（延期）就重新算
          if (kind === "pre" && mark.pre && !c.pre && c.r && today < addDays(c.r, -opt.preDays)) { mark.pre = false; changed = true; }
          if (!c[kind] || (kind !== "fmt" && kind !== "ev" && mark[kind])) continue;
          if (kind === "ev" && mark.evd === today) continue; // 同一部片一天最多一則特別場通知：明天再發
          if (!sub.prefs[kind]) { done(true); continue; } // 沒開這一種：記成處理過，之後才開也不會補發舊的
          if (budget <= 0) continue;
          const msg = message(kind, fav, c, cfg), join = c.ev && (kind === "open" || kind === "rel" || kind === "pre"); // 同一輪有特別場：併成一則
          if (join) msg.body = (kind === "open" ? "已經可以查場次。" : msg.body.replace(/，?點這裡找場次。$/, "。").replace(/^。$/, "")) + c.evn.body;
          const status = await push(id, sub, { ...msg, tag: `${kind}:${fav.key}`, url: kind === "ev" ? `/?fav=1&d=${c.evn.day}` : "/?fav=1" });
          if (status === 404 || status === 410) { await this.dropSub(id); gone++; budget = -1; changed = false; break; }
          if (status >= 200 && status < 300) { if (kind === "ev") evDone(); else { done(true); if (join) evDone(); } budget--; sentCount++; }
          else if (join) c.ev = false; // 這一則沒送成：特別場留到下一輪一起送
        }
        if (budget < 0) break;
      }
      // ── 收藏的影人有新片 ──
      if (pass === 2 && budget >= 0 && sub.ppl) {
        const plan = peoplePlan(sub, data);
        if (plan.changed) changed = true;
        for (const kind of ["news", "rel"]) {
          const l = plan[kind];
          if (!l.length || budget < 0) continue;
          const done = () => { for (const x of l) sub.pm[x.tm] = x.f.s === 1 ? 2 : 1; changed = true; };
          if (!sub.prefs.ppl) { done(); continue; }
          if (budget === 0) continue;
          const status = await push(id, sub, peopleNote(kind, l, data));
          if (status === 404 || status === 410) { await this.dropSub(id); gone++; budget = -1; changed = false; }
          else if (status >= 200 && status < 300) { done(); budget--; sentCount++; }
        }
      }
      // ── 不用收藏的通知 ──
      if (pass === 2 && budget >= 0) {
        const bc = (sub.bc ||= { week: weekId(), cweek: weekId(), fl: Object.fromEntries(Object.keys(data.fests || {}).filter((k) => data.fests[k].n > 0).map((k) => [k, 1])) });
        bc.fl ||= {};
        if (bc.cweek === undefined) { bc.cweek = weekId(); changed = true; } // 舊的紀錄沒有這一欄：從下一週開始
        // 影展片單公布：這個影展第一次有片單（還沒結束的）
        for (const [fid, f] of Object.entries(data.fests || {})) {
          if (!(f.n > 0) || bc.fl[fid] || f.end < today) continue;
          if (!sub.prefs.flist || budget <= 0) { if (!sub.prefs.flist) { bc.fl[fid] = 1; changed = true; } continue; }
          const status = await push(id, sub, { title: `${f.name}的片單公布了`, body: `共 ${f.n} 部，${md(f.start)}–${md(f.end)}。點這裡看片單。`, tag: `flist:${fid}`, url: "/?tab=fest" });
          if (status === 404 || status === 410) { await this.dropSub(id); gone++; budget = -1; changed = false; break; }
          if (status >= 200 && status < 300) { bc.fl[fid] = 1; changed = true; budget--; sentCount++; }
        }
        for (const k of Object.keys(bc.fl)) if (!(data.fests || {})[k]) { delete bc.fl[k]; changed = true; }
        // 每週新片：星期四發一次，列出這一週（週一到週日）上映的片
        const wk = weekId();
        const wd = new Date(Date.now() + 8 * 3600e3).getUTCDay(), digestDay = (wd === 4 && h >= DIGEST_HOUR) || wd === 5; // 星期四早上 9 點以後發；人多、一個小時送不完的，到星期五都還會補送
        // 收藏影城每週新片：同樣星期四發一次，只列「你收藏的影城」這一週新上、而且已經排了場次的片
        if (budget >= 0 && bc.cweek !== wk && digestDay) {
          const mine = cinemaWeekFilms(data, opt.cinemas);
          if (!sub.prefs.cweek || !mine.titles.length) { bc.cweek = wk; changed = true; }
          else if (budget > 0) {
            const where = mine.names.length > 1 ? `${mine.names[0]}等 ${mine.names.length} 間影城` : mine.names[0] || "你收藏的影城";
            const status = await push(id, sub, { title: `收藏影城本週新上 ${mine.titles.length} 部`, body: `${where}：${mine.titles.slice(0, 5).join("、")}${mine.titles.length > 5 ? "…" : ""}`, tag: `cweek:${wk}`, url: "/" });
            if (status === 404 || status === 410) { await this.dropSub(id); gone++; budget = -1; changed = false; }
            else if (status >= 200 && status < 300) { bc.cweek = wk; changed = true; budget--; sentCount++; }
          }
        }
        if (budget >= 0 && bc.week !== wk && digestDay) {
          const list = weekFilms(data, today), mline = [monthPushLine(this.state.storage.sql), meetLine].filter(Boolean).join("\n"); // 每個月第一次多一句當月主題
          if (!sub.prefs.week || !list.length) { bc.week = wk; changed = true; }
          else if (budget > 0) {
            const status = await push(id, sub, { title: `本週上映 ${list.length} 部新片`, body: list.slice(0, 5).join("、") + (list.length > 5 ? "…" : "") + (mline ? `\n${mline}` : ""), tag: `week:${wk}`, url: "/?tab=soon" });
            if (status === 404 || status === 410) { await this.dropSub(id); gone++; budget = -1; changed = false; }
            else if (status >= 200 && status < 300) { bc.week = wk; changed = true; sentCount++; if (!meetWk) await this.state.storage.put("meet-said", wk); }
          }
        }
      }
      if (budget < 0) dead.add(id); // 這個人的推送位址失效、已經刪掉：第二趟不用再看
      else if (changed) await this.state.storage.put(id, sub);
    }
    // 還有沒送的（held）：設計時器接著跑下一輪。這一輪一則都沒送成（推送服務整個連不上之類）就不接了，等下一個小時；
    // 一個小時最多接 PUSH_ROUNDS 輪（預設 150 輪，約 6,000 則），免得出錯時一直空轉
    const round = chained ? (((await this.state.storage.get("rq")) || {}).n || 0) + 1 : 0;
    const maxRounds = Math.max(0, Number(this.env.PUSH_ROUNDS) || 150);
    const more = held > 0 && sentCount + gone > 0 && round < maxRounds;
    if (more) { await this.state.storage.put("rq", { n: round, at: Date.now() }); await this.state.storage.setAlarm(Date.now() + 1000); }
    else if (chained) await this.state.storage.delete("rq");
    // 失效位址的記號留一個禮拜就夠了（手機下次打開就會換新的位址）
    if (!chained) for (const [k, at] of await this.state.storage.list({ prefix: "x:", limit: 200 })) if (Date.now() - at > GONE_KEEP) await this.state.storage.delete(k);
    return { subs: subs.size, sent: sentCount, gone, ...(held ? { held, more } : {}), ...(chained ? { round } : {}) }; // held = 這一輪到上限還沒送的；more = 已經排了下一輪
  }
}

/** 讀請求的內容，邊讀邊算實際大小：超過 max 就停、回 null（呼叫的人回 413）。content-length 只拿來提早擋，沒附的不當成 0 */
async function readMax(req, max) {
  if (Number(req.headers.get("content-length") || 0) > max) return null;
  const parts = []; let n = 0;
  if (req.body) for (const rd = req.body.getReader(); ; ) {
    const { done, value } = await rd.read();
    if (done) break;
    n += value.byteLength;
    if (n > max) { rd.cancel().catch(() => 0); return null; }
    parts.push(value);
  }
  if (parts.length === 1) return parts[0];
  const out = new Uint8Array(n); let at = 0;
  for (const p of parts) { out.set(p, at); at += p.byteLength; }
  return out;
}
const tooLarge = () => json({ error: "too large" }, 413);
/** worker.js 把 /api/push/* 交給這裡 */
export async function handlePush(req, env, path) {
  if (path === "/api/push/key") return json({ key: VAPID_PUBLIC });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const body = await readMax(req, 60000);
  if (!body) return tooLarge();
  const hub = env.PUSH.get(env.PUSH.idFromName("hub"));
  return hub.fetch(new Request("https://hub" + path.replace("/api/push", ""), { method: "POST", body, headers: { "content-type": "application/json", "x-day": req.headers.get("x-day") || "" } }));
}
// ── Mac Mini 讀的官網場次 ──
// 秀泰、新光、威秀擋雲端機房的連線，由站長自己的 Mac Mini（住家網路、一般的 Safari，每小時一次）讀公開的場次頁，
// 把原始內容（gzip）傳到這裡；資料流程（tools/mac.mjs）再拿去解析。上傳、讀取都要帶金鑰 MAC_KEY（Cloudflare 的加密設定，
// 用 set-mac-key.yml 設定；沒設＝這條路不存在）。只存各來源最新的一份，不含任何使用者資料
const MAC_MAX = 1900000;
const MAC_IDX_EVERY = 10 * 60e3; // index 最多隔多久存一次（見 PushHub.mac 的說明）
const MAC_AT_LAG = 90 * 60e3; // 某一份存著的「最後讀到」落後超過這麼久就當場存（Mac 一小時一輪：連續兩輪沒存到）
const MAC_REWRITE = 24 * 3600e3; // 內容沒變也至少多久重寫一次
/** index 裡每一份的時間（記「存起來的是幾點」用） */
const macAts = (idx) => { const o = {}; for (const k of Object.keys(idx)) o[k] = Number(idx[k] && idx[k].at) || 0; return o; };
const MAC_BUNDLE_MAX = 24e6; // 一次打包下載最多幾 bytes（平常全部加起來 1～2 MB）
const MAC_BATCH_MAX = 12e6, MAC_BATCH_N = 60; // 一次整批上傳的上限：總大小、幾份
/** 內容的雜湊（比對有沒有變用）。Mac 傳的是 gzip，檔頭帶著原檔的修改時間、檔名，同樣的內容每一輪都不一樣：
 *  跳過檔頭，只算後面壓縮過的資料（同一台機器、同一個 gzip，內容一樣這一段就一樣）。不是 gzip 的（圖片）整份算。 */
async function macHash(buf) {
  const b = new Uint8Array(buf);
  let p = 0;
  if (b.length > 18 && b[0] === 0x1f && b[1] === 0x8b && b[2] === 8) {
    const flg = b[3];
    p = 10;
    if (flg & 4) p += 2 + (b[p] | (b[p + 1] << 8));
    if (flg & 8) { while (p < b.length && b[p]) p++; p++; }
    if (flg & 16) { while (p < b.length && b[p]) p++; p++; }
    if (flg & 2) p += 2;
    if (p >= b.length) p = 0;
  }
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", p ? b.subarray(p) : b));
  let s = "";
  for (let i = 0; i < 16; i++) s += d[i].toString(16).padStart(2, "0");
  return s;
}
export async function handleMac(req, env, path) {
  const want = String(env.MAC_KEY || "");
  const got = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const hub = env.PUSH.get(env.PUSH.idFromName("hub"));
  const sub = path.replace("/api/mac", "/mac");
  // 站長手機的 iPhone 捷徑（從 Facebook 分享場次圖）用另一把金鑰 SHOT_KEY：只能上傳「<戲院代號>-s1～s4」這幾格，讀不到、也改不到 Mac 的其他內容；
  // 手機掉了換這把就好，不用動 Mac。沒設 SHOT_KEY 這條路就不存在。每天上傳次數另有上限（hub 的 mac()）。
  const shotKey = String(env.SHOT_KEY || "");
  if (shotKey.length >= 16 && timingSafeEqual(got, shotKey)) {
    if (!/^\/mac\/put\/[a-z]{2,6}-s[1-4]$/.test(sub)) return json({ error: "not allowed" }, 403);
    if (req.method !== "PUT" && req.method !== "POST") return json({ error: "method" }, 405);
    const body = await readMax(req, MAC_MAX);
    return body ? hub.fetch(new Request("https://hub" + sub, { method: "POST", body })) : tooLarge();
  }
  if (want.length < 16) return json({ error: "not available" }, 404);
  if (!timingSafeEqual(got, want)) return json({ error: "bad key" }, 401);
  if (/^\/mac\/put\//.test(sub)) {
    if (req.method !== "PUT" && req.method !== "POST") return json({ error: "method" }, 405);
    const body = await readMax(req, MAC_MAX);
    return body ? hub.fetch(new Request("https://hub" + sub, { method: "POST", body })) : tooLarge();
  }
  // 整批上傳（見 PushHub.mac 的 /mac/batch）：內容不在這裡讀，原樣交給 hub 拆（這裡每個請求能用的運算時間很短）
  if (sub === "/mac/batch") {
    if (req.method !== "POST") return json({ error: "method" }, 405);
    if (!/^multipart\/form-data/i.test(req.headers.get("content-type") || "")) return json({ error: "bad form" }, 400);
    const len = Number(req.headers.get("content-length") || 0);
    if (!len || len > MAC_BATCH_MAX) /* 沒附長度的一律不收：這裡不讀內容，沒辦法自己算 */ return json({ error: "too large" }, 413);
    return hub.fetch(new Request("https://hub/mac/batch", { method: "POST", body: req.body, headers: { "content-type": req.headers.get("content-type") } }));
  }
  // 待處理通知（tools/todo.mjs）：資料流程來拿盤點用的片名清單、回報算出來的待處理項目
  if (sub === "/mac/testers") { // iPhone 測試群組有幾個人（tools/testers.mjs）
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const body = await readMax(req, 2000);
    return body ? hub.fetch(new Request("https://hub/mac/testers", { method: "POST", body })) : tooLarge();
  }
  if (sub === "/mac/fbdiff") { // Facebook 場次圖跟開眼對不上（tools/fbsched.mjs）
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const body = await readMax(req, 300000);
    return body ? hub.fetch(new Request("https://hub/mac/fbdiff", { method: "POST", body })) : tooLarge();
  }
  if (sub === "/mac/readfail") { // 讀場次圖連續失敗（tools/readfail.mjs）
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const body = await readMax(req, 2000);
    return body ? hub.fetch(new Request("https://hub/mac/readfail", { method: "POST", body })) : tooLarge();
  }
  if (sub === "/mac/zero") { // 每間影城今天有幾場（tools/spare.mjs）
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const body = await readMax(req, 50000);
    return body ? hub.fetch(new Request("https://hub/mac/zero", { method: "POST", body })) : tooLarge();
  }
  if (sub === "/mac/can") {
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const body = await readMax(req, 20000);
    return body ? hub.fetch(new Request("https://hub/mac/can", { method: "POST", body })) : tooLarge();
  }
  if (sub === "/mac/todo") {
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const body = await readMax(req, 300000);
    return body ? hub.fetch(new Request("https://hub/mac/todo", { method: "POST", body })) : tooLarge();
  }
  if (req.method !== "GET" || !/^\/mac\/(get\/[a-z0-9-]{1,30}|index|audit|bundle)$/.test(sub)) return json({ error: "not found" }, 404);
  return hub.fetch(new Request("https://hub" + sub + (sub === "/mac/bundle" ? new URL(req.url).search : "")));
}
/** worker.js 把 /api/social/* 交給這裡（片單、個人頁、追蹤） */
export async function handleSocial(req, env, path) {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  // 上傳特典照片（已在手機縮好，約 0.2～1MB 的 base64）放寬到 5MB；其他動作照舊 2 萬字元
  const body = await readMax(req, path === "/api/social/gift-upload" ? 5e6 : /^\/api\/social\/list-(save|priv)$/.test(path) ? 80000 /* 一份片單最多 100 部，片名長的會超過 2 萬 */ : 20000);
  if (!body) return tooLarge();
  const hub = env.PUSH.get(env.PUSH.idFromName("hub"));
  return hub.fetch(new Request("https://hub" + path.replace("/api/social", "/social"), { method: "POST", body, headers: { "content-type": "application/json", "x-ip": req.headers.get("cf-connecting-ip") || "" } }));
}
/** worker.js 把 /api/feedback/* 交給這裡（意見回饋；跟通知用同一個儲存空間） */
export async function handleFeedback(req, env, path) {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const body = await readMax(req, 8000);
  if (!body) return tooLarge();
  const hub = env.PUSH.get(env.PUSH.idFromName("hub"));
  return hub.fetch(new Request("https://hub" + path.replace("/api/feedback", "/feedback"), { method: "POST", body, headers: { "content-type": "application/json", "x-ip": req.headers.get("cf-connecting-ip") || "" } }));
}
/** worker.js 把 /api/sync/* 交給這裡（跟通知用同一個儲存空間） */
export async function handleSync(req, env, path) {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const sent = await readMax(req, 150000);
  if (!sent) return tooLarge();
  const hub = env.PUSH.get(env.PUSH.idFromName("hub"));
  // 電腦要 QR Code：來源只用來限制同時幾組（放在記憶體 2 分鐘），瀏覽器名稱只用來告訴手機是哪一種電腦；都由這裡填，不收對方自己寫的
  const body = path === "/api/sync/qr-new" ? JSON.stringify({ ip: req.headers.get("cf-connecting-ip") || "", ua: String(req.headers.get("user-agent") || "").slice(0, 400) }) : sent;
  return hub.fetch(new Request("https://hub" + path.replace("/api/sync", "/sync"), { method: "POST", body, headers: { "content-type": "application/json" } }));
}
export async function runPush(env) {
  const hub = env.PUSH.get(env.PUSH.idFromName("hub"));
  return (await hub.fetch(new Request("https://hub/run", { method: "POST", body: "{}" }))).json();
}
