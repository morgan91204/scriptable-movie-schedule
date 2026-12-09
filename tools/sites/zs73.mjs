// 中山73 影視藝文空間（開眼 t04427，臺中市影視發展基金會）：官網沒有場次頁，每月在最新消息貼一張「節目資訊」圖。
// 圖上的場次由 tools/zs73.mjs 讀成 JSON（ZS73_JSON 指的檔案；沒有就用 zs73-seed.json 人工抄的那份），這裡照日期放進去。
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const SEED = fileURLToPath(new URL("./zs73-seed.json", import.meta.url));
const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };

export default async function (ctx) {
  const { add, today } = ctx;
  const data = (process.env.ZS73_JSON && read(process.env.ZS73_JSON)) || read(SEED);
  const schedules = {};
  for (const [ym, m] of Object.entries((data && data.months) || {})) {
    const films = m.films || {};
    for (const [md, time, title, note] of m.shows || []) {
      const d = `${ym.slice(0, 4)}-${md}`;
      if (d < today) continue;
      const [runtime, rating] = films[title] || [0, ""];
      add(schedules, d, title, runtime || 0, rating || "", /DVD/.test(note || "") ? "DVD" : "一般場", time);
    }
  }
  return schedules;
}
