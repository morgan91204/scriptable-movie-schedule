// 片刻・觀影紀念票：在這台裝置上用 canvas 畫，不經過伺服器。款式對照在 src/stub.ts、紀錄在 docs/stub-styles.md。
// 每一款的座標單位是「設計稿的 px」，畫的時候整體放大 S 倍。
import { STAMP } from "../src/badge";
import { STUB_NOTE, STUB_NOTE_2, type StubSpec } from "../src/stub";
type Img = HTMLImageElement | null;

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
/** 放得下的字級（不截字） */
const fit = (c: C, s: string, size: number, o: TO, max: number) => { const w = widthOf(c, s, size, o); return w > max ? (size * max) / w : size; };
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
/** 副券：撕線下面一行日期時間＋座位，再來模擬字樣。回傳底部 */
function foot(c: C, sp: StubSpec, W: number, X: number, y: number, o: { col?: string; rule?: string; x0?: number } = {}): number {
  const x0 = o.x0 || 0, IW = W - x0 - X * 2;
  line(c, x0 + 14, y, W - 14, y, o.rule || "rgba(0,0,0,.35)", 1.5, [6, 5]);
  y += 28;
  tx(c, `${sp.date} ${sp.time}`, x0 + X, y, 13, { w: 700, col: o.col || "#333" });
  tx(c, [sp.hall, seatText(sp)].filter(Boolean).join(" "), W - X, y, 13, { w: 700, col: o.col || "#333", al: "right" });
  y += 12;
  return y + note2(c, x0 + X + IW / 2, y, IW, { rule: "", size: 11, col: o.col }) + 4;
}
/** 置中的換行字，回傳最後一行基線 */
function paraC(c: C, s: string, cx: number, y: number, size: number, o: TO, maxW: number, n = 2, lh = 1.3): number {
  const [ls, sz] = wrap(c, s, size, o, maxW, n);
  ls.forEach((l, i) => tx(c, l, cx, y + i * sz * lh, sz, { ...o, al: "center" }));
  return y + (ls.length - 1) * sz * lh;
}
/** 小標籤＋大字（標籤在上） */
function cell(c: C, x: number, y: number, lab: string, val: [string, number, TO?][], labCol = "#777"): void {
  if (!String(val[0] && val[0][0] || "").trim()) return; // 沒有內容（例如「看過」沒填場次時間）：整格不畫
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
type Draw = (c: C, sp: StubSpec, im?: Img[]) => [number, number, Cut?];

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
  const cut = y; line(c, 14, y, W - 14, y, D, 1.5, [6, 5]);
  y += note2(c, W / 2, y, IW, { rule: "", size: 12 }) + 8;
  return [W, y, { y: cut }];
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
  box(c, X, y, IW, 70, cell, d);
  const cells: [string, number, TO?][][] = [
    [[dash(hallNo(sp)), 42, { w: 700 }], [" 廳", 15, { w: 700, col: d }]],
    [[dash(sp.row), 42, { w: 700 }], [" 排", 15, { w: 700, col: d }]],
    [[dash(sp.no), 42, { w: 700 }], [" 號", 15, { w: 700, col: d }]],
  ];
  let cx = X;
  cells.forEach((p, i) => { if (i) line(c, cx, y, cx, y + 70, d); run(c, cx + (ws[i] - runW(c, p)) / 2, y + 52, p); cx += ws[i]; });
  y += 70;
  box(c, X, y, IW, 44, cell, d); box(c, X, y, 40, 44, d);
  tx(c, "放映", X + 20, y + 19, 12, { w: 700, al: "center", col: "#fff" }); tx(c, "時間", X + 20, y + 34, 12, { w: 700, al: "center", col: "#fff" });
  run(c, X + 50, y + 30, [[sp.date, 22, { w: 700 }], [`（${sp.wd}）`, 13, { w: 700 }], [sp.time, 22, { w: 700 }]]);
  y += 44;
  const tmax = IW - 20 - (sp.rating ? 50 : 0), tt = [sp.ver, sp.title].filter(Boolean).join(" ");
  const [tl, tsz] = wrap(c, tt, 22, { w: 700 }, tmax, 2);
  const th = 20 + tl.length * tsz * 1.25 + (sp.en ? 18 : 0);
  box(c, X, y, IW, th, cell, d);
  tl.forEach((l, i) => tx(c, l, X + 10, y + 12 + tsz + i * tsz * 1.25, tsz, { w: 700 }));
  if (sp.en) tx(c, sp.en.toUpperCase(), X + 10, y + th - 12, 12, { max: tmax });
  if (sp.rating) { const rw = widthOf(c, sp.rating, 13, { w: 700 }) + 14; box(c, X + IW - 10 - rw, y + (th - 22) / 2, rw, 22, "#fff", d); tx(c, sp.rating, X + IW - 10 - rw / 2, y + th / 2 + 5, 13, { w: 700, al: "center" }); }
  y += th;
  box(c, X, y, IW, 30, cell, d);
  const lw = tx(c, "觀影地點", X + 10, y + 20, 13, { w: 700, col: d });
  tx(c, sp.place, X + 10 + lw + 12, y + 20, 13, { max: IW - lw - 34 });
  y += 30 + 12;
  const cut = y; line(c, 14, y, W - 14, y, d, 1.5, [6, 5]);
  y += note1(c, W / 2, y + 2, IW, { rule: "" }) + 8;
  return [W, y, { y: cut }];
};

