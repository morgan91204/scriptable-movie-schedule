// 南投戲院（開眼 at-t04901）：「依日期瀏覽」頁（/showings?date=日期&range=all），頁面上列出有場次的日期；
// 一部片一張卡（kiosk-movie-card），底下每個廳一組時間；片長在同一頁的電影簡介視窗裡
const LANG = { 中文: "華語", 國語: "華語", 華語: "華語", 英文: "英語", 英語: "英語", 日文: "日語", 日語: "日語", 韓文: "韓語", 韓語: "韓語", 台語: "台語", 粵語: "粵語" };
export default async function (ctx) {
  const { get, add, tidy, text, today } = ctx;
  const base = "https://nantoutheater.com/showings";
  const schedules = {};
  const first = await get(base);
  const dates = [...new Set([...first.matchAll(/showings\?date=(\d{4}-\d\d-\d\d)/g)].map((m) => m[1]))].filter((d) => d >= today).sort().slice(0, 14);
  for (const d of dates) {
    const html = await get(`${base}?date=${d}&range=all`);
    const runtimes = {};
    for (const m of html.matchAll(/id="movieIntroModal-(\d+)"[\s\S]*?片長：<\/span>\s*(\d+)\s*分鐘/g)) runtimes[m[1]] = Number(m[2]);
    for (const card of html.split(/<div class="kiosk-card kiosk-movie-card/).slice(1)) {
      let title = tidy(text((/<div class="movie-title[^"]*">([\s\S]*?)<\/div>/.exec(card) || [])[1]));
      // 預售「｜預購票｜非指定場次」那張卡不是真的場次（時間寫 07:00）
      if (/預購|非指定場次/.test(title)) continue;
      let lang = "";
      const lv = /(?:[｜|]|[(（《]|\s)\s*(中文|國語|華語|英文|英語|日文|日語|韓文|韓語|台語|粵語)版?\s*[)）》]?\s*$/.exec(title);
      if (lv) { lang = LANG[lv[1]] || ""; title = tidy(title.slice(0, lv.index)); }
      title = tidy(title.replace(/^《(.*)》$/, "$1"));
      if (!title) continue;
      const id = (/movieIntroModal-(\d+)/.exec(card) || [])[1];
      const runtime = (id && runtimes[id]) || 0;
      const times = [...card.matchAll(/class="btn btn-time"[^>]*>\s*(\d{1,2}:\d\d)\s*</g)].map((m) => m[1].padStart(5, "0"));
      for (const t of times) add(schedules, d, title, runtime, "", lang || "一般場", t);
    }
  }
  return schedules;
}
