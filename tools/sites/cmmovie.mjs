// 台南全美戲院（開眼 t06623）：https://www.cm-movie.com.tw/category/time/
// WordPress，每部片一篇（分類「時刻表」），內文一行一天「11/27  13:00」，後面寫「語言: 國語、英語」「級別: 普遍級」。
// 用 WordPress 公開的文章介面（wp-json）一次讀最新 20 篇
const API = "https://www.cm-movie.com.tw/wp-json/wp/v2/posts?categories=2&per_page=20&_fields=title,content,date";
const LANG = { 國語: "華語", 華語: "華語", 中文: "華語", 英語: "英語", 日語: "日語", 韓語: "韓語", 台語: "台語", 粵語: "粵語", 法語: "法語" };
export default async function (ctx) {
  const { get, add, tidy, text, today, ratingOf } = ctx;
  let posts = [];
  try { posts = JSON.parse(await get(API)); } catch (_) { return {}; }
  const schedules = {};
  for (const p of Array.isArray(posts) ? posts : []) {
    const title = tidy(text(p.title?.rendered || ""));
    if (!title) continue;
    const body = String(p.content?.rendered || "").replace(/<br\s*\/?>|<\/p>|<\/div>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ");
    const py = Number(String(p.date || today).slice(0, 4)), pm = Number(String(p.date || today).slice(5, 7));
    const langs = ((/語言\s*[:：]\s*([^\n]*)/.exec(body) || [])[1] || "").split(/[、,，/\s]+/).map((x) => LANG[x.trim()] || "").filter(Boolean);
    // 只有一種語言才寫進版本（「國語、英語」是片裡混著講，不是兩個版本）
    const lab = langs.length === 1 ? `數位 ${langs[0]}` : "一般場";
    const rating = ratingOf((/級別\s*[:：]\s*([^\n]*)/.exec(body) || [])[1]);
    for (const line of body.split("\n")) {
      const m = /^\s*(\d{1,2})\/(\d{1,2})\s+((?:\d{1,2}:\d\d[\s、,]*)+)$/.exec(line.trim());
      if (!m) continue;
      const mo = Number(m[1]), y = mo < pm - 6 ? py + 1 : py;
      const d = `${y}-${String(mo).padStart(2, "0")}-${String(Number(m[2])).padStart(2, "0")}`;
      if (d < today) continue;
      for (const t of m[3].matchAll(/(\d{1,2}):(\d\d)/g)) add(schedules, d, title, 0, rating, lab, `${t[1].padStart(2, "0")}:${t[2]}`);
    }
  }
  return schedules;
}
