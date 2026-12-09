// 片刻：宜蘭日新戲院（index2.php）、日新戲院-統一廳（index3.php）官網的場次頁（艾優數位的版型）。
// 一部片一塊（box1），彈出框裡的「上映場次時刻表」一天一列（12/16(三) 13:30 15:30…）；分級是圖片 s1_01～05。
const RATING = { "01": "普遍級", "02": "保護級", "03": "輔12級", "04": "輔15級", "05": "限制級" };
export async function ilan(ctx, url) {
  const { get, add, tidy, text, today, lang } = ctx;
  const html = await get(url);
  const schedules = {};
  const year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7));
  for (const b of html.split('class="box1 col').slice(1)) {
    const raw = text((/box1-body-content-title">[\s\S]*?<div style="display:inline;">([^<]*)/.exec(b) || [])[1]);
    // 「12/16復仇者聯盟：末日崛起(即日起可劃位)」「歡迎光臨魔法秘境(中文版)」：前面的上映日、後面的說明拿掉，語言移到版本
    let title = raw.replace(/^\d{1,2}\/\d{1,2}\s*/, "");
    const vers = [];
    for (let m; (m = /[(（]([^()（）]*)[)）]\s*$/.exec(title)); title = title.slice(0, m.index).trim()) {
      const l = /^(中|英|日|韓|台)(?:文|語)?版?$/.exec(m[1]);
      if (l) vers.unshift(lang[l[1]]);
      else if (/^(2D|3D|數位|IMAX)/i.test(m[1])) vers.unshift(m[1] === "2D" ? "數位" : m[1]);
    }
    title = tidy(title);
    if (!title) continue;
    const lab = vers.join(" ") || "一般場";
    const runtime = Number((/片長:\s*(\d+)/.exec(b) || [])[1]) || 0;
    const rating = RATING[(/s1_(0\d)\.jpg/.exec(b) || [])[1]] || "";
    for (const row of b.matchAll(/<td>(\d{1,2})\/(\d{1,2})\([^)]*\)<\/td><td>([\s\S]*?)<\/td>/g)) {
      const mo = Number(row[1]), y = mo < month - 6 ? year + 1 : year;
      const day = `${y}-${String(mo).padStart(2, "0")}-${String(Number(row[2])).padStart(2, "0")}`;
      if (day < today) continue;
      // 時間後面可能帶語言（「17:30中」）：那一場的版本照它
      for (const t of row[3].matchAll(/(\d{1,2}):(\d\d)\s*(中|英|日|韓|台)?/g)) add(schedules, day, title, runtime, rating, t[3] ? lang[t[3]] : lab, `${t[1].padStart(2, "0")}:${t[2]}`);
    }
  }
  return schedules;
}