/** 真善美：橫式、上緣淡藍漸層和綠色圓章、片名最大、右邊副券放座位 */
const wide: Draw = (c, sp) => {
  const W = 540, H = 290, SX = W - 128, X = 26, IW = SX - X * 2, G = "#3f7f5f";
  box(c, 0, 0, W, H, "#ffffff"); fiber(c, W, H, 0.035);
  const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, "#bfe3f6"); g.addColorStop(1, "#e8f5fc");
  box(c, 0, 0, W, 64, g as any);
  c.fillStyle = G; c.beginPath(); c.arc(X + 20, 32, 20, 0, Math.PI * 2); c.fill();
  tx(c, "片刻", X + 20, 37, 13, { w: 700, al: "center", col: "#fff" });
  tx(c, "觀影紀念票", X + 52, 31, 17, { w: 700, ls: 4 });
  tx(c, "PIANKE MEMORIAL TICKET", X + 52, 49, 10, { ls: 2, col: "#555" });
  let y = para(c, sp.title, X, 108, 28, { w: 700 }, IW, 2, 1.22);
  if (sp.en) { y += 20; tx(c, sp.en, X, y, 12, { col: "#666", max: IW }); }
  y = Math.max(y + 30, H - 112);
  cell(c, X, y, "日期", [[sp.date.slice(5), 20, { w: 700 }], [`（${sp.wd}）`, 13, { w: 700 }]]);
  cell(c, X + 132, y, "時間", [[sp.time, 26, { w: 700, col: G }]]);
  if (verRate(sp)) cell(c, X + 250, y, "版本・分級", [[verRate(sp), 15, { w: 700, max: IW - 250 }]]);
  cell(c, X, y + 50, "觀影地點", [[sp.place, 15, { max: IW }]]);
  tx(c, STUB_NOTE, X + IW / 2, H - 12, 10, { w: 700, al: "center", max: IW + 20 });
  // 副券
  box(c, SX, 0, W - SX, H, "rgba(63,127,95,.08)");
  line(c, SX, 14, SX, H - 14, "rgba(0,0,0,.35)", 1.5, [6, 5]);
  const cx = SX + (W - SX) / 2;
  tx(c, "片刻", cx, 40, 14, { w: 700, ls: 4, al: "center", col: G });
  if (sp.hall) { tx(c, "影廳", cx, 84, 11, { al: "center", col: "#777" }); tx(c, sp.hall, cx, 112, 22, { w: 700, al: "center", max: W - SX - 20 }); }
  if (sp.no) { tx(c, "座位", cx, 152, 11, { al: "center", col: "#777" }); tx(c, (sp.row || "") + sp.no, cx, 196, 40, { w: 700, al: "center", max: W - SX - 20 }); }
  if (!sp.hall && !sp.no) tx(c, sp.time || sp.date.slice(5), cx, 150, 28, { w: 700, al: "center" });
  tx(c, sp.date, cx, H - 40, 12, { w: 700, al: "center", col: "#444" });
  tx(c, sp.time, cx, H - 22, 12, { w: 700, al: "center", col: "#444" });
  return [W, H, { x: SX }];
};

/** 百老匯：橫式紙卡、深藍抬頭、大「刻」浮水印、片名最大、右邊副券放影廳 */
const broad: Draw = (c, sp) => {
  const W = 540, H = 280, SX = W - 124, X = 26, IW = SX - X * 2, A = "#2d3a4f";
  box(c, 0, 0, W, H, "#fbfbf8"); fiber(c, W, H);
  c.save(); c.beginPath(); c.rect(0, 0, SX, H); c.clip(); tx(c, "刻", SX - 230, H + 20, 260, { w: 700, col: "rgba(45,58,79,.05)" }); c.restore();
  box(c, 0, 0, SX, 42, A);
  tx(c, "片刻・觀影紀念票", X, 27, 13, { w: 700, ls: 3, col: "#fff" });
  let y = para(c, sp.title, X, 92, 30, { w: 700 }, IW, 2, 1.2);
  if (sp.en) { y += 20; tx(c, sp.en.toUpperCase(), X, y, 11.5, { col: "#666", ls: 1, max: IW }); }
  y = Math.max(y + 30, H - 108);
  cell(c, X, y, "日期", [[sp.date.slice(5), 20, { w: 700 }], [`（${sp.wd}）`, 13, { w: 700 }]]);
  cell(c, X + 132, y, "時間", [[sp.time, 26, { w: 700, col: A }]]);
  if (sp.no) cell(c, X + 250, y, "座位", [[seatText(sp, " "), 18, { w: 700, max: IW - 250 }]]);
  cell(c, X, y + 50, "觀影地點", [[[sp.place, verRate(sp)].filter(Boolean).join("・"), 15, { max: IW }]]);
  tx(c, STUB_NOTE, X + IW / 2, H - 12, 10, { w: 700, al: "center", max: IW + 20 });
  box(c, SX, 0, W - SX, H, A);
  line(c, SX, 14, SX, H - 14, "rgba(255,255,255,.6)", 1.5, [6, 5]);
  const cx = SX + (W - SX) / 2;
  tx(c, sp.hall ? "影廳" : sp.time ? "時間" : `星期${sp.wd}`, cx, 60, 12, { al: "center", col: "#fffc", ls: 2 });
  const bv = sp.hall ? hallNo(sp) : sp.time || sp.date.slice(5);
  tx(c, bv, cx, sp.hall ? 150 : 120, fit(c, bv, sp.hall ? 88 : 34, { w: 700 }, W - SX - 20), { w: 700, al: "center", col: "#fff" });
  tx(c, sp.date, cx, H - 40, 12, { w: 700, al: "center", col: "#fff" });
  tx(c, sp.time, cx, H - 22, 12, { w: 700, al: "center", col: "#fff" });
  return [W, H, { x: SX }];
};

/** 光點華山：直式、左右兩條底片齒孔、片名用細字放大、墨綠色點綴 */
const film: Draw = (c, sp) => {
  const W = 360, S2 = 24, X = S2 + 22, IW = W - X * 2, A = "#2e6b57", K = "#1f2523";
  box(c, 0, 0, W, 800, "#f7f5ef"); fiber(c, W, 800);
  let y = 46;
  tx(c, "片刻", X, y, 15, { w: 700, ls: 5, col: A });
  tx(c, "觀影紀念票", W - X, y, 12, { ls: 3, col: "#555", al: "right" });
  y += 16; line(c, X, y, W - X, y, A, 1.2);
  y = para(c, sp.title, X, y + 50, 32, {}, IW, 3, 1.25);
  if (sp.en) { y += 22; tx(c, sp.en, X, y, 13, { col: "#666", it: true, max: IW }); }
  y += 34;
  const half = X + IW / 2 + 6;
  cell(c, X, y, "日期", [[sp.date.slice(5), 20, { w: 700 }], [`（${sp.wd}）`, 13, { w: 700 }]]);
  cell(c, half, y, "時間", [[sp.time, 28, { w: 700, col: A }]]);
  y += 54;
  if (sp.hall || sp.no) {
    if (sp.hall) cell(c, X, y, "影廳", [[sp.hall, 18, { w: 700, max: IW / 2 - 10 }]]);
    if (sp.no) cell(c, sp.hall ? half : X, y, "座位", [[seatText(sp, " "), 18, { w: 700 }]]);
    y += 48;
  }
  cell(c, X, y, "觀影地點", [[[sp.place, verRate(sp)].filter(Boolean).join("・"), 15, { max: IW }]]);
  y += 42;
  const cut = y;
  const h = foot(c, sp, W - S2, X - S2, y, { x0: S2 });
  // 底片齒孔
  box(c, 0, 0, S2, h, K); box(c, W - S2, 0, S2, h, K);
  c.fillStyle = "#f7f5ef";
  for (let yy = 10; yy < h - 8; yy += 18) { rrect(c, 7, yy, 10, 8, 2); c.fill(); rrect(c, W - 17, yy, 10, 8, 2); c.fill(); }
  return [W, h, { y: cut }];
};

