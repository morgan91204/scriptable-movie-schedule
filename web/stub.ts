// 片刻・觀影紀念票：在這台裝置上用 canvas 畫，不經過伺服器。款式對照在 src/stub.ts、紀錄在 docs/stub-styles.md。
// 每一款的座標單位是「設計稿的 px」，畫的時候整體放大 S 倍。
// 排版一律照「看得到的筆畫」算：放字的 y 是筆畫的上緣、回傳筆畫的下緣，間距才會量得準（使用者定的對齊原則）。
import { STAMP } from "../src/badge";
import { STUB_NOTE, STUB_NOTE_2, type StubSpec } from "../src/stub";
type Img = HTMLImageElement | null;

type C = CanvasRenderingContext2D;
const FONT = '"Noto Sans TC",-apple-system,"PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
const INK = "#1c1c1e", GREY = "#666666", NOTE = "#5c5c5c";
const S = 3, PAD = 20, MAXH = 1100;
/** 間距（全部款式共用）：標籤到值、組跟組、區段、撕線上／下、票底 */
const G_LAB = 7, G_ROW = 20, G_SEC = 28, G_CUT = 22, G_TAIL = 20, G_END = 20;
type Fill = string | CanvasGradient;
type TO = { w?: number; col?: Fill; al?: "left" | "center" | "right"; ls?: number; max?: number; serif?: boolean };
type Seg = [string, number, TO?];

