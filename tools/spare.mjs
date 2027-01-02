// 備援場次：影城官網和場次通都沒有場次的那幾天，看得到的還是要看得到（2026-12-27 美麗華大直：官網轉到排隊頁、場次通回傳空的片單，整間沒有場次）。
//   1. 場次通某一天原本有片、這次變空：tools/tw.mjs 沿用上一份（keepDay），從真的讀到那時起最多 26 小時（跟 tools/mac.mjs 的 ST_STALE 一樣）
//   2. 場次通抓到了那一天、但今天的頁面沒把它列進可選日期（例如只剩遠期檔裡有）：App 也要看得到
//   3. 官網沒有、場次通現在也沒有那一天（空的、沿用的、沒列出來的）：開眼有就用開眼（core.TW_AT，目前只有美麗華；跟誠品一樣先開眼、
//      再沿用舊的），沿用的和沒列出來的常常不完整（2026-12-27 遠期檔的 12/29 只有 5 部、22 場，開眼有 50 場）
// 這幾種寫進 showtimes.json 的 spare（影城代碼 → { schedules, notice }，凌晨場已經放在前一晚），App 的 chainAll 併進去；平常是空的。
// 不放進 cinemas：那裡只有官網讀到的，搜尋頁（tools/pages.mjs）只用那一份，也不會被當成官網的上一份沿用。
// 另外把每間影城今天有幾場交給網頁伺服器（/api/mac/zero）：平常有場次的影城今天 0 場就通知管理員，規則在 web/push.js 的 zeroPlan。
// 用法：node tools/spare.mjs <資料夾：tw-near、tw-far、at、official（.json；沒有就用 prev- 開頭的上一份）> <這次的 showtimes.json（直接改寫）>
//   回報要 MAC_KEY；沒有就只寫檔。測試 test/spare.mjs
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { buildSync } from "esbuild";
import { seedCinemas } from "./tw-cinemas.mjs";

