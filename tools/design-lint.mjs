// 設計變數檢查：DESIGN.md 寫的數值跟 src/ui.ts 一樣，而且樣式裡沒有多出寫死的數字
// node tools/design-lint.mjs          有不合的就結束碼 1
// node tools/design-lint.mjs --save   把目前剩下的舊寫法記下來（只在清掉一些之後用，數字只能變少）
import fs from "fs";
const at = (p) => new URL("../" + p, import.meta.url), src = fs.readFileSync(at("src/ui.ts"), "utf8"), doc = fs.readFileSync(at("DESIGN.md"), "utf8"), KEEP = at("tools/design-lint.json");
const a = src.indexOf("export const CSS = `"), css = src.slice(a, src.indexOf("`;", a)).replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")), off = src.slice(0, a).split("\n").length;
const errs = [];

// 1. 變數：DESIGN.md 表格裡「| `--名稱` | `數值` |」要跟 :root（淺色）一樣；用到的變數都要有定義
const darkAt = css.indexOf("@media(prefers-color-scheme:dark){:root"), vars = (s) => Object.fromEntries([...s.matchAll(/(?<![\w-])(--[\w-]+):([^;}]+)/g)].map((m) => [m[1], m[2].trim()]));
const light = vars(css.slice(0, darkAt)), dark = vars(css.slice(darkAt, css.indexOf("}}", darkAt)));
let n = 0;
for (const m of doc.matchAll(/^\| `(--[\w-]+)` \| `([^`]+)`(?: \| `([^`]+)`)?/gm)) {
  n++; if (light[m[1]] !== m[2]) errs.push(`DESIGN.md 的 ${m[1]} 寫 ${m[2]}，src/ui.ts 是 ${light[m[1]] || "沒有這個變數"}`);
  if (m[3] && (dark[m[1]] || light[m[1]]) !== m[3]) errs.push(`DESIGN.md 的 ${m[1]} 深色寫 ${m[3]}，src/ui.ts 是 ${dark[m[1]] || light[m[1]]}`);
}
if (n < 30) errs.push(`DESIGN.md 只讀到 ${n} 個變數，表格格式可能改壞了`);
const writtenIn = new Set([...doc.matchAll(/`(--[\w-]+)`/g)].map((m) => m[1]));
for (const k of Object.keys(light)) if (/^--(gut|inset|gap|page|r|sh|h|t)(-|$)/.test(k) && !writtenIn.has(k)) errs.push(`${k} 沒有寫進 DESIGN.md`);

// 2. 寫死的數字：照種類算個數，不能比 design-lint.json 記的多
const R = [4, 6, 8, 10, 12, 14, 16, 18, 20, 999], GAP = [4, 8, 12, 16], HB = [32, 36, 40, 44], BP = ["(max-width:359px)", "(min-width:760px)"];
const RULES = {
  "圓角有變數卻寫數字": [/border-radius:(\d+)px(?=[;}])/g, (m) => R.includes(+m[1])],
  "圓角不在表裡": [/border-radius:([\d.]+)px(?=[;}])/g, (m) => !R.includes(+m[1]) && +m[1] > 3],
  "間距有變數卻寫數字": [/(?<![-\w])gap:(\d+)px(?=[;}])/g, (m) => GAP.includes(+m[1])],
  "間距是奇數": [/(?<![-\w])gap:([\d.]+)px(?=[;}])/g, (m) => +m[1] % 2 !== 0],
  "高度有變數卻寫數字": [/calc\((\d+)px\*var\(--fb\)\)/g, (m) => HB.includes(+m[1])],
  "字級寫死": [/font-size:([\d.]+)px/g, () => true],
  "字重不在表裡": [/font-weight:(\w+)/g, (m) => !["400", "600", "700", "800", "900"].includes(m[1])],
  "外陰影寫死": [/box-shadow:(0 -?[1-9]\d*px [^;}]+)/g, () => true],
  "斷點不在表裡": [/@media ?(\((?:min|max)-width:\d+px\))/g, (m) => !BP.includes(m[1])],
};
const now = {}, where = {};
for (const [k, [re, bad]] of Object.entries(RULES)) { const hit = [...css.matchAll(re)].filter((m) => bad(m) && !(m.index > 0 && css.slice(m.index - 14, m.index).includes("--"))); now[k] = hit.length; where[k] = hit.map((m) => `src/ui.ts:${off + css.slice(0, m.index).split("\n").length - 1} ${m[0]}`); }
const old = fs.existsSync(KEEP) ? JSON.parse(fs.readFileSync(KEEP, "utf8")) : null;
if (process.argv.includes("--save")) {
  const up = old && Object.keys(now).filter((k) => now[k] > (old[k] ?? 0));
  if (up && up.length) { console.error("變多了，不能存：" + up.join("、")); process.exit(1); }
  fs.writeFileSync(KEEP, JSON.stringify(now, null, 1) + "\n"); console.log("已記下目前剩下的舊寫法");
} else for (const [k, c] of Object.entries(now)) if (c > ((old || {})[k] ?? 0)) errs.push(`${k}：${c} 處（上次 ${(old || {})[k] ?? 0}）。新加的那一處在這些裡面：\n    ${where[k].join("\n    ")}`);
if (process.argv.includes("--list")) for (const [k, l] of Object.entries(where)) if (l.length) console.log(`${k}（${l.length}）\n  ${l.join("\n  ")}`);
if (errs.length) { console.error(errs.map((e) => "✗ " + e).join("\n")); process.exit(1); }
console.log(`✓ DESIGN.md 的 ${n} 個變數跟 src/ui.ts 一致；剩下的舊寫法 ${Object.values(now).reduce((x, y) => x + y, 0)} 處，沒有變多`);
