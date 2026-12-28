// 同一部片的不同寫法要找得到全部的場次、「2/7 有場次」每一頁同一句、續集的預告不可以放到前一集、日文片名不當中文。不上網。node test/listing.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { twTitle } from "../tools/find-film.mjs";
const out = path.join(os.tmpdir(), `listing-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "false" } });
const c = await import(out); fs.unlinkSync(out);
const today = c.todayTPE(), day = (n) => new Date(Date.parse(today) + n * 864e5).toISOString().slice(0, 10), now = Date.now();
const film = (title, runtime = 100) => ({ title, runtime, rating: "", versions: [{ label: "一般場", times: ["18:00"] }] });
const files = {
  "tw-movies.json": { updated: now, heads: {}, list: [{ slug: "復仇者聯盟:末日崛起", title: "復仇者聯盟:末日崛起", en: "", rating: "", runtime: 150, cinemaCount: 9, comingSoon: false }, ...Array.from({ length: 30 }, (_, i) => ({ slug: `片${i}`, title: `片${i}`, en: "", rating: "", runtime: 100, cinemaCount: 3, comingSoon: false }))] },
  "showtimes.json": { updated: now, cinemas: {
    "at-t04428": { at: now, schedules: { [day(1)]: [film("紅色情深")], [day(3)]: [film("紅色情深 經典數位修復")], [day(20)]: [film("夜王")] } },
    "vscinemas-a": { at: now, schedules: { [day(5)]: [film("D1-MUSIC STAGE 2027 現場直播")], [day(6)]: [film("D2-MUSIC STAGE 2027 現場直播")], [day(9)]: [film("演唱會 in CINEMAS 現場直播")] } },
    "showtimes-b": { at: now, schedules: { [day(9)]: [film("演唱會 in CINEMAS")] } } } },
  "at.json": { updated: now, theaters: [], days: {} }, "meta.json": { updated: now, movies: {} },
};
const mem = {};
c.setPlatform({ cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cachedImage: () => null, cacheImage: async () => null,
  fetchText: async (u) => { const f = (u.match(/\/data\/([\w.-]+\.json)/) || [])[1]; return files[f] ? { status: 200, body: JSON.stringify(files[f]) } : { status: 404, body: "" }; } });
let bad = 0;
const eq = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應為 ${JSON.stringify(want)}`}`); };
const list = await c.loadMovies(), of = (re) => list.filter((m) => re.test(m.title));
const dates = async (m) => (await c.movieDay(m.slug)).dates;
eq("兩種寫法只列一筆", of(/紅色情深/).length, 1);
eq("電影頁兩種寫法的日期都有", await dates(of(/紅色情深/)[0]), [day(1), day(3)]);
eq("演唱會不同天各一筆、各自的日期", [of(/MUSIC STAGE/).length, await Promise.all(of(/MUSIC STAGE/).sort((a, b) => (a.title < b.title ? -1 : 1)).map(dates))], [2, [[day(5)], [day(6)]]]);
eq("清單的影城包含兩種寫法的", of(/演唱會/).map((m) => m.onlyAt.length), [2]);
eq("「彩蛋版」找到的是同一部", ["復仇者聯盟:末日崛起 彩蛋版", "復仇者聯盟:末日崛起(INFINITY VISION彩蛋版)"].map((t) => c.findListedMovie(list, t, 151)?.title), ["復仇者聯盟:末日崛起", "復仇者聯盟:末日崛起"]);
eq("片長差很多的、別的片不併", [c.findListedMovie(list, "復仇者聯盟:末日崛起 彩蛋版", 90), c.findListedMovie(list, "復仇者聯盟 彩蛋版", 0)], [undefined, undefined]);
const king = of(/夜王/)[0], md = `${Number(day(20).slice(5, 7))}/${Number(day(20).slice(8))} 有場次`, box = { name: "夜王", release: "2026-03-13", total: 1, theaters: 1, country: "" };
eq("只排幾天的片：歷年電影跟清單寫同一句", [c.nextShow(king), c.boxStatus(box, king), c.statusText(c.boxStatus(box, king), king)], [md, "next", md]);
eq("平常上映中的不變", c.statusText(c.boxStatus({ ...box, name: "片1" }, of(/^片1$/)[0])), "上映中");
const T = (n, t) => c.trailerOther(n, t);
eq("續集的預告不算這一部", [T("【快樂腳2  HAPPY FEET TWO】台灣版預告", "快樂腳"), T("【蜘蛛人2】預告", "蜘蛛人"), T("《玩具總動員5》正式預告", "玩具總動員"), T("沙丘：瀚戰 第二部 預告", "沙丘：瀚戰"), T("Joker II 預告", "Joker")], [true, true, true, true, true]);
eq("日期、秒數、格式、自己就是第幾集的照舊", [T("快樂腳 2月14日 上映", "快樂腳"), T("快樂腳 5/1 上映", "快樂腳"), T("快樂腳 30秒預告", "快樂腳"), T("快樂腳 3D 預告", "快樂腳"), T("快樂腳 4K 重映預告", "快樂腳"), T("快樂腳 2027 正式預告", "快樂腳"), T("【快樂腳2】預告", "快樂腳2"), T("快樂腳 12.25 上映", "快樂腳")], Array(8).fill(false));
eq("日文片名不當成中文片名", [twTitle({ title: "死霊の罠", original_title: "死霊の罠", original_language: "ja" }), twTitle({ title: "東京物語", original_title: "東京物語", original_language: "ja" }), twTitle({ title: "神隱少女", original_title: "千と千尋の神隠し", original_language: "ja" }), twTitle({ title: "海上花", original_title: "海上花", original_language: "zh" })], ["", "", "神隱少女", "海上花"]);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
