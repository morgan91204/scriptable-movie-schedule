// 只在 Facebook 粉絲專頁貼場次圖的戲院（2026-12 先試員林影城）：Mac Mini 不登入開專頁、記下貼文大圖（tools/mac/vs.applescript 的 fbPage），
// 這裡把沒看過的圖交給 Claude 讀（ANTHROPIC_API_KEY；一張圖只讀一次，呼叫失敗的不算讀過、下一輪再試，見 tools/readfail.mjs），讀出來檢查過才收，跟開眼同一天比對，結果印在紀錄裡。
// 另一條路：站長在手機上看到新貼文時，用 iPhone 捷徑把場次圖分享上傳（<代號>-s1…s4，Mac 的同一個入口；tools/mac.mjs 下載成 .jpg），一樣交給 Claude 讀。
// 試用期間只發佈成 data/fbsched.json、不放進 App；連續 14 天時間和片名都跟開眼一樣才考慮接進場次（使用者定的，2026-12-25）。
// 影城會把舊的場次圖刪掉、只留新的，事後查不到：認出是場次表的圖存到 FB_KEEP（流程當成附件留 30 天）；對不上就請網頁伺服器通知管理員（MAC_KEY）。
// 用法：node tools/fbsched.mjs <Mac 的資料夾> <上一份 fbsched.json> <開眼 at.json> <輸出>
import fs from "node:fs";
import crypto from "node:crypto";
import sharp from "sharp";
import { DAILY_V, PASS_DAYS, compareDay, mayReplace, streakOf } from "./fbcmp.mjs";
import { READ_MAX, closeRound, failOf, noteFail } from "./readfail.mjs";

