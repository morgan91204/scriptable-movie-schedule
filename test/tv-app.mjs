// 影集在 App 這一端：影集的鍵當片名傳時不會跟同名的電影混在一起、伺服器回的片名換成鍵再換回來、收藏和待看、類別兩邊一致、畫面上不露出鍵
import { buildSync } from "esbuild";
import { TV_GENRES as GENRES } from "../tools/tv-core.mjs";
const mem = {};
const b = buildSync({ stdin: { contents: 'export * from "./src/core"; export * as tv from "./src/tv"; export * as lbx from "./src/lbx"; export { esc, tvNames } from "./src/jsx"; export { setPlatform } from "./src/platform";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"t"' } });
const c = await import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].text).toString("base64"));
c.setPlatform({ fetchText: async () => ({ status: 404, body: "" }), runInWebView: async () => null, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, cachedImage: () => null, cacheImage: async () => null });
let bad = 0; const ok = (n, v, why = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : why); };
const K = "tv:93405";

// 鍵
ok("認得影集的鍵", c.isTv(K) && c.isTv("tv:1") && c.tvId(K) === 93405 && c.tvKey(93405) === K);
ok("不是鍵的不認", ["tv:0", "tv:012", "TV:12", "tv:12a", "tv:", "魷魚遊戲", "tv:1234567890", "", null, 12].every((x) => !c.isTv(x)));
ok("鍵當片名傳：各種片名整理都原樣回來", [c.normTitle, c.filmTitle, c.baseTitle, c.communityKey, (t) => c.dataKey(t), (t) => c.dataKey(t, "2021-09-17")].every((f) => f(K) === K), [c.normTitle(K), c.filmTitle(K), c.baseTitle(K), c.communityKey(K), c.dataKey(K)].join());
ok("同名的電影是另一個鍵", c.communityKey("魷魚遊戲") !== K && c.dataKey("魷魚遊戲") !== K);

// 片名
ok("還不知道片名：寫「影集」，不露出鍵", c.shownTitle(K) === "影集" && c.esc(K) === "影集");
c.tvNote({ id: 93405, t: "魷魚遊戲 <1>", y: 2021, c: "韓國", p: "/a.jpg" });
ok("記過片名就換成片名", c.shownTitle(K) === "魷魚遊戲 <1>" && c.shownTitle("沙丘") === "沙丘");
ok("esc：整串是鍵才換，換完照樣跳脫", c.esc(K) === "魷魚遊戲 &lt;1&gt;" && c.esc("a tv:93405") === "a tv:93405");
ok("句子裡的鍵：提示條", c.tvNames(`「${K}」已從待看移除`) === "「魷魚遊戲 <1>」已從待看移除");
ok("句子裡的鍵：畫面（《》和 aria-label，要跳脫）", c.tvNames(`<b aria-label="更多：${K}">讀取《${K}》…</b>`, true) === '<b aria-label="更多：魷魚遊戲 &lt;1&gt;">讀取《魷魚遊戲 &lt;1&gt;》…</b>');
ok("畫面：資料屬性裡的鍵不動、數字更長的不動", c.tvNames(`<i data-k="${K}"></i>`, true) === `<i data-k="${K}"></i>` && c.tvNames("tv:934051234567") === "tv:934051234567");
ok("標籤：動畫寫「TV 動畫」、其他「影集」", c.tvTag({ a: 1 }) === "TV 動畫" && c.tvTag({}) === "影集" && c.tvTag(null) === "影集");

// 伺服器回的 → 鍵；送出去的 → 片名
const inn = c.tvIn({ list: [{ k: "tv:95717", title: "想見你", s: 9 }, { k: "沙丘", title: "沙丘" }], films: [{ k: "tv:1396", t: "絕命毒師" }], note: { m: "tv:95717", title: "想見你" } });
ok("回來的：影集的片名換成鍵、記下片名，電影不動", inn.list[0].title === "tv:95717" && inn.list[1].title === "沙丘" && inn.films[0].t === "tv:1396" && inn.note.title === "tv:95717" && c.shownTitle("tv:95717") === "想見你" && c.shownTitle("tv:1396") === "絕命毒師");
ok("回來的：別的欄位不動", inn.list[0].s === 9 && inn.list[0].k === "tv:95717");

