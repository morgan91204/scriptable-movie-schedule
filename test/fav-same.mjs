// 收藏、待看：同一部片的「特別場」等片名算同一部；黑白版、影展片、不同編號的各算各的
import { buildSync } from "esbuild";
const mem = {};
const b = buildSync({ stdin: { contents: 'export * from "./src/core"; export { setPlatform } from "./src/platform";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"t"' } });
const c = await import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].text).toString("base64"));
c.setPlatform({ fetchText: async () => ({ status: 404, body: "" }), runInWebView: async () => null, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, cachedImage: () => null, cacheImage: async () => null });
let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log(v ? "✓" : "✗", n); };
const f = (title, x = {}) => ({ key: c.communityKey(title), title, at: 1, ...x });
const ids = { fid: "tt38058097" };
for (const [name, x] of [["有編號", ids], ["還沒有編號", {}]]) {
  const watch = [f("特別場-跑趴男孩", x), f("跑趴男孩 (特別場)", x), f("跑趴男孩", x), f("日光")], s = { favorites: [], watch, favMovies: watch.slice() };
  ok(name + "：四筆算兩部", c.favUniq(watch).length === 2);
  ok(name + "：每種片名都算在待看裡", ["跑趴男孩", "特別場-跑趴男孩"].every((t) => c.isWatch(s, t) && c.isFavMovie(s, t)));
  ok(name + "：按一次全部拿掉、別部片留著", c.toggleWatch(s, { title: "跑趴男孩" }) === false && s.watch.length === 1 && c.toggleFavMovie(s, { title: "跑趴男孩" }) === false && s.favMovies.length === 1);
  ok(name + "：再按一次只加一筆", c.toggleWatch(s, { title: "跑趴男孩" }) === true && s.watch.length === 2);
}
for (const [a, b] of [["特別場-跑趴男孩", "跑趴男孩"], ["特別場 跑趴男孩", "跑趴男孩"], ["跑趴男孩 (特別場)", "跑趴男孩"], ["跑趴男孩 (海報場)", "跑趴男孩"], ["跑趴男孩 聖誕搶先場", "跑趴男孩"], ["神隱少女25週年-第三週特別場", "神隱少女25週年"], ["跑趴男孩", "跑趴男孩"], ["特別場", "特別場"], ["復仇者聯盟:末日崛起 元旦場", "復仇者聯盟:末日崛起"], ["復仇者聯盟:末日崛起(跨年場)", "復仇者聯盟:末日崛起"], ["【元旦場】跑趴男孩", "跑趴男孩"], ["跨年倒數場-跑趴男孩", "跑趴男孩"], ["燕尾蝶 跨年元旦特別場", "燕尾蝶"], ["去年聖誕場", "去年聖誕場"], ["小鎮 聖誕市場", "小鎮 聖誕市場"], ["元旦場", "元旦場"]]) ok(`去掉場次種類：${a}`, c.stripEventWords(a) === b);
ok("場次種類寫得出來", c.eventWordOf("復仇者聯盟:末日崛起 元旦場") === "元旦場" && c.eventWordOf("燕尾蝶 跨年元旦特別場") === "跨年元旦特別場");
ok("黑白版各算各的", c.favUniq([f("哥吉拉-0.0", ids), f("哥吉拉-0.0 黑白版", ids)]).length === 2);
ok("編號不同的特別場不併", c.favUniq([f("特別場-燕尾蝶", { fid: "tt1" }), f("燕尾蝶", { fid: "tt2" })]).length === 2);
ok("影展片和院線各算各的", c.favUniq([f("大濛", { key: "x", fest: { id: "a", film: "1", name: "n" } }), f("大濛", ids)]).length === 2);
ok("片名不同的不併", c.favUniq([f("日光"), f("月光")]).length === 2);
console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
