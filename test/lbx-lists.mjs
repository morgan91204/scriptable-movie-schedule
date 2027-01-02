// 讀 Letterboxd 匯出檔裡的片單（檔案是自己造的，格式照 2027/01 實際看過的）。執行：node test/lbx-lists.mjs
import { build } from "esbuild";
import zlib from "node:zlib";
const js = (await build({ entryPoints: [new URL("../src/lbx.ts", import.meta.url).pathname], bundle: true, format: "esm", write: false })).outputFiles[0].text;
const { readLetterboxd, readLbxList, lbxListText } = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));
let bad = 0;
const eq = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + n + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
/** 一份片單檔 */
export const listCsv = (name, desc, films, date = "2027-01-01") => ["Letterboxd list export v7", "Date,Name,Tags,URL,Description", `${date},${name},,https://boxd.it/x,${desc}`, "", "Position,Name,Year,URL,Description", ...films.map((f, i) => `${i + 1},${f},https://boxd.it/${i},`)].join("\r\n") + "\r\n";
/** 最小的 zip（deflate），檔案照傳進來的路徑放 */
export const zip = (files) => {
  const parts = [], dir = []; let at = 0;
  for (const [path, text] of Object.entries(files)) {
    const n = Buffer.from(path), raw = Buffer.from(text), d = zlib.deflateRawSync(raw), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(h, n, d); dir.push(c, n); at += 30 + n.length + d.length;
  }
  const cd = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(files).length, 8); e.writeUInt16LE(Object.keys(files).length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, cd, e]);
};
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const buf = (b) => { const u = new Uint8Array(Buffer.from(b)); return u.buffer; };
  const one = listCsv('"雨天, 慢慢看"', '"第一行\r\n\r\nPosition,第二行"', ["Parasite,2019", '"Crouching Tiger, Hidden Dragon",2000', "No Year,"], "2026-12-01");
  const l = readLbxList(one);
  eq("名稱、日期照檔案裡的", [l.t, l.at], ["雨天, 慢慢看", "2026-12-01"]);
  eq("順序、逗號、沒有年份", l.films, [{ name: "Parasite", year: "2019" }, { name: "Crouching Tiger, Hidden Dragon", year: "2000" }, { name: "No Year", year: "" }]);
  eq("介紹的換行併成空白", l.x, "第一行 Position,第二行");
  eq("別的 csv 不是片單", readLbxList("Date,Name,Year,Letterboxd URI\r\n2026-01-01,A,2000,u\r\n"), null);
  eq("空的片單", readLbxList(listCsv("空", "", [])).films, []);
  const r = await readLetterboxd([{ name: "letterboxd.zip", data: buf(zip({
    "watched.csv": "Date,Name,Year,Letterboxd URI\r\n2026-01-01,Parasite,2019,u\r\n",
    "lists/null-1.csv": one, "lists/b.csv": listCsv("新的", "", ["Yi Yi,2000"], "2026-12-20"), "lists/empty.csv": listCsv("空的", "", []),
    "likes/lists.csv": "Date,Name\r\n2026-01-01,別人的\r\n", "deleted/lists/c.csv": listCsv("刪掉的", "", ["A,2000"]), "__MACOSX/lists/._b.csv": "x",
  })) }]);
  eq("壓縮檔：只讀自己的片單，新的在前，空的、刪掉的、按過愛心的不算", r.lists.map((x) => x.t), ["新的", "雨天, 慢慢看"]);
  eq("看過的照舊讀得到", r.items.map((x) => x.name), ["Parasite"]);
  eq("只選一份片單的檔也可以", (await readLetterboxd([{ name: "null-1.csv", data: buf(one) }])).lists.length, 1);
  eq("不是 Letterboxd 的檔照舊說找不到", await readLetterboxd([{ name: "a.csv", data: buf("a,b\n1,2\n") }]).catch((e) => /找不到/.test(e.message)), true);
  const T = (t, x) => lbxListText({ t, x, at: "", films: [] }, 30, 200);
  eq("太長截掉", [Array.from(T("字".repeat(40), "").t).length, Array.from(T("a", "字".repeat(300)).x).length], [30, 200]);
  eq("介紹有連結就留空", [T("a", "看 https://boxd.it/x").noX, T("a", "看 boxd.it/x").x, T("a", "寫信 a@b.co").x], [true, "", ""]);
  eq("一般介紹不受影響", T("a", "The best of 2026... 喜歡").x, "The best of 2026... 喜歡");
  eq("沒有名稱", T("", "").t, "Letterboxd 片單");
  console.log(bad ? `${bad} 項沒過` : "都通過"); process.exit(bad ? 1 : 0);
}
