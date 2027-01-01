// 即將上映的資料分兩份檔（2027-01-01）：upcoming.json 是 App 讀的，upcoming-src.json 是資料流程自己用的（查過的 TMDB 資料、開眼的日期和文案、另外補的片）。
// upcoming.json 的 tmdb 只留 tt（App 認片）、y（通知資料分同名的兩部）、跟片單上寫的不一樣的 en（認定用的原文片名）。
import { atCodeOf } from "./film-id.mjs";
const obj = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {});

/** 完整的一份 → { app, src }。兩份的 at 相同，接的時候才知道是不是同一輪的 */
export function splitUp(o) {
  const { dates, atIntro, extra, tmdb, ...app } = o, en = {}, ids = {};
  for (const f of o.films || []) { const c = atCodeOf(f.url); if (c) en[c] = f.en || ""; }
  for (const [c, t] of Object.entries(obj(tmdb))) if (t && t.tt) ids[c] = { tt: t.tt, ...(t.y ? { y: t.y } : {}), ...(c in en && t.en && t.en !== en[c] ? { en: t.en } : {}) };
  return { app: { ...app, tmdb: ids }, src: { at: o.at, tmdb: obj(tmdb), dates: obj(dates), atIntro: obj(atIntro), extra: obj(extra) } };
}
/** 上一輪的兩份接回完整的一份。src 是 null = 還沒有那個檔（第一次）：upcoming.json 是舊格式，要的都在裡面，直接接手。
 *  upcoming.json 已經是新格式、src 卻不見了：拿掉 tmdb（只剩編號的不能當成查過了），這一輪重查 */
export function joinUp(app, src) {
  if (!app) return null;
  if (src && src.tmdb) return { ...app, tmdb: src.tmdb, dates: obj(src.dates), atIntro: obj(src.atIntro), extra: obj(src.extra) };
  return app.dates ? app : { ...app, tmdb: {} };
}
