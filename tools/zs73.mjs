// 中山73 影視藝文空間的每月節目圖 → 場次 JSON（tools/sites/zs73.mjs 讀它）。
// 用法：node tools/zs73.mjs <上一份 zs73.json> <輸出 zs73.json>
// 臺中市影視發展基金會每月在最新消息貼「中山73 影視藝文空間 YYYY年MM月份節目資訊」，場次只在圖上。
// 有新的一則才請 Claude 讀圖（ANTHROPIC_API_KEY；一則只讀一次，呼叫失敗的不算讀過、下一輪再試，見 tools/readfail.mjs），讀出來先檢查（日期在那個月、時間格式、片名都在片單裡、場數合理），
// 不合格就不用：沿用上一份，沒有上一份就沒有（App 照舊用開眼）。不帶使用者或專案的識別資料。
import fs from "node:fs";
import sharp from "sharp";
import { READ_MAX, closeRound, failOf, noteFail } from "./readfail.mjs";

const [prevPath, outPath] = process.argv.slice(2);
const SITE = process.env.ZS73_SITE || "https://www.tfdf.org.tw/"; // ZS73_SITE：測試用
const SEED = new URL("./sites/zs73-seed.json", import.meta.url);
const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
const data = read(prevPath) || { months: {}, tried: {} };
data.months ||= {}; data.tried ||= {};
const fails = (data.fails ||= {}); // 讀圖失敗、還會再試的：{ 那一則的 id: { n, at, no: [已經知道不是場次表的圖] } }
for (const [ym, m] of Object.entries((read(SEED) || {}).months || {})) if (!data.months[ym]) data.months[ym] = m;

const get = async (url, bin) => {
  const r = await fetch(url, { headers: { "user-agent": "data-fetch/1.0" }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw Object.assign(new Error(`${r.status} ${url}`), { http: r.status });
  return bin ? Buffer.from(await r.arrayBuffer()) : r.text();
};

const SCHEMA = {
  type: "object",
  properties: {
    is_schedule: { type: "boolean" },
    films: { type: "array", items: { type: "object", properties: {
      title: { type: "string" }, runtime: { type: "integer" }, rating: { type: "string", enum: ["普遍級", "保護級", "輔12級", "輔15級", "限制級", ""] },
    }, required: ["title", "runtime", "rating"], additionalProperties: false } },
    shows: { type: "array", items: { type: "object", properties: {
      date: { type: "string", description: "MM-DD" }, time: { type: "string", description: "HH:MM，24 小時制" },
      title: { type: "string" }, note: { type: "string", description: "圖上這一場的標記，例如 首輪、特別放映、DVD；沒有就空字串" },
    }, required: ["date", "time", "title", "note"], additionalProperties: false } },
  },
  required: ["is_schedule", "films", "shows"], additionalProperties: false,
};

/** 圖太大會被縮小、字糊掉：高的圖切成上下兩半（重疊一點）分開給 */
async function pieces(buf) {
  const img = sharp(buf), { width: w, height: h } = await img.metadata();
  const jpg = (s) => s.jpeg({ quality: 90 }).toBuffer();
  if (Math.max(w, h) <= 2576) return [await jpg(sharp(buf))];
  const half = Math.ceil(h / 2), lap = Math.round(h * 0.06);
  return [
    await jpg(sharp(buf).extract({ left: 0, top: 0, width: w, height: Math.min(h, half + lap) }).resize({ width: Math.min(w, 2576), withoutEnlargement: true })),
    await jpg(sharp(buf).extract({ left: 0, top: half - lap, width: w, height: h - (half - lap) }).resize({ width: Math.min(w, 2576), withoutEnlargement: true })),
  ];
}

async function readImage(buf, ym) {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic();
  const parts = await pieces(buf);
  const content = parts.map((p) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: p.toString("base64") } }));
  content.push({ type: "text", text:
    `這是台中「中山73 影視藝文空間」${ym.replace("-", " 年 ")} 月的節目資訊圖${parts.length > 1 ? "（同一張圖切成上下兩半，中間有重疊，重疊處的場次只算一次）" : ""}。\n` +
    "如果這張圖不是場次表（例如只是海報），is_schedule 填 false、其他留空。\n" +
    "是場次表的話：films 列出圖上每一部片（片名照圖上的寫法，含括號裡的版本，例如「(4K修復版)」；片長是分鐘數，看不到填 0；分級照圖上的標示，看不到填空字串）。\n" +
    "shows 列出每一場：日期 MM-DD、開演時間 HH:MM（24 小時制）、片名（要跟 films 裡的寫法一字不差）、這一場的標記。\n" +
    "只寫圖上看得到的內容，看不清楚的那一場不要猜，直接略過。" });
  const msg = await client.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    output_config: { effort: "high", format: { type: "json_schema", schema: SCHEMA } },
    messages: [{ role: "user", content }],
  });
  if (msg.stop_reason === "refusal" || msg.stop_reason === "max_tokens") throw new Error(`stop_reason ${msg.stop_reason}`);
  const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return JSON.parse(text);
}

