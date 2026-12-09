// 桃園光影文化館（開眼 at-t03311）：放映場次表是月曆，每一場一個連結（/Movie_detail/…&bd=日期），時間、片長、分級、片名都在連結裡。
// 讀這個月和下個月（頁面上的「下個月」連結）
const ent = (s) => String(s || "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const RATING = { 普: "普遍級", 護: "保護級", 輔12: "輔12級", 輔15: "輔15級", 限: "限制級" };
export default async function (ctx) {
  const { get, add, tidy, text, today } = ctx;
  const base = "https://tyac2.afmc.gov.tw";
  const schedules = {};
  const first = await get(`${base}/Event_table`);
  const pages = [first];
  const next = (/href="(\/Event_table\?end=[^"]+)"/.exec(first) || [])[1];
  if (next) pages.push(await get(base + next.replace(/&amp;/g, "&")));
  for (const html of pages) {
    for (const a of html.matchAll(/<a href="\/Movie_detail\/[^"]*?bd=(\d{4})%2F(\d\d)%2F(\d\d)[^"]*"[^>]*>([\s\S]*?)<\/a>/g)) {
      const day = `${a[1]}-${a[2]}-${a[3]}`;
      if (day < today) continue;
      const time = (/<b>\s*(\d{1,2}:\d\d)\s*<\/b>/.exec(a[4]) || [])[1];
      if (!time) continue;
      const runtime = Number((/<o>\s*(\d+)\s*min/.exec(a[4]) || [])[1]) || 0;
      const rating = RATING[text(ent((/<span class="[A-Z]+">([^<]*)<\/span>/.exec(a[4]) || [])[1]))] || "";
      const os = [...a[4].matchAll(/<o>([\s\S]*?)<\/o>/g)];
      const title = tidy(text(ent(os.length ? os[os.length - 1][1] : "")));
      if (!title) continue;
      add(schedules, day, title, runtime, rating, "一般場", time.padStart(5, "0"));
    }
  }
  return schedules;
}