const PAGES = { yl: { name: "員林影城", at: "t04703" } };
const [macDir, prevPath, atPath, outPath] = process.argv.slice(2);
const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
const data = read(prevPath) || {};
const at = read(atPath)?.days || {};
const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
/** 片名 → 資料流程已經認定的 IMDb 編號（跟其他流程同一份認定）。認定讀不到時 ready = false：這一輪只印結果，不記天數、不通知，免得片名寫法不同被當成對不上 */
const ids = await (async () => {
  if (process.env.FB_IDS) { const m = JSON.parse(process.env.FB_IDS); return { ready: true, of: (t) => m[t] || "" }; } // 測試用
  try {
    const [{ buildSync }, { loadKnown }] = await Promise.all([import("esbuild"), import("./film-id.mjs")]);
    const built = buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"server"' } });
    const known = await loadKnown(await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64")));
    const year = Number(today.slice(0, 4));
    return { ready: known.sources.meta > 0, of: (t) => known.identOf(t, year)?.id || "" };
  } catch (e) { console.log(`電影認定讀不到（${e.message}），這次只比片名`); return { ready: false, of: () => "" }; }
})();
const diffs = []; // 對不上的（交給網頁伺服器通知）
/** 認出是場次表的圖和讀出來的內容留一份；存不成不影響讀圖 */
function keepImage(code, key, buf, r) {
  const dir = process.env.FB_KEEP;
  if (!dir) return;
  try {
    fs.mkdirSync(dir, { recursive: true });
    const base = `${dir}/${code}-${today}-${key.replace(/\.\w+$/, "").replace(/[^\w-]/g, "").slice(0, 60)}`;
    fs.writeFileSync(`${base}.jpg`, buf);
    fs.writeFileSync(`${base}.json`, JSON.stringify(r, null, 1));
  } catch (e) { console.log(`場次圖沒存成（${e.message}）`); }
}

const SCHEMA = {
  type: "object",
  properties: {
    is_schedule: { type: "boolean", description: "這張圖是不是這間戲院的場次表" },
    shows: { type: "array", items: { type: "object", properties: {
      date: { type: "string", description: "YYYY-MM-DD" }, time: { type: "string", description: "HH:MM，24 小時制" }, title: { type: "string" },
    }, required: ["date", "time", "title"], additionalProperties: false } },
  },
  required: ["is_schedule", "shows"], additionalProperties: false,
};

async function readImage(buf, name, alt) {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const img = await sharp(buf).resize({ width: 2576, height: 2576, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
  const msg = await new Anthropic().messages.create({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    output_config: { effort: "high", format: { type: "json_schema", schema: SCHEMA } },
    messages: [{ role: "user", content: [
      { type: "image", source: { type: "base64", media_type: "image/jpeg", data: img.toString("base64") } },
      { type: "text", text:
        `這是台灣「${name}」Facebook 粉絲專頁貼文裡的一張圖${alt ? `（Facebook 的圖片說明：${alt.slice(0, 300)}）` : ""}。今天是 ${today}。\n` +
        "如果它不是這間戲院的電影場次表（例如海報、活動、公告），is_schedule 填 false、shows 留空。\n" +
        "是場次表的話，列出每一場：日期 YYYY-MM-DD（圖上只寫月日或星期的，照今天推算是哪一天；看不出日期的場次不要列）、開演時間 HH:MM（24 小時制）、片名（照圖上的中文片名）。\n" +
        "只寫圖上看得到的，看不清楚的那一場直接略過，不要猜。" },
    ] }],
  });
  if (msg.stop_reason !== "end_turn") throw new Error(`stop_reason ${msg.stop_reason}`);
  return JSON.parse(msg.content.filter((b) => b.type === "text").map((b) => b.text).join(""));
}

/** 合不合理：日期在今天前 3 天到後 21 天、時間 08:00–02:59、一天最多 60 場 */
function check(r) {
  if (!r || !r.is_schedule) return null;
  const lo = new Date(Date.parse(today) - 3 * 864e5).toISOString().slice(0, 10), hi = new Date(Date.parse(today) + 21 * 864e5).toISOString().slice(0, 10);
  const days = {};
  for (const s of r.shows || []) {
    const t = /^(\d\d):(\d\d)$/.exec(s.time || ""), title = String(s.title || "").trim();
    if (!/^\d{4}-\d\d-\d\d$/.test(s.date || "") || s.date < lo || s.date > hi || !t || !title) return null;
    const h = Number(t[1]);
    if (!(h >= 8 || h <= 2) || Number(t[2]) > 59) return null;
    (days[s.date] ||= []).push([s.time, title]);
  }
  if (!Object.keys(days).length || Object.values(days).some((l) => l.length > 60)) return null;
  return days;
}

for (const [code, pg] of Object.entries(PAGES)) {
  const d = (data[code] ||= { seen: {}, days: {} });
  d.name = pg.name;
  const note = (r) => { (d.hist ||= []).push({ at: Date.now(), r }); d.hist = d.hist.slice(-12); }; // 狀況頁（tools/mac.mjs report）看最近幾張讀了什麼
  const f = `${macDir}/${code}-0.html`;
  const feed = fs.existsSync(f) ? JSON.parse(((/<pre id="fb">([\s\S]*?)<\/pre>/.exec(fs.readFileSync(f, "utf8")) || [])[1] || "[]").replace(/&quot;/g, '"').replace(/&amp;/g, "&")) : [];
  // 捷徑上傳的圖排前面（站長挑過的，一定是新的場次圖）；同一張圖用內容算代號，重傳不會再讀一次
  const shots = fs.existsSync(macDir) ? fs.readdirSync(macDir).filter((n) => new RegExp(`^${code}-s\\d\\.jpg$`).test(n)).sort() : [];
  const list = [
    ...shots.map((n) => { const buf = fs.readFileSync(`${macDir}/${n}`); return { key: "s-" + crypto.createHash("sha1").update(buf).digest("hex").slice(0, 20), alt: "", get: async () => buf, from: "捷徑" }; }),
    ...feed.map((im) => ({ key: (() => { try { return new URL(im.src).pathname.split("/").pop(); } catch (_) { return ""; } })(), alt: im.alt, from: "feed",
      get: async () => { const r = await fetch(im.src, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw Object.assign(new Error(`圖下載不到（${r.status}）`), { http: r.status }); return Buffer.from(await r.arrayBuffer()); } })),
  ];
  d.imgs = list.length;
  if (list.length) d.got = Date.now();
  const fails = (d.fails ||= {});
  let tried = 0, bad = null; // bad：這一輪最後一次失敗的原因
  for (const im of list) {
    const key = im.key;
    if (!key || d.seen[key]) continue;
    if (!process.env.ANTHROPIC_API_KEY) { console.log(`${pg.name}：有新的圖，沒有 ANTHROPIC_API_KEY，先不讀`); bad = { env: true, why: "沒有設定金鑰" }; break; }
    if (tried++ >= 4) break; // 一輪最多讀 4 張
    let calling = false;
    try {
      const buf = await im.get();
      calling = true;
      const r = await readImage(buf, pg.name, im.alt);
      d.seen[key] = Date.now(); delete fails[key]; // 真的讀過了才算；不是場次表、內容不合理的不重讀
      if (r && r.is_schedule) keepImage(code, key, buf, r);
      const got = check(r);
      if (!got) { console.log(`${pg.name}：${key} 不是場次表或讀出來不合理，不用`); note("不是場次表，或讀出來不合理，不用"); continue; }
      for (const [day, l] of Object.entries(got)) {
        if (d.days[day] && !mayReplace(list, (d.src ||= {})[day], key)) continue; // 比較舊的圖不蓋掉新的
        d.days[day] = l.sort((a, b) => a[0].localeCompare(b[0])); (d.src ||= {})[day] = key;
      }
      console.log(`${pg.name}：${key} 讀到 ${Object.keys(got).join("、")}`);
      note(`${im.from === "捷徑" ? "（捷徑）" : ""}讀到 ${Object.keys(got).sort().map((x) => x.slice(5).replace("-", "/")).join("、")}，${Object.values(got).reduce((a, l) => a + l.length, 0)} 場`);
    } catch (e) {
      bad = failOf(e);
      const over = noteFail(fails, key, bad);
      if (over) { d.seen[key] = Date.now(); delete fails[key]; }
      console.log(`${pg.name}：${key} 讀圖失敗（${e.message}）${over ? `，已經 ${READ_MAX} 次，不再讀` : "，下一輪再試"}`);
      note(`讀圖失敗：${bad.why}${over ? `，試了 ${READ_MAX} 次，不再讀` : ""}`);
      if (bad.env && calling) break; // 讀圖服務這時候用不了：其他張也一樣，這一輪先停
    }
  }
  await closeRound((d.fail ||= {}), { code, name: pg.name, tries: tried, bad });
  for (const day of Object.keys(d.days)) if (day < today) { delete d.days[day]; if (d.src) delete d.src[day]; }
  for (const k of Object.keys(d.seen)) if (Date.now() - d.seen[k] > 60 * 864e5) delete d.seen[k];
  for (const k of Object.keys(fails)) if (Date.now() - fails[k].at > 60 * 864e5) delete fails[k];
  // 跟開眼同一天比對：時間和片名都要一樣（試用期看準不準）
  const atDays = at[pg.at] || {}, atOf = (day) => (atDays[day]?.movies || []).flatMap((m) => m.versions.flatMap((v) => v.times.map((t) => [t, m.title])));
  d.cmp = [];
  for (const day of Object.keys(d.days).sort().slice(0, 3)) {
    const theirs = atOf(day);
    if (!theirs.length) { const n = compareDay(d.days[day], []).fb; console.log(`${pg.name} ${day}：Facebook ${n} 場，開眼沒有這一天`); d.cmp.push({ day, fb: n, at: 0, same: 0 }); continue; }
    const c = compareDay(d.days[day], theirs, ids.of);
    d.cmp.push({ day, ...c });
    if (ids.ready && (c.onlyFb.length || c.onlyAt.length)) diffs.push({ code, name: pg.name, day, ...c });
    console.log(`${pg.name} ${day}：Facebook ${c.fb} 場、開眼 ${c.at} 場，時間和片名都相同 ${c.same} 場；只在 Facebook：${c.onlyFb.join("、") || "無"}；只在開眼：${c.onlyAt.join("、") || "無"}`);
  }
  // 每天記一筆當天的結果：當天有一次對不上就算沒過；開眼有、Facebook 沒讀到也算沒過；開眼沒有資料就不記
  const daily = (d.daily ||= {}), now = d.cmp.find((c) => c.day === today && c.at);
  if (daily[today] && daily[today].v !== DAILY_V) delete daily[today];
  if (!ids.ready) console.log(`${pg.name}：電影認定讀不到，這一輪不記天數、不通知`);
  else if (now) daily[today] = { v: DAILY_V, ok: (daily[today]?.ok ?? true) && !now.onlyFb.length && !now.onlyAt.length, fb: now.fb, at: now.at, same: now.same };
  else if (!d.days[today] && atOf(today).length) daily[today] = { v: DAILY_V, ok: false, fb: 0, at: compareDay([], atOf(today)).at, same: 0 };
  for (const k of Object.keys(daily).sort().slice(0, -40)) delete daily[k];
  d.streak = streakOf(daily, today);
  console.log(`${pg.name}：連續 ${d.streak} 天全部對上（滿 ${PASS_DAYS} 天才考慮放進 App）`);
  if (!list.length) console.log(`${pg.name}：這次沒有粉絲專頁的圖（feed、捷徑都沒有）`);
}
fs.writeFileSync(outPath, JSON.stringify(data));
if (diffs.length && process.env.MAC_KEY) {
  try {
    const r = await fetch(`${process.env.MAC_API || "https://app.twmovietime.workers.dev/api/mac"}/fbdiff`, { method: "POST", headers: { authorization: `Bearer ${process.env.MAC_KEY}`, "content-type": "application/json", "user-agent": "data-fetch" }, body: JSON.stringify({ items: diffs.slice(0, 20) }), signal: AbortSignal.timeout(20000) });
    console.log(`場次圖對不上的通知：伺服器回應 ${r.status} ${(await r.text()).slice(0, 120)}`);
  } catch (e) { console.log(`場次圖對不上的通知：這次略過（${e.message}）`); }
}
