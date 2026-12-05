// 影廳座位建議：Wei Lee〈電影院座位個人喜好〉（travlog.wei-lee.me，創用 CC 姓名標示─相同方式分享 4.0）的台灣影城表格。
// 一天只讀一次（20 小時內讀過就沿用上一份）；讀不到或格式變了也沿用上一份，不會把建議清空。
// App 端在「確認行程」的影廳／座位顯示，並附原文連結與授權（照授權條款要標示作者與出處）。
// 用法：node tools/seats.mjs <上一份 seats.json> <輸出 seats.json>
import fs from "node:fs";

const [prevPath, outPath = "seats.json"] = process.argv.slice(2);
export const SRC = "https://travlog.wei-lee.me/pages/theaters-preference.html";
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const HOUR = 3600e3, now = Date.now();
const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
const prev = read(prevPath);

const text = (s) => String(s || "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/** 表格：群組標題（國家 → 縣市 → 影城）後面接著那間影城的每一廳；只留臺灣的 */
export function parseSeats(html) {
  const out = [];
  let country = "", place = "", cur = null;
  for (const m of html.matchAll(/<tr class="(osm-group-header[^"]*|osm-place-row)"([^>]*)>([\s\S]*?)<\/tr>/g)) {
    const [, cls, attrs, body] = m;
    if (cls.startsWith("osm-group-header")) {
      const depth = Number((attrs.match(/data-depth="(\d+)"/) || [])[1]);
      const title = text((body.match(/data-tabular-group-title="">([\s\S]*?)<\/strong>/) || [])[1]);
      if (depth === 0) country = title;
      place = title; // 最後一層（最深的）就是影城名稱
      continue;
    }
    if (country !== "臺灣" && country !== "台灣") continue;
    const slug = (attrs.match(/data-osm-parent-slug="([^"]+)"/) || [])[1];
    if (!slug) continue;
    const cell = (f) => text((body.match(new RegExp(`data-field="${f}"[^>]*>([\\s\\S]*?)</td>`)) || [])[1]);
    const name = place;
    if (!cur || cur.slug !== slug) out.push((cur = { slug, name, halls: [] }));
    const h = { h: cell("hall"), f: cell("format"), r: cell("recommended_rows"), hn: cell("hall_note"), sn: cell("seat_note") };
    if (h.h) cur.halls.push(h);
  }
  return out;
}

async function main() {
  if (prev && prev.list && prev.list.length && now - (prev.at || 0) < 20 * HOUR) {
    fs.writeFileSync(outPath, JSON.stringify(prev));
    return console.log("座位建議：20 小時內讀過，沿用上一份");
  }
  let list = [];
  try {
    const r = await fetch(SRC, { headers: { "user-agent": UA, accept: "text/html" } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    list = parseSeats(await r.text());
  } catch (e) {
    console.log("座位建議讀取失敗：" + e.message);
  }
  if (list.length < 5) {
    // 讀不到或格式變了：沿用上一份（時間不更新，下一輪再試）
    if (prev) fs.writeFileSync(outPath, JSON.stringify(prev));
    return console.log(`座位建議只讀到 ${list.length} 間，沿用上一份`);
  }
  const data = { at: now, src: SRC, title: "電影院座位個人喜好", author: "Wei Lee", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hant", list };
  fs.writeFileSync(outPath, JSON.stringify(data));
  console.log(`座位建議：${list.length} 間影城、${list.reduce((n, c) => n + c.halls.length, 0)} 個影廳`);
}
if (import.meta.url === `file://${process.argv[1]}`) main();