export const KEEP_MS = 26 * 3600e3;
/** 這間影城這一天，上一份裡有片、還沒過期的那一筆（帶 kept＝真的讀到的時間）；沒有就是 null。prevs＝上一次的近期檔、遠期檔 */
export function keepDay(prevs, id, date, now) {
  let best = null;
  for (const p of prevs) {
    const d = p?.days?.[id]?.[date];
    if (!d || d.date !== date || !d.movies?.length) continue;
    const kept = Number(d.kept || p.updated) || 0;
    if (now - kept < KEEP_MS && (!best || kept > best.kept)) best = { ...d, kept };
  }
  return best;
}
const hasDay = (list) => (list || []).some((m) => (m.versions || []).some((v) => v.times.some((t) => t >= "05:00")));
const shows = (list) => (list || []).reduce((a, m) => a + (m.versions || []).reduce((b, v) => b + v.times.length, 0), 0);
const plain = (t) => String(t || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
export const AT_NOTICE = "官網和場次通暫時沒有場次，有些日期的場次來自開眼電影網";
/** 備援場次：影城代碼 → { schedules, notice } */
export function spareOf(core, { near, far, at, showtimes }, now = Date.now()) {
  const today = core.todayTPE(), out = {};
  const days = {};
  for (const src of [far, near]) for (const [id, ds] of Object.entries(src?.days || {})) days[id] = { ...(days[id] || {}), ...ds };
  const tw = { days };
  const names = {}; // 片名改成場次通的寫法，才會跟其他影城的是同一部
  for (const ds of Object.values(days)) for (const d of Object.values(ds)) for (const m of d.movies || []) names[plain(m.title)] ||= m.title;
  const pool = Object.values(names);
  const nameOf = (t) => {
    if (names[plain(t)]) return names[plain(t)];
    const near1 = pool.filter((n) => core.looseSameFilm(t, n) >= 1); // 只差重映、週年這類裝飾字
    return (names[plain(t)] = near1.length === 1 ? near1[0] : t); // 對到兩部就放棄
  };
  const atOk = at && now - (Number(at.updated) || 0) < KEEP_MS;
  for (const id of new Set([...Object.keys(days), ...Object.keys(core.TW_AT)])) {
    if (core.SK_AT[id]) continue; // 新光官網讀不到時整天照開眼，App 自己處理（chainAll）
    const off = core.lateHome(showtimes?.cinemas?.[id]?.schedules || {}), mine = days[id] || {};
    const list0 = mine[today] && !mine[today].kept ? mine[today].dates || [] : [];
    const schedules = {};
    let fromAt = false;
    for (let i = 0; i < 7; i++) {
      const d = core.addDays(today, i);
      if (hasDay(off[d])) continue;
      const list = core.twListOf(tw, id, d);
      if (hasDay(list) && !mine[d].kept && list0.indexOf(d) >= 0) continue; // 場次通現在就有這一天
      const a = core.TW_AT[id] && atOk ? at.days?.[core.TW_AT[id][0]]?.[d] : null;
      if (a && a.date === d && hasDay(a.movies)) { schedules[d] = a.movies.map((m) => ({ ...m, title: nameOf(m.title) })); fromAt = true; }
      else if (hasDay(list)) schedules[d] = list;
    }
    if (Object.keys(schedules).length) out[id] = { schedules, notice: fromAt ? AT_NOTICE : "" };
  }
  return out;
}
/** 每間影城今天有幾場（只看是不是 0；同一場在兩個來源會重複算）：影城代碼 → { n, name } */
export function countToday(core, cinemas, { near, at, official, showtimes }) {
  const today = core.todayTPE(), out = {};
  for (const c of cinemas) {
    const off = showtimes?.cinemas?.[c.id]?.schedules;
    let n = shows((c.id.startsWith("at-") ? off : core.lateHome(off || {}))?.[today]) + shows(showtimes?.spare?.[c.id]?.schedules?.[today]);
    if (c.source === "tw") n += near ? shows(core.twListOf(near, c.id, today)) : 0;
    else if (c.source === "at") n += shows(at?.days?.[c.id.slice(3)]?.[today]?.movies);
    else n += shows(official?.cinemas?.[c.id]?.schedules?.[today]);
    out[c.id] = { n, name: c.name };
  }
  return out;
}

async function main([dir, stPath]) {
  const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
  const latest = (n) => read(`${dir}/${n}.json`) || read(`${dir}/prev-${n}.json`);
  const showtimes = read(stPath);
  if (!showtimes || typeof showtimes.cinemas !== "object") return console.log("備援場次：沒有 showtimes.json，略過");
  const built = buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"server"' } });
  const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
  const { DOMParser } = await import("linkedom");
  const mem = {};
  seedCinemas(mem); // 場次通連不上時用上一份影城清單
  core.setPlatform({
    fetchText: async (url, headers) => { const r = await fetch(url, { headers, signal: AbortSignal.timeout(30000) }); return { status: r.status, body: await r.text() }; },
    runInWebView: async (body) => new Function("DOMParser", body)(DOMParser),
    loadSettingsJSON: async () => null, saveSettingsJSON() {}, cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, cachedImage: () => null, cacheImage: async () => null,
  });
  core.setMetaEnabled(false);
  const data = { near: latest("tw-near"), far: latest("tw-far"), at: latest("at"), official: latest("official"), showtimes };
  if (data.at) core.setServedLocal("at", data.at);
  delete showtimes.spare; // 從上一份開始寫的檔可能帶著上一輪的
  const spare = spareOf(core, data);
  if (Object.keys(spare).length) showtimes.spare = spare;
  fs.writeFileSync(stPath, JSON.stringify(showtimes) + "\n");
  console.log(`備援場次：${Object.entries(spare).map(([id, s]) => `${id} ${Object.entries(s.schedules).map(([d, l]) => `${d.slice(5)} ${shows(l)} 場`).join("、")}${s.notice ? "（有用到開眼）" : ""}`).join("；") || "不需要"}`);
  const cinemas = countToday(core, await core.loadCinemas(), data), zero = Object.values(cinemas).filter((x) => !x.n).map((x) => x.name);
  console.log(`今天 0 場的影城 ${zero.length}／${Object.keys(cinemas).length}：${zero.join("、") || "沒有"}`);
  // 場次通斷線太久，沿用的近期檔裡已經沒有今天：不是真的 0 場，不回報（不然管理員會收到幾十間 0 場）
  if (!Object.values(data.near?.days || {}).some((ds) => ds[core.todayTPE()])) return console.log("0 場的影城：場次通的近期檔沒有今天，這次不回報");
  const key = process.env.MAC_KEY || "";
  if (!key || !data.near || Object.keys(cinemas).length < 60) return console.log("0 場的影城：沒有金鑰或資料不齊，這次不回報");
  const r = await fetch(`${process.env.MAC_API || "https://movietimetw.com/api/mac"}/zero`, { method: "POST", headers: { authorization: `Bearer ${key}`, "user-agent": "data-fetch", "content-type": "application/json" }, body: JSON.stringify({ day: core.todayTPE(), cinemas }), signal: AbortSignal.timeout(30000) });
  console.log(`0 場的影城：伺服器回應 ${r.status} ${(await r.text()).slice(0, 200)}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2)).then(() => process.exit(0), (e) => { console.log(`備援場次：這次略過（${e.message}）`); process.exit(1); });
