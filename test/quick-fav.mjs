// 快速紀錄選「只有自己看得到」收藏的片：另一台合併、同步、重新收藏之後，記號該在的都在（不上網）
import { buildSync } from "esbuild"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const js = buildSync({ stdin: { contents: `export { favJoin, syncJoin, syncRead, toggleFavMovie, isFavMovie, DEFAULT_SETTINGS } from "./core"; export { setPlatform } from "./platform";`, resolveDir: path.join(root, "src"), loader: "ts" }, bundle: true, format: "esm", write: false, define: { APP_VERSION: '"t"', IS_WEB: "true" } }).outputFiles[0].text;
let m; try { m = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64")); } catch (e) { console.log("✗ 載入", e); process.exit(1); }
m.setPlatform({ cacheGet: () => "", cacheSet() {}, saveSettingsJSON() {} });
let bad = 0; const eq = (n, g, w) => { const ok = JSON.stringify(g) === JSON.stringify(w); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + n + (ok ? "" : ` 得到 ${JSON.stringify(g)}`)); };
const pv = (l) => l.map((f) => [f.title, f.pv || 0]), A = { title: "甲片", fid: "tt1000001", y: 2000, release: "2000-01-01" };
const s = { favorites: [] }; m.toggleFavMovie(s, A, true); eq("收藏時記下", pv(s.favMovies), [["甲片", 1]]);
const old = { ...s.favMovies[0] }; delete old.pv;
eq("另一台的同一筆沒有記號：合併後留著，順序不拘", [pv(m.favJoin([old], s.favMovies)), pv(m.favJoin(s.favMovies, [old]))], [[["甲片", 1]], [["甲片", 1]]]);
eq("另一次公開收藏的（時間不同）：照前面那一筆", pv(m.favJoin([{ ...old, at: old.at + 5 }], s.favMovies)), [["甲片", 0]]);
const base = m.syncRead({ favorites: [] }), mine = m.syncRead(s), theirs = m.syncRead({ favorites: [], favMovies: [{ key: "乙片", title: "乙片", at: 9 }] });
eq("兩台各加一部：都在，記號沒掉", pv(m.syncJoin(base, mine, theirs, 1).favMovies).sort(), [["乙片", 0], ["甲片", 1]].sort());
m.toggleFavMovie(s, A); m.toggleFavMovie(s, A); eq("取消再從電影頁收藏：恢復一般規則", pv(s.favMovies), [["甲片", 0]]);
process.exit(bad ? 1 : 0);
