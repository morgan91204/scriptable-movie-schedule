// 哈拉影城（at-t02a06）：Vista 網頁售票系統的影城頁 https://halarcity.com.tw/browsing/Cinemas/Details/0000000001
// 一頁就有所有已開賣的日期（「顯示未來日期」只是收起來）。星橋（sbc.mjs）是同一套系統，共用 vistaWeb。
// 片名前面的「(中)」「(英)」「(親子中)」是版本；每一場的廳圖示（跨腳廳、V-hall）放在版本最前面（廳留著，使用者要的）。
// 開眼的戲院：凌晨場放在前一個營業日（Vista 的 datetime 是實際日期，往前一天）
const RATING = { 普遍級: "普遍級", 保護級: "保護級", 輔12: "輔12級", 輔15: "輔15級", 限制級: "限制級", G: "普遍級", P: "保護級", PG12: "輔12級", PG15: "輔15級", R: "限制級" };
const LANG = { 中: "華語", 中文: "華語", 國語: "華語", 華語: "華語", 英: "英語", 英文: "英語", 英語: "英語", 日: "日語", 日語: "日語", 韓: "韓語", 韓語: "韓語", 台: "台語", 台語: "台語", 粵語: "粵語", 法語: "法語", 印地語: "印地語", 西班牙語: "西班牙語" };
const prevDay = (d) => new Date(Date.parse(d + "T00:00:00Z") - 864e5).toISOString().slice(0, 10);

/** 片名拆成 [片名, 版本]：
 *  哈拉「(親子中)戴帽子的貓」→ 親子 華語；星橋「中文-歡迎光臨魔法秘境」→ 華語、「2D-復仇者聯盟：末日崛起 英語」→ 數位 英語、
 *  「INFINITY VISION-3D復仇者聯盟：末日崛起」→ INFINITY VISION 3D、「日光 國語、台語」→ 數位 華語 台語 */
export function splitTitle(raw) {
  let t = String(raw || "").trim();
  const ver = [];
  let m;
  if ((m = /^\((親子)?(中|英|日|韓|台)\)\s*/.exec(t))) { if (m[1]) ver.push("親子"); ver.push(LANG[m[2]]); t = t.slice(m[0].length); }
  if ((m = /^INFINITY VISION-(2D|3D)\s*/i.exec(t))) { ver.push("INFINITY VISION"); if (m[1] === "3D") ver.push("3D"); t = t.slice(m[0].length); }
  if ((m = /^(2D|3D)-\s*/.exec(t))) { ver.push(m[1] === "2D" ? "數位" : "3D"); t = t.slice(m[0].length); }
  if ((m = /^(中文|英文|英語|國語|日語|韓語)-\s*/.exec(t))) { ver.push(LANG[m[1]]); t = t.slice(m[0].length); }
  // 片名後面的原文語言（星橋：「深淵之上 英語」「日光 國語、台語」）
  if ((m = /\s+((?:國語|華語|英語|日語|韓語|台語|粵語|法語|印地語|西班牙語|德語|泰語)(?:、(?:國語|華語|英語|日語|韓語|台語|粵語|法語|印地語|西班牙語|德語|泰語))*)$/.exec(t))) {
    for (const l of m[1].split("、")) if (ver.indexOf(LANG[l] || l) < 0) ver.push(LANG[l] || l);
    t = t.slice(0, m.index);
  }
  return [t.trim(), ver.join(" ")];
}

export async function vistaWeb(ctx, url, opt) {
  const { get, add, tidy, text, today } = ctx;
  const html = await get(url, opt);
  const schedules = {};
  for (const item of html.split('<div class="film-item').slice(1)) {
    const raw = text((/<h3 class="film-title">([\s\S]*?)<\/h3>/.exec(item) || [])[1]);
    const [t, ver] = splitTitle(raw);
    const title = tidy(t);
    if (!title) continue;
    let rk = (/RatingIconGraphic\/([^?"]*)/.exec(item) || [])[1] || "";
    try { rk = decodeURIComponent(rk); } catch (_) {}
    const rating = RATING[rk] || "";
    // 一場一個 <a class="session-time">：裡面的圖示 alt 是廳（「跨腳廳」「V-hall」；「親子」這種不是廳的不算）
    for (const a of item.split(/<a\b[^>]*class="session-time/).slice(1)) {
      const tm = /<time datetime="(\d{4}-\d\d-\d\d)T(\d\d:\d\d)/.exec(a.split("</a>")[0]);
      if (!tm) continue;
      const hall = [...a.split("</a>")[0].matchAll(/alt="([^"]*)"/g)].map((m) => m[1].trim()).find((x) => /(廳|hall)$/i.test(x)) || "";
      const day = tm[2] < "05:00" ? prevDay(tm[1]) : tm[1];
      if (day >= today) add(schedules, day, title, 0, rating, ctx.withHall ? ctx.withHall(hall, ver || "一般場") : ver || "一般場", tm[2]);
    }
  }
  return schedules;
}

export default async function (ctx) {
  return vistaWeb(ctx, "https://halarcity.com.tw/browsing/Cinemas/Details/0000000001");
}