// 收藏、待看
const s = { favorites: [] }, T = c.tv;
ok("收藏：加、再按一次移除", T.toggleFavShow(s, { id: 1, t: "甲" }) === true && T.isFavShow(s, 1) && T.toggleFavShow(s, { id: 1, t: "甲" }) === false && !T.isFavShow(s, 1));
ok("待看跟收藏分開存", T.toggleWatchShow(s, { id: 2, t: "乙" }) === true && T.isWatchShow(s, 2) && !T.isFavShow(s, 2));
ok("壞掉的不收、重複的只留一筆", c.okShows([{ id: 1, t: "甲", at: 1 }, { id: 1, t: "甲", at: 2 }, { id: 0, t: "x" }, { id: 3 }, null, { id: 4, t: "丁", at: 1 }]).map((x) => x.id).join() === "1,4", JSON.stringify(c.okShows([{ id: 1, t: "甲", at: 1 }, { id: 1, t: "甲", at: 2 }, { id: 0, t: "x" }, { id: 3 }, null])));

// 類別：App 和資料流程同一份
ok("類別代號兩邊一致", JSON.stringify(Object.keys(T.TV_GENRES).sort()) === JSON.stringify(Object.keys(GENRES).sort()) && Object.keys(GENRES).every((g) => T.TV_GENRES[g] === GENRES[g]), JSON.stringify([T.TV_GENRES, GENRES]));
ok("沒有愛情、恐怖", !Object.values(T.TV_GENRES).some((x) => /愛情|恐怖/.test(x)));

// 影集頁的字
ok("集數：單季寫共幾集、多季寫幾季幾集", T.epLabel([[1, 13, 2019]]) === "共 13 集" && T.epLabel([[1, 9, 2021], [2, 7, 2024], [3, 6, 2025]]) === "3 季 22 集", T.epLabel([[1, 13, 2019]]) + "／" + T.epLabel([[1, 9, 2021], [2, 7, 2024], [3, 6, 2025]]));
ok("海報網址只收 TMDB 的路徑", T.tvPoster("/a-b_1.jpg") === "https://image.tmdb.org/t/p/w342/a-b_1.jpg" && T.tvPoster("https://x/a.jpg") === "" && T.tvPoster("") === "");
// 片名存檔：照最近用到的留，不是照編號大小
for (let i = 1; i <= 650; i++) c.tvNote({ id: 200000 + i, t: "片" + i });
c.tvNote({ id: 7, t: "編號小、剛用到的" });
await new Promise((r) => setTimeout(r, 900));
{ const l = JSON.parse(mem["tv-names.json"]).map((x) => x.id); ok("片名留最近用到的 600 部", l.length === 600 && l[599] === 7 && !l.includes(200001), l.slice(-2).join()); }

// 完整備份：影集寫片名、標影集、看完第幾季
{ const pick = { s: true, seen: true, loc: true, w: true, x: true, gifts: true, tops: true, grids: true, watch: true, badges: true, lists: true };
  const csv = c.lbx.backupCsv([{ k: K, title: "魷魚遊戲", s: 9, x: "", seen: "2026-12-30", tv: 1, views: [{ seen: "2026-12-30", place: "Netflix", w: [], sn: 2 }] }], {}, [], () => ({ imdb: "", year: "2021" }), pick, () => "", {}, {}, [{ title: "黑鏡", imdb: "", year: "2011", d: "2027-01-01", tv: 1 }], [], [{ list: "甲", x: "", n: 1, title: "黑鏡", imdb: "", year: "", tv: 1 }]);
  ok("完整備份：影集的紀錄、季、待看、片單", /看過,魷魚遊戲,2021,,9,,,,影集/.test(csv) && /看完第 2 季/.test(csv) && /待看,黑鏡,2011,,,2027-01-01,,,影集/.test(csv) && /甲｜第 1 部｜影集/.test(csv) && !/tv:/.test(csv), csv); }
// 影集頁手上那一份：剛存的不重讀、往下拉之後重讀
T.tvShowKeep({ id: 5, t: "戊" });
ok("影集頁的資料：新的不重讀", T.tvShowAgain(5) === null && T.tvShowNow(5).t === "戊");
T.tvShowsOld();
{ const j = T.tvShowAgain(5); ok("往下拉之後背景重讀、讀不到留著原本的", !!j && T.tvShowAgain(5) === null); await j; ok("重讀失敗還是看得到", T.tvShowNow(5).t === "戊"); }
console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