/** 喜樂時代：紅色抬頭、放映時間特大放正中間、片名置中 */
const joy: Draw = (c, sp) => {
  const W = 340, X = 24, IW = W - X * 2, R = "#aa3333";
  box(c, 0, 0, W, 800, "#fbfaf6"); fiber(c, W, 800);
  box(c, 0, 0, W, 44, R);
  tx(c, "片刻・觀影紀念票", W / 2, 28, 14, { w: 700, ls: 4, al: "center", col: "#fff" });
  tx(c, sp.time ? `${sp.date}　星期${sp.wd}` : `${sp.date.slice(0, 4)}　星期${sp.wd}`, W / 2, 84, 15, { w: 700, al: "center", col: "#555" });
  tx(c, sp.time || sp.date.slice(5), W / 2, 156, 66, { w: 700, al: "center", col: R });
  let y = 184; line(c, X + 60, y, W - X - 60, y, R, 1.5);
  y = paraC(c, sp.title, W / 2, y + 44, 24, { w: 700 }, IW, 2, 1.25);
  if (sp.en) { y += 21; tx(c, sp.en.toUpperCase(), W / 2, y, 11.5, { col: "#666", ls: 1, al: "center", max: IW }); }
  y += 30;
  const cols = [["影廳", sp.hall], ["座位", seatText(sp, " ")], ["版本", verRate(sp)]].filter((x) => x[1]);
  if (cols.length) {
    const cw = IW / cols.length;
    cols.forEach(([l, v], i) => { const cx = X + cw * i + cw / 2; tx(c, l, cx, y, 11, { al: "center", col: "#777", ls: 1 }); tx(c, v, cx, y + 26, 18, { w: 700, al: "center", max: cw - 8 }); if (i) line(c, X + cw * i, y - 10, X + cw * i, y + 32, "rgba(0,0,0,.15)", 1); });
    y += 54;
  }
  tx(c, sp.place, W / 2, y, 15, { al: "center", max: IW }); y += 22;
  const cut = y;
  return [W, foot(c, sp, W, X, y), { y: cut }];
};

/** 高雄環球：整張水藍、座位放在大白圓裡 */
const kh: Draw = (c, sp) => {
  const W = 340, X = 24, IW = W - X * 2, D = "#1d4a66";
  box(c, 0, 0, W, 800, "#9CCBE6"); fiber(c, W, 800, 0.06);
  tx(c, "片刻・觀影紀念票", X, 38, 13, { w: 700, ls: 3, col: D });
  tx(c, `${sp.date}（${sp.wd}）`, W - X, 38, 13, { w: 700, col: D, al: "right" });
  let y = para(c, sp.title, X, 86, 26, { w: 700, col: D }, IW, 2, 1.25);
  if (sp.en) { y += 20; tx(c, sp.en.toUpperCase(), X, y, 11.5, { col: D, ls: 1, max: IW }); }
  const r = 78, cy = y + 30 + r;
  c.fillStyle = "#ffffff"; c.beginPath(); c.arc(W / 2, cy, r, 0, Math.PI * 2); c.fill();
  c.save(); c.strokeStyle = D; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.arc(W / 2, cy, r - 8, 0, Math.PI * 2); c.stroke(); c.restore();
  if (sp.no) {
    tx(c, sp.hall || "座位", W / 2, cy - 30, 14, { w: 700, al: "center", col: D, max: r * 1.4 });
    tx(c, (sp.row || "") + sp.no, W / 2, cy + 24, 54, { w: 700, al: "center", max: r * 1.6 });
    tx(c, sp.row ? "排・號" : "號", W / 2, cy + 46, 12, { al: "center", col: D });
  } else if (sp.hall) {
    tx(c, hallNo(sp), W / 2, cy + 22, 64, { w: 700, al: "center", max: r * 1.5 });
    tx(c, "廳", W / 2, cy + 46, 13, { w: 700, al: "center", col: D });
  } else { tx(c, sp.date.slice(5), W / 2, cy + 12, 44, { w: 700, al: "center" }); tx(c, `星期${sp.wd}`, W / 2, cy + 40, 13, { w: 700, al: "center", col: D }); }
  y = cy + r + 34;
  cell(c, X, y, "時間", [[sp.time, 26, { w: 700 }]], D);
  cell(c, X + IW / 2 + 6, y, "觀影地點", [[sp.place, 15, { w: 700, max: IW / 2 - 6 }]], D);
  y += 54;
  if (verRate(sp)) { tx(c, verRate(sp), X, y, 13, { col: D }); y += 16; }
  const cut = y;
  return [W, foot(c, sp, W, X, y, { col: D, rule: "rgba(29,74,102,.5)" }), { y: cut }];
};

