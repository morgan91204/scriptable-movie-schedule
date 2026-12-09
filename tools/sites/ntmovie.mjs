// 台南南台電影城（開眼 t06602）：https://www.nt-movie.com.tw/showtime.php
// 「選擇日期」清單（showtime.php?day=N）一天一頁；片名後面的《英文版》《中文版》移到版本。分級是圖示（classIcon_N）
const BASE = "https://www.nt-movie.com.tw/showtime.php";
const ICON = { 1: "保護級", 2: "普遍級", 4: "限制級", 6: "輔12級", 7: "輔15級" };
export default async function (ctx) {
  const { get, add, tidy, text, today, lang } = ctx;
  const home = await get(BASE);
  const days = [...home.matchAll(/<option value='(\d+)'[^>]*>(\d{4}-\d\d-\d\d)/g)].map((m) => ({ v: m[1], d: m[2] })).filter((x) => x.d >= today);
  const schedules = {};
  for (const { v, d } of days.slice(0, 20)) {
    const html = /<option value='\d+'[^>]*selected>(\d{4}-\d\d-\d\d)/.exec(home)?.[1] === d ? home : await get(`${BASE}?day=${v}`);
    if (!html) continue;
    for (const blk of html.split('<div class="movieTitle">').slice(1)) {
      let title = tidy(text(blk.split("<br>")[0]));
      let lab = "";
      const ver = /《\s*(中|英|日|韓|台)文?版\s*》\s*$/.exec(title);
      if (ver) { title = title.slice(0, ver.index).trim(); lab = `數位 ${lang[ver[1]]}`; }
      if (!title) continue;
      const rt = /片長：\s*(?:(\d+)\s*時)?\s*(\d+)\s*分/.exec(blk);
      const runtime = rt ? Number(rt[1] || 0) * 60 + Number(rt[2]) : 0;
      const rating = ICON[(/classIcon_(\d+)/.exec(blk) || [])[1]] || "";
      const ul = (/<ul class="times[^"]*">([\s\S]*?)<\/ul>/.exec(blk) || [])[1] || "";
      for (const t of ul.matchAll(/<li>\s*(\d{1,2}:\d\d)\s*<\/li>/g)) add(schedules, d, title, runtime, rating, lab || "一般場", t[1].padStart(5, "0"));
    }
  }
  return schedules;
}