// ── 基本工具 ──
const setFont = (c: C, size: number, o: TO) => { c.font = `${o.w || 400} ${size}px ${o.serif ? '"Times New Roman",Times,serif' : FONT}`; };
function widthOf(c: C, s: string, size: number, o: TO = {}): number {
  if (!s) return 0;
  setFont(c, size, o);
  return c.measureText(s).width + (o.ls || 0) * (Array.from(s).length - 1);
}
/** 筆畫的上下緣離基線多遠 */
function ink(c: C, s: string, size: number, o: TO = {}): { a: number; d: number } {
  setFont(c, size, o); c.textBaseline = "alphabetic";
  const m = c.measureText(s || "國");
  return { a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent };
}
/** 縮到放得下的字級；最小 min（預設 10） */
function fit(c: C, s: string, size: number, o: TO, max: number, min = 10): number {
  const w = widthOf(c, s, size, o);
  return w > max ? Math.max(Math.min(min, size), size * (max / w) * 0.995) : size;
}
/** 畫一行字（y 是基線），回傳寬度。max：超過就縮字，縮到 10px 還放不下才截掉加「…」 */
function tx(c: C, s: string, x: number, y: number, size: number, o: TO = {}): number {
  s = String(s || "");
  if (!s) return 0;
  if (o.max) {
    size = fit(c, s, size, o, o.max);
    if (widthOf(c, s, size, o) > o.max + 0.5) { const a = Array.from(s); while (a.length > 1 && widthOf(c, a.join("") + "…", size, o) > o.max) a.pop(); s = a.join("") + "…"; }
  }
  const w = widthOf(c, s, size, o);
  setFont(c, size, o);
  c.fillStyle = o.col || INK; c.textBaseline = "alphabetic"; c.textAlign = "left";
  let x0 = o.al === "center" ? x - w / 2 : o.al === "right" ? x - w : x;
  if (!o.ls) { c.fillText(s, x0, y); return w; }
  for (const ch of Array.from(s)) { c.fillText(ch, x0, y); x0 += c.measureText(ch).width + o.ls; }
  return w;
}
/** 畫一行字（y 是筆畫上緣），回傳筆畫下緣 */
function top(c: C, s: string, x: number, y: number, size: number, o: TO = {}): number {
  if (!s) return y;
  if (o.max) size = fit(c, s, size, o, o.max);
  const k = ink(c, s, size, o);
  tx(c, s, x, y + k.a, size, o);
  return y + k.a + k.d;
}
/** 上下置中在 cy 的一行字 */
function mid(c: C, s: string, x: number, cy: number, size: number, o: TO = {}): number {
  if (o.max) size = fit(c, s, size, o, o.max);
  const k = ink(c, s, size, o);
  return tx(c, s, x, cy + (k.a - k.d) / 2, size, o);
}
/** 一行裡接著畫好幾段不同大小的字（y 是基線），回傳結束的 x */
function run(c: C, x: number, y: number, parts: Seg[]): number {
  for (const [s, size, o] of parts) x += tx(c, s, x, y, size, o || {});
  return x;
}
const runW = (c: C, parts: Seg[]) => parts.reduce((n, [s, size, o]) => n + widthOf(c, s, size, o || {}), 0);
/** 好幾段字整組縮到放得下 */
function runFit(c: C, parts: Seg[], max: number): Seg[] {
  const w = runW(c, parts);
  return w > max ? parts.map(([s, z, o]) => [s, z * (max / w) * 0.995, o] as Seg) : parts;
}
const runA = (c: C, parts: Seg[]) => Math.max(...parts.filter((p) => p[0].trim()).map(([s, z, o]) => ink(c, s, z, o || {}).a));
const runD = (c: C, parts: Seg[]) => Math.max(...parts.filter((p) => p[0].trim()).map(([s, z, o]) => ink(c, s, z, o || {}).d));
function line(c: C, x1: number, y1: number, x2: number, y2: number, col: string, w = 1.5, dash: number[] = []) {
  if (dash.length === 2) { // 空格微調，讓兩端都是完整的一段
    const [d, g] = dash, L = Math.hypot(x2 - x1, y2 - y1), n = Math.round((L + g) / (d + g));
    if (n > 1) dash = [d, (L - n * d) / (n - 1)];
  }
  c.save(); c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore();
}
function box(c: C, x: number, y: number, w: number, h: number, fill?: Fill, stroke?: string, lw = 1.5, dash: number[] = []) {
  if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  if (stroke) { c.save(); c.strokeStyle = stroke; c.lineWidth = lw; c.setLineDash(dash); c.strokeRect(x, y, w, h); c.restore(); }
}
function rrect(c: C, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
/** 直排字（一個字一格，由上往下；y 是第一個字的上緣）。間隔號縮成半格，不留一大段空 */
function vtx(c: C, s: string, x: number, y: number, size: number, o: TO = {}, gap = 3): number {
  for (const ch of Array.from(s)) { const h = ch === "・" ? size * 0.55 : size; const k = ink(c, ch, size, o); tx(c, ch, x, y + h / 2 + (k.a - k.d) / 2, size, { ...o, al: "center" }); y += h + gap; }
  return y - gap;
}
const vH = (s: string, size: number, gap = 3) => Array.from(s).reduce((n, ch) => n + (ch === "・" ? size * 0.55 : size) + gap, -gap);
/** 兩色混合：p 是 a 的比例 */
function mix(a: string, b: string, p: number): string {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const x = h(a), y = h(b);
  return "#" + x.map((v, i) => Math.round(v * p + y[i] * (1 - p)).toString(16).padStart(2, "0")).join("");
}
const DASH = [5, 4], PERF = [6, 5];
/** 熱感紙：很淡的橫紋 */
function thermal(c: C, w: number, h: number) {
  c.fillStyle = "rgba(0,0,0,.022)";
  for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
}
/** 固定種子的亂數：同一張票每次畫都一樣 */
const seed = (r: number) => () => (r = (r * 16807) % 2147483647) / 2147483647;
/** 紙卡：很淡的纖維點 */
function fiber(c: C, w: number, h: number, a = 0.05) {
  const rnd = seed(7);
  for (let i = 0; i < (w * h) / 40; i++) { c.fillStyle = `rgba(0,0,0,${(rnd() * a).toFixed(3)})`; c.fillRect(rnd() * w, rnd() * h, 1 + rnd(), 0.6); }
}

// ── 換行：先在空格、標點後面斷，不拆「第／一章」，最後一行不只剩一個字 ──
const NO_HEAD = /^[」』）》】〉，。、：；！？…・～～ー,.:;!?)]/u, NO_TAIL = /[「『（《【〈(]$/u;
/** 在這裡換行要扣多少分（越小越適合斷） */
function breakCost(a: string, b: string): number {
  if (NO_HEAD.test(b) || NO_TAIL.test(a)) return Infinity;
  if (/\s$/.test(a) || /^\s/.test(b)) return 0;
  if (/[：！？，。」》）】、]$/u.test(a) || /^[「《（【]/u.test(b)) return 1;
  if (/第$/u.test(a) || /[一二三四五六七八九十\d]$/u.test(a) && /^[部章集季話回]/u.test(b)) return 16;
  return 7;
}
function breakLines(c: C, s: string, sz: number, o: TO, maxW: number, n: number): { ls: string[]; cost: number } | null {
  const t = s.trim().match(/[A-Za-z0-9\u00c0-\u024f'’.:,!?&\-–+#/]+|\s+|./gu) || [];
  const memo = new Map<string, { ls: string[]; cost: number } | null>();
  const go = (i: number, k: number): { ls: string[]; cost: number } | null => {
    while (i < t.length && /^\s+$/.test(t[i])) i++;
    if (i >= t.length) return { ls: [], cost: 0 };
    if (!k) return null;
    const key = i + "," + k, had = memo.get(key);
    if (had !== undefined) return had;
    let best: { ls: string[]; cost: number } | null = null, cur = "";
    for (let j = i; j < t.length; j++) {
      cur += t[j];
      const l = cur.trimEnd(), w = widthOf(c, l, sz, o);
      if (w > maxW) break;
      if (j === t.length - 1) { const one = i > 0 && Array.from(l).length === 1 ? 24 : 0; if (!best || one < best.cost) best = { ls: [l], cost: one }; break; }
      const bc = breakCost(t[j], t[j + 1]);
      if (bc === Infinity) continue;
      const r = go(j + 1, k - 1);
      if (!r) continue;
      const cost = r.cost + bc + ((maxW - w) / maxW) ** 2 * 5 + 1;
      if (!best || cost < best.cost) best = { ls: [l, ...r.ls], cost };
    }
    memo.set(key, best);
    return best;
  };
  return go(0, n);
}
/** 最多 n 行；放不下先縮字（到七成），再放不下多給兩行：片名一定完整，不截字 */
function wrap(c: C, s: string, size: number, o: TO, maxW: number, n = 2): [string[], number] {
  for (let k = n; k <= n + 2; k++) {
    let best: { ls: string[]; sz: number; cost: number } | null = null;
    for (let p = 0; p <= 6; p++) {
      const sz = size * (1 - p * 0.05), r = breakLines(c, s, sz, o, maxW, k);
      if (r && (!best || r.cost + p * 1.5 < best.cost)) best = { ls: r.ls, sz, cost: r.cost + p * 1.5 };
    }
    if (best) return [best.ls, best.sz];
  }
  return [[s], fit(c, s, size * 0.7, o, maxW)];
}
/** 畫換行的字（y 是筆畫上緣），回傳最後一行的下緣 */
function para(c: C, s: string, x: number, y: number, size: number, o: TO, maxW: number, n = 2, lh = 1.28): number {
  if (!s) return y;
  const [ls, sz] = wrap(c, s, size, o, maxW, n), a = ink(c, "國" + ls[0], sz, o).a;
  ls.forEach((l, i) => tx(c, l, x, y + a + i * sz * lh, sz, o));
  return y + a + (ls.length - 1) * sz * lh + ink(c, ls[ls.length - 1], sz, o).d;
}

// ── 票面資料 ──
const md = (sp: StubSpec) => sp.date.slice(5);
const wk = (sp: StubSpec) => (sp.wd ? `週${sp.wd}` : "");
const yw = (sp: StubSpec) => [sp.date.slice(0, 4), wk(sp)].filter(Boolean).join("・");
const RATE: Record<string, string> = { 普: "普遍級", 護: "保護級", 輔12: "輔12級", 輔15: "輔15級", 限: "限制級" };
const rateLong = (sp: StubSpec) => RATE[sp.rating] || sp.rating;
const verRate = (sp: StubSpec) => [sp.ver, rateLong(sp)].filter(Boolean).join("・");
/** 原文片名：跟片名一樣的不印第二次 */
const enOf = (sp: StubSpec) => (sp.en && sp.en.trim().toLowerCase() !== sp.title.trim().toLowerCase() ? sp.en.trim() : "");
/** 影廳拆成「廳名＋號碼」：GOLD CLASS 11廳 → GOLD CLASS、11、廳；IMAX廳 → IMAX、廳 */
function hallOf(sp: StubSpec): { name: string; no: string; unit: string } {
  const unit = /[廳厅]$/.test(sp.hall) ? "廳" : "", t = sp.hall.replace(/[廳厅]$/, "").replace(/^第\s*(?=\d)/, "").trim(), m = /^(.*?\D)\s*(\d+)$/.exec(t);
  const nice = (s: string) => s.trim().replace(/^GOLDCLASS$/i, "GOLD CLASS");
  if (m && m[1].trim().length > 1) return { name: nice(m[1]), no: m[2], unit };
  return { name: "", no: nice(t), unit };
}
const hallTxt = (sp: StubSpec) => { const h = hallOf(sp); return [h.name, h.no + h.unit].filter(Boolean).join(" "); };
const seatTxt = (sp: StubSpec, gap = " ") => (sp.no ? (sp.row ? `${sp.row}${gap}排${gap}` : "") + `${sp.no}${gap}號` : "");
/** 影廳和座位：一行放得下就一行，放不下影廳、座位各一行（不把「AA 排」「105 號」拆開） */
function seatPara(c: C, sp: StubSpec, x: number, y: number, size: number, o: TO, W: number): number {
  const all = [hallTxt(sp), seatTxt(sp)].filter(Boolean), rows = widthOf(c, all.join("　"), size, o) <= W ? [all.join("　")] : all;
  rows.forEach((s, i) => { y = top(c, s, x, y + (i ? 9 : 0), size, { ...o, max: W }); });
  return y;
}
type Spot = { v: string; u: string; name: string };
/** 主角要放的格子：有填的才有（廳／排／號）；都沒填是空的，改放日期 */
function spots(sp: StubSpec): Spot[] {
  const h = hallOf(sp), out: Spot[] = [];
  if (sp.hall) out.push({ v: h.no, u: h.unit, name: h.name });
  if (sp.no && sp.row) out.push({ v: sp.row, u: "排", name: "" });
  if (sp.no) out.push({ v: sp.no, u: "號", name: "" });
  return out;
}

// ── 共用的小元件 ──
/** 原文片名：放不下依序取消大寫 → 縮到 10px → 換行，不截字 */
function sub(c: C, sp: StubSpec, x: number, y: number, W: number, o: { size?: number; col?: string; up?: boolean; al?: TO["al"]; gap?: number } = {}): number {
  const s = enOf(sp), size = o.size || 12;
  if (!s) return y;
  y += o.gap == null ? 10 : o.gap;
  const t: TO = { col: o.col || GREY, al: o.al }, U = s.toUpperCase();
  if (o.up && widthOf(c, U, size, { ...t, ls: 1 }) <= W) return top(c, U, x, y, size, { ...t, ls: 1 });
  const z = fit(c, s, size, t, W);
  return widthOf(c, s, z, t) <= W + 0.5 ? top(c, s, x, y, z, t) : para(c, s, x, y, 10.5, t, W, 2, 1.35);
}
type Cell = { x: number; l: string; v: Seg[]; max?: number };
/** 一列欄位（標籤在上、值在下）：整列的值用同一條基線。沒有內容的不畫。回傳下緣 */
function cells(c: C, y: number, list: Cell[], col = GREY, ls = 1): number {
  const on = list.filter((x) => String((x.v[0] && x.v[0][0]) || "").trim()).map((x) => ({ ...x, v: x.max ? runFit(c, x.v, x.max) : x.v }));
  if (!on.length) return y;
  const la = Math.max(...on.map((x) => ink(c, x.l, 11).a));
  for (const x of on) tx(c, x.l, x.x, y + la, 11, { col, ls });
  const b = y + la + G_LAB + Math.max(...on.map((x) => runA(c, x.v)));
  for (const x of on) run(c, x.x, b, x.v);
  return b + Math.max(0, ...on.map((x) => runD(c, x.v)));
}
/** 日期的值：12/26 週六 */
const dayV = (sp: StubSpec, size: number, o: TO = { w: 700 }, k = 0.62): Seg[] => [[md(sp), size, o], [" ", size * 0.7, o], [wk(sp), Math.max(12, size * k), o]];
/** 模擬字樣（一定要印）：兩行或一行。y 是筆畫上緣，回傳下緣 */
function note(c: C, x: number, y: number, W: number, o: { col?: string; al?: TO["al"]; one?: boolean; size?: number } = {}): number {
  const size = o.size || 10.5, t: TO = { col: o.col || NOTE, al: o.al };
  if (o.one && widthOf(c, STUB_NOTE, size, t) <= W) return top(c, STUB_NOTE, x, y, size, t);
  const a = ink(c, STUB_NOTE_2[0], size, t).a;
  STUB_NOTE_2.forEach((l, i) => tx(c, l, x, y + a + i * 16, size, { ...t, max: W }));
  return y + a + 16 + ink(c, STUB_NOTE_2[1], size, t).d;
}
/** 撕線以下：觀影地點、模擬字樣。y 是上面內容的下緣，回傳 [票高, 撕線] */
function tail(c: C, sp: StubSpec, x: number, y: number, W: number, IW: number, o: { al?: TO["al"]; col?: string; note?: string; rule?: string; x0?: number; x1?: number; place?: number } = {}): [number, number] {
  const cut = y + G_CUT;
  line(c, (o.x0 || 0) + 14, cut, (o.x1 || W) - 14, cut, o.rule || "rgba(0,0,0,.35)", 1.5, PERF);
  let b = para(c, sp.place, x, cut + G_TAIL, o.place || 15, { w: 600, col: o.col, al: o.al }, IW, 2);
  b = note(c, x, b + 12, IW, { col: o.note, al: o.al });
  return [b + G_END, cut];
}
/** 票太矮時把多出來的高度加在指定的地方：先量一次、再畫一次 */
function atLeast(min: number, go: (more: number) => [number, number, Cut?]): [number, number, Cut?] {
  const r = go(0);
  return r[1] < min ? go(min - r[1]) : r;
}
/** 影廳／排／號（或日期）橫排的大字：數字和單位同一條基線，廳名小字放在號碼上面。每格寬 cw，回傳用到的字級 */
function bigCells(c: C, list: Spot[], x: number, cw: number, b: number, size: number, o: { col?: string; unit?: string; us?: number; al?: "left" | "center"; serif?: boolean; w?: number; below?: number; pad?: number }): void {
  const us = o.us || 15, room = cw - (o.pad == null ? 20 : o.pad), t: TO = { w: o.w || 700, col: o.col, serif: o.serif }, ut: TO = { w: 700, col: o.unit || o.col };
  const inline = !o.below, need = (s: Spot) => widthOf(c, s.v, size, t) + (inline && s.u ? 5 + widthOf(c, s.u, us, ut) : 0);
  // 數字的字級整列一樣；只有「IMAX」這種沒有號碼的廳自己縮
  const nums = list.filter((s) => /^[A-Z]{0,2}\d*$/i.test(s.v) && s.v.length <= 4), k = Math.min(1, ...nums.map((s) => room / need(s)));
  list.forEach((s, i) => {
    const u = inline && s.u ? 5 + widthOf(c, s.u, us, ut) : 0;
    let z = nums.includes(s) ? size * k : Math.min(size * k, size * ((room - u) / Math.max(1, widthOf(c, s.v, size, t))));
    if (widthOf(c, s.v, z, t) + u > room) z *= (room - u) / widthOf(c, s.v, z, t);
    const w = widthOf(c, s.v, z, t) + u, x0 = o.al === "left" ? x + cw * i : x + cw * i + (cw - w) / 2;
    tx(c, s.v, x0, b, z, t);
    if (u) tx(c, s.u, x0 + w - u + 5, b, us, ut);
    if (o.below && s.u) tx(c, s.u, x + cw * i + cw / 2, b + o.below, 12, { ...ut, al: "center" });
    if (s.name) { const nx = o.al === "left" ? x0 : x + cw * i + cw / 2; tx(c, s.name, nx, b - ink(c, s.v, z, t).a - 7, 11.5, { w: 700, col: o.unit || o.col, al: o.al === "left" ? "left" : "center", max: cw - 8 }); }
  });
}

// ── 各款：畫在 (0,0) 起、回傳 [寬, 高, 撕線] ──
type Cut = { y?: number; x?: number };
type Draw = (c: C, sp: StubSpec, im?: Img[]) => [number, number, Cut?];
const HEAD = "片刻・觀影紀念票";

/** 通用款：熱感紙、左側片刻藍直條、片名最大 */
const plain: Draw = (c, sp) => {
  const W = 340, SW = 44, X = 68, IW = W - X - 24, A = "#1f4fd8", none = !sp.time && !sp.hall && !sp.no;
  const [, h, cut] = atLeast(300, (more) => {
    box(c, 0, 0, W, MAXH, "#fbfaf6"); thermal(c, W, MAXH); box(c, 0, 0, SW, MAXH, A);
    vtx(c, HEAD, SW / 2, 32, 13, { w: 700, col: "#fff" }, 4);
    let y = para(c, sp.title, X, 32, none ? 44 : 36, { w: 700 }, IW, 3, 1.25);
    y = sub(c, sp, X, y, IW) + G_SEC + more;
    y = top(c, sp.time ? `${md(sp)} ${wk(sp)}` : yw(sp), X, y, sp.time ? 15 : 13, { w: 700, col: sp.time ? INK : GREY });
    y = top(c, sp.time || md(sp), X, y + 9, sp.time ? 30 : 34, { w: 700, col: A });
    if (sp.hall || sp.no) y = seatPara(c, sp, X, y + 18, 18, { w: 700 }, IW);
    if (verRate(sp)) y = para(c, verRate(sp), X, y + 12, 12.5, { col: GREY }, IW, 2);
    const [H, cy] = tail(c, sp, X, y, W, IW, { x0: SW });
    line(c, 14, cy, SW - 4, cy, "rgba(255,255,255,.6)", 1.5, PERF);
    return [W, H, { y: cy }];
  });
  return [W, h, cut];
};

/** 誠品：上緣米白、淺藍票面、廳／排／號虛線格（沒填就是一格日期） */
const eslite: Draw = (c, sp) => {
  const W = 400, X = 26, IW = W - X * 2, K = "#f6f4ee", D = "#1c1c1e99", L = "#123a54", BH = 112, by = 108;
  box(c, 0, 0, W, MAXH, "#6fb3dc"); box(c, 0, 0, W, 86, K);
  tx(c, "片刻", W / 2, 46, 22, { w: 700, al: "center", ls: 5 });
  tx(c, "觀影紀念票", W / 2, 67, 13, { al: "center", ls: 2, col: "#555" });
  const list = spots(sp), n = list.length || 1, bw = IW / n;
  const tag = (x: number, s: string, w: number) => { box(c, x, by, w, 26, K, D, 1.5, DASH); mid(c, s, x + w / 2, by + 13, 14, { w: 700, al: "center" }); };
  box(c, X, by, IW, BH, undefined, D, 1.5, DASH);
  for (let i = 1; i < n; i++) line(c, X + bw * i, by, X + bw * i, by + BH, D, 1.5, DASH);
  if (list.length) {
    bigCells(c, list.map((s) => ({ ...s, u: "" })), X, bw, by + 94, 58, { serif: true, w: 400, unit: L });
    list.forEach((s, i) => tag(X + bw * i, s.u || "廳", 34));
  } else {
    tag(X, "日期", 46);
    tx(c, md(sp), W / 2, by + 76, 58, { al: "center", serif: true }); tx(c, yw(sp), W / 2, by + 97, 12, { w: 700, al: "center", col: L });
  }
  let y = para(c, sp.title, X, by + BH + 26, 26, { w: 700 }, IW, 2, 1.25);
  y = sub(c, sp, X, y, IW, { col: INK });
  if (list.length || sp.time) {
    y += 20;
    c.fillStyle = K; rrect(c, X, y, 50, 44, 8); c.fill();
    mid(c, "放映", X + 25, y + 14.5, 13, { w: 700, al: "center" }); mid(c, sp.time ? "時間" : "日期", X + 25, y + 30, 13, { w: 700, al: "center" });
    mid(c, list.length ? `${sp.date} ${wk(sp)}　${sp.time}`.trim() : sp.time, X + 64, y + 22, 22, { max: IW - 64 });
    y += 44;
  }
  // 兩欄對齊的「觀影地點」「版本・分級」
  const lw = widthOf(c, "版本・分級", 14, { w: 700 }) + 12;
  y += 22;
  for (const [l, v] of [["觀影地點", sp.place], ["版本・分級", verRate(sp)]]) {
    if (!v) continue;
    top(c, l, X, y, 14, { w: 700, col: L });
    y = para(c, v, X + lw, y, 14, {}, IW - lw, 2, 1.4) + 12;
  }
  y += -12 + G_CUT;
  const cut = y; line(c, 14, y, W - 14, y, D, 1.5, PERF);
  return [W, note(c, W / 2, y + G_TAIL, IW, { al: "center", col: INK }) + G_END, { y: cut }];
};

/** 國賓（各分店一色）、微風：深色抬頭、廳／排／號三格、放映時間標籤、分級小框 */
const amb: Draw = (c, sp) => {
  const W = 440, X = 14, IW = W - X * 2, col = sp.color || "#71BBE5";
  const bg = mix(col, "#ffffff", 0.45), d = mix(col, "#000000", 0.52), cell = "rgba(255,255,255,.8)";
  box(c, 0, 0, W, MAXH, bg);
  box(c, 0, 0, W, 40, d);
  mid(c, "片刻", 16, 20, 17, { w: 700, ls: 4, col: "#fff" }); mid(c, "觀影紀念票", W - 16, 20, 12.5, { ls: 2, col: "#fff", al: "right" });
  const list = spots(sp), n = list.length || 1, y0 = 54, H1 = 84;
  let y = y0;
  box(c, X, y, IW, H1, cell);
  if (list.length) {
    const named = list.some((s) => s.name);
    bigCells(c, list, X, IW / n, y + (named ? 66 : 61), named ? 44 : 52, { unit: d, us: 16 });
    for (let i = 1; i < n; i++) line(c, X + (IW / n) * i, y, X + (IW / n) * i, y + H1, d);
  } else {
    const a: Seg = [md(sp), 52, { w: 700 }], b: Seg = [yw(sp), 16, { w: 700, col: d }], w = runW(c, [a]) + 14 + runW(c, [b]);
    tx(c, a[0], W / 2 - w / 2, y + 61, 52, a[2]); tx(c, b[0], W / 2 + w / 2, y + 61, 16, { ...b[2], al: "right" });
  }
  y += H1; line(c, X, y, X + IW, y, d);
  if (list.length || sp.time) {
    box(c, X, y, IW, 42, cell); box(c, X, y, 44, 42, d);
    mid(c, "放映", X + 22, y + 13.5, 12, { w: 700, al: "center", col: "#fff" }); mid(c, sp.time ? "時間" : "日期", X + 22, y + 28.5, 12, { w: 700, al: "center", col: "#fff" });
    mid(c, list.length ? `${sp.date} ${wk(sp)}　${sp.time}`.trim() : sp.time, X + 58, y + 21, 19, { w: 700, max: IW - 72 });
    y += 42; line(c, X, y, X + IW, y, d);
  }
  // 片名這一格：先量高度再鋪底
  const rw = sp.rating ? widthOf(c, sp.rating, 13, { w: 700 }) + 14 : 0, tmax = IW - 28 - (rw ? rw + 16 : 0), y1 = y;
  const body = () => { let z = y1 + 15; if (sp.ver) z = para(c, sp.ver, X + 14, z, 12, { w: 700, col: d }, tmax, 2) + 9; z = para(c, sp.title, X + 14, z, 24, { w: 700 }, tmax, 2, 1.25); return sub(c, sp, X + 14, z, tmax, { gap: 9, col: "#4a4a4a", up: true }) + 15; };
  y = body(); box(c, X, y1, IW, y - y1, bg); box(c, X, y1, IW, y - y1, cell); body();
  if (rw) { box(c, X + IW - 14 - rw, (y1 + y) / 2 - 11, rw, 22, "#fff", d); mid(c, sp.rating, X + IW - 14 - rw / 2, (y1 + y) / 2, 13, { w: 700, al: "center" }); }
  line(c, X, y, X + IW, y, d);
  box(c, X, y, IW, 34, cell);
  const lw = mid(c, "觀影地點", X + 14, y + 17, 12.5, { w: 700, col: d });
  mid(c, sp.place, X + 14 + lw + 14, y + 17, 14, { max: IW - lw - 42 });
  y += 34;
  box(c, X, y0, IW, y - y0, undefined, d);
  const cut = y + 20; line(c, 14, cut, W - 14, cut, d, 1.5, PERF);
  return [W, note(c, X, cut + 18, IW, { one: true, col: "#333" }) + 18, { y: cut }];
};

/** 真善美：橫式、上緣淡藍漸層和綠色圓章、片名最大、右邊副券放座位 */
const wide: Draw = (c, sp) => {
  const W = 540, SX = W - 136, X = 26, IW = SX - X * 2, G = "#2f6b4f", list = spots(sp), none = !list.length;
  const [, H] = atLeast(286, (more) => {
    box(c, 0, 0, W, MAXH, "#ffffff"); fiber(c, W, MAXH, 0.035);
    const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, "#bfe3f6"); g.addColorStop(1, "#e8f5fc");
    box(c, 0, 0, W, 64, g);
    c.fillStyle = G; c.beginPath(); c.arc(X + 20, 32, 20, 0, Math.PI * 2); c.fill();
    mid(c, "片刻", X + 20, 32, 13, { w: 700, al: "center", col: "#fff" });
    mid(c, "觀影紀念票", X + 52, 32, 17, { w: 700, ls: 4 });
    let y = para(c, sp.title, X, 86, none ? 40 : 32, { w: 700 }, IW, 2, 1.22);
    y = sub(c, sp, X, y, IW);
    if (verRate(sp)) y = para(c, verRate(sp), X, y + 9, 12, { col: GREY }, IW, 2);
    y += 24 + more;
    const has = !none || !!sp.time, x3 = none ? X + 96 : X + 196;
    y = cells(c, y, none ? [{ x: X, l: "時間", v: [[sp.time, 24, { w: 700, col: G }]] }, { x: has ? x3 : X, l: "觀影地點", v: [[sp.place, 15, { w: 600 }]], max: has ? IW - 96 : IW }]
      : [{ x: X, l: "日期", v: dayV(sp, 18) }, { x: X + 112, l: "時間", v: [[sp.time, 24, { w: 700, col: G }]] }, { x: sp.time ? x3 : X + 112, l: "觀影地點", v: [[sp.place, 15, { w: 600 }]], max: IW - (sp.time ? 196 : 112) }]);
    return [W, note(c, X, y + 22, IW, { one: true }) + 18];
  });
  box(c, SX, 0, W - SX, H, "rgba(47,107,79,.09)");
  line(c, SX, 14, SX, H - 14, "rgba(0,0,0,.35)", 1.5, PERF);
  const cx = SX + (W - SX) / 2, m = W - SX - 24, h = hallOf(sp), cy = 64 + (H - 64) / 2;
  if (none) { mid(c, md(sp), cx, cy - 8, 40, { w: 700, al: "center", col: G }); mid(c, yw(sp), cx, cy + 28, 13, { w: 700, al: "center" }); return [W, H, { x: SX }]; }
  // 副券：影廳、座位整組先量高度，再上下置中。[字, 字級, 樣式, 跟上一行的距離]
  const lab: TO = { al: "center", col: GREY }, rows: [string, number, TO, number][] = [];
  if (sp.hall) rows.push([h.name || "影廳", h.name ? 11.5 : 11, { ...lab, w: h.name ? 700 : 400 }, 0], [h.no + h.unit, sp.no ? 24 : 44, { w: 700, al: "center", col: sp.no ? INK : G }, G_LAB]);
  if (sp.no) rows.push(["座位", 11, lab, sp.hall ? 24 : 0], [(sp.row || "") + sp.no + (sp.row ? "" : "號"), 48, { w: 700, al: "center", col: G }, G_LAB + 1]);
  const ms = rows.map(([t, z, o]) => { const q = fit(c, t, z, o, m), k = ink(c, t, q, o); return { q, h: k.a + k.d }; });
  let ty = cy - ms.reduce((n, k, i) => n + k.h + rows[i][3], 0) / 2;
  rows.forEach(([t, , o, g], i) => { ty = top(c, t, cx, ty + g, ms[i].q, o); });
  return [W, H, { x: SX }];
};

/** 百老匯：橫式紙卡、深藍抬頭、大「刻」浮水印、片名、右邊深藍副券把影廳放到最大 */
const broad: Draw = (c, sp) => {
  const W = 540, SX = W - 132, X = 26, IW = SX - X * 2, A = "#2d3a4f", h = hallOf(sp);
  // 副券放什麼：影廳 → 座位 → 日期；放在副券的左邊就不再寫
  const big = sp.hall ? "hall" : sp.no ? "seat" : "day";
  const [, H] = atLeast(280, (more) => {
    box(c, 0, 0, W, MAXH, "#fbfbf8"); fiber(c, W, MAXH);
    tx(c, "刻", SX - 18, 262, 220, { w: 700, col: "rgba(45,58,79,.045)", al: "right" });
    box(c, 0, 0, SX, 42, A);
    mid(c, HEAD, X, 21, 13, { w: 700, ls: 3, col: "#fff" });
    let y = para(c, sp.title, X, 64, big === "day" ? 40 : 32, { w: 700 }, IW, 2, 1.22);
    y = sub(c, sp, X, y, IW, { up: true });
    if (verRate(sp)) y = para(c, verRate(sp), X, y + 9, 12, { col: GREY }, IW, 2);
    y += 24 + more;
    y = cells(c, y, [{ x: X, l: "日期", v: big === "day" ? [["", 1]] : dayV(sp, 18) }, { x: big === "day" ? X : X + 118, l: "時間", v: [[sp.time, 26, { w: 700, col: A }]] },
      { x: sp.time ? X + 222 : X + 118, l: "座位", v: [[big === "hall" ? seatTxt(sp) : "", 18, { w: 700 }]], max: IW - 222 }]);
    y = para(c, sp.place, X, y + (big === "day" && !sp.time ? 0 : 18), 15, { w: 600 }, IW, 2);
    return [W, note(c, X, y + 14, IW, { one: true }) + 18];
  });
  box(c, SX, 0, W - SX, H, A);
  line(c, SX + 3, 14, SX + 3, H - 14, "rgba(255,255,255,.7)", 1.5, PERF);
  const cx = SX + (W - SX) / 2 + 2, m = W - SX - 30, t: TO = { w: 700, al: "center", col: "#fff" };
  const lab = big === "hall" ? h.name || "影廳" : big === "seat" ? "座位" : yw(sp), v = big === "hall" ? h.no : big === "seat" ? (sp.row || "") + sp.no : md(sp);
  const z = fit(c, v, big === "hall" ? 104 : 60, { w: 700 }, m, 18), a = ink(c, v, z, { w: 700 }).a, y0 = (H - a - 24) / 2;
  top(c, lab, cx, y0, 12.5, { ...t, w: h.name ? 700 : 400, max: m }); top(c, v, cx, y0 + 24, z, t);
  return [W, H, { x: SX + 3 }];
};

/** 光點華山：直式、左右兩條底片齒孔、片名用細字放到最大、墨綠色點綴 */
const film: Draw = (c, sp) => {
  const W = 360, S2 = 24, X = S2 + 22, IW = W - X * 2, A = "#2e6b57", K = "#1f2523", P = "#f7f5ef", none = !sp.time && !sp.hall && !sp.no;
  const [, H, cut] = atLeast(330, (more) => {
    box(c, 0, 0, W, MAXH, P); fiber(c, W, MAXH);
    mid(c, "片刻", X, 38, 15, { w: 700, ls: 5, col: A }); mid(c, "觀影紀念票", W - X, 38, 12, { ls: 3, col: "#555", al: "right" });
    line(c, X, 58, W - X, 58, A, 1.2);
    let y = para(c, sp.title, X, 84, none ? 48 : 38, {}, IW, 3, 1.26);
    y = sub(c, sp, X, y, IW, { size: 13, col: A, gap: 12 }) + G_SEC + more;
    const half = X + IW / 2 + 4;
    y = cells(c, y, [{ x: X, l: "日期", v: dayV(sp, 20) }, { x: half, l: "時間", v: [[sp.time, 20, { w: 700, col: A }]] }]);
    if (sp.hall || sp.no) y = cells(c, y + G_ROW, [{ x: X, l: "影廳", v: [[hallTxt(sp), 18, { w: 700 }]], max: IW / 2 - 8 }, { x: sp.hall ? half : X, l: "座位", v: [[seatTxt(sp), 18, { w: 700 }]], max: IW / 2 - 4 }]);
    if (verRate(sp)) y = para(c, verRate(sp), X, y + 16, 12, { col: GREY }, IW, 2);
    const [h, cy] = tail(c, sp, X, y, W, IW, { x0: S2, x1: W - S2 });
    return [W, h, { y: cy }];
  });
  box(c, 0, 0, S2, H, K); box(c, W - S2, 0, S2, H, K);
  // 齒孔從撕線往上下排：缺口那一段留完整的黑邊
  c.fillStyle = P;
  const hole = (y: number) => { if (y < 6 || y > H - 14) return; rrect(c, 7, y, 10, 8, 2); c.fill(); rrect(c, W - 17, y, 10, 8, 2); c.fill(); };
  for (let y = cut!.y! + 15; y < H; y += 18) hole(y);
  for (let y = cut!.y! - 23; y > 0; y -= 18) hole(y);
  return [W, H, cut];
};

/** 喜樂時代：紅色抬頭、放映時間特大放正中間、整張置中 */
const joy: Draw = (c, sp) => {
  const W = 340, X = 24, IW = W - X * 2, R = "#aa3333", M = W / 2;
  box(c, 0, 0, W, MAXH, "#fbfaf6"); fiber(c, W, MAXH); box(c, 0, 0, W, 44, R);
  mid(c, HEAD, M, 22, 14, { w: 700, ls: 4, al: "center", col: "#fff" });
  let y = top(c, sp.time ? `${sp.date} ${wk(sp)}` : yw(sp), M, 70, 15, { w: 700, al: "center", col: "#555" });
  y = top(c, sp.time || md(sp), M, y + 16, 72, { w: 700, al: "center", col: R }) + 22;
  line(c, M - 88, y, M + 88, y, R, 1.5);
  y = para(c, sp.title, M, y + 24, 26, { w: 700, al: "center" }, IW, 2, 1.25);
  y = sub(c, sp, M, y, IW, { up: true, al: "center" });
  // 三欄照內容分寬度，每邊至少留 14；版本太長就自己一行
  let cols: [string, string][] = [["影廳", hallTxt(sp)], ["座位", seatTxt(sp)], ["版本・分級", verRate(sp)]].filter((x) => x[1]) as [string, string][], own = "";
  const cw = (l: [string, string][]) => l.map((x) => Math.max(widthOf(c, x[1], 16, { w: 700 }), widthOf(c, x[0], 11, { ls: 1 })) + 30), sum = (a: number[]) => a.reduce((p, q) => p + q, 0);
  if (cols.length > 1 && sum(cw(cols)) > IW + 16 && verRate(sp)) { cols = cols.filter((x) => x[0] !== "版本・分級"); own = verRate(sp); }
  if (cols.length) {
    const ws = cw(cols), k = Math.min(1, (IW + 16) / sum(ws)); let x = M - (sum(ws) * k) / 2;
    y += 26;
    const la = ink(c, "座位", 11).a, b = y + la + G_LAB + ink(c, "廳", 16, { w: 700 }).a;
    cols.forEach(([l, v], i) => { const w = ws[i] * k; if (i) line(c, x, y - 1, x, b + 3, "rgba(0,0,0,.18)", 1); tx(c, l, x + w / 2, y + la, 11, { al: "center", col: GREY, ls: 1 }); tx(c, v, x + w / 2, b, 16, { w: 700, al: "center", max: w - 14 }); x += w; });
    y = b + 2;
  }
  if (own) y = para(c, own, M, y + 16, 12.5, { al: "center", col: GREY }, IW, 2);
  const [h, cut] = tail(c, sp, M, y, W, IW, { al: "center" });
  return [W, h, { y: cut }];
};

/** 高雄環球：整張水藍、座位放在大白圓裡 */
const kh: Draw = (c, sp) => {
  const W = 340, X = 24, IW = W - X * 2, D = "#1d4a66", r = 80, list = spots(sp), h = hallOf(sp);
  box(c, 0, 0, W, MAXH, "#9CCBE6"); fiber(c, W, MAXH, 0.06);
  top(c, HEAD, X, 28, 13, { w: 700, ls: 3, col: D });
  let y = para(c, sp.title, X, 64, 30, { w: 700, col: D }, IW, 2, 1.25);
  y = sub(c, sp, X, y, IW, { up: true, col: D });
  if (verRate(sp)) y = para(c, verRate(sp), X, y + 9, 12, { col: D }, IW, 2);
  const cy = y + 26 + r, M = W / 2;
  c.fillStyle = "#ffffff"; c.beginPath(); c.arc(M, cy, r, 0, Math.PI * 2); c.fill();
  c.save(); c.strokeStyle = D; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.arc(M, cy, r - 8, 0, Math.PI * 2); c.stroke(); c.restore();
  const T: TO = { w: 700, al: "center", col: D };
  // 圓裡的兩、三行一起上下置中，寬度照那個高度的弦長
  const rows: [string, number, TO, number][] = !list.length ? [[md(sp), 44, { ...T, col: INK }, 122], [yw(sp), 13, T, 100]]
    : sp.no ? [...(h.name ? [[h.name, 12, T, 84] as [string, number, TO, number]] : []), ...(sp.hall ? [[h.no + h.unit, 18, T, 100] as [string, number, TO, number]] : [["座位", 13, T, 90] as [string, number, TO, number]]), [(sp.row || "") + sp.no + (sp.row ? "" : "號"), sp.row ? 54 : 46, { ...T, col: INK }, 108]]
      : [[h.name || "影廳", 13, T, 96], [h.no + (/^\d+$/.test(h.no) ? "" : h.unit), 58, { ...T, col: INK }, 118]];
  const ms = rows.map(([s, z, o, m]) => { const q = fit(c, s, z, o, m), k = ink(c, s, q, o); return { q, a: k.a, d: k.d }; }), gap = rows.length > 2 ? 8 : 12, H0 = ms.reduce((n, m) => n + m.a + m.d, 0) + gap * (rows.length - 1);
  let ty = cy - H0 / 2;
  rows.forEach(([s, , o], i) => { tx(c, s, M, ty + ms[i].a, ms[i].q, o); ty += ms[i].a + ms[i].d + gap; });
  y = cy + r;
  if (list.length) y = cells(c, y + 24, [{ x: X, l: "日期", v: dayV(sp, 20, { w: 700, col: D }) }, { x: X + IW / 2 + 6, l: "時間", v: [[sp.time, 24, { w: 700, col: D }]] }], D);
  else if (sp.time) y = cells(c, y + 24, [{ x: X, l: "時間", v: [[sp.time, 24, { w: 700, col: D }]] }], D);
  const [H, cut] = tail(c, sp, X, y + (list.length || sp.time ? 0 : 4), W, IW, { col: D, note: D, rule: "rgba(29,74,102,.55)" });
  return [W, H, { y: cut }];
};

/** 秀泰：直式紙卡、上半紫色色塊把影廳放到最大 */
const cut: Draw = (c, sp) => {
  const W = 340, X = 24, IW = W - X * 2, A = "#551D88", BH = 176, B = BH - 28, w: TO = { w: 700, col: "#fff" }, h = hallOf(sp);
  box(c, 0, 0, W, MAXH, "#fbfbf8"); fiber(c, W, MAXH); box(c, 0, 0, W, BH, A);
  top(c, HEAD, X, 26, 13, { ...w, ls: 3 });
  if (sp.hall) {
    const us = 20, u = h.unit ? widthOf(c, h.unit, us, w) + 5 : 0, z = fit(c, h.no, 100, w, IW - u - (sp.time ? 122 : 108), 18);
    tx(c, h.unit, W - X, B, us, { ...w, al: "right" });
    const nw = tx(c, h.no, W - X - u, B, z, { ...w, al: "right" });
    if (h.name) tx(c, h.name, W - X - u - Math.min(nw, widthOf(c, h.name, 12, w)), B - ink(c, h.no, z, w).a - 9, 12, w);
    if (sp.time) { tx(c, `${md(sp)} ${wk(sp)}`, X, B - 42, 16, w); tx(c, sp.time, X, B, 38, w); }
    else { tx(c, md(sp), X, B - 24, 34, w); tx(c, yw(sp), X, B, 13, w); }
  } else {
    tx(c, sp.time || md(sp), W - X, B, 72, { ...w, al: "right" });
    if (sp.time) tx(c, md(sp), X, B - 24, 22, w);
    tx(c, sp.time ? wk(sp) : sp.date.slice(0, 4), X, sp.time ? B : B - 24, sp.time ? 14 : 20, w);
    if (!sp.time) tx(c, wk(sp), X, B, 14, w);
  }
  let y = para(c, sp.title, X, BH + 26, 30, { w: 700 }, IW, 2, 1.25);
  y = sub(c, sp, X, y, IW, { up: true });
  // 版本太長（「SCREENX 3D INFINITY VISION 英語」）：座位旁邊放不下就自己一行
  const own = !!sp.no && widthOf(c, verRate(sp), 16, { w: 700 }) > IW / 2 - 6;
  if (sp.no || verRate(sp)) y = cells(c, y + 24, [{ x: X, l: "座位", v: [[seatTxt(sp), 20, { w: 700 }]] }, { x: sp.no ? X + IW / 2 + 6 : X, l: "版本・分級", v: [[own ? "" : verRate(sp), 16, { w: 700 }]], max: sp.no ? IW / 2 - 6 : IW }]);
  if (own) y = para(c, verRate(sp), X, y + 14, 12.5, { col: GREY }, IW, 2);
  const [H, cy] = tail(c, sp, X, y, W, IW);
  return [W, H, { y: cy }];
};
/** 共用 card 這個代號的五間：各自一款 */
const card: Draw = (c, sp) => (sp.opt === "wm" ? broad : sp.opt === "film" ? film : sp.opt === "joy" ? joy : sp.opt === "kh" ? kh : cut)(c, sp);

/** 台中日日新：黃底、紅橘細框和四角裝飾、整張置中 */
const rixin: Draw = (c, sp) => {
  const W = 350, M = W / 2, IW = W - 64, R = "#d8431f", BG = "#ede46a", B = "#23408f", F = 12;
  box(c, 0, 0, W, MAXH, BG);
  let y = top(c, HEAD, M, 38, 14, { w: 700, al: "center", ls: 4, col: B });
  y = para(c, sp.title, M, y + 26, sp.time || sp.no ? 34 : 44, { w: 700, al: "center" }, IW, 2, 1.24);
  y = sub(c, sp, M, y, IW, { al: "center", col: "#4d4a1c" }) + 20;
  line(c, M - 60, y, M + 60, y, R, 1.5);
  y = top(c, sp.time ? `${md(sp)} ${wk(sp)}　${sp.time}` : `${md(sp)}`, M, y + 20, sp.time ? 24 : 30, { w: 700, al: "center", max: IW });
  if (!sp.time) y = top(c, yw(sp), M, y + 9, 13, { w: 700, al: "center" });
  if (sp.hall || sp.no) y = seatPara(c, sp, M, y + 16, 20, { w: 700, al: "center" }, IW);
  if (verRate(sp)) y = para(c, verRate(sp), M, y + 14, 12, { al: "center", col: "#4d4a1c" }, IW, 2);
  const [h, cy] = tail(c, sp, M, y, W, IW, { al: "center", rule: R, x0: 10, x1: W - 10, note: "#4d4a1c" }), H = h + 14;
  // 紅框：四角收成圓弧，撕線兩端斷開讓給缺口
  c.save(); c.strokeStyle = R; c.lineWidth = 2;
  const q = 20, r = W - F, b = H - F;
  for (const s of [1, 0]) { // 左右兩邊各一段上、一段下
    const x = s ? F : r, k = s ? 1 : -1;
    c.beginPath(); c.moveTo(M, F); c.lineTo(x + k * q, F); c.arc(x, F, q, s ? 0 : Math.PI, Math.PI / 2, !s); c.lineTo(x, cy - 15); c.stroke();
    c.beginPath(); c.moveTo(x, cy + 15); c.lineTo(x, b - q); c.arc(x, b, q, -Math.PI / 2, s ? 0 : Math.PI, !s); c.lineTo(M, b); c.stroke();
  }
  c.restore();
  return [W, H, { y: cy }];
};

/** 台中親親：白底片名、下半一大塊深藍紫把場次放到最大 */
const qin: Draw = (c, sp) => {
  const W = 340, X = 24, IW = W - X * 2, B = "#2f2f7a", w: TO = { w: 700, col: "#fff" };
  box(c, 0, 0, W, MAXH, "#ffffff"); fiber(c, W, MAXH, 0.03);
  let y = top(c, HEAD, X, 26, 13, { w: 700, ls: 3, col: B });
  y = para(c, sp.title, X, y + 24, 32, { w: 700 }, IW, 2, 1.25);
  y = sub(c, sp, X, y, IW);
  if (verRate(sp)) y = para(c, verRate(sp), X, y + 9, 12, { col: GREY }, IW, 2);
  const y0 = y + 26, v = sp.time || md(sp);
  const seat = [hallTxt(sp), seatTxt(sp)].filter(Boolean), info = [sp.time ? `${md(sp)} ${wk(sp)}` : yw(sp), ...seat];
  // 日期、影廳、座位一行放得下就一行，放不下影廳座位換到第二行
  const rows = widthOf(c, info.join("　"), 16, w) <= IW ? [info.join("　")] : [info[0], seat.join("　")];
  const paint = () => {
    let z = y0 + 28;
    const vw = widthOf(c, v, 72, w); tx(c, v, X - 2, z + ink(c, v, 72, w).a, 72, w);
    if (sp.time) tx(c, "場", X + vw + 6, z + ink(c, v, 72, w).a, 18, w);
    z += ink(c, v, 72, w).a + 20;
    for (const s of rows) z = top(c, s, X, z, 16, { ...w, max: IW }) + 10;
    return z - 10 + 26;
  };
  const cy = paint(); box(c, 0, y0, W, cy - y0, B); paint();
  line(c, 14, cy - 1.5, W - 14, cy - 1.5, "rgba(255,255,255,.75)", 1.5, PERF);
  y = para(c, sp.place, X, cy + G_TAIL, 15, { w: 600 }, IW, 2);
  return [W, note(c, X, y + 12, IW) + G_END, { y: cy }];
};

/** 花蓮鐵道：米橘色格紋、片名一行幾個字排成特大字、藍色日期時間 */
const hualien: Draw = (c, sp) => {
  const W = 330, M = W / 2, IW = W - 48, B = "#23459c";
  // 短片名：一行兩、三個字排開；先在「：」空格斷，標點不單獨佔一格
  const t = sp.title.trim(), latin = /[A-Za-z]{3}/.test(t), segs = t.split(/[：:\s]+/).filter(Boolean), n = Array.from(segs.join("")).length;
  let ls: string[] = [], fs = 40, sp1 = 12;
  if (!latin && n <= 12 && segs.every((s) => Array.from(s).length <= 5) && segs.length <= 3) { ls = segs; if (segs.some((s) => Array.from(s).length > 4)) { fs = 36; sp1 = 8; } if (n <= 2) { fs = 64; sp1 = 18; } }
  else if (!latin && n <= 10 && segs.length === 1 && !/[，。、！？・「」《》…]/.test(t)) { const a = Array.from(t), per = Math.ceil(n / (n > 8 ? 3 : 2)); for (let i = 0; i < n; i += per) ls.push(a.slice(i, i + per).join("")); }
  else { sp1 = 0; [ls, fs] = wrap(c, t, 30, { w: 700 }, IW, 3); }
  box(c, 0, 0, W, MAXH, "#ead3ad");
  for (let x = 0; x < W; x += 22) box(c, x, 0, 2, MAXH, "rgba(255,255,255,.22)");
  for (let y = 0; y < MAXH; y += 22) box(c, 0, y, W, 2, "rgba(255,255,255,.22)");
  let y = top(c, HEAD, M, 30, 14, { w: 700, al: "center", ls: 3 }) + 32;
  const a = ink(c, "國" + ls[0], fs, { w: 700 }).a, lh = fs * (sp1 ? 1.32 : 1.25);
  ls.forEach((l, i) => tx(c, l, M, y + a + i * lh, fs, { w: 700, al: "center", ls: sp1 }));
  y += a + (ls.length - 1) * lh + ink(c, ls[ls.length - 1], fs, { w: 700 }).d;
  y = sub(c, sp, M, y, IW, { al: "center", col: "#4f4534", gap: 14 }) + 32;
  y = sp.time ? top(c, sp.time, M, y, 30, { w: 700, al: "center", ls: 4, col: B }) : top(c, md(sp), M, y, 30, { w: 700, al: "center", ls: 2, col: B });
  y = top(c, sp.time ? `${sp.date} ${wk(sp)}` : yw(sp), M, y + 11, 14, { w: 700, al: "center", col: B });
  if (sp.hall || sp.no) y = seatPara(c, sp, M, y + 16, 17, { w: 700, al: "center" }, IW);
  if (verRate(sp)) y = para(c, verRate(sp), M, y + 12, 12, { al: "center", col: "#4f4534" }, IW, 2);
  const [H, cy] = tail(c, sp, M, y, W, IW, { al: "center", note: "#4f4534", rule: "rgba(0,0,0,.4)" });
  return [W, H, { y: cy }];
};

/** 威秀：熱感紙、廳／排／號三格深藍反白 */
const vieshow: Draw = (c, sp) => {
  const W = 340, X = 22, IW = W - X * 2, A = "#1d2c5e", list = spots(sp), n = list.length || 1;
  box(c, 0, 0, W, MAXH, "#fbfaf6"); thermal(c, W, MAXH);
  mid(c, HEAD, X, 27, 13, { w: 700, ls: 3, col: A });
  if (list.length && sp.time) mid(c, `${md(sp)} ${wk(sp)}`, W - X, 27, 13, { w: 700, col: A, al: "right" });
  line(c, X, 46, W - X, 46, A, 2);
  let y = para(c, sp.title, X, 68, 28, { w: 700 }, IW, 2, 1.25);
  const tags = [sp.ver, rateLong(sp)].filter(Boolean) as string[];
  if (tags.length) {
    y += 14; let x = X;
    for (const t of tags) { const z = fit(c, t, 12, { w: 700 }, IW - 14), tw = widthOf(c, t, z, { w: 700 }) + 14; if (x > X && x + tw > W - X) { x = X; y += 28; } box(c, x, y, tw, 22, undefined, A, 1.3); mid(c, t, x + tw / 2, y + 11, z, { w: 700, al: "center", col: A }); x += tw + 8; }
    y += 22;
  }
  y += 22;
  const BH = list.some((s) => s.name) ? 122 : 108;
  c.fillStyle = A; rrect(c, X, y, IW, BH, 6); c.fill();
  if (list.length) {
    bigCells(c, list, X, IW / n, y + BH - (BH > 110 ? 49 : 46), 54, { col: "#fff", unit: "#fff", below: 23, pad: 22 });
    for (let i = 1; i < n; i++) line(c, X + (IW / n) * i, y + 14, X + (IW / n) * i, y + BH - 14, "rgba(255,255,255,.35)", 1.2);
  } else {
    const t: TO = { w: 700, al: "center", col: "#fff" }, p = ink(c, md(sp), 54, t), q = ink(c, yw(sp), 12.5, t), y0 = y + (BH - p.a - p.d - q.a - q.d - 9) / 2;
    top(c, yw(sp), W / 2, top(c, md(sp), W / 2, y0, 54, t) + 9, 12.5, t);
  }
  y += BH;
  if (sp.time || list.length) y = cells(c, y + 24, sp.time ? [{ x: X, l: "放映時間", v: [[sp.time, 30, { w: 700, col: A }]] }] : [{ x: X, l: "放映日期", v: dayV(sp, 24) }]);
  const [H, cy] = tail(c, sp, X, y, W, IW);
  return [W, H, { y: cy }];
};

/** 樂聲：熱感紙、中段整條藍底把廳排號一行放到最大、下面藍色欄位名對齊 */
const lux: Draw = (c, sp) => {
  const W = 340, X = 22, IW = W - X * 2, B = "#2b4fa8", list = spots(sp), w: TO = { w: 700, col: "#fff" };
  box(c, 0, 0, W, MAXH, "#fbfaf6"); thermal(c, W, MAXH);
  top(c, HEAD, X, 24, 13, { w: 700, ls: 3, col: B });
  let y = para(c, sp.title, X, 58, 28, { w: 700 }, IW, 2, 1.25);
  y = sub(c, sp, X, y, IW) + 24;
  const named = list.some((s) => s.name), BH = named ? 122 : 104; let b = y + (named ? 88 : 74);
  box(c, 0, y, W, BH, B);
  if (list.length) {
    // 一行接著排、左右撐滿內容寬度：號碼 60、單位 15
    let z = 60;
    const segW = (s: Spot) => widthOf(c, s.v, z, w) + (s.u ? 6 + widthOf(c, s.u, 15, w) : 0), all = () => list.reduce((p, s) => p + segW(s), 0);
    while (z > 18 && all() + 16 * (list.length - 1) > IW) z -= 1;
    const ca = Math.max(...list.map((s) => ink(c, s.v, z, w).a)); b = y + (BH + ca + (named ? 18 : 0)) / 2;
    const gap = list.length > 1 ? (IW - all()) / (list.length - 1) : 0; let x = X;
    for (const s of list) { const k = tx(c, s.v, x, b, z, w); if (s.u) tx(c, s.u, x + k + 6, b, 15, w); if (s.name) tx(c, s.name, x, b - ink(c, s.v, z, w).a - 9, 12, w); x += segW(s) + gap; }
  } else { const k = tx(c, md(sp), X, b, 60, w); tx(c, yw(sp), X + k + 12, b, 15, w); }
  y += BH + 24;
  const LB = 72;
  for (const [l, v, big] of [["放映日期", list.length ? `${sp.date} ${wk(sp)}` : "", 0], ["放映時間", sp.time, 1], ["版本分級", verRate(sp), 0]] as [string, string, number][]) {
    if (!v) continue;
    const base = y + ink(c, "國", 15).a; tx(c, l, X, base, 13, { w: 700, col: B });
    y = big ? (tx(c, v, X + LB, base, 20, { w: 700 }), base) : para(c, v, X + LB, y, 15, {}, IW - LB, 2, 1.35);
    y += 14;
  }
  if (list.length || sp.time || verRate(sp)) y -= 14; else y -= 6;
  const cy = y + G_CUT; line(c, 14, cy, W - 14, cy, "rgba(0,0,0,.35)", 1.5, PERF);
  y = cy + G_TAIL;
  tx(c, "觀影地點", X, y + ink(c, "國", 15).a, 13, { w: 700, col: B });
  y = para(c, sp.place, X + LB, y, 15, { w: 600 }, IW - LB, 2, 1.35);
  return [W, note(c, X, y + 14, IW) + G_END, { y: cy }];
};

/** 新光：窄長的熱感紙、紅色抬頭、座位直疊放到最大 */
const skm: Draw = (c, sp) => {
  const W = 260, X = 22, IW = W - X * 2, R = "#c8102e", h = hallOf(sp);
  const [, H, cy] = atLeast(sp.hall || sp.no ? 442 : 372, (more) => {
    box(c, 0, 0, W, MAXH, "#fbfaf6"); thermal(c, W, MAXH); box(c, 0, 0, W, 56, R);
    mid(c, HEAD, X, 28, 14, { w: 700, ls: 3, col: "#fff" });
    let y = para(c, sp.title, X, 82, 28, { w: 700 }, IW, 3, 1.25);
    y = sub(c, sp, X, y, IW) + G_SEC + more;
    const big = (parts: Seg[]) => { const p = runFit(c, parts, IW), a = runA(c, p); run(c, X - 2, y + a, p); y += a + runD(c, p); };
    if (sp.hall || sp.no) {
      if (h.name) y = top(c, h.name, X, y, 13, { w: 700, max: IW }) + 9;
      if (sp.hall && sp.no) y = top(c, h.no + h.unit, X, y, 26, { w: 700, max: IW }) + 14;
      const t: TO = { w: 700, col: R };
      big(sp.no ? [...(sp.row ? [[sp.row, 72, t], [" ", 16, t], ["排", 16, t], ["  ", 16]] as Seg[] : []), [sp.no, 72, t], [" ", 16, t], ["號", 16, t]] : [[h.no, 72, t], [" ", 18, t], [h.unit, 18, t]]);
      y = top(c, `${sp.date} ${wk(sp)}　${sp.time}`.trim(), X, y + 26, 15, { w: 700, max: IW });
    } else {
      y = top(c, yw(sp), X, y, 14, { w: 700 }) + 12;
      big([[md(sp), 72, { w: 700, col: R }]]);
      if (sp.time) y = top(c, sp.time, X, y + 24, 26, { w: 700 });
    }
    if (verRate(sp)) y = para(c, verRate(sp), X, y + 11, 12.5, { col: GREY }, IW, 2);
    const [q, cut] = tail(c, sp, X, y, W, IW);
    return [W, q, { y: cut }];
  });
  return [W, H, cy];
};

/** 台鋁：熱感紙、時間放到最大、右側直排主標、撕線下整塊反白 */
const mld: Draw = (c, sp) => {
  const W = 320, X = 22, SX = W - 46, IW = SX - X - 18, K = "#1c1c1e", none = !sp.time;
  const [, H, cy] = atLeast(330, (more) => {
    box(c, 0, 0, W, MAXH, "#fafaf8"); thermal(c, W, MAXH);
    let y = para(c, sp.title, X, 30, 30, { w: 700 }, IW, 3, 1.25);
    y = sub(c, sp, X, y, IW) + 26 + more;
    const v = sp.time || md(sp), z = 60, a = ink(c, v, z, { w: 700 }).a, k = tx(c, v, X - 2, y + a, z, { w: 700 });
    tx(c, none ? sp.date.slice(0, 4) : md(sp), X + k + 10, y + a - 21, 15, { w: 700 }); tx(c, wk(sp), X + k + 10, y + a, 15, { w: 700 });
    y += a;
    const rows = [["影廳：", hallTxt(sp)], ["座位：", seatTxt(sp)], ["版本：", verRate(sp)]].filter((x) => x[1]), lw = widthOf(c, "座位：", 14);
    if (!rows.length) y += ink(c, v, z, { w: 700 }).d;
    if (rows.length) { y += 24; for (const [l, t] of rows) { const s = l === "版本：" ? 14 : 18, base = y + ink(c, "國", 18).a; tx(c, l, X, base, 14); y = l === "版本：" ? para(c, t, X + lw, base - ink(c, "國" + t, 14).a, s, {}, IW - lw, 2, 1.4) + 12 : (tx(c, t, X + lw, base, s, { w: 700, max: IW - lw }), base + 13); } y -= 10; }
    const cut = y + G_CUT;
    box(c, 0, cut, W, MAXH, K);
    y = para(c, sp.place, X, cut + G_TAIL, 15, { w: 600, col: "#fff" }, W - X * 2, 2);
    return [W, note(c, X, y + 12, W - X * 2, { col: "#d6d6da" }) + G_END, { y: cut }];
  });
  line(c, 14, cy!.y! + 1.5, W - 14, cy!.y! + 1.5, "rgba(255,255,255,.75)", 1.5, PERF);
  line(c, SX, 26, SX, cy!.y! - 22, "rgba(0,0,0,.3)", 1);
  vtx(c, HEAD, SX + 21, 30, 13, { w: 700 }, 6);
  return [W, H, cy];
};

/** in89：橫式、左白右紫灰網點，右邊反白把座位放到最大 */
const in89: Draw = (c, sp) => {
  const W = 600, LW = 352, X = 26, IW = LW - X - 26, list = spots(sp), h = hallOf(sp);
  // 左邊的內容先量高度
  const left = (more: number): [number, number] => {
    let y = para(c, sp.title, X, 32, list.length ? 32 : 40, { w: 700 }, IW, 2, 1.24);
    y = sub(c, sp, X, y, IW) + 26 + more;
    y = list.length ? (() => { const p: Seg[] = [...dayV(sp, 22), ...(sp.time ? [["　", 14], [sp.time, 22, { w: 700, col: "#6d5b78" }]] as Seg[] : [])], a = runA(c, p); run(c, X, y + a, p); return y + a; })() : sp.time ? top(c, sp.time, X, y, 26, { w: 700, col: "#6d5b78" }) : y - 20;
    y = para(c, sp.place, X, y + 20, 15, { w: 600 }, IW, 2);
    if (verRate(sp)) y = para(c, verRate(sp), X, y + 10, 12, { col: GREY }, IW, 2);
    return [W, note(c, X, y + 20, IW - 40) + 22];
  };
  let more = 0, H = left(0)[1]; if (H < 270) { more = 270 - H; H = 270; }
  const g = c.createLinearGradient(LW, 0, W, H); g.addColorStop(0, "#7a6886"); g.addColorStop(1, "#675572");
  box(c, 0, 0, W, MAXH, g);
  const cx = LW + (W - LW) / 2, m = W - LW - 48;
  // 網點只畫在上下兩邊，有字的地方不畫
  for (let x = 4.5; x < W; x += 9) for (let y = 4.5; y < H; y += 9) { const q = Math.abs(y - H / 2) / (H / 2); c.fillStyle = `rgba(255,255,255,${(0.34 * Math.max(0, q - 0.62) / 0.38).toFixed(3)})`; c.beginPath(); c.arc(x, y, 1.4, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = "#fff"; c.beginPath(); c.moveTo(0, 0); c.lineTo(LW, 0); c.lineTo(LW, H - 44); c.ellipse(LW - 86, H - 44, 86, 44, 0, 0, Math.PI / 2); c.lineTo(0, H); c.closePath(); c.fill();
  left(more);
  line(c, LW + 3, 14, LW + 3, H - 14, "rgba(255,255,255,.7)", 1.5, PERF);
  const T: TO = { w: 700, al: "center", col: "#fff" };
  const rows: [string, number, TO][] = [[HEAD, 13, { ...T, ls: 3 }]];
  if (!list.length) rows.push([md(sp), 72, T], [yw(sp), 15, T]);
  else if (sp.no) { if (h.name) rows.push([h.name, 13, T]); if (sp.hall) rows.push([h.no + h.unit, 24, T]); rows.push([(sp.row || "") + sp.no, 76, T], [sp.row ? "排・號" : "號", 13, T]); if (sp.row) rows.pop(); }
  else rows.push([h.name || "影廳", 14, T], [h.no, 76, T]);
  const ms = rows.map(([s, z, o]) => { const q = fit(c, s, z, o, m), k = ink(c, s, q, o); return { q, a: k.a, d: k.d }; });
  const gaps = rows.map((_, i) => (i === 0 ? 0 : i === 1 ? 34 : 14)), all = ms.reduce((n, k, i) => n + k.a + k.d + gaps[i], 0);
  let y = (H - all) / 2;
  rows.forEach(([s, , o], i) => { y += gaps[i]; tx(c, s, cx, y + ms[i].a, ms[i].q, o); y += ms[i].a + ms[i].d; });
  return [W, H, { x: LW + 3 }];
};

/** 美麗華大直：接近方形的熱感紙、上下藍色齒邊、影廳／排／座位一行大字 */
const miramar: Draw = (c, sp) => {
  const W = 480, X = 28, IW = W - X * 2, B = "#2f55c8", list = spots(sp).map((s) => ({ ...s, u: s.u === "廳" ? "影廳" : s.u === "號" ? "座位" : s.u }));
  const teeth = (y: number) => { const n = 25, w = 12, g = 6; c.fillStyle = B; for (let i = 0; i < n; i++) c.fillRect((W - (n * w + (n - 1) * g)) / 2 + i * (w + g), y, w, 6); };
  box(c, 0, 0, W, MAXH, "#fdfdfb"); thermal(c, W, MAXH); teeth(0);
  let y = top(c, HEAD, X, 30, 13, { w: 700, ls: 3, col: B }) + 24;
  if (sp.ver) y = para(c, sp.ver, X, y, 12.5, { w: 700, col: GREY }, IW, 2) + 9;
  y = para(c, sp.title, X, y, 32, { w: 700 }, IW, 2, 1.24);
  y = sub(c, sp, X, y, IW) + 24;
  const named = list.some((s) => s.name), BH = named ? 116 : 96, b = y + (named ? 88 : 72);
  line(c, X, y, W - X, y, B, 2); line(c, X, y + BH, W - X, y + BH, B, 2);
  if (list.length) {
    let z = 64; const t: TO = { w: 700 }, u: TO = { w: 700, col: B }, wOf = (s: Spot) => widthOf(c, s.v, z, t) + (s.u ? 7 + widthOf(c, s.u, 17, u) : 0), all = () => list.reduce((p, s) => p + wOf(s), 0);
    while (z > 18 && all() + 22 * (list.length - 1) > IW) z -= 1;
    const gap = list.length > 1 ? (IW - all()) / (list.length - 1) : 0; let x = X;
    for (const s of list) { const k = tx(c, s.v, x, b, z, t); tx(c, s.u, x + k + 7, b, 17, u); if (s.name) tx(c, s.name, x, b - ink(c, s.v, z, t).a - 9, 12, u); x += wOf(s) + gap; }
  } else { const k = tx(c, md(sp), X, b, 64, { w: 700 }); tx(c, yw(sp), X + k + 14, b, 17, { w: 700, col: B }); }
  y += BH + 22;
  const L: Cell[] = ([["放映日期", list.length ? `${sp.date} ${wk(sp)}` : ""], ["放映時間", sp.time], ["級數", rateLong(sp)]] as [string, string][]).filter((x) => x[1]).map(([l, v]) => ({ x: 0, l, v: [[v, 18, { w: 700 }]] as Seg[] }));
  const xs = L.length === 3 ? [0, 186, 320] : [0, 186]; L.forEach((q, i) => { q.x = X + xs[i]; });
  y = L.length ? cells(c, y, L, B) : y - 22;
  const cy = y + G_CUT + (L.length ? 0 : 2); line(c, 14, cy, W - 14, cy, "rgba(0,0,0,.35)", 1.5, PERF);
  y = cells(c, cy + G_TAIL, [{ x: X, l: "觀影地點", v: [[sp.place, 17, { w: 700 }]], max: IW }], B);
  y = note(c, X, y + 14, IW, { one: true }) + 26;
  teeth(y - 6);
  return [W, y, { y: cy }];
};

/** 哈拉（2025 年版）：橫式紙卡、紫粉漸層星空底、半透明資訊框放片名、右邊副券放座位 */
const halar: Draw = (c, sp) => {
  const W = 600, SX = W - 120, X = 38, P0 = 16, PW = SX - 32, IW = PW - 44, K = "#3d2f6b", list = spots(sp);
  const rw = sp.rating ? widthOf(c, sp.rating, 13, { w: 700 }) + 14 : 0;
  const body = (more: number): number => {
    let y = para(c, sp.title, X, 88, list.length || sp.time ? 38 : 46, { w: 700, col: "#231a45" }, IW, 2, 1.24);
    y = sub(c, sp, X, y, IW, { size: 13, col: "#3a3a4e" }) + 26 + more;
    if (list.length || sp.time) { const p: Seg[] = [...(list.length ? dayV(sp, 24, { w: 700, col: "#231a45" }) : []), ...(sp.time ? [[list.length ? "　" : "", 16], [sp.time, 24, { w: 700, col: "#231a45" }]] as Seg[] : [])], a = runA(c, p); run(c, X, y + a, p); y += a + 16; }
    const a = ink(c, "國", 15).a, base = y + a, w = tx(c, sp.place, X, base, 15, { w: 600, max: sp.ver ? IW - rw - 24 : IW - rw - 12 });
    y = base + 1;
    if (sp.ver) { if (w + 16 + widthOf(c, sp.ver, 13) < IW - rw - 16) tx(c, sp.ver, X + w + 14, base, 13, { col: "#3a3a4e" }); else y = para(c, sp.ver, X, y + 9, 12.5, { col: "#3a3a4e" }, IW - rw - 12, 2); }
    return y + 22; // 資訊框的下緣
  };
  let more = 0, pb = body(0); if (pb < 246) { more = 246 - pb; pb = 246; }
  const H = Math.round(pb + 44), g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#e2bfe0"); g.addColorStop(0.45, "#b7a5e4"); g.addColorStop(1, "#a9d6ee");
  box(c, 0, 0, W, MAXH, g);
  // 星點：大小、亮度不一，只畫在沒有字的地方
  const rnd = seed(41), star = (x: number, y: number) => { const k = rnd(); c.fillStyle = `rgba(255,255,255,${(0.4 + rnd() * 0.5).toFixed(2)})`; c.beginPath(); c.arc(x, y, k > 0.9 ? 1.7 : k > 0.6 ? 1 : 0.55, 0, Math.PI * 2); c.fill(); };
  for (let i = 0; i < 170; i++) { const x = rnd() * W, y = rnd() * H; if (y > pb + 6 && x < SX || y < 60 && x < 232) continue; star(x, y); }
  mid(c, "片刻", X - 1, 34, 24, { w: 700, ls: 5, col: K }); mid(c, "觀影紀念票", X + 74, 34, 13, { ls: 3, col: K });
  c.fillStyle = "rgba(255,255,255,.55)"; rrect(c, P0, 62, PW, pb - 62, 14); c.fill();
  body(more);
  if (rw) { box(c, P0 + PW - 22 - rw, pb - 22 - 22, rw, 22, "rgba(255,255,255,.7)", K); mid(c, sp.rating, P0 + PW - 22 - rw / 2, pb - 22 - 11, 13, { w: 700, al: "center", col: K }); }
  note(c, X, pb + (H - pb - 9) / 2, PW - 40, { one: true, col: "#2e2352" });
  line(c, SX, 14, SX, H - 14, "rgba(35,26,69,.55)", 1.5, DASH);
  const px = SX + 14, pw = W - SX - 28, cx = px + pw / 2; c.fillStyle = "rgba(255,255,255,.55)"; rrect(c, px, 18, pw, H - 36, 10); c.fill();
  // 副券：廳、排、號由上往下疊，每行數字大、單位小
  const t: TO = { w: 700, col: "#231a45" };
  if (!list.length) { mid(c, md(sp), cx, H / 2 - 10, 27, { ...t, al: "center", max: pw - 16 }); mid(c, yw(sp), cx, H / 2 + 17, 11.5, { ...t, al: "center", max: pw - 10 }); }
  else {
    const step = 60, y0 = H / 2 - (step * (list.length - 1)) / 2;
    list.forEach((s, i) => { const u = s.u ? widthOf(c, s.u, 13, t) + 4 : 0, z = fit(c, s.v, 36, t, pw - 14 - u, 12), a = ink(c, s.v, z, t).a, b = y0 + i * step + a / 2 + (s.name ? 6 : 0), w = widthOf(c, s.v, z, t) + u; tx(c, s.v, cx - w / 2, b, z, t); if (u) tx(c, s.u, cx + w / 2, b, 13, { ...t, al: "right" }); if (s.name) tx(c, s.name, cx, b - a - 7, 10.5, { ...t, al: "center", max: pw - 8 }); if (i) line(c, px + 12, y0 + (i - 0.5) * step, px + pw - 12, y0 + (i - 0.5) * step, "rgba(61,47,107,.25)", 1); });
  }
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
/** 海報票輸出成限時動態 9:16（1080×1920，單位 360×640）。上面留 52：IG 的頭像和名字蓋到 50（使用者實測的對齊線，2026-12-30）；
 *  下面留 35：留言列從 607 開始，也不會被留言泡泡蓋住 */
const STORY = { w: 360, h: 640, top: 52, bot: 35, side: 20, min: 276 };
/** 海報票（徽章「第五場」）：整張海報不裁、盡量大，下面是抬頭、片名、場次、貼文（最多 SAY 行）或留白；底是同一張海報的模糊版
 *  （使用者選的 B 版，2026-12-30：沒有撕線和缺口，不印模擬那一句）。字越多海報越小、但永遠完整；票縮到 min 寬就不再縮，
 *  改成海報四周留一圈票面。沒有海報就用放映機的光束 */
const SAY = 3, SAY_Z = 11.5, SAY_LH = 16.5;
const poster: Draw = (c, sp, im) => {
  const max = STORY.h - STORY.top - STORY.bot;
  let r = posterAt(c, sp, im, STORY.w - STORY.side * 2);
  for (let P = STORY.w - STORY.side * 2 - 4; r[1] > max && P >= 120; P -= 4) r = posterAt(c, sp, im, P);
  return r;
};
const posterAt = (c: C, sp: StubSpec, im: Parameters<Draw>[2], P: number): ReturnType<Draw> => {
  const W = P >= STORY.min - 12 ? P : STORY.min, X = 16, IW = W - X * 2, dim = "#b9c8f5", T: TO = { col: MOON_T }, p = im && im[0];
  box(c, 0, 0, W, MAXH, MOON);
  const m = p ? (W - P) / 2 : 0, mt = Math.min(m, 16), IH = Math.round(mt + (p ? (P * p.height) / p.width : P * 1.4));
  if (p) cover(c, p, m, mt, P, IH - mt);
  else {
    // 放映機的光：從右上角打出來的幾道光，往左下散開
    const g = c.createLinearGradient(W, 0, 0, IH); g.addColorStop(0, "#2c4fa8"); g.addColorStop(0.6, "#17307a"); g.addColorStop(1, MOON);
    box(c, 0, 0, W, IH, g);
    c.save(); c.beginPath(); c.rect(0, 0, W, IH); c.clip();
    for (const [a, b, k] of [[-0.12, 0.2, 0.1], [0.05, 0.5, 0.08], [0.34, 0.86, 0.07], [0.72, 1.3, 0.05]]) { c.beginPath(); c.moveTo(W - 34, 34); c.lineTo(W - 34 - Math.cos(a) * 700, 34 + Math.sin(a) * 700); c.lineTo(W - 34 - Math.cos(b) * 700, 34 + Math.sin(b) * 700); c.closePath(); c.fillStyle = `rgba(200,218,255,${k})`; c.fill(); }
    c.restore();
    c.fillStyle = "rgba(234,240,255,.95)"; c.beginPath(); c.arc(W - 34, 34, 7, 0, Math.PI * 2); c.fill();
    for (const r of [14, 22]) { c.beginPath(); c.arc(W - 34, 34, r, 0, Math.PI * 2); c.strokeStyle = "rgba(234,240,255,.35)"; c.lineWidth = 1.2; c.stroke(); }
    const f = c.createLinearGradient(0, IH - 90, 0, IH); f.addColorStop(0, "rgba(16,37,95,0)"); f.addColorStop(1, MOON); c.fillStyle = f; c.fillRect(0, IH - 90, W, 91);
    const [ls, sz] = wrap(c, sp.title, Array.from(sp.title).length <= 4 ? 64 : 46, { w: 700 }, IW, 4), lh = sz * 1.24;
    ls.forEach((l, i) => tx(c, l, X, IH - 26 - (ls.length - 1 - i) * lh, sz, { w: 700, ...T }));
  }
  let y = IH + 11, b = top(c, HEAD, X, y, 9.5, { w: 700, ls: 1, col: dim });
  if (sp.s) stars(c, W - X - (12 * 5 + 12), (y + b) / 2, 12, sp.s, MOON_T);
  y = p ? para(c, sp.title, X, b + 8, 16.5, { w: 700, ...T }, IW, 2, 1.26) : b;
  // 場次：一行放得下就一行（版本有位子才印），放不下分兩行
  const when = [sp.date, wk(sp), sp.time].filter(Boolean).join(" "), seat = [hallTxt(sp), seatTxt(sp, "")].filter(Boolean).join(" ");
  const dot = (l: string[]) => l.filter(Boolean).join("・"), fits = (l: string, z: number) => widthOf(c, l, z) <= IW;
  const one = [dot([when, sp.place, seat, sp.ver]), dot([when, sp.place, seat])], hit = one.flatMap((l) => [10.5, 10].map((z) => [l, z] as [string, number])).find(([l, z]) => fits(l, z));
  if (hit) y = top(c, hit[0], X, y + 7, hit[1], { col: dim });
  else { y = top(c, dot([when, seat]), X, y + 7, 10.5, { col: dim, max: IW }); y = top(c, fits(dot([sp.place, sp.ver]), 10.5) ? dot([sp.place, sp.ver]) : sp.place, X, y + 5, 10.5, { col: dim, max: IW }); }
  if (sp.say) {
    const ls = clip(c, sp.say, SAY_Z, IW, SAY), a = ink(c, "國", SAY_Z).a;
    ls.forEach((l, i) => tx(c, l, X, y + 8 + a + i * SAY_LH, SAY_Z, T));
    y += 8 + a + (ls.length - 1) * SAY_LH;
  } else if (sp.room) y += 6 + SAY * SAY_LH;
  return [W, y + 12, {}];
};
/** 照寬度換行、最多 n 行，放不下的收成「…」（不縮字） */
function clip(c: C, s: string, z: number, maxW: number, n: number): string[] {
  const t = Array.from(s.replace(/\s+/g, " ").trim());
  for (let k = t.length; k > 0; k--) {
    const r = breakLines(c, k === t.length ? t.join("") : t.slice(0, k).join("").replace(/[\s，、。；：,.;:]+$/u, "") + "…", z, {}, maxW, n);
    if (r) return r.ls;
  }
  return [];
}
/** 海報票的底：同一張海報縮到很小再一倍一倍放大就是模糊的（Safari 的畫布沒有 filter），蓋一層深藍讓票浮出來 */
function backdrop(o: C, W: number, H: number, p: Img) {
  o.fillStyle = "#0a1537"; o.fillRect(0, 0, W, H);
  if (!p) return;
  let w = 18, h = 32, cur = document.createElement("canvas"); cur.width = w; cur.height = h;
  const c0 = cur.getContext("2d"); if (!c0) return;
  cover(c0, p, 0, 0, w, h);
  while (w * 2 < W) { const nx = document.createElement("canvas"); nx.width = w *= 2; nx.height = h *= 2; const n = nx.getContext("2d"); if (!n) return; n.imageSmoothingEnabled = true; n.imageSmoothingQuality = "high"; n.drawImage(cur, 0, 0, w, h); cur = nx; }
  o.imageSmoothingEnabled = true; o.imageSmoothingQuality = "high"; o.drawImage(cur, 0, 0, W, H);
  const g = o.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(10,21,55,.6)"); g.addColorStop(1, "rgba(10,21,55,.82)"); o.fillStyle = g; o.fillRect(0, 0, W, H);
}
/** 典藏款（會員）：黑卡、燙金字，右上角一圈圈的金線。不屬於任何影城 */
const gold: Draw = (c, sp) => {
  const W = 330, X = 28, IW = W - X * 2, D = "#cfae74", T: TO = { w: 700, col: "#fff3d6" }, X2 = X + IW * 0.56, none = !sp.time && !sp.hall && !sp.no;
  // 燙金：斜的一道一道亮暗；換行後每行錯開，不會排成直條
  const foil = (dx: number) => { const G = c.createLinearGradient(X + dx, 0, W - X + dx, 60); for (const [p, k] of [[0, "#b98a3d"], [.24, "#ffe9b0"], [.46, "#cf9a4c"], [.66, "#fff2c9"], [.88, "#c08f45"]] as [number, string][]) G.addColorStop(p, k); return G; };
  const [, H, cy] = atLeast(420, (more) => {
    const bg = c.createLinearGradient(0, 0, W, 560); bg.addColorStop(0, "#2a2526"); bg.addColorStop(.45, "#100d0f"); bg.addColorStop(1, "#1d191b");
    c.fillStyle = bg; c.fillRect(0, 0, W, MAXH);
    for (let r = 14; r < 330; r += 14) { c.beginPath(); c.arc(W, 0, r, Math.PI / 2, Math.PI); c.strokeStyle = `rgba(232,194,122,${(0.36 * (1 - r / 340)).toFixed(3)})`; c.lineWidth = 1; c.stroke(); }
    top(c, HEAD, X, 28, 14, { w: 700, ls: 1, col: foil(0) });
    let y = 100 + more;
    const [ls, sz] = wrap(c, sp.title, none ? 48 : 36, { w: 700 }, IW, 3), a = ink(c, "國" + ls[0], sz, { w: 700 }).a;
    ls.forEach((l, i) => tx(c, l, X, y + a + i * sz * 1.26, sz, { w: 700, col: foil(-i * 34) }));
    y += a + (ls.length - 1) * sz * 1.26 + ink(c, ls[ls.length - 1], sz, { w: 700 }).d;
    y = sub(c, sp, X, y, IW, { col: D, gap: 12, size: 12.5 }) + 8;
    const long = !!sp.ver && widthOf(c, sp.ver, 16, T) > IW * 0.56 - 12;
    const rows: [string, string][][] = [[["日期", `${sp.date} ${wk(sp)}`], ["時間", sp.time]], [["影廳", hallTxt(sp)], ["座位", seatTxt(sp)]], ...(long ? [[["版本", sp.ver]] as [string, string][], [["分級", rateLong(sp)]] as [string, string][]] : [[["版本", sp.ver], ["分級", rateLong(sp)]] as [string, string][]])];
    for (const r of rows) { const on = r.filter((x) => x[1]); if (on.length) y = cells(c, y + G_ROW, on.map(([l, v], i) => ({ x: i ? X2 : X, l, v: [[v, 16, T]] as Seg[], max: on.length > 1 ? (i ? IW * 0.44 : IW * 0.56 - 12) : IW })), D); }
    const [h, cut] = tail(c, sp, X, y, W, IW, { col: "#fff3d6", note: "#c9ad78", rule: "rgba(232,194,122,.5)", place: 17 });
    return [W, h, { y: cut }];
  });
  return [W, H, cy];
};

/** 顏色加深（票面底色跟著當月徽章，字才看得清楚） */
const deep = (hex: string, k: number): string => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
/** 雙片票（每月限定）：左邊兩部片的海報，右邊當月徽章，三欄都是「圖＋下面的字」；下面撕線和必印的說明 */
const duo: Draw = (c, sp, im) => {
  const W = 560, X = 26, list = sp.five || [], m = sp.mon!, w = 152, h = 219, T: TO = { col: "#fff" }, D = "#d3dcf7", BG = deep(m.c, 0.5);
  box(c, 0, 0, W, MAXH, BG);
  let y = top(c, HEAD, X, 26, 13, { w: 700, ls: 2, col: D });
  y = top(c, m.name, X, y + 13, 26, { w: 700, ls: 1, ...T, max: W - X * 2 }) + 20;
  const y0 = y, tz = 14, wraps = list.map((f) => wrap(c, f.title, tz, { w: 700 }, w, 2)), lines = Math.max(1, ...wraps.map((q, i) => (im && im[i] ? q[0].length : 1)));
  let bot = y0;
  list.forEach((f, i) => {
    const x = X + i * (w + 18), p = im && im[i], a = ink(c, "國", tz, { w: 700 }).a, ty = y0 + h + 13;
    c.save(); rrect(c, x, y0, w, h, 7); c.clip();
    // 沒有海報：片名寫在格子裡，下面就不再寫一次
    if (p) cover(c, p, x, y0, w, h); else { box(c, x, y0, w, h, deep(m.c, 0.82)); para(c, f.title, x + 14, y0 + 18, 22, { w: 700, ...T }, w - 28, 5, 1.32); }
    c.restore();
    if (p) wraps[i][0].forEach((l, j) => tx(c, l, x, ty + a + j * 19, wraps[i][1], { w: 700, ...T }));
    const dy = im && im.some(Boolean) ? ty + a + (lines - 1) * 19 + 9 : ty;
    bot = Math.max(bot, top(c, f.day, x, dy, 13, { col: D }));
  });
  // 徽章：跟畫面上同一個圖案（badge.ts 的外形和 path）；放在右欄正中間
  const bx = X + 2 * (w + 18), room = W - X - bx, k = room / 84, sx = bx - 8 * k, sy = y0 + (h - 84 * k) / 2 - 8 * k;
  c.save(); c.translate(sx, sy); c.scale(k, k);
  c.fillStyle = m.c; c.fill(new Path2D(STAMP)); c.strokeStyle = "rgba(255,255,255,.28)"; c.lineWidth = 0.8; c.stroke(new Path2D(STAMP));
  c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 1.4; rrect(c, 17, 17, 66, 66, 2); c.stroke();
  c.save(); c.translate(29, 19); c.scale(1.75, 1.75); c.strokeStyle = "#fff"; c.lineWidth = 1.7; c.lineCap = c.lineJoin = "round"; c.stroke(new Path2D(m.p)); c.restore();
  c.restore();
  tx(c, `${m.y}・${m.m}月`, sx + 50 * k, sy + 76 * k, 11.2 * k, { w: 700, al: "center", ...T });
  if (sp.who) top(c, sp.who, bx + room / 2, y0 + h + 13, 14, { w: 700, al: "center", ...T, max: room });
  const cy = bot + G_CUT;
  line(c, 14, cy, W - 14, cy, "rgba(255,255,255,.5)", 1.5, DASH);
  return [W, note(c, X, cy + 18, W - X * 2, { one: true, col: D }) + 18, { y: cy }];
};
const DRAW: Record<string, Draw> = { gold, poster, duo, halar, plain, eslite, amb, wide, card, rixin, qin, hualien, vieshow, lux, skm, mld, in89, miramar };

/** 畫一張紀念票：先畫在暫存畫布上量出大小，再放到有留白和陰影的底圖上 */
export async function stubCard(sp: StubSpec, font: (text: string) => Promise<void>, load?: (url: string) => Promise<Img>, withImg = true): Promise<Blob | null> {
  await font(JSON.stringify(sp) + STUB_NOTE + "片刻觀影紀念票放映時間日期地點座位版本分級廳排號樓場次別級數券種寫過的第部片前五連雙票模擬根僅供紀念不能用於入兌換或作為購證明星期大直副・：（）—…週座位影廳場排放映日期保普遍保護輔限制…MOVIETIMEMEMORIALTICKET");
  const tmp = document.createElement("canvas"); tmp.width = 660 * S; tmp.height = MAXH * S;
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
  // 海報票固定 9:16，票放在上下留白的正中間；其他款照票的大小加一圈留白
  const story = sp.kind === "poster", cv = document.createElement("canvas"); cv.width = story ? STORY.w * S : W + PAD * 2 * S; cv.height = story ? STORY.h * S : H + PAD * 2 * S;
  const ox = Math.round((cv.width - W) / 2), oy = story ? Math.round(STORY.top * S + Math.max(0, (STORY.h - STORY.top - STORY.bot) * S - H) / 2) : PAD * S;
  const o = cv.getContext("2d"); if (!o) return null;
  if (story) backdrop(o, cv.width, cv.height, im[0] || null); else { o.fillStyle = "#e9e9ee"; o.fillRect(0, 0, cv.width, cv.height); }
  o.save(); o.shadowColor = story ? "rgba(0,0,0,.45)" : "rgba(0,0,0,.22)"; o.shadowBlur = 12 * S; o.shadowOffsetY = 2 * S; o.drawImage(sh, ox, oy); o.restore();
  try { return await new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png")); } catch (_) { return withImg && im.length ? stubCard(sp, font, load, false) : null; } // 海報讓畫布不能匯出：不放海報再畫一次
}