/** 秀泰：直式紙卡、上半紫色色塊放大影廳和時間、片名第二大、下面一段副券 */
const CARD_COL: Record<string, string> = { cut: "#551D88", wm: "#2d3a4f", joy: "#aa3333" };
const card: Draw = (c, sp) => {
  if (sp.opt === "wm") return broad(c, sp);
  if (sp.opt === "film") return film(c, sp);
  if (sp.opt === "joy") return joy(c, sp);
  if (sp.opt === "kh") return kh(c, sp);
  const W = 340, X = 24, IW = W - X * 2, A = sp.color && sp.color !== "#9CCBE6" ? sp.color : CARD_COL[sp.opt || ""] || sp.color || "#3b5b8c";
  const dark = sp.color === "#9CCBE6" ? "#1d4a66" : "#fff";
  box(c, 0, 0, W, 700, "#fbfbf8"); fiber(c, W, 700);
  const BH = 168;
  box(c, 0, 0, W, BH, sp.color === "#9CCBE6" ? sp.color : A);
  tx(c, "片刻・觀影紀念票", X, 34, 13, { w: 700, ls: 3, col: dark });
  if (sp.hall) {
    const w2 = widthOf(c, "廳", 22, { w: 700 });
    tx(c, hallNo(sp), W - X - w2 - 4, BH - 26, fit(c, hallNo(sp), 96, { w: 700 }, IW * 0.5), { w: 700, col: dark, al: "right" });
    tx(c, "廳", W - X, BH - 30, 22, { w: 700, col: dark, al: "right" });
    if (sp.time) { tx(c, `${sp.date.slice(5)}（${sp.wd}）`, X, BH - 66, 18, { w: 700, col: dark }); tx(c, sp.time, X, BH - 26, 38, { w: 700, col: dark }); }
    else { tx(c, sp.date.slice(5), X, BH - 50, 34, { w: 700, col: dark }); tx(c, `星期${sp.wd}`, X, BH - 26, 15, { w: 700, col: dark }); }
  } else {
    // 沒有影廳：時間放大到右邊
    tx(c, sp.time || sp.date.slice(5), W - X, BH - 26, 72, { w: 700, col: dark, al: "right" });
    tx(c, sp.time ? sp.date.slice(5) : sp.date.slice(0, 4), X, BH - 50, 22, { w: 700, col: dark });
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
  const H = y + 2 + rows * 32 + 62;
  box(c, 0, 0, W, H, BG); box(c, 12, 12, W - 24, H - 24, undefined, R, 2);
  // 四角：蓋掉框線的一角，畫兩道弧線
  [[12, 12, 0], [W - 12, 12, 1], [W - 12, H - 12, 2], [12, H - 12, 3]].forEach(([x, yy, q]) => {
    c.fillStyle = BG; c.fillRect(q === 1 || q === 2 ? x - 21 : x - 3, q >= 2 ? yy - 21 : yy - 3, 24, 24);
    c.save(); c.strokeStyle = R; c.lineWidth = 2;
    for (const r of [22, 16]) { c.beginPath(); c.arc(x, yy, r, q * Math.PI / 2, (q + 1) * Math.PI / 2); c.stroke(); }
    c.restore();
  });
  tx(c, "片刻紀念票", W / 2, y0, 24, { w: 700, al: "center", ls: 4, col: "#23408f" });
  tx(c, sp.title, X, y, 24, { w: 700, max: IW }); y += 36;
  const md = sp.date.slice(5);
  run(c, X, y, [["日期 ", 14], [md, 20, { w: 700 }]]);
  const tw = runW(c, [["時間 ", 14], [sp.time, 20, { w: 700 }]]);
  if (sp.time) run(c, W - X - tw, y, [["時間 ", 14], [sp.time, 20, { w: 700 }]]);
  y += 32;
  if (sp.hall) { run(c, X, y, [["廳別 ", 14], [sp.hall, 17]]); y += 32; }
  if (sp.no) { run(c, X, y, [["座位 ", 14], ...(sp.row ? [[sp.row, 24, { w: 700 }], ["排", 16]] as [string, number, TO?][] : []), [sp.no, 24, { w: 700 }], ["號", 16]]); y += 32; }
  run(c, X, y, [["地點 ", 14], [sp.place, 16]]); y += 14;
  note2(c, W / 2, y, IW, { rule: R });
  return [W, H];
};

/** 台中親親：深藍紫抬頭、片名最大、欄位名藍紫色、副券整段深藍紫 */
const qin: Draw = (c, sp) => {
  const W = 340, X = 24, IW = W - X * 2, B = "#2b2f8f";
  box(c, 0, 0, W, 800, "#ffffff"); fiber(c, W, 800, 0.03);
  box(c, 0, 0, W, 46, B);
  tx(c, "片刻紀念票", W / 2, 30, 18, { w: 700, ls: 6, al: "center", col: "#fff" });
  let y = para(c, sp.title, X, 96, 28, { w: 700 }, IW, 2, 1.25);
  y += 34;
  const half = X + IW / 2 + 6;
  cell(c, X, y, "日 期", [[sp.date.slice(5), 20, { w: 700 }], [`（${sp.wd}）`, 13, { w: 700 }]], B);
  cell(c, half, y, "場 次", [[sp.time, 28, { w: 700, col: B }], [" 場", 14, { w: 700, col: B }]], B);
  y += 54;
  if (sp.hall || sp.no) {
    if (sp.hall) cell(c, X, y, "廳 別", [[sp.hall, 18, { w: 700, max: IW / 2 - 10 }]], B);
    if (sp.no) cell(c, sp.hall ? half : X, y, "座 位", [[seatText(sp, " "), 18, { w: 700 }]], B);
    y += 48;
  }
  cell(c, X, y, "地 點", [[sp.place, 15, { max: IW }]], B);
  y += 36;
  const cut = y, h = y + 92;
  box(c, 0, y, W, h - y, "#2f2f7a");
  foot(c, sp, W, X, y, { col: "#fff", rule: "rgba(255,255,255,.6)" });
  return [W, h, { y: cut }];
};

/** 花蓮鐵道：米橘色格紋、藍色日期和時間、片名特大字 */
const hualien: Draw = (c, sp) => {
  const W = 330, IW = W - 40, B = "#2a4fb0";
  const chars = Array.from(sp.title), latin = /[A-Za-z]{3}/.test(sp.title), per = chars.length <= 4 ? 2 : chars.length <= 9 ? 3 : chars.length <= 16 ? 4 : 5;
  let lines: string[] = [], fs = per <= 3 ? 36 : per === 4 ? 32 : 28;
  if (latin || chars.length > 16) [lines, fs] = wrap(c, sp.title, 28, { w: 700 }, IW, 4);
  else {
    for (let i = 0; i < chars.length && lines.length < 4; i += per) lines.push(chars.slice(i, i + per).join(""));
  }
  const spaced = !latin && chars.length <= 16, lh = fs * (spaced ? 1.38 : 1.25);
  const H = 122 + lines.length * lh + (sp.time ? 56 : 26) + (sp.no ? 28 : 0) + 62;
  box(c, 0, 0, W, H, "#ead3ad");
  for (let x = 0; x < W; x += 22) box(c, x, 0, 2, H, "rgba(255,255,255,.33)");
  for (let y = 0; y < H; y += 22) box(c, 0, y, W, 2, "rgba(255,255,255,.33)");
  tx(c, sp.date.replace(/\//g, "-"), W / 2, 40, 17, { w: 700, al: "center", ls: 1, col: B });
  tx(c, "片刻・觀影紀念票", W / 2, 66, 15, { w: 700, al: "center", ls: 3 });
  tx(c, sp.place, W / 2, 92, 15, { al: "center", max: IW });
  let y = 108;
  for (const l of lines) { y += lh; tx(c, l, W / 2, y, fs, { w: 700, al: "center", ls: spaced ? (per <= 3 ? 14 : 8) : 0 }); }
  y += 44; if (sp.time) tx(c, sp.time, W / 2, y, 26, { w: 700, al: "center", ls: 6, col: B }); else y -= 30;
  if (sp.no) { y += 30; tx(c, [sp.hall, seatText(sp)].filter(Boolean).join("　"), W / 2, y, 16, { al: "center" }); }
  y += 18; line(c, 14, y, W - 14, y, "rgba(0,0,0,.35)", 1.5, [6, 5]); note2(c, W / 2, y, IW, { rule: "" });
  return [W, H, { y }];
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
  if (sp.time) cell(c, X + IW / 2 + 6, y, "觀影地點", [[sp.place, 15, { w: 700, max: IW / 2 - 6 }]]);
  else cell(c, X, y, "觀影地點", [[sp.place, 17, { w: 700, max: IW }]]);
  y += 58;
  const cut = y; perf(c, W, y);
  y += 28;
  tx(c, `${sp.date} ${sp.time}`, X, y, 13, { w: 700, col: "#333" });
  tx(c, [sp.hall, seatText(sp)].filter(Boolean).join(" "), W - X, y, 13, { w: 700, col: "#333", al: "right" });
  y += 12;
  y += note2(c, W / 2, y, IW, { rule: "", size: 11 }) + 4;
  return [W, y, { y: cut }];
};

/** 樂聲：熱感紙、藍色抬頭和欄位名、廳排號一行特大字、底下副券 */
const lux: Draw = (c, sp) => {
  const W = 340, X = 22, IW = W - X * 2, B = "#2b4fa8", LB: TO = { col: B, w: 700 };
  box(c, 0, 0, W, 800, "#fbfaf6"); thermal(c, W, 800);
  box(c, 0, 0, W, 40, B);
  tx(c, "片刻・觀影紀念票", X, 26, 13, { w: 700, ls: 3, col: "#fff" });
  tx(c, `${sp.date}（${sp.wd}）`, W - X, 26, 13, { w: 700, col: "#fff", al: "right" });
  let y = para(c, sp.title, X, 82, 24, { w: 700 }, IW, 2, 1.25);
  y += 40;
  if (sp.time) run(c, X, y, [["放映時間 ", 13, LB], [sp.time, 24, { w: 700 }]]); else y -= 24;
  y += 20;
  if (sp.hall || sp.no) {
    y += 52;
    const p: [string, number, TO?][] = [];
    if (sp.hall) p.push([hallNo(sp), 50, { w: 700 }], [" 廳　", 15, LB]);
    if (sp.row) p.push([sp.row, 50, { w: 700 }], [" 排　", 15, LB]);
    if (sp.no) p.push([sp.no, 50, { w: 700 }], [" 號", 15, LB]);
    run(c, X, y, p); y += 18;
  }
  y += 22;
  y = row(c, X, y, "觀影地點", [[sp.place, 15]], { labO: LB, labSize: 13, lh: 26, max: IW });
  if (verRate(sp)) y = row(c, X, y, "版本分級", [[verRate(sp), 15]], { labO: LB, labSize: 13, lh: 26, max: IW });
  const cut = y;
  return [W, foot(c, sp, W, X, y), { y: cut }];
};

/** 新光：窄長熱感紙、上緣紅線、片名和座位放大、其他一行一行靠左、底下虛線框放模擬字樣 */
const skm: Draw = (c, sp) => {
  const W = 290, X = 20, IW = W - X * 2, f = 14, lh = 22, R = "#c8102e";
  box(c, 0, 0, W, 800, "#fbfaf6"); thermal(c, W, 800);
  box(c, 0, 0, W, 8, R);
  let y = 40;
  tx(c, "片刻・觀影紀念票", X, y, 13, { w: 700, ls: 2, col: R }); y += 40;
  y = para(c, sp.title, X, y, 24, { w: 700 }, IW, 2, 1.25) + 30;
  const seat = [sp.hall, seatText(sp, " ")].filter(Boolean).join("  ");
  if (seat) { tx(c, seat, X, y, 26, { w: 700, max: IW }); y += 34; }
  tx(c, `時間 ${sp.date} ${sp.time}（${sp.wd}）`, X, y, f, { max: IW }); y += lh;
  tx(c, `地點 ${sp.place}`, X, y, f, { max: IW }); y += lh;
  if (verRate(sp)) { tx(c, `版本 ${[sp.ver, sp.rating && rateLong(sp)].filter(Boolean).join(" ")}`, X, y, f, { max: IW }); y += lh; }
  y += 4;
  const cut = y; perf(c, W, y);
  y += 16;
  box(c, X, y, IW, 58, undefined, "#0007", 1.5, DASH);
  tx(c, STUB_NOTE_2[0], W / 2, y + 24, 11.5, { w: 700, al: "center" }); tx(c, STUB_NOTE_2[1], W / 2, y + 42, 11.5, { w: 700, al: "center", max: IW - 12 });
  return [W, y + 58 + 18, { y: cut }];
};

/** 台鋁（2019 舊版）：熱感紙、拉開的抬頭、右側直排字、底下副券 */
const mld: Draw = (c, sp) => {
  const W = 310, X = 22, IW = W - X - 40;
  box(c, 0, 0, W, 600, "#fafaf8"); thermal(c, W, 600);
  tx(c, "片 刻 — 紀念票", (W - 18) / 2, 50, 20, { al: "center", ls: 6 });
  const L = { lh: 31, max: IW };
  let y = 92;
  y = row(c, X, y, "片名：", [[(sp.rating ? `(${sp.rating})` : "") + sp.title, 20, { w: 700 }]], { ...L, lh: 36 });
  if (sp.hall) y = row(c, X, y, "廳　：", [[hallNo(sp), 20, { w: 700 }]], L);
  y = row(c, X, y, "時間：", [[`${sp.date}　${sp.time}`, 16]], L);
  if (sp.no) { run(c, X, y, [["座位：", 14], ...(sp.row ? [[" " + sp.row, 20, { w: 700 }], ["　排　", 15]] as [string, number, TO?][] : [[" ", 15]] as [string, number, TO?][]), [sp.no, 20, { w: 700 }], ["　號", 15]]); y += 31; }
  y = row(c, X, y, "地點：", [[sp.place, 16]], L);
  vtx(c, "片刻・觀影紀念票", W - 18, 84, 12, {}, 3);
  y = Math.max(y - 12, 214); // 沒填影廳、座位時列數少：撕線不能壓到右邊的直排字
  const cut = y; perf(c, W, y);
  tx(c, [sp.title, seatText(sp)].filter(Boolean).join("　"), X, y + 27, 13, { max: W - X * 2 });
  y += 42;
  y += note2(c, W / 2, y, W - X * 2) + 6;
  return [W, y, { y: cut }];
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
  y = para(c, sp.title, X + lw, y + 2, 21, { w: 700 }, IW - lw, 2, 1.2) + 24;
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
  box(c, 0, 0, W, H, "#fdfdfb"); thermal(c, W, H);
  c.fillStyle = B;
  for (let x = W - 150; x < W; x += 18) c.fillRect(x, 0, 12, 6);
  for (let x = 0; x < W; x += 18) c.fillRect(x, H - 6, 12, 6);
  c.save(); c.translate(400, 25); c.rotate(-0.035); c.globalAlpha = 0.85;
  box(c, -32, -19, 64, 38, undefined, "#d2453a", 2.5);
  tx(c, "片刻", 0, -3, 13, { al: "center", col: "#d2453a" }); tx(c, "紀念", 0, 13, 13, { al: "center", col: "#d2453a" });
  c.restore();
  tx(c, "片刻", W - 46, 30, 20, { al: "right", col: "#e2803a", it: true });
  let y = 52;
  y = para(c, [sp.ver, sp.title].filter(Boolean).join("　"), X, y + 4, 26, { w: 700 }, 330, 2, 1.2);
  const R = (lab: string, val: string, o: TO = {}) => { y += 40; tx(c, lab, X, y, 17, { w: 700, col: B }); tx(c, val, X + LW, y, 19, { w: 700, max: RW - LW, ...o }); };
  R("放映日期", sp.date);
  if (sp.rating) { const x = X + LW + widthOf(c, sp.date, 19, { w: 700 }) + 36; tx(c, "級數", x, y, 17, { w: 700, col: B }); tx(c, rateLong(sp), x + 52, y, 19, { w: 700 }); }
  if (sp.time) R("放映時間", sp.time);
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
  y += 32; tx(c, sp.title, X + 4, y, 27, { w: 700, max: PW - 44 });
  y += 28; tx(c, "地點", X, y - 2, 12, G); tx(c, [sp.place, sp.ver].filter(Boolean).join("・"), X + 36, y, 15, { max: PW - 70 });
  const seat = [sp.hall ? `${hallNo(sp)} 廳` : "", sp.row ? `${sp.row} 排` : "", sp.no ? `${sp.no} 號` : ""].filter(Boolean).join("  ");
  if (seat) tx(c, seat, 16 + PW - 20, H - 48, 24, { al: "right", max: PW - 40 });
  tx(c, STUB_NOTE, 16 + PW / 2, H - 13, 10.5, { w: 700, al: "center", max: PW });
  line(c, SX, 0, SX, H, "rgba(0,0,0,.45)", 1.5, DASH);
  c.fillStyle = "rgba(255,255,255,.42)"; rrect(c, SX + 12, 20, 68, H - 40, 10); c.fill();
  vtx(c, "片刻・觀影紀念票", SX + 46, 52, 15, { col: "#3d2f6b" }, 6);
  return [W, H, { x: SX }];
};

/** 五顆星（滿分 10，半顆為單位） */
function stars(c: C, x: number, cy: number, size: number, s10: number, col: string) {
  const half = Math.round(Math.max(0, Math.min(10, s10))), R = size / 2;
  for (let i = 0; i < 5; i++) {
    const cx = x + i * (size + 3) + R, part = Math.max(0, Math.min(2, half - i * 2));
    const path = () => { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, q = k % 2 ? R * 0.42 : R; c[k ? "lineTo" : "moveTo"](cx + Math.cos(a) * q, cy + Math.sin(a) * q + R * 0.05); } c.closePath(); };
    c.save(); c.fillStyle = c.strokeStyle = col; c.lineWidth = 1.2; c.lineJoin = "round"; path(); c.stroke();
    if (part === 1) { c.beginPath(); c.rect(cx - R, cy - R, R, size); c.clip(); path(); }
    if (part) c.fill();
    c.restore();
  }
}
/** 海報鋪滿一塊（等比例放大、置中裁切；ay = 0 靠上） */
function cover(c: C, im: HTMLImageElement, x: number, y: number, w: number, h: number, ay = 0.5) {
  const k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k;
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  c.drawImage(im, (im.width - sw) / 2, (im.height - sh) * ay, sw, sh, x, y, w, h);
}
const MOON = "#10255f", MOON_T = "#eaf0ff";
/** 海報票（徽章「午夜藍」）：上半張是海報、往下收進深藍票面；下面撕線、第幾部、必印的說明。沒有海報就用大字片名 */
const poster: Draw = (c, sp, im) => {
  const W = 330, X = 22, IW = W - X * 2, D: TO = { col: "#b9c8f5" }, T: TO = { col: MOON_T };
  box(c, 0, 0, W, 760, MOON);
  const p = im && im[0], IH = p ? Math.round(Math.min(W * 1.36, (W * p.height) / p.width)) : 0;
  let y: number;
  if (p) {
    cover(c, p, 0, 0, W, IH, 0);
    const g = c.createLinearGradient(0, IH - 170, 0, IH);
    for (const [at, a] of [[0, 0], [0.35, 0.3], [0.65, 0.72], [0.88, 0.96], [1, 1]]) g.addColorStop(at, `rgba(16,37,95,${a})`);
    c.fillStyle = g; c.fillRect(0, IH - 170, W, 171);
    y = IH - 14;
  } else {
    const n = para(c, sp.title, X, 74, 40, { w: 800, ...T }, IW, 4, 1.25);
    if (sp.en) tx(c, sp.en, X, n + 30, 14, { ...D, max: IW });
    y = n + (sp.en ? 74 : 50);
  }
  tx(c, "片刻・觀影紀念票", X, y, 12.5, { w: 700, ...T });
  if (sp.s) stars(c, W - X - (15 * 5 + 12), y - 5, 15, sp.s, MOON_T);
  if (p) { y = para(c, sp.title, X, y + 30, 21, { w: 700, ...T }, IW, 2, 1.3); }
  if (sp.say) y = para(c, `「${sp.say}」`, X, y + 26, 14.5, { w: 500, ...T }, IW, 2, 1.45);
  // 日期、時間、影廳、座位：有填的才排，等寬
  const seat = (sp.row ? `${sp.row}排` : "") + (sp.no ? `${sp.no}號` : "");
  const cells = [["日期", `${sp.date}${sp.time ? "" : `（${sp.wd}）`}`], ["時間", sp.time], ["影廳", sp.hall], ["座位", seat]].filter((x) => x[1]);
  y += 28;
  const wt = cells.map((x) => Math.max(widthOf(c, x[1], 14.5, { w: 700 }), 24)), gap = Math.min(26, cells.length > 1 ? (IW - wt.reduce((a, b) => a + b, 0)) / (cells.length - 1) : 0), k = gap < 8 ? (IW - 8 * (cells.length - 1)) / wt.reduce((a, b) => a + b, 0) : 1;
  let x0 = X;
  cells.forEach((it, i) => { const w = wt[i] * Math.min(1, k); tx(c, it[0], x0, y, 11, D); tx(c, it[1], x0, y + 20, 14.5, { w: 700, ...T, max: w + 0.5 }); x0 += w + Math.max(8, gap); });
  y += 40;
  tx(c, [sp.place, sp.ver].filter(Boolean).join("・"), X, y, 12, { ...D, max: IW });
  y += 20;
  const cut = y;
  line(c, X, cut, W - X, cut, "rgba(234,240,255,.5)", 1.5, DASH);
  if (sp.nth) { y += 25; tx(c, sp.nth, X, y, 13, { w: 700, ...T, max: IW }); }
  y += sp.nth ? 19 : 25;
  for (const l of STUB_NOTE_2) { tx(c, l, X, y, 10.5, { ...D, max: IW }); y += 15; }
  return [W, y + 5, { y: cut }];
};
/** 前五部連票：最先寫的五部，一格一張海報，中間是撕線 */
const five: Draw = (c, sp, im) => {
  const W = 640, X = 20, list = sp.five || [], GAP = 16, w = (W - X * 2 - GAP * 4) / 5, h = Math.round(w * 1.45), T: TO = { col: MOON_T };
  box(c, 0, 0, W, 760, MOON);
  tx(c, "片刻・前五部連票", X, 38, 17, { w: 700, ls: 1, ...T });
  tx(c, sp.who || "", W - X, 38, 15, { w: 700, al: "right", max: 260, ...T });
  const y = 58;
  list.forEach((f, i) => {
    const x = X + i * (w + GAP), p = im && im[i];
    c.save(); rrect(c, x, y, w, h, 6); c.clip();
    if (p) cover(c, p, x, y, w, h);
    else { box(c, x, y, w, h, "#1f3a86"); para(c, f.title, x + 10, y + 30, 16, { w: 700, ...T }, w - 20, 5, 1.35); }
    c.restore();
    tx(c, f.title, x, y + h + 20, 12, { w: 700, ...T, max: w });
    tx(c, f.day, x, y + h + 37, 12, { col: "#b9c8f5" });
    if (i) line(c, x - GAP / 2, y, x - GAP / 2, y + h + 40, "rgba(234,240,255,.5)", 1.5, DASH);
  });
  const b = y + h + 64;
  tx(c, STUB_NOTE, X, b, 11, { col: "#b9c8f5", max: W - X * 2 });
  return [W, b + 18, undefined];
};

/** 典藏款（會員）：黑卡、燙金字，右上角一圈圈的金線。不屬於任何影城 */
const gold: Draw = (c, sp) => {
  const W = 330, X = 28, IW = W - X * 2, D: TO = { col: "#cfae74" }, T: TO = { col: "#fff3d6" };
  const bg = c.createLinearGradient(0, 0, W, 560); bg.addColorStop(0, "#2a2526"); bg.addColorStop(.45, "#100d0f"); bg.addColorStop(1, "#1d191b");
  c.fillStyle = bg; c.fillRect(0, 0, W, 760);
  for (let r = 14; r < 330; r += 14) { c.beginPath(); c.arc(W, 0, r, Math.PI / 2, Math.PI); c.strokeStyle = `rgba(232,194,122,${(0.36 * (1 - r / 340)).toFixed(3)})`; c.lineWidth = 1; c.stroke(); }
  // 燙金：斜的一道一道亮暗，字塗這個漸層
  const G = c.createLinearGradient(X, 0, W - X, 60); for (const [p, k] of [[0, "#b98a3d"], [.24, "#ffe9b0"], [.46, "#cf9a4c"], [.66, "#fff2c9"], [.88, "#c08f45"]] as [number, string][]) G.addColorStop(p, k);
  const F: TO = { col: G as unknown as string };
  tx(c, "片刻・觀影紀念票", X, 42, 14, { w: 700, ...F });
  let y = para(c, sp.title, X, 138, 34, { w: 700, ...F }, IW, 3, 1.25);
  if (sp.en) { y += 25; tx(c, sp.en, X, y, 12.5, { ...D, max: IW }); }
  const seat = (sp.row ? `${sp.row} 排 ` : "") + (sp.no ? `${sp.no} 號` : "");
  const cells = [["日期", `${sp.date}（${sp.wd}）`], ["時間", sp.time]].filter((x) => x[1]), more = [["影廳", sp.hall], ["座位", seat], ["版本", sp.ver]].filter((x) => x[1]);
  for (const row of [cells, more]) {
    if (!row.length) continue;
    y += 40; let x0 = X;
    const wt = row.map((x) => Math.max(widthOf(c, x[1], 17, { w: 700 }), 26)), all = wt.reduce((a, b) => a + b, 0), room = IW - 20 * (row.length - 1), k = Math.min(1, room / all);
    row.forEach((it, i) => { tx(c, it[0], x0, y, 12, D); tx(c, it[1], x0, y + 23, 17, { w: 700, ...T, max: wt[i] * k + .5 }); x0 += wt[i] * k + 20; });
    y += 18;
  }
  const cut = Math.max(y + 34, 280);
  line(c, X - 6, cut, W - X + 6, cut, "rgba(232,194,122,.5)", 1.5, DASH);
  tx(c, "觀影地點", X, cut + 32, 12, D);
  y = para(c, sp.place, X, cut + 55, 17, { w: 700, ...T }, IW, 2, 1.3) + 28;
  for (const l of STUB_NOTE_2) { tx(c, l, X, y, 10.5, { col: "#c9ad78", max: IW }); y += 15; }
  return [W, y + 10, { y: cut }];
};

/** 顏色加深（票面底色跟著當月徽章，字才看得清楚） */
const deep = (hex: string, k: number): string => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
/** 雙片票（每月限定）：左邊兩部片的海報，右邊當月徽章；下面撕線和必印的說明 */
const duo: Draw = (c, sp, im) => {
  const W = 560, X = 26, list = sp.five || [], m = sp.mon!, w = 152, h = 219, T: TO = { col: "#fff" }, D: TO = { col: "#d3dcf7" };
  box(c, 0, 0, W, 760, deep(m.c, 0.5));
  tx(c, `片刻・${m.name}`, X, 38, 17, { w: 700, ls: 1, ...T, max: 260 });
  tx(c, sp.who || "", W - X, 38, 15, { w: 700, al: "right", max: 220, ...T });
  const y = 58;
  list.forEach((f, i) => {
    const x = X + i * (w + 18), p = im && im[i];
    c.save(); rrect(c, x, y, w, h, 7); c.clip();
    if (p) cover(c, p, x, y, w, h);
    else { box(c, x, y, w, h, deep(m.c, 0.8)); para(c, f.title, x + 12, y + 36, 19, { w: 700, ...T }, w - 24, 5, 1.35); }
    c.restore();
    tx(c, f.title, x, y + h + 23, 14, { w: 700, ...T, max: w });
    tx(c, f.day, x, y + h + 42, 13, D);
  });
  // 徽章：跟畫面上同一個圖案（badge.ts 的外形和 path）
  const k = 1.62, bx = X + 2 * (w + 18), room = W - X - bx, sx = bx + (room - 84 * k) / 2 - 8 * k, sy = y + (h - 84 * k) / 2 - 8 * k;
  c.save(); c.translate(sx, sy); c.scale(k, k);
  c.fillStyle = m.c; c.fill(new Path2D(STAMP));
  c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 1.4; rrect(c, 17, 17, 66, 66, 2); c.stroke();
  c.save(); c.translate(29, 19); c.scale(1.75, 1.75); c.strokeStyle = "#fff"; c.lineWidth = 1.7; c.lineCap = c.lineJoin = "round"; c.stroke(new Path2D(m.p)); c.restore();
  c.restore();
  tx(c, `${m.y}・${m.m}月`, sx + 50 * k, sy + 76 * k, 18, { w: 700, al: "center", ...T });
  const cut = y + h + 64;
  line(c, X, cut, W - X, cut, "rgba(255,255,255,.5)", 1.5, DASH);
  tx(c, STUB_NOTE, X, cut + 28, 12, { ...D, max: W - X * 2 });
  return [W, cut + 48, { y: cut }];
};

const DRAW: Record<string, Draw> = { gold, poster, five, duo, halar, plain, eslite, amb, wide, card, rixin, qin, hualien, vieshow, lux, skm, mld, in89, miramar };

/** 畫一張紀念票：先畫在暫存畫布上量出大小，再放到有留白和陰影的底圖上 */
export async function stubCard(sp: StubSpec, font: (text: string) => Promise<void>, load?: (url: string) => Promise<Img>, withImg = true): Promise<Blob | null> {
  await font(JSON.stringify(sp) + STUB_NOTE + "片刻觀影紀念票放映時間日期地點座位版本分級廳排號樓場次別級數券種寫過的第部片前五連雙票模擬根僅供紀念不能用於入兌換或作為購證明星期大直副・：（）—–…普遍保護輔限制PIANKEMEMORIALTICKET");
  const tmp = document.createElement("canvas"); tmp.width = 660 * S; tmp.height = 760 * S;
  const c = tmp.getContext("2d"); if (!c) return null;
  c.scale(S, S);
  const im = load && withImg ? await Promise.all((sp.five ? sp.five.map((x) => x.poster) : sp.poster ? [sp.poster] : []).map((u) => (u ? load(u).catch(() => null) : null))) : [];
  const [w, h, cut] = (DRAW[sp.kind] || plain)(c, sp, im);
  // 票的外形：圓角、撕線兩端的半圓缺口（陰影跟著外形走）
  const W = Math.round(w * S), H = Math.round(h * S), r = 7 * S, n = 9 * S;
  const sh = document.createElement("canvas"); sh.width = W; sh.height = H;
  const k = sh.getContext("2d"); if (!k) return null;
  rrect(k, 0, 0, W, H, r); k.save(); k.clip(); k.drawImage(tmp, 0, 0, W, H, 0, 0, W, H); k.restore();
  k.globalCompositeOperation = "destination-out";
  const hole = (x: number, y: number) => { k.beginPath(); k.arc(x, y, n, 0, Math.PI * 2); k.fill(); };
  if (cut?.y != null) { hole(0, cut.y * S); hole(W, cut.y * S); }
  if (cut?.x != null) { hole(cut.x * S, 0); hole(cut.x * S, H); }
  if (sp.bare) return new Promise<Blob | null>((res) => sh.toBlob((b) => res(b), "image/png"));
  const cv = document.createElement("canvas"); cv.width = W + PAD * 2 * S; cv.height = H + PAD * 2 * S;
  const o = cv.getContext("2d"); if (!o) return null;
  o.fillStyle = "#e9e9ee"; o.fillRect(0, 0, cv.width, cv.height);
  o.save(); o.shadowColor = "rgba(0,0,0,.22)"; o.shadowBlur = 12 * S; o.shadowOffsetY = 2 * S; o.drawImage(sh, PAD * S, PAD * S); o.restore();
  try { return await new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png")); } catch (_) { return withImg && im.length ? stubCard(sp, font, load, false) : null; } // 海報讓畫布不能匯出：不放海報再畫一次
}
