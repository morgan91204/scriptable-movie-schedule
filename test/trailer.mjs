// 預告不可以放到別部片的：片名只是拿來介紹導演、影集和電玩、短片名剛好是別的詞的一部分。標題都是真的。node test/trailer.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const out = path.join(os.tmpdir(), `trailer-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "false" } });
const c = await import(out); fs.unlinkSync(out);
let bad = 0;
const eq = (n, a, b) => { const ok = a === b; if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}`); };
for (const [t, v] of [
  ["阿拉斯加之死", "【戰地情】官方正式預告 3.17(五)上映 │ 金獎帝后團隊《阿拉斯加之死》導演最新作品！"],
  ["單身動物園", "12.22《聖鹿之死》台灣官方預告｜單身動物園導演新作、坎城影展最佳劇本獎"],
  ["八歲", "「敗犬女王」第6集預告～「一個大你八歲，一個小你四歲......」"],
  ["大快人心", "【預告】EP16-19 大快人心，萬海案終於宣判！ | 以法之名 In The Name Of Justice"],
  ["搬家 4K修復版", "《胡鬧搬家 2  Moving Out 2》中文版官方預告片 | GSE"],
  ["叛亂", "03/20 分歧者2 ：叛亂者 首波預告"],
  ["叛亂", "《榮耀戰魂》「叛亂」第四年度第四季上市預告片 - For Honor"],
  ["城堡", "The Mighty Quest for Epic Loot《城堡搶翻天》首部預告片 [中文字幕]"],
  ["大快人心", "【Good Casting】預告：女力爆發！大快人心的動作喜劇"],
  ["完美結局", "meetu友緣人《盛男大作戰》完美結局篇（預告）"],
  ["長安的荔枝", "【長安的荔枝】預告：雷佳音變「荔枝使」？玩命快遞送達荔枝或領死！｜ LINE TV 共享追劇生活"],
]) { eq(`別部片：${t}`, c.trailerOther(v, t), true); eq(`　不採用`, c.ytScore(v, t), 0); }
for (const [t, v] of [
  ["戰地情", "【戰地情】官方正式預告 3.17(五)上映 │ 金獎帝后團隊《阿拉斯加之死》導演最新作品！"],
  ["漢內克的導演秘密", "《漢內克的導演秘密》 中文正式電影預告"],
  ["愛的魔樣", "0814【愛的魔樣】台灣官方正式預告︱繼【後室】【愛你致死不渝】後，2026年最高評價恐怖片之一！"],
  ["狂風呼嘯之地", "12/24上映 《#狂風呼嘯之地》中文預告｜西班牙致命山難震撼登銀幕《桃子樹的最後豐收》《承諾大海的老師》製作團隊"],
  ["超人再起", "《超人再起》首發預告：讓經歷挫折的你，找回再站起來的勇氣！《台灣超人》續集感動獻映！"],
  ["接觸未來", "【歐美電影】接觸未來「Contact」《電影預告》480P"],
  ["八歲", "八歲K9～電影預告"],
  ["春祭", "府中15 紀錄片放映院 2027 年 1 2 月【亞洲短打】《春祭》預告"],
  ["一一", "【正式預告】楊德昌巔峰之作《一一》25周年4K修復版 Yi Yi: A One and a Two Trailer"],
  ["詛母", "詛母 正式預告   2027/1/15全台戲院懼獻￨【薩滿】導演賣座冠軍新作"],
]) eq(`就是這部：${t}`, c.trailerOther(v, t), false);
// 今天沒有場次、只在特定戲院排幾天：各處同一句
const m = { title: "x", noShowToday: true, only: "僅中壢光影電影館", next: "2027-01-22" };
eq("寫 1/22 有場次", c.nextShow(m), "1/22 有場次"); eq("今天有場次的不寫", c.nextShow({ ...m, noShowToday: false }), ""); eq("一般上映中的不寫", c.nextShow({ ...m, only: "" }), "");
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
