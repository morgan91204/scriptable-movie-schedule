// 電影編號：同一部片一個編號（不上網，純規則）。執行：node test/ids.mjs
import { buildSync } from "esbuild";
import { fileURLToPath } from "node:url";
const built = buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: fileURLToPath(new URL("../src", import.meta.url)), loader: "ts" }, bundle: true, format: "esm", write: false, logLevel: "silent" });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const { communityKey, buildFilmIndex, filmIdIn } = core;
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應為 ${JSON.stringify(want)}`)); };

const ix = buildFilmIndex({
  admin: {
    [communityKey("鐵達尼號 25周年重映版")]: { id: "tt0120338", ry: 2023 },
    [communityKey("教父")]: { id: "tt0068646", ry: 1972 },
  },
  now: [{ title: "蝙蝠俠", year: 2022, id: "tt1877830" }],
  soon: [{ title: "蝙蝠俠2", year: 2027, id: "tt99999990" }],
  years: [
    { title: "乘風破浪", year: 2017, id: "tt6095090" },
    { title: "蝙蝠俠", year: 1989, id: "tt0096895" },
    { title: "壞東西", year: 2024, id: "不是編號" },
  ],
  official: [{ title: "某部獨立片", year: 2026, id: "tt11111111" }],
  catalog: [
    { title: "鐵達尼號", year: 1997, id: "tt0120338", tmdb: 597 },
    { title: "乘風破浪〔2020〕", year: 2020, id: "tt12345678", tmdb: 700001 },
    { title: "沒有IMDb的片", year: 2001, id: "", tmdb: 4242 },
  ],
});

// 管理員認定的是某一年的那一部，台灣資料裡還有同名不同年的另一部（2024 動畫《驀然回首》、2026 真人版）
const lb = buildFilmIndex({
  admin: { [communityKey("驀然回首")]: { id: "tt31711040", ry: 2024 }, [communityKey("教父")]: { id: "tt0068646", ry: 1972 } },
  now: [{ title: "驀然回首", year: 2026, id: "tt39094466" }], soon: [], official: [], catalog: [],
  years: [{ title: "驀然回首", year: 2024, id: "tt31711040" }, { title: "驀然回首", year: 2026, id: "tt39094466" }, { title: "教父", year: 1972, id: "tt0068646" }, { title: "教父", year: 2022, id: "tt0068646" }],
});
eq("同名兩部：帶 2024 → 管理員認定的那一部", filmIdIn(lb, "驀然回首", 2024), { fid: "tt31711040", src: "管理員" });
eq("同名兩部：帶 2026 → 另一部", filmIdIn(lb, "驀然回首", 2026).fid, "tt39094466");
eq("同名兩部：沒帶年份 → 最近的那一部，標成對到多個編號", [filmIdIn(lb, "驀然回首").fid, (filmIdIn(lb, "驀然回首").multi || []).slice().sort()], ["tt39094466", ["tt31711040", "tt39094466"]]);
eq("重映（同一個編號不同年）不算兩部", filmIdIn(lb, "教父"), { fid: "tt0068646", src: "管理員" });
// 同一個片名、不同上映年各記一筆認定（《哥吉拉》2026 那筆和 2020 那筆）
const gz = buildFilmIndex({
  admin: { [communityKey("哥吉拉")]: { id: "tt0047034", ry: 2026 }, [communityKey("哥吉拉") + "|2020"]: { id: "tt0047034", ry: 2020 }, [communityKey("驀然回首")]: { id: "tt31711040", ry: 2024 }, [communityKey("驀然回首") + "|2026"]: { id: "tt39094466", ry: 2026 } },
  now: [], soon: [], official: [], catalog: [],
  years: [{ title: "哥吉拉", year: 2020, id: "tt0831387" }, { title: "哥吉拉", year: 2014, id: "tt0831387" }, { title: "驀然回首", year: 2026, id: "tt00000001" }],
});
eq("各年一筆：2020 用那一年的認定", filmIdIn(gz, "哥吉拉", 2020), { fid: "tt0047034", src: "管理員" });
eq("各年一筆：2021（差一年）也算那一筆", filmIdIn(gz, "哥吉拉", 2021).fid, "tt0047034");
eq("各年一筆：2026 用片名鍵那筆", filmIdIn(gz, "哥吉拉", 2026), { fid: "tt0047034", src: "管理員" });
eq("各年一筆：沒有認定的年份（2014）照資料", filmIdIn(gz, "哥吉拉", 2014).fid, "tt0831387");
eq("各年一筆：那一年的認定蓋過資料流程", filmIdIn(gz, "驀然回首", 2026), { fid: "tt39094466", src: "管理員" });
{
  const { noteGenreOver, overKeyOf, overWriteKey, overApplies } = core;
  const k = communityKey("哥吉拉");
  noteGenreOver("哥吉拉", null, undefined, { id: "tt0047034", name: "Godzilla", year: 1954, ry: 2026 }, "2026-11-01");
  eq("寫入鍵：同一年 → 片名鍵", overWriteKey("哥吉拉", "2026-11-01"), k);
  eq("寫入鍵：差超過一年 → 另外記一筆", overWriteKey("哥吉拉", "2020-12-18"), k + "|2020");
  eq("寫入鍵：不知道上映年 → 片名鍵", overWriteKey("哥吉拉"), k);
  eq("還沒另外記之前，2020 沒有適用的認定", overKeyOf("哥吉拉", "2020-12-18"), "");
  noteGenreOver("哥吉拉", null, undefined, { id: "tt0047034", name: "Godzilla", year: 1954, ry: 2020 }, "2020-12-18");
  eq("記了之後 2020 讀那一筆", overKeyOf("哥吉拉", "2020-12-18"), k + "|2020");
  eq("2021 再套用 → 沿用 2020 那筆", overWriteKey("哥吉拉", "2021-01-05"), k + "|2020");
  eq("2026 仍讀片名鍵那筆", [overKeyOf("哥吉拉", "2026-11-01"), overApplies("哥吉拉", "2026-11-01"), overApplies("哥吉拉", "2020-12-18")], [k, true, false]);
  eq("別年（2014）兩筆都不適用", overKeyOf("哥吉拉", "2014-05-14"), "");
}
eq("〔年份〕的片名鍵和原片名不同", communityKey("乘風破浪〔2020〕") !== communityKey("乘風破浪"), true);
eq("（年份）會被去掉（所以片庫不用它）", communityKey("乘風破浪（2020）"), communityKey("乘風破浪"));
eq("管理員認定的重映版", filmIdIn(ix, "鐵達尼號 25周年重映版", "2023-02-10"), { fid: "tt0120338", src: "管理員" });
eq("片庫的原片和重映版是同一個編號", filmIdIn(ix, "鐵達尼號").fid, filmIdIn(ix, "鐵達尼號 25周年重映版", 2023).fid);
eq("同名不同年：2017", filmIdIn(ix, "乘風破浪", 2017), { fid: "tt6095090", src: "歷年" });
eq("同名不同年：片庫的 2020", filmIdIn(ix, "乘風破浪〔2020〕"), { fid: "tt12345678", src: "片庫" });
eq("同名、年份差太多不採用（寧缺勿錯）", filmIdIn(ix, "乘風破浪", 2020), { fid: "k:" + communityKey("乘風破浪") + "|2020", src: "" });
eq("年份差一年以內算同一次上映", filmIdIn(ix, "乘風破浪", "2018-01-05").fid, "tt6095090");
eq("上映中優先於歷年同名片", filmIdIn(ix, "蝙蝠俠", 2022), { fid: "tt1877830", src: "上映中" });
eq("帶年份時找到歷年那一部", filmIdIn(ix, "蝙蝠俠", 1989), { fid: "tt0096895", src: "歷年" });
eq("即將上映", filmIdIn(ix, "蝙蝠俠2"), { fid: "tt99999990", src: "即將上映" });
eq("官網戲院", filmIdIn(ix, "某部獨立片", 2026), { fid: "tt11111111", src: "官網戲院" });
eq("管理員認定的年份對不上就不套用", filmIdIn(ix, "教父", 2022).src, "");
eq("管理員認定、沒帶年份時套用", filmIdIn(ix, "教父"), { fid: "tt0068646", src: "管理員" });
eq("只有 TMDB 編號", filmIdIn(ix, "沒有IMDb的片"), { fid: "tm4242", src: "片庫" });
eq("格式不對的編號不收", filmIdIn(ix, "壞東西", 2024).src, "");
eq("沒有編號：片名鍵＋年", filmIdIn(ix, "肚皮拉警報", "2025-10-01"), { fid: "k:" + communityKey("肚皮拉警報") + "|2025", src: "" });
eq("沒有編號、沒有年", filmIdIn(ix, "肚皮拉警報"), { fid: "k:" + communityKey("肚皮拉警報"), src: "" });

const ix2 = buildFilmIndex({ admin: {}, now: [], soon: [], official: [], catalog: [], years: [{ title: "小丑", year: 2019, id: "tt7286456" }, { title: "小丑", year: 2016, id: "tt0000002" }, { title: "小丑", year: 2020, id: "tt7286456" }] });
eq("沒帶年份、同名多個編號：取最近一次並標記", filmIdIn(ix2, "小丑"), { fid: "tt7286456", src: "歷年", multi: ["tt7286456", "tt0000002"] });
eq("帶年份取最接近的", filmIdIn(ix2, "小丑", 2016).fid, "tt0000002");

// 寫入時帶的編號：有把握才給
eq("寫入：同名多個編號又不知道年份 → 不給", core.fidPick(ix2, communityKey("小丑"), 0), "");
eq("寫入：知道年份就給", core.fidPick(ix2, communityKey("小丑"), 2016), "tt0000002");
eq("寫入：沒有編號的片給暫時編號", core.fidPick(ix, communityKey("肚皮拉警報"), 2025), "k:" + communityKey("肚皮拉警報") + "|2025");
// 伺服器收編號的規則
const { okFid, betterFid } = await import("../web/social.js");
eq("伺服器：IMDb 編號", okFid("tt0120338", "鐵達尼號"), "tt0120338");
eq("伺服器：TMDB 編號", okFid("tm597", "鐵達尼號"), "tm597");
eq("伺服器：暫時編號要是自己的片名鍵", [okFid("k:鐵達尼號|1997", "鐵達尼號"), okFid("k:鐵達尼號", "鐵達尼號"), okFid("k:別的片|1997", "鐵達尼號"), okFid("k:鐵達尼號|abcd", "鐵達尼號")], ["k:鐵達尼號|1997", "k:鐵達尼號", "", ""]);
eq("伺服器：亂寫的不收", [okFid("tt12", "x"), okFid("<script>", "x"), okFid(undefined, "x"), okFid({ a: 1 }, "x")], ["", "", "", ""]);
eq("伺服器：沒帶就留原本的", betterFid("tt1", ""), "tt1");
eq("伺服器：暫時編號不蓋掉正式編號", betterFid("tt1", "k:x"), "tt1");
eq("伺服器：正式編號換掉暫時編號", betterFid("k:x", "tt1"), "tt1");
// 存放位置的例外表
const K = communityKey, dk = core.dataKeyIn;
eq("例外表是空的：就是片名鍵", dk(ix, {}, K("蝙蝠俠"), 2022), K("蝙蝠俠"));
eq("還沒有索引：就是片名鍵", dk(null, { tt1877830: "別的鍵" }, K("蝙蝠俠"), 2022), K("蝙蝠俠"));
eq("合併：這個編號的資料存在另一個片名底下", dk(ix, { tt1877830: K("蝙蝠俠舊片名") }, K("蝙蝠俠"), 2022), K("蝙蝠俠舊片名"));
eq("合併：別部片不受影響", dk(ix, { tt1877830: K("蝙蝠俠舊片名") }, K("教父"), 0), K("教父"));
eq("分開：同名、後來的那一部換鍵", dk(ix2, { tt7286456: K("小丑") + "|2019" }, K("小丑"), 2019), K("小丑") + "|2019");
eq("分開：原本那一部留在片名鍵", dk(ix2, { tt7286456: K("小丑") + "|2019" }, K("小丑"), 2016), K("小丑"));
eq("分開：不知道是哪一年 → 留在片名鍵（寧缺勿錯）", dk(ix2, { tt7286456: K("小丑") + "|2019" }, K("小丑"), 0), K("小丑"));
eq("沒有編號的片不會被換", dk(ix, { tt1877830: "x" }, K("肚皮拉警報"), 2025), K("肚皮拉警報"));
eq("轉址：合併過的片名鍵換到新的鍵（不用索引）", dk(null, {}, K("舊片名"), 0, { [K("舊片名")]: K("新片名") }), K("新片名"));
eq("轉址：別的片不受影響", dk(ix, {}, K("教父"), 0, { [K("舊片名")]: K("新片名") }), K("教父"));
eq("轉址和例外都有：編號的例外優先", dk(ix2, { tt7286456: K("小丑") + "〔2019〕" }, K("小丑"), 2019, { [K("小丑")]: K("別的") }), K("小丑") + "〔2019〕");
// 「確認電影」：哪些同名的可以分開（完整的規則在 test/audit.mjs）
const sf = core.splitFids, two = { id: "tt2", src: "歷年", multi: ["tt1", "tt2"], years: { tt1: 2020, tt2: 2026 } };
eq("可以分開：同名兩部、都知道年份、還沒分開的才算", [sf("逃", two, {}), sf("逃", two, { tt1: "逃〔2020〕" }), sf("逃〔2020〕", two, {}), sf("逃", { ...two, years: {} }, {}), sf("逃", { id: "tt2", src: "歷年" }, {}), sf("逃", undefined, {})], [["tt1", "tt2"], [], [], [], [], []]);
const mem = {}, web = { down: false, over: {} };
const c2 = await import("data:text/javascript;base64," + Buffer.from(buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: fileURLToPath(new URL("../src", import.meta.url)), loader: "ts" }, bundle: true, format: "esm", write: false, logLevel: "silent" }).outputFiles[0].text).toString("base64"));
c2.setPlatform({ fetchText: async (u) => { if (web.down || !u.includes("/v2/genre-over")) throw new Error("連不上"); return { status: 200, body: JSON.stringify(web.over) }; }, runInWebView: async () => null, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, cachedImage: () => null, cacheImage: async () => null });
mem["genre-over.json"] = JSON.stringify({ at: Date.now(), alias: {} }); // 這台存著舊的一份：還沒分開
web.over = { alias: { tt8633478: "逃〔2020〕" } };
await c2.loadOverAll();
eq("盤點拿最新的，不用這台存著的舊的", (await c2.auditMoves()).alias, { tt8633478: "逃〔2020〕" });
eq("分出去的那一邊認得出編號，不算沒有編號", (await c2.auditIdents(["逃〔2020〕"], false))["逃〔2020〕"], { id: "tt8633478", src: "管理員" });
web.down = true;
eq("讀不到就說讀不到，不用空的算；原本那一份還在", [await c2.auditMoves().then(() => "有", () => "丟錯"), (await c2.loadOverAll()).alias.tt8633478], ["丟錯", "逃〔2020〕"]);
console.log(bad ? `\n${bad} 項不符` : "\n全部通過");
process.exit(bad ? 1 : 0);
