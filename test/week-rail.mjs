// 首頁「本週新片」那一排：這星期的片都上映了，隔天起只放下星期的；標題照實際放的寫。用法：node test/week-rail.mjs
import { buildSync } from "esbuild";
const built = buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"test"' } });
const { weekRail, weekRailTitle } = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? "✓" : "✗", n, ok ? "" : JSON.stringify(a)); };
const m = (title, cinemaCount, more = {}) => ({ slug: title, title, en: "", rating: "", runtime: 0, cinemaCount, comingSoon: false, ...more });
const u = (title, release, more = {}) => ({ title, release, rating: "", runtime: 0, en: "", poster: "", url: "", ...more });
const names = (l) => l.map((w) => w.title), rec = (t, r) => ({ title: t, release: r });
// 2026-12-28 是星期一
const movies = [m("甲", 5), m("乙", 50), m("老片", 60), m("搶先", 3, { release: "2027-01-08", pre: true })], recent = [rec("甲", "2026-12-31"), rec("乙", "2026-12-31")];
const up = [u("下週六", "2027-01-09"), u("下週五", "2027-01-08"), u("哪一天未定", "2027-01-08", { approx: true }), u("TMDB 補的", "2027-01-08", { src: "tmdb", tm: 9 }), u("下下週", "2027-01-15"), u("搶先", "2027-01-08")];
const all = weekRail(movies, up, "2027-01-01", recent);
eq("都上映了：只放下星期的，日期近的在前；不收 TMDB 補的、下下週的；搶先場只列一筆", names(all), ["搶先", "下週五", "哪一天未定", "下週六"]);
eq("標題：下週新片", weekRailTitle(all, "2027-01-01"), "下週新片");
const wait = weekRail(movies, [...up, u("週日的", "2027-01-03")], "2027-01-01", recent);
eq("這星期還有沒上映的：放這星期的", [names(wait), weekRailTitle(wait, "2027-01-01")], [["週日的", "乙", "甲"], "本週新片"]);
const day = weekRail(movies, up, "2026-12-31", recent);
eq("上映當天：還放這星期的", [names(day), weekRailTitle(day, "2026-12-31")], [["乙", "甲"], "本週新片"]);
const none = weekRail([m("老片", 60)], up, "2027-01-01");
eq("這星期沒有新片：只放下星期的", [names(none), weekRailTitle(none, "2027-01-01")], [["下週五", "哪一天未定", "搶先", "下週六"], "下週新片"]);
const only = weekRail(movies.slice(0, 3), [], "2027-01-01", recent);
eq("下星期沒有片：照舊", [names(only), weekRailTitle(only, "2027-01-01")], [["乙", "甲"], "本週新片"]);
const mon = weekRail(movies, up, "2027-01-04", recent);
eq("到了星期一：變成本週的", [names(mon).includes("甲"), weekRailTitle(mon, "2027-01-04")], [false, "本週新片"]);
console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