/** 讀出來的結果合不合理：不合理就回傳 null（寧缺勿錯） */
function check(r, ym) {
  if (!r || !r.is_schedule) return null;
  const [y, mo] = ym.split("-").map(Number), last = new Date(y, mo, 0).getDate();
  const films = {};
  for (const f of r.films || []) {
    const t = String(f.title || "").trim();
    if (t) films[t] = [f.runtime > 0 && f.runtime < 400 ? f.runtime : 0, f.rating || ""];
  }
  const seen = new Set(), shows = [];
  for (const s of r.shows || []) {
    const title = String(s.title || "").trim();
    const md = /^(\d\d)-(\d\d)$/.exec(s.date || ""), tm = /^(\d\d):(\d\d)$/.exec(s.time || "");
    if (!md || !tm || Number(md[1]) !== mo || Number(md[2]) < 1 || Number(md[2]) > last) return null;
    if (Number(tm[1]) < 9 || Number(tm[1]) > 23 || Number(tm[2]) > 59) return null;
    if (!films[title]) return null; // 片名對不上片單
    const k = `${s.date} ${s.time}`;
    if (seen.has(k)) continue;
    seen.add(k);
    shows.push([s.date, s.time, title, String(s.note || "").trim()]);
  }
  // 一個月至少 8 場、每部片都有場次、一天最多 4 場
  if (shows.length < 8 || shows.length > 120) return null;
  if (Object.keys(films).some((t) => !shows.some((s) => s[2] === t))) return null;
  const perDay = {};
  for (const s of shows) if ((perDay[s[0]] = (perDay[s[0]] || 0) + 1) > 4) return null;
  shows.sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]));
  return { films, shows };
}

const list = await get(`${SITE}news.php`).catch((e) => (console.log(`最新消息讀不到：${e.message}`), ""));
const posts = [];
for (const m of list.matchAll(/news_show\.php\?id=(\d+)"[\s\S]{0,800}?中山73[^<]*?(\d{4})年\s*(\d{1,2})月份節目/g)) {
  posts.push({ id: m[1], ym: `${m[2]}-${m[3].padStart(2, "0")}` });
}
const now = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 7);
// ZS73_TEST=1：拿最新一則重讀一次、跟現有那份逐場比對，只印結果不存（確認金鑰和讀圖準不準）
if (process.env.ZS73_TEST === "1" && posts[0]) {
  const p = posts[0], had = data.months[p.ym];
  const page = await get(`${SITE}news_show.php?id=${p.id}`);
  const url = (had && had.image) || SITE + (/archive\/images\/editor\/news\/[\w.-]+\.(?:jpe?g|png)/i.exec(page) || [""])[0];
  const raw = await readImage(await get(url, true), p.ym), got = check(raw, p.ym);
  console.log(`測試讀圖 ${p.ym}：${got ? `通過檢查，${got.shows.length} 場、${Object.keys(got.films).length} 部片` : "沒通過檢查"}`);
  if (!got) console.log(JSON.stringify(raw).slice(0, 3000));
  if (got && had) {
    const key = (s) => s.slice(0, 3).join(" ");
    const a = new Set(had.shows.map(key)), b = new Set(got.shows.map(key));
    console.log(`跟現有那份比：相同 ${[...a].filter((k) => b.has(k)).length} 場；只在現有的：${[...a].filter((k) => !b.has(k)).join("、") || "無"}；只在這次讀的：${[...b].filter((k) => !a.has(k)).join("、") || "無"}`);
    for (const [t, v] of Object.entries(got.films)) if (JSON.stringify(had.films[t]) !== JSON.stringify(v)) console.log(`片單不同：${t} ${JSON.stringify(had.films[t])} → ${JSON.stringify(v)}`);
  }
  process.exit(0);
}
let tries = 0, bad = null; // bad：這一輪最後一次失敗的原因
for (const p of posts) {
  if (p.ym < now) continue;
  const had = data.months[p.ym];
  if (had && had.source === `${SITE}news_show.php?id=${p.id}`) continue; // 這一則讀過了
  if (data.tried[p.id]) continue; // 讀過但不合格、或失敗到上限：不重試（要重讀就從 zs73.json 的 tried 拿掉）
  if (!process.env.ANTHROPIC_API_KEY) { console.log(`中山73 ${p.ym} 有新的節目資訊（id=${p.id}），沒有 ANTHROPIC_API_KEY，先不讀`); bad = { env: true, why: "沒有設定金鑰" }; continue; }
  tries++;
  const no = (fails[p.id] && fails[p.id].no) || []; // 前幾輪已經讀過、不是場次表的那幾張
  try {
    const page = await get(`${SITE}news_show.php?id=${p.id}`);
    const imgs = [...new Set([...page.matchAll(/archive\/images\/editor\/news\/[\w.-]+\.(?:jpe?g|png)/gi)].map((x) => SITE + x[0]))].slice(0, 4);
    for (const url of imgs) {
      if (no.includes(url)) continue;
      const got = check(await readImage(await get(url, true), p.ym), p.ym);
      if (!got) { no.push(url); console.log(`中山73 ${p.ym}：${url} 不是場次表或讀出來不合理，不用`); continue; }
      data.months[p.ym] = { source: `${SITE}news_show.php?id=${p.id}`, image: url, ...got, by: "claude", at: Date.now() };
      console.log(`中山73 ${p.ym}：${got.shows.length} 場、${Object.keys(got.films).length} 部片`);
      break;
    }
    data.tried[p.id] = Date.now(); // 每一張都讀完了才算讀過
    delete fails[p.id];
  } catch (e) {
    bad = failOf(e);
    const over = noteFail(fails, p.id, bad);
    if (over) { data.tried[p.id] = Date.now(); delete fails[p.id]; } else if (no.length) fails[p.id].no = no;
    console.log(`中山73 ${p.ym} 讀圖失敗：${e.message}${over ? `（已經 ${READ_MAX} 次，不再讀）` : "（下一輪再試）"}`);
  }
}
await closeRound((data.fail ||= {}), { code: "zs73", name: "中山73", tries, bad });
for (const id of Object.keys(fails)) if (Date.now() - fails[id].at > 60 * 864e5) delete fails[id];
// 只留這個月和以後的
for (const ym of Object.keys(data.months)) if (ym < now) delete data.months[ym];
fs.writeFileSync(outPath, JSON.stringify(data));
console.log(`中山73：${Object.keys(data.months).join("、") || "沒有"}`);
