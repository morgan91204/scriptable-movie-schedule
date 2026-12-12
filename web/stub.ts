// 片刻・觀影紀念票：在這台裝置上用 canvas 畫，不經過伺服器。款式對照在 src/stub.ts、紀錄在 docs/stub-styles.md。
// 每一款的座標單位是「設計稿的 px」，畫的時候整體放大 S 倍。
import { STUB_NOTE, STUB_NOTE_2, type StubSpec } from "../src/stub";

type C = CanvasRenderingContext2D;
const FONT = '"Noto Sans TC",-apple-system,"PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
const INK = "#1c1c1e";
const S = 3, PAD = 20;
type TO = { w?: number; col?: string; al?: "left" | "center" | "right"; ls?: number; max?: number; serif?: boolean; it?: boolean };

const setFont = (c: C, size: number, o: TO) => { c.font = `${o.it ? "italic " : ""}${o.w || 400} ${size}px ${o.serif ? 'Georgia,"Times New Roman",serif' : FONT}`; };
function widthOf(c: C, s: string, size: number, o: TO = {}): number {
  setFont(c, size, o);
  return c.measureText(s).width + (o.ls || 0) * Array.from(s).length;
}
/** 畫一行字（y 是基線）。max：超過就縮小字，縮到六成還放不下就截掉加「…」。回傳畫出來的寬度 */
function tx(c: C, s: string, x: number, y: number, size: number, o: TO = {}): number {
  s = String(s || "");
  if (!s) return 0;
  let w = widthOf(c, s, size, o);
  if (o.max && w > o.max) {
    const k = Math.max(0.6, o.max / w);
    size = size * k; w = widthOf(c, s, size, o);
    if (w > o.max) { let a = Array.from(s); while (a.length > 1 && widthOf(c, a.join("") + "…", size, o) > o.max) a.pop(); s = a.join("") + "…"; w = widthOf(c, s, size, o); }
  }
  setFont(c, size, o);
  c.fillStyle = o.col || INK; c.textBaseline = "alphabetic"; c.textAlign = "left";
  let x0 = o.al === "center" ? x - (w - (o.ls || 0)) / 2 : o.al === "right" ? x - w + (o.ls || 0) : x;
  if (!o.ls) { c.fillText(s, x0, y); return w; }
  for (const ch of Array.from(s)) { c.fillText(ch, x0, y); x0 += c.measureText(ch).width + o.ls; }
  return w;
}
/** 一行裡接著畫好幾段不同大小的字，回傳結束的 x */
function run(c: C, x: number, y: number, parts: [string, number, TO?][]): number {
  for (const [s, size, o] of parts) x += tx(c, s, x, y, size, o || {});
  return x;
}
const runW = (c: C, parts: [string, number, TO?][]) => parts.reduce((n, [s, size, o]) => n + widthOf(c, s, size, o || {}), 0);
function line(c: C, x1: number, y1: number, x2: number, y2: number, col: string, w = 1.5, dash: number[] = []) {
  c.save(); c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore();
}
function box(c: C, x: number, y: number, w: number, h: number, fill?: string, stroke?: string, lw = 1.5, dash: number[] = []) {
  if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  if (stroke) { c.save(); c.strokeStyle = stroke; c.lineWidth = lw; c.setLineDash(dash); c.strokeRect(x, y, w, h); c.restore(); }
}
function rrect(c: C, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
/** 直排字（一個字一格，由上往下） */
function vtx(c: C, s: string, x: number, y: number, size: number, o: TO = {}, gap = 3) {
  for (const ch of Array.from(s)) { tx(c, ch, x, y + size, size, { ...o, al: "center" }); y += size + gap; }
}
/** 兩色混合：p 是 a 的比例 */
function mix(a: string, b: string, p: number): string {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const x = h(a), y = h(b);
  return "#" + x.map((v, i) => Math.round(v * p + y[i] * (1 - p)).toString(16).padStart(2, "0")).join("");
}
const DASH = [5, 4];
/** 自動換行：最多 n 行，放不下就先縮字（到八成），再放不下最後一行加「…」。回傳 [各行, 字級] */
function wrap(c: C, s: string, size: number, o: TO, maxW: number, n = 2): [string[], number] {
  const split = (sz: number) => {
    const out: string[] = []; let cur = "";
    // 英文、數字一個字一組，不從中間斷開；中文一個字一組
    for (const ch of s.match(/[A-Za-z0-9'’.:,!?&\-]+\s*|\s+|./gu) || []) { if (cur && widthOf(c, cur + ch, sz, o) > maxW) { out.push(cur.trimEnd()); cur = ch.trimStart(); } else cur += ch; }
    if (cur) out.push(cur);
    return out;
  };
  let sz = size, ls = split(sz);
  if (ls.length > n) { sz = size * 0.8; ls = split(sz); }
  if (ls.length > n) { ls = ls.slice(0, n); let a = Array.from(ls[n - 1]); while (a.length > 1 && widthOf(c, a.join("") + "…", sz, o) > maxW) a.pop(); ls[n - 1] = a.join("") + "…"; }
  return [ls, sz];
}
/** 畫換行的字（y 是第一行基線），回傳最後一行的基線 */
function para(c: C, s: string, x: number, y: number, size: number, o: TO, maxW: number, n = 2, lh = 1.3): number {
  const [ls, sz] = wrap(c, s, size, o, maxW, n);
  ls.forEach((l, i) => tx(c, l, x, y + i * sz * lh, sz, o));
  return y + (ls.length - 1) * sz * lh;
}
/** 熱感紙：很淡的橫紋 */
function thermal(c: C, w: number, h: number) {
  c.fillStyle = "rgba(0,0,0,.022)";
  for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
}
/** 紙卡：很淡的纖維點 */
function fiber(c: C, w: number, h: number, a = 0.05) {
  let r = 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (w * h) / 40; i++) { c.fillStyle = `rgba(0,0,0,${(rnd() * a).toFixed(3)})`; c.fillRect(rnd() * w, rnd() * h, 1 + rnd(), 0.6); }
}
/** 撕線：兩端留給缺口 */
const perf = (c: C, w: number, y: number, col = "rgba(0,0,0,.35)") => line(c, 14, y, w - 14, y, col, 1.5, [6, 5]);
/** 小標籤＋大字（標籤在上） */
function cell(c: C, x: number, y: number, lab: string, val: [string, number, TO?][], labCol = "#777"): void {
  tx(c, lab, x, y, 11, { col: labCol, ls: 1 });
  run(c, x, y + 8 + Math.max(...val.map((v) => v[1])) * 0.92, val);
}
/** 模擬字樣：兩行置中（上面一條虛線）。回傳用掉的高度 */
function note2(c: C, cx: number, y: number, w: number, o: { col?: string; rule?: string; size?: number } = {}): number {
  const size = o.size || 11.5;
  if (o.rule !== "") line(c, cx - w / 2, y, cx + w / 2, y, o.rule || "#0006", 1.5, DASH);
  tx(c, STUB_NOTE_2[0], cx, y + 9 + size, size, { w: 700, al: "center", col: o.col });
  tx(c, STUB_NOTE_2[1], cx, y + 9 + size * 2.5, size, { w: 700, al: "center", col: o.col, max: w });
  return 9 + size * 2.5 + 6;
}
function note1(c: C, cx: number, y: number, w: number, o: { col?: string; rule?: string; size?: number } = {}): number {
  const size = o.size || 11;
  if (o.rule !== "") line(c, cx - w / 2, y, cx + w / 2, y, o.rule || "#0006", 1.5, DASH);
  tx(c, STUB_NOTE, cx, y + 8 + size, size, { w: 700, al: "center", col: o.col, max: w });
  return 8 + size + 6;
}
const seatText = (sp: StubSpec, gap = "") => (sp.no ? (sp.row ? `${sp.row}${gap}排${gap}` : "") + `${sp.no}${gap}號` : "");
const hallNo = (sp: StubSpec) => sp.hall.replace(/廳$/, "");
const dash = (s: string) => s || "–";
const RATE: Record<string, string> = { 普: "普遍級", 護: "保護級", 輔12: "輔12級", 輔15: "輔15級", 限: "限制級" };
const rateLong = (sp: StubSpec) => RATE[sp.rating] || sp.rating;
const verRate = (sp: StubSpec) => [sp.ver, sp.rating].filter(Boolean).join("・");
const titleRate = (sp: StubSpec) => sp.title + (sp.rating ? `（${sp.rating}）` : "");
/** 「欄位：內容」一列；回傳下一列的 y */
function row(c: C, x: number, y: number, lab: string, val: [string, number, TO?][], o: { lh?: number; labSize?: number; labO?: TO; max?: number } = {}): number {
  const ls = o.labSize || 14, lh = o.lh || 31;
  const lw = tx(c, lab, x, y, ls, o.labO || {});
  const gap = 8;
  if (o.max && val.length === 1) tx(c, val[0][0], x + lw + gap, y, val[0][1], { ...(val[0][2] || {}), max: o.max - lw - gap });
  else run(c, x + lw + gap, y, val);
  return y + lh;
}

// ── 各款：畫在 (0,0) 起、回傳 [寬, 高] ──
type Cut = { y?: number; x?: number };
type Draw = (c: C, sp: StubSpec) => [number, number, Cut?];

/** 通用款：熱感紙、片刻藍色帶、片名最大、下面一段副券 */
const plain: Draw = (c, sp) => {
  const W = 340, X = 24, IW = W - X * 2, A = "#1f4fd8";
  box(c, 0, 0, W, 700, "#fbfaf6"); thermal(c, W, 700);
  box(c, 0, 0, W, 44, A);
  tx(c, "片刻", X, 29, 18, { w: 700, ls: 4, col: "#fff" });
  tx(c, "觀影紀念票", W - X, 28, 12, { ls: 3, col: "#fff", al: "right" });
  let y = para(c, sp.title, X, 92, 28, { w: 700 }, IW, 2, 1.25);
  if (sp.en) { y += 22; tx(c, sp.en, X, y, 12, { col: "#666", ls: 0.5, max: IW }); }
  y += 26; line(c, X, y, W - X, y, "rgba(0,0,0,.15)", 1);
  y += 24;
  const half = X + IW / 2 + 6;
  cell(c, X, y, "日期", [[sp.date.slice(5), 22, { w: 700 }], [`（${sp.wd}）`, 13, { w: 700 }]]);
  cell(c, half, y, "時間", [[sp.time, 30, { w: 700, col: A }]]);
  y += 52;
  if (sp.hall || sp.no) {
    if (sp.hall) cell(c, X, y, "影廳", [[sp.hall, 20, { w: 700, max: IW / 2 - 10 }]]);
    if (sp.no) cell(c, sp.hall ? half : X, y, "座位", [[seatText(sp, " "), 20, { w: 700 }]]);
    y += 48;
  }
  cell(c, X, y, "觀影地點", [[sp.place, 16, { max: IW }]]);
  y += 46;
  if (verRate(sp)) { tx(c, verRate(sp), X, y, 13, { col: "#555" }); y += 10; }
  y += 14;
  const cut = y; perf(c, W, y);
  y += 30;
  tx(c, `${sp.date}　${sp.time}`, X, y, 13, { w: 700, col: "#333" });
  tx(c, [sp.hall, seatText(sp)].filter(Boolean).join(" "), W - X, y, 13, { w: 700, col: "#333", al: "right" });
  y += 12;
  y += note2(c, W / 2, y, IW, { rule: "", size: 11 }) + 4;
  return [W, y, { y: cut }];
};

/** 誠品：上緣米白、淺藍票面、廳／排／號三個虛線格 */
const eslite: Draw = (c, sp) => {
  const W = 400, X = 26, IW = W - X * 2, BG = "#6fb3dc", K = "#f6f4ee", D = "#1c1c1e99";
  box(c, 0, 0, W, 700, BG); box(c, 0, 0, W, 86, K);
  tx(c, "片刻", W / 2, 50, 22, { w: 700, al: "center", ls: 5 });
  tx(c, "觀影紀念票", W / 2, 71, 13, { al: "center", ls: 2, col: "#555" });
  const by = 108, bh = 112, bw = IW / 3;
  [["廳", dash(hallNo(sp))], ["排", dash(sp.row)], ["號", dash(sp.no)]].forEach(([lab, v], i) => {
    const x = X + bw * i;
    box(c, x, by, bw, bh, undefined, D, 1.5, DASH);
    line(c, x + 34, by, x + 34, by + 26, D, 1.5, DASH); line(c, x, by + 26, x + 34, by + 26, D, 1.5, DASH);
    tx(c, lab, x + 17, by + 19, 15, { w: 700, al: "center", col: K });
    tx(c, v, x + bw / 2, by + 92, 58, { al: "center", serif: true, max: bw - 16 });
  });
  let y = by + bh + 48;
  tx(c, sp.title, X, y, 24, { w: 700, max: IW });
  if (sp.en) { y += 19; tx(c, sp.en, X, y, 12, { ls: 1, max: IW }); }
  y += 20;
  c.fillStyle = K; rrect(c, X, y, 50, 44, 8); c.fill();
  tx(c, "放映", X + 25, y + 18, 13, { w: 700, al: "center" }); tx(c, "時間", X + 25, y + 35, 13, { w: 700, al: "center" });
  tx(c, `${sp.date}　${sp.time}`, X + 64, y + 30, 22, { max: IW - 64 });
  y += 72;
  run(c, X, y, [["觀影地點：", 15, { w: 700, col: K }], [sp.place, 15]]);
  if (verRate(sp)) { y += 26; run(c, X, y, [["版本・分級：", 15, { w: 700, col: K }], [verRate(sp), 15]]); }
  y += 18;
  y += note2(c, W / 2, y, IW, { rule: D, size: 12 }) + 8;
  return [W, y];
};

/** 國賓（各分店一色）、微風：標頭漸層、廳／排／號格子、放映時間標籤、分級小框 */
const amb: Draw = (c, sp) => {
  const W = 440, X = 14, IW = W - X * 2, col = sp.color || "#71BBE5";
  const bg = mix(col, "#ffffff", 0.45), d = mix(col, "#000000", 0.55), cell = "rgba(255,255,255,.8)";
  box(c, 0, 0, W, 400, bg);
  const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, mix(col, "#000000", 0.8)); g.addColorStop(1, col);
  box(c, 0, 0, W, 40, g as any);
  tx(c, "片刻", 16, 26, 17, { w: 700, ls: 4, col: "#fff" });
  tx(c, "觀影紀念票", W - 16, 25, 12, { ls: 2, col: "#fff", al: "right" });
  let y = 52;
  const ws = [IW / 3.15, IW / 3.15, IW * 1.15 / 3.15];
  box(c, X, y, IW, 50, cell, d);
  const cells: [string, number, TO?][][] = [
    [[dash(hallNo(sp)), 27, { w: 700 }], [" 廳", 13, { col: d }]],
    [[dash(sp.row), 27, { w: 700 }], [" 排", 13, { col: d }]],
    [[dash(sp.no), 27, { w: 700 }], [" 號", 13, { col: d }]],
  ];
  let cx = X;
  cells.forEach((p, i) => { if (i) line(c, cx, y, cx, y + 50, d); run(c, cx + (ws[i] - runW(c, p)) / 2, y + 35, p); cx += ws[i]; });
  y += 50;
  box(c, X, y, IW, 44, cell, d); box(c, X, y, 40, 44, d);
  tx(c, "放映", X + 20, y + 19, 12, { w: 700, al: "center", col: "#fff" }); tx(c, "時間", X + 20, y + 34, 12, { w: 700, al: "center", col: "#fff" });
  run(c, X + 50, y + 30, [[sp.date, 22, { w: 700 }], [`（${sp.wd}）`, 13, { w: 700 }], [sp.time, 22, { w: 700 }]]);
  y += 44;
  const th = sp.en ? 56 : 42;
  box(c, X, y, IW, th, cell, d);
  const tmax = IW - 20 - (sp.rating ? 50 : 0);
  tx(c, [sp.ver, sp.title].filter(Boolean).join(" "), X + 10, y + 26, 18, { w: 700, max: tmax });
  if (sp.en) tx(c, sp.en.toUpperCase(), X + 10, y + 45, 12, { max: tmax });
  if (sp.rating) { const rw = widthOf(c, sp.rating, 13, { w: 700 }) + 14; box(c, X + IW - 10 - rw, y + (th - 22) / 2, rw, 22, "#fff", d); tx(c, sp.rating, X + IW - 10 - rw / 2, y + th / 2 + 5, 13, { w: 700, al: "center" }); }
  y += th;
  box(c, X, y, IW, 30, cell, d);
  const lw = tx(c, "觀影地點", X + 10, y + 20, 13, { w: 700, col: d });
  tx(c, sp.place, X + 10 + lw + 12, y + 20, 13, { max: IW - lw - 34 });
  y += 30 + 9;
  y += note1(c, W / 2, y, IW, { rule: d }) + 4;
  return [W, y];
};

/** 真善美：橫式卡片、上緣淡藍色帶、一行一行的欄位 */
const wide: Draw = (c, sp) => {
  const W = 440, X = 20, IW = W - X * 2;
  box(c, 0, 0, W, 400, "#ffffff");
  const g = c.createLinearGradient(0, 0, 0, 72); g.addColorStop(0, "#bfe3f6"); g.addColorStop(1, "#e8f5fc");
  box(c, 0, 0, W, 72, g as any);
  c.fillStyle = "#3f7f5f"; c.beginPath(); c.arc(X + 22, 36, 22, 0, Math.PI * 2); c.fill();
  tx(c, "片刻", X + 22, 41, 15, { w: 700, al: "center", col: "#fff" });
  tx(c, "觀影紀念票", X + 58, 34, 20, { w: 700, ls: 4 });
  tx(c, "PIANKE MEMORIAL TICKET", X + 58, 54, 12, { ls: 2, col: "#555" });
  const L = { labSize: 19, lh: 33, max: IW };
  let y = 104;
  y = row(c, X, y, "片名：", [[titleRate(sp), 19]], L);
  if (sp.en) { tx(c, sp.en, X + widthOf(c, "片名：", 19) + 8, y - 6, 15, { max: IW - 70 }); y += 24; }
  y = row(c, X, y, "時間：", [[`${sp.date.replace(/\//g, "-")}（${sp.wd}）${sp.time}`, 19]], L);
  if (sp.hall || sp.no) y = row(c, X, y, "座位：", [[[sp.hall, seatText(sp)].filter(Boolean).join(" "), 19]], L);
  y = row(c, X, y, "地點：", [[sp.place, 19]], L);
  y += note1(c, W / 2, y - 14, IW) - 6;
  return [W, y];
};

/** 百老匯、光點華山、秀泰、喜樂時代、高雄環球：直式紙卡、上半色塊放大影廳和時間、片名第二大、下面一段副券 */
const CARD_COL: Record<string, string> = { cut: "#d4472a", wm: "#2d3a4f", joy: "#aa3333" };
const card: Draw = (c, sp) => {
  const W = 340, X = 24, IW = W - X * 2, A = sp.color && sp.color !== "#9CCBE6" ? sp.color : CARD_COL[sp.opt || ""] || sp.color || "#3b5b8c";
  const dark = sp.color === "#9CCBE6" ? "#1d4a66" : "#fff";
  box(c, 0, 0, W, 700, "#fbfbf8"); fiber(c, W, 700);
  const BH = 168;
  box(c, 0, 0, W, BH, sp.color === "#9CCBE6" ? sp.color : A);
  tx(c, "片刻・觀影紀念票", X, 34, 13, { w: 700, ls: 3, col: dark });
  if (sp.hall) {
    const w2 = widthOf(c, "廳", 22, { w: 700 });
    tx(c, hallNo(sp), W - X - w2 - 4, BH - 26, 96, { w: 700, col: dark, al: "right", max: IW * 0.62 });
    tx(c, "廳", W - X, BH - 30, 22, { w: 700, col: dark, al: "right" });
    tx(c, `${sp.date.slice(5)}（${sp.wd}）`, X, BH - 66, 18, { w: 700, col: dark });
    tx(c, sp.time, X, BH - 26, 38, { w: 700, col: dark });
  } else {
    // 沒有影廳：時間放大到右邊
    tx(c, sp.time, W - X, BH - 26, 72, { w: 700, col: dark, al: "right" });
    tx(c, sp.date.slice(5), X, BH - 50, 22, { w: 700, col: dark });
    tx(c, `星期${sp.wd}`, X, BH - 26, 15, { w: 700, col: dark });
  }
  let y = para(c, sp.title, X, BH + 44, 26, { w: 700 }, IW, 2, 1.25);
  if (sp.en) { y += 21; tx(c, sp.en.toUpperCase(), X, y, 11.5, { col: "#666", ls: 1, max: IW }); }
  y += 32;
  if (sp.no) { cell(c, X, y, "座位", [[seatText(sp, " "), 22, { w: 700 }]]); }
  if (verRate(sp)) cell(c, sp.no ? X + IW / 2 + 6 : X, y, "版本・分級", [[verRate(sp), 16, { w: 700 }]]);
  if (sp.no || verRate(sp)) y += 52;
  cell(c, X, y, "觀影地點", [[sp.place, 16, { max: IW }]]);
  y += 40;
  const cut = y; perf(c, W, y);
  y += 28;
  tx(c, `${sp.date} ${sp.time}`, X, y, 13, { w: 700, col: "#333" });
  tx(c, [sp.hall, seatText(sp)].filter(Boolean).join(" "), W - X, y, 13, { w: 700, col: "#333", al: "right" });
  y += 12;
  const h = y + note2(c, W / 2, y, IW, { rule: "", size: 11 }) + 4;
  if (sp.opt === "wm") { c.save(); c.beginPath(); c.rect(0, BH, W, cut - BH); c.clip(); tx(c, "刻", W - 170, cut - 10, 200, { w: 700, col: "rgba(0,0,0,.04)" }); c.restore(); }
  return [W, h, { y: cut }];
};

/** 台中日日新：黃底、紅橘細框和四角裝飾 */
const rixin: Draw = (c, sp) => {
  const W = 350, X = 28, IW = W - X * 2, R = "#e0522d", BG = "#ede46a";
  const y0 = 54;
  let y = y0 + 34;
  const rows = 3 + (sp.hall ? 1 : 0) + (sp.no ? 1 : 0);
  const H = y + rows * 32 + 62;
  box(c, 0, 0, W, H, BG); box(c, 12, 12, W - 24, H - 24, undefined, R, 2);
  // 四角：蓋掉框線的一角，畫兩道弧線
  [[12, 12, 0], [W - 12, 12, 1], [W - 12, H - 12, 2], [12, H - 12, 3]].forEach(([x, yy, q]) => {
    c.fillStyle = BG; c.fillRect(q === 1 || q === 2 ? x - 21 : x - 3, q >= 2 ? yy - 21 : yy - 3, 24, 24);
    c.save(); c.strokeStyle = R; c.lineWidth = 2;
    for (const r of [22, 16]) { c.beginPath(); c.arc(x, yy, r, q * Math.PI / 2, (q + 1) * Math.PI / 2); c.stroke(); }
    c.restore();
  });
  tx(c, "片刻紀念票", W / 2, y0, 24, { w: 700, al: "center", ls: 4, col: "#23408f" });
  tx(c, sp.title, X, y, 19, { max: IW }); y += 34;
  const md = sp.date.slice(5);
  run(c, X, y, [["日期 ", 14], [md, 20, { w: 700 }]]);
  const tw = runW(c, [["時間 ", 14], [sp.time, 20, { w: 700 }]]);
  run(c, W - X - tw, y, [["時間 ", 14], [sp.time, 20, { w: 700 }]]); y += 32;
  if (sp.hall) { run(c, X, y, [["廳別 ", 14], [sp.hall, 17]]); y += 32; }
  if (sp.no) { run(c, X, y, [["座位 ", 14], ...(sp.row ? [[sp.row, 24, { w: 700 }], ["排", 16]] as [string, number, TO?][] : []), [sp.no, 24, { w: 700 }], ["號", 16]]); y += 32; }
  run(c, X, y, [["地點 ", 14], [sp.place, 16]]); y += 14;
  note2(c, W / 2, y, IW, { rule: R });
  return [W, H];
};

/** 台中親親：白底、藍紫色欄位名、底部深藍紫色帶 */
const qin: Draw = (c, sp) => {
  const W = 350, X = 22, IW = W - X * 2, B = "#2b2f8f";
  box(c, 0, 0, W, 600, "#ffffff");
  tx(c, "片刻紀念票", W / 2, 46, 24, { w: 700, al: "center", ls: 4 });
  const L = { labO: { w: 700, col: B, ls: 5 } as TO, lh: 31, max: IW };
  let y = 86;
  if (sp.hall) y = row(c, X, y, "廳別:", [[sp.hall, 17]], L);
  y = row(c, X, y, "片名:", [[sp.title, 17]], L);
  y = row(c, X, y, "日期:", [[sp.date, 17]], L);
  y = row(c, X, y, "場次:", [[`${sp.time} 場`, 17]], L);
  if (sp.no) y = row(c, X, y, "座位:", [[seatText(sp, "　"), 17]], L);
  y = row(c, X, y, "地點:", [[sp.place, 17]], L);
  y -= 12;
  box(c, 0, y, W, 50, "#2f2f7a");
  tx(c, STUB_NOTE_2[0], W / 2, y + 21, 11, { w: 700, al: "center", col: "#fff" }); tx(c, STUB_NOTE_2[1], W / 2, y + 38, 11, { w: 700, al: "center", col: "#fff" });
  return [W, y + 50];
};

/** 花蓮鐵道：米橘色格紋、藍色日期和時間、片名特大字 */
const hualien: Draw = (c, sp) => {
  const W = 330, IW = W - 40, B = "#2a4fb0";
  const chars = Array.from(sp.title), per = chars.length <= 4 ? 2 : chars.length <= 9 ? 3 : chars.length <= 16 ? 4 : 5;
  const lines: string[] = [];
  for (let i = 0; i < chars.length && lines.length < 4; i += per) lines.push(chars.slice(i, i + per).join(""));
  if (chars.length > per * 4) lines[3] = lines[3].slice(0, -1) + "…";
  const fs = per <= 3 ? 36 : per === 4 ? 32 : 28, lh = fs * 1.38;
  const H = 122 + lines.length * lh + 56 + (sp.no ? 28 : 0) + 62;
  box(c, 0, 0, W, H, "#ead3ad");
  for (let x = 0; x < W; x += 22) box(c, x, 0, 2, H, "rgba(255,255,255,.33)");
  for (let y = 0; y < H; y += 22) box(c, 0, y, W, 2, "rgba(255,255,255,.33)");
  tx(c, sp.date.replace(/\//g, "-"), W / 2, 40, 17, { w: 700, al: "center", ls: 1, col: B });
  tx(c, "片刻・觀影紀念票", W / 2, 66, 15, { w: 700, al: "center", ls: 3 });
  tx(c, sp.place, W / 2, 92, 15, { al: "center", max: IW });
  let y = 108;
  for (const l of lines) { y += lh; tx(c, l, W / 2, y, fs, { w: 700, al: "center", ls: per <= 3 ? 14 : 8 }); }
  y += 44; tx(c, sp.time, W / 2, y, 26, { w: 700, al: "center", ls: 6, col: B });
  if (sp.no) { y += 30; tx(c, [sp.hall, seatText(sp)].filter(Boolean).join("　"), W / 2, y, 16, { al: "center" }); }
  y += 18; note2(c, W / 2, y, IW);
  return [W, H];
};

/** 威秀：熱感紙、深藍色帶、廳／排／號三格特大字、片名第二大、下面一段副券 */
const vieshow: Draw = (c, sp) => {
  const W = 340, X = 22, IW = W - X * 2, A = "#1d2c5e";
  box(c, 0, 0, W, 700, "#fbfaf6"); thermal(c, W, 700);
  box(c, 0, 0, W, 40, A);
  tx(c, "片刻・觀影紀念票", X, 26, 13, { w: 700, ls: 3, col: "#fff" });
  tx(c, `${sp.date}（${sp.wd}）`, W - X, 26, 13, { w: 700, col: "#fff", al: "right" });
  let y = para(c, sp.title, X, 82, 24, { w: 700 }, IW, 2, 1.25);
  const tags = [sp.ver, sp.rating && rateLong(sp)].filter(Boolean) as string[];
  if (tags.length) {
    y += 16; let x = X;
    for (const t of tags) { const tw = widthOf(c, t, 12, { w: 700 }) + 14; box(c, x, y, tw, 22, undefined, A, 1.3); tx(c, t, x + tw / 2, y + 15.5, 12, { w: 700, al: "center", col: A }); x += tw + 8; }
    y += 22;
  }
  y += 18;
  const parts = [[hallNo(sp), "廳"], [sp.row, "排"], [sp.no, "號"]] as [string, string][];
  if (sp.hall || sp.no) {
    const cw = IW / 3;
    box(c, X, y, IW, 92, undefined, A, 2);
    parts.forEach(([v, l], i) => {
      const x = X + cw * i;
      if (i) line(c, x, y, x, y + 92, A, 1.2);
      tx(c, dash(v), x + cw / 2, y + 58, 46, { w: 700, al: "center", max: cw - 12 });
      tx(c, l, x + cw / 2, y + 80, 12, { w: 700, al: "center", col: A });
    });
    y += 92 + 30;
  } else y += 10;
  cell(c, X, y, "放映時間", [[sp.time, 28, { w: 700 }]]);
  cell(c, X + IW / 2 + 6, y, "觀影地點", [[sp.place, 15, { w: 700, max: IW / 2 - 6 }]]);
  y += 58;
  const cut = y; perf(c, W, y);
  y += 28;
  tx(c, `${sp.date} ${sp.time}`, X, y, 13, { w: 700, col: "#333" });
  tx(c, [sp.hall, seatText(sp)].filter(Boolean).join(" "), W - X, y, 13, { w: 700, col: "#333", al: "right" });
  y += 12;
  y += note2(c, W / 2, y, IW, { rule: "", size: 11 }) + 4;
  return [W, y, { y: cut }];
};

/** 樂聲：熱感紙、藍色欄位名、廳排號大字、底下撕線副券 */
const lux: Draw = (c, sp) => {
  const W = 340, X = 20, IW = W - X * 2, B = "#2b4fa8", LB: TO = { col: B };
  box(c, 0, 0, W, 600, "#fafaf7");
  tx(c, sp.title, X, 46, 20, { w: 700, max: IW });
  let y = 80;
  run(c, X, y, [["放映時間 ", 14, LB], [sp.time, 16], ["　放映日期 ", 14, LB], [sp.date.replace(/\//g, "-"), 16]]); y += 44;
  if (sp.hall || sp.no) {
    const p: [string, number, TO?][] = [];
    if (sp.hall) p.push([hallNo(sp), 32, { w: 700 }], ["廳　", 14, LB]);
    if (sp.row) p.push([sp.row, 32, { w: 700 }], [" 排　", 14, LB]);
    if (sp.no) p.push([sp.no, 32, { w: 700 }], [" 號", 14, LB]);
    run(c, X, y, p); y += 36;
  } else y -= 8;
  y = row(c, X, y, "觀影地點", [[sp.place, 15]], { labO: LB, lh: 28, max: IW });
  if (verRate(sp)) y = row(c, X, y, "版本分級", [[verRate(sp), 15]], { labO: LB, lh: 28, max: IW });
  y -= 10;
  line(c, 0, y, W, y, "#999", 2, [7, 5]);
  tx(c, [sp.title, seatText(sp)].filter(Boolean).join("　"), X, y + 28, 13, { col: "#444", max: IW - 60 });
  tx(c, "片刻", W - X, y + 30, 18, { w: 700, ls: 4, col: B, al: "right" });
  y += 46;
  y += note2(c, W / 2, y, IW) + 6;
  return [W, y];
};

/** 新光：窄長的熱感紙、一行一行靠左、座位拉開、底下虛線框放模擬字樣 */
const skm: Draw = (c, sp) => {
  const W = 290, X = 20, IW = W - X * 2, f = 15.5, lh = 23;
  box(c, 0, 0, W, 600, "#fafaf7");
  let y = 48;
  tx(c, "片刻・觀影紀念票", X, y, f); y += lh + 14;
  run(c, X, y, [["片名 ", f]]); tx(c, sp.title, X + widthOf(c, "片名 ", f), y, f, { w: 700, max: IW - 38 }); y += lh;
  tx(c, `時間 ${sp.date} ${sp.time}${sp.rating ? " " + rateLong(sp) : ""}`, X, y, f, { max: IW }); y += lh;
  if (sp.hall) { tx(c, "　" + sp.hall, X, y, f); y += lh; }
  if (sp.no) { tx(c, "　" + seatText(sp, "　"), X, y, f); y += lh; }
  y += 14;
  tx(c, `地點 ${sp.place}`, X, y, f, { max: IW }); y += lh;
  if (sp.ver) { tx(c, `版本 ${sp.ver}`, X, y, f, { max: IW }); y += lh; }
  y += 2;
  box(c, X, y, IW, 58, undefined, "#0007", 1.5, DASH);
  tx(c, STUB_NOTE_2[0], W / 2, y + 24, 11.5, { w: 700, al: "center" }); tx(c, STUB_NOTE_2[1], W / 2, y + 42, 11.5, { w: 700, al: "center", max: IW - 12 });
  return [W, y + 58 + 20];
};

/** 台鋁（2019 舊版）：熱感紙、拉開的抬頭、右側直排字、底下副券 */
const mld: Draw = (c, sp) => {
  const W = 310, X = 22, IW = W - X - 40;
  box(c, 0, 0, W, 600, "#fafaf8");
  tx(c, "片 刻 — 紀念票", (W - 18) / 2, 50, 20, { al: "center", ls: 6 });
  const L = { lh: 31, max: IW };
  let y = 92;
  y = row(c, X, y, "片名：", [[(sp.rating ? `(${sp.rating})` : "") + sp.title, 16]], L);
  if (sp.hall) y = row(c, X, y, "廳　：", [[hallNo(sp), 20, { w: 700 }]], L);
  y = row(c, X, y, "時間：", [[`${sp.date}　${sp.time}`, 16]], L);
  if (sp.no) { run(c, X, y, [["座位：", 14], ...(sp.row ? [[" " + sp.row, 20, { w: 700 }], ["　排　", 15]] as [string, number, TO?][] : [[" ", 15]] as [string, number, TO?][]), [sp.no, 20, { w: 700 }], ["　號", 15]]); y += 31; }
  y = row(c, X, y, "地點：", [[sp.place, 16]], L);
  vtx(c, "片刻・觀影紀念票", W - 18, 84, 12, {}, 3);
  y = Math.max(y - 12, 214); // 沒填影廳、座位時列數少：撕線不能壓到右邊的直排字
  line(c, 0, y, W, y, "#999", 2, [7, 5]);
  tx(c, [sp.title, seatText(sp)].filter(Boolean).join("　"), X, y + 27, 13, { max: W - X * 2 });
  y += 42;
  y += note2(c, W / 2, y, W - X * 2) + 6;
  return [W, y];
};

/** in89：橫式、紫灰色網點底、左邊白色資訊區、右邊抬頭和說明框 */
const in89: Draw = (c, sp) => {
  const W = 640, H = 270, LW = 360;
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#b9a3b8"); g.addColorStop(1, "#8f7f99");
  box(c, 0, 0, W, H, g as any);
  c.fillStyle = "rgba(255,255,255,.33)";
  for (let x = 4.5; x < W; x += 9) for (let y = 4.5; y < H; y += 9) { c.beginPath(); c.arc(x, y, 1.3, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = "#fff"; c.beginPath(); c.moveTo(0, 0); c.lineTo(LW, 0); c.lineTo(LW, H - 60); c.ellipse(LW - 120, H - 60, 120, 60, 0, 0, Math.PI / 2); c.lineTo(0, H); c.closePath(); c.fill();
  const X = 22, IW = LW - X - 20, G: TO = { col: "#555" };
  let y = 42;
  const lw = tx(c, "片名：", X, y, 12, G);
  tx(c, sp.title, X + lw, y, 16, { max: IW - lw }); y += 23;
  if (sp.rating) { tx(c, rateLong(sp), X + lw, y, 14); y += 21; }
  if (sp.en) { tx(c, sp.en, X + lw, y, 13, { max: IW - lw }); y += 21; }
  y += 10;
  tx(c, "時間：", X, y, 12, G); tx(c, `${sp.date.replace(/\//g, "-")}（${sp.wd}）${sp.time}`, X + lw, y, 21, { w: 700, max: IW - lw }); y += 36;
  const seat = [sp.hall, seatText(sp)].filter(Boolean).join(" ");
  if (seat) { tx(c, seat, X, y, 23, { w: 700, max: IW }); y += 30; }
  tx(c, sp.place, X, y, 15, { w: 700, max: IW - 30 }); y += 22;
  tx(c, "片刻・觀影紀念票", X, y, 12, G);
  const rx = LW + (W - LW) / 2;
  tx(c, "片刻", rx, 66, 34, { w: 700, al: "center", ls: 4, col: "#fff" });
  tx(c, "觀 影 紀 念 票", rx, 92, 14, { al: "center", ls: 5, col: "#fff" });
  c.fillStyle = "#fff"; rrect(c, LW + 20, H - 74, W - LW - 40, 56, 10); c.fill();
  tx(c, STUB_NOTE_2[0], rx, H - 51, 11.5, { w: 700, al: "center" }); tx(c, STUB_NOTE_2[1], rx, H - 33, 11.5, { w: 700, al: "center", max: W - LW - 56 });
  return [W, H];
};

/** 美麗華大直：接近正方形的熱感紙、藍色欄位名一欄、影廳／排／座位一行大字、藍色齒邊、右側直排字 */
const miramar: Draw = (c, sp) => {
  const W = 560, H = 410, X = 26, B = "#2f55c8", LW = 92, RW = W - X - 46;
  box(c, 0, 0, W, H, "#fdfdfb");
  c.fillStyle = B;
  for (let x = W - 150; x < W; x += 18) c.fillRect(x, 0, 12, 6);
  for (let x = 0; x < W; x += 18) c.fillRect(x, H - 6, 12, 6);
  c.save(); c.translate(290, 25); c.rotate(-0.035); c.globalAlpha = 0.85;
  box(c, -32, -19, 64, 38, undefined, "#d2453a", 2.5);
  tx(c, "片刻", 0, -3, 13, { al: "center", col: "#d2453a" }); tx(c, "紀念", 0, 13, 13, { al: "center", col: "#d2453a" });
  c.restore();
  tx(c, "片刻", W - 46, 30, 20, { al: "right", col: "#e2803a", it: true });
  let y = 52;
  tx(c, [sp.ver, sp.title].filter(Boolean).join("　"), X, y, 21, { w: 700, max: 220 });
  const R = (lab: string, val: string, o: TO = {}) => { y += 40; tx(c, lab, X, y, 17, { w: 700, col: B }); tx(c, val, X + LW, y, 19, { w: 700, max: RW - LW, ...o }); };
  R("放映日期", sp.date);
  if (sp.rating) { const x = X + LW + widthOf(c, sp.date, 19, { w: 700 }) + 36; tx(c, "級數", x, y, 17, { w: 700, col: B }); tx(c, rateLong(sp), x + 52, y, 19, { w: 700 }); }
  R("放映時間", sp.time);
  if (sp.hall || sp.no) {
    y += 56;
    const parts = [[hallNo(sp), "影廳"], [sp.row, "排"], [sp.no, "座位"]].filter((p) => p[0]);
    const ws = parts.map(([v, l]) => runW(c, [[v, 44, { w: 700 }], [" " + l, 20, { w: 700 }]]));
    const gap = parts.length > 1 ? Math.min(90, (RW - 20 - ws.reduce((a, b) => a + b, 0)) / (parts.length - 1)) : 0;
    let x = X;
    parts.forEach(([v, l], i) => { run(c, x, y, [[v, 44, { w: 700 }], [" " + l, 20, { w: 700, col: B }]]); x += ws[i] + gap; });
    y += 6;
  }
  R("票種", "觀影紀念票");
  R("觀影地點", sp.place);
  if (sp.ver) R("版本", sp.ver);
  vtx(c, "片刻・觀影紀念票", W - 22, 140, 16, { w: 700, col: B }, 3);
  tx(c, STUB_NOTE, X, H - 20, 11.5, { w: 700, col: B, max: W - X - 90 });
  tx(c, "大直", W - 16, H - 18, 22, { w: 700, col: B, al: "right" });
  return [W, H];
};

/** 哈拉（2025 年版）：橫式紙卡、紫粉漸層星空底、半透明資訊框、右邊一段副券 */
const halar: Draw = (c, sp) => {
  const W = 600, H = 292, SX = W - 92, X = 34, PW = SX - 16 - 16;
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#e2bfe0"); g.addColorStop(0.45, "#b7a5e4"); g.addColorStop(1, "#a9d6ee");
  box(c, 0, 0, W, H, g as any);
  c.fillStyle = "rgba(255,255,255,.7)";
  for (let i = 0; i < 90; i++) { const x = (i * 97 + 31) % W, y = (i * 53 + 17) % H; c.beginPath(); c.arc(x, y, i % 5 === 0 ? 1.3 : 0.7, 0, Math.PI * 2); c.fill(); }
  tx(c, "片刻", X, 46, 26, { w: 700, ls: 5, col: "#3d2f6b" });
  tx(c, "觀影紀念票", X + 86, 44, 13, { ls: 3, col: "#3d2f6b" });
  c.fillStyle = "rgba(255,255,255,.42)"; rrect(c, 16, 64, PW, H - 64 - 34, 14); c.fill();
  const G: TO = { col: "#3a3a44" };
  let y = 102;
  tx(c, "時間", X, y - 6, 12, G); tx(c, `${sp.date} ${sp.time}`, X + 36, y, 25, {});
  if (sp.rating) tx(c, sp.rating, 16 + PW - 20, y, 20, { al: "right" });
  y += 30;
  tx(c, "片名", X, y - 2, 12, G); if (sp.en) tx(c, sp.en, X + 36, y, 14, { max: PW - 70 });
  y += 30; tx(c, sp.title, X + 4, y, 23, { max: PW - 44 });
  y += 28; tx(c, "地點", X, y - 2, 12, G); tx(c, [sp.place, sp.ver].filter(Boolean).join("・"), X + 36, y, 15, { max: PW - 70 });
  const seat = [sp.hall ? `${hallNo(sp)} 廳` : "", sp.row ? `${sp.row} 排` : "", sp.no ? `${sp.no} 號` : ""].filter(Boolean).join("  ");
  if (seat) tx(c, seat, 16 + PW - 20, H - 48, 24, { al: "right", max: PW - 40 });
  tx(c, STUB_NOTE, 16 + PW / 2, H - 13, 10.5, { w: 700, al: "center", max: PW });
  line(c, SX, 0, SX, H, "rgba(0,0,0,.45)", 1.5, DASH);
  c.fillStyle = "rgba(255,255,255,.42)"; rrect(c, SX + 12, 20, 68, H - 40, 10); c.fill();
  vtx(c, "片刻・觀影紀念票", SX + 46, 52, 15, { col: "#3d2f6b" }, 6);
  return [W, H];
};

const DRAW: Record<string, Draw> = { halar, plain, eslite, amb, wide, card, rixin, qin, hualien, vieshow, lux, skm, mld, in89, miramar };

/** 畫一張紀念票：先畫在暫存畫布上量出大小，再放到有留白和陰影的底圖上 */
export async function stubCard(sp: StubSpec, font: (text: string) => Promise<void>): Promise<Blob | null> {
  await font(JSON.stringify(sp) + STUB_NOTE + "片刻觀影紀念票放映時間日期地點座位版本分級廳排號樓場次別級數券種星期大直副・：（）—–…普遍保護輔限制PIANKEMEMORIALTICKET");
  const tmp = document.createElement("canvas"); tmp.width = 660 * S; tmp.height = 760 * S;
  const c = tmp.getContext("2d"); if (!c) return null;
  c.scale(S, S);
  const [w, h, cut] = (DRAW[sp.kind] || plain)(c, sp);
  // 票的外形：圓角、撕線兩端的半圓缺口（陰影跟著外形走）
  const W = Math.round(w * S), H = Math.round(h * S), r = 7 * S, n = 9 * S;
  const sh = document.createElement("canvas"); sh.width = W; sh.height = H;
  const k = sh.getContext("2d"); if (!k) return null;
  rrect(k, 0, 0, W, H, r); k.save(); k.clip(); k.drawImage(tmp, 0, 0, W, H, 0, 0, W, H); k.restore();
  k.globalCompositeOperation = "destination-out";
  const hole = (x: number, y: number) => { k.beginPath(); k.arc(x, y, n, 0, Math.PI * 2); k.fill(); };
  if (cut?.y != null) { hole(0, cut.y * S); hole(W, cut.y * S); }
  if (cut?.x != null) { hole(cut.x * S, 0); hole(cut.x * S, H); }
  const cv = document.createElement("canvas"); cv.width = W + PAD * 2 * S; cv.height = H + PAD * 2 * S;
  const o = cv.getContext("2d"); if (!o) return null;
  o.fillStyle = "#e9e9ee"; o.fillRect(0, 0, cv.width, cv.height);
  o.save(); o.shadowColor = "rgba(0,0,0,.22)"; o.shadowBlur = 12 * S; o.shadowOffsetY = 2 * S; o.drawImage(sh, PAD * S, PAD * S); o.restore();
  try { return await new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png")); } catch (_) { return null; }
}
