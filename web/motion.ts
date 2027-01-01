// 網頁版的動態：只補「看得懂發生什麼事」的那幾下，其他一律馬上換好，不讓人等。規則在 DESIGN.md「動態」。
// 做法：包住 src/ui.ts 的 __render，比對重畫前後差在哪裡再補動畫；畫面本身、內容、點擊都照原本的走，動畫拿掉 App 一樣能用。
//  - 彈簧：Motion 的 spring（只用它算每一格的位置，交給瀏覽器播；放開手時接著手指的速度走）
//  - 數字：NumberFlow（只在推噓、喜歡的數字變動的那一下蓋上去，平常還是一般文字：旁白、複製、測試都讀得到）
import { spring } from "motion";
import NumberFlow, { canAnimate } from "number-flow";

const w = window as any, still = matchMedia("(prefers-reduced-motion:reduce)");
const EASE = "cubic-bezier(.32,.72,0,1)"; // 跟 src/ui.ts 的 --ease 同一條

/** 從 from 到 to 的彈簧，每 1/60 秒一格。v = 放開時的速度（px／毫秒）、s = 大約幾秒到位、bounce = 0 不回彈 */
const springTo = (from: number, to: number, v = 0, s = 0.3, bounce = 0): number[] => {
  const g = spring({ keyframes: [from, to], velocity: v * 1000, visualDuration: s, bounce, restDelta: Math.abs(to - from) / 200, restSpeed: 10 }), out: number[] = [];
  for (let t = 0; t < 1000; t += 1000 / 60) { const x = g.next(t); out.push(x.value); if (x.done) break; }
  out[out.length - 1] = to;
  return out;
};
const msOf = (f: number[]) => Math.round(((f.length - 1) * 1000) / 60);
/** 面板拉完放開、片單拖完放下（src/ui.ts）：位置從 from 走到 to。不播（減少動態、差太少）就回傳 0，由呼叫的地方直接放好 */
w.__glide = (el: HTMLElement, from: number, to: number, v = 0, s = 0.3): number => {
  if (still.matches || Math.abs(from - to) < 1) return 0;
  const all = springTo(from, to, v, s).map((y) => Math.max(0, y)), n = all.findIndex((y) => Math.abs(y - to) < 1.5); // 不衝過頭：面板往上衝會露出底下的縫；剩最後一點點就算到了，不讓人等
  const f = [...all.slice(0, n < 0 ? all.length : n), to];
  if (f.length < 2) return 0;
  el.animate(f.map((y) => ({ transform: `translateY(${y}px)` })), { duration: msOf(f) });
  return msOf(f);
};
/** 手指又抓住了：停掉還在跑的動畫，回傳現在停在哪裡（接著從這裡拉） */
w.__catch = (el: HTMLElement): number => {
  const y = new DOMMatrix(getComputedStyle(el).transform).m42;
  el.getAnimations().forEach((a) => a.cancel());
  return y;
};
/** 放下的那一列：從手放開的地方滑進新的位置（可正可負） */
w.__land = (el: HTMLElement, off: number): void => {
  if (still.matches || Math.abs(off) < 1) return;
  const f = springTo(off, 0, 0, 0.22);
  el.animate(f.map((y) => ({ transform: `translateY(${y}px)`, zIndex: 2, background: "var(--card)", position: "relative" })), { duration: msOf(f) });
};

// ── 收起來的面板、確認框、小選單：畫面已經換好了，原本那一份的影子滑下去／淡掉 ──
const shadowOf = (e: HTMLElement): HTMLElement => {
  const c = e.cloneNode(true) as HTMLElement, a = e.querySelectorAll<HTMLElement>("*"), b = c.querySelectorAll<HTMLElement>("*");
  a.forEach((x, i) => { if (x.tagName === "TEXTAREA" || (x.tagName === "INPUT" && (x as HTMLInputElement).type !== "file")) (b[i] as HTMLInputElement).value = (x as HTMLInputElement).value; });
  for (const x of [c, ...Array.from(b)]) for (const k of x.getAttributeNames()) if (/^(data-|on|id$|name$|autofocus|aria-live|role$)/.test(k)) x.removeAttribute(k); // 只剩樣子：點不到、讀不到、表單也收不到
  c.setAttribute("aria-hidden", "true"); c.setAttribute("inert", "");
  return c;
};
type Left = { kind: string; el: HTMLElement; bg?: HTMLElement; src: HTMLElement; tops: [number, number][] };
const KIND: [string, RegExp][] = [[".sh", /class="sh[ "]/], [".dlg-wrap", /class="dlg-wrap[ "]/], [".fp-m", /class="fp-m[ "]/], [".pf-menu", /class="po-menu pf-menu[ "]/]];
/** 新的畫面裡沒有它了才複製（平常一個字都不多做） */
const leaving = (root: HTMLElement, html: string): Left[] => {
  const out: Left[] = [];
  for (const [kind, re] of KIND) {
    const src = root.querySelector<HTMLElement>(kind);
    if (!src || re.test(html) || src.hasAttribute("data-shut")) continue; // data-shut：已經用手指拉下去了
    const el = shadowOf(src), prev = src.previousElementSibling as HTMLElement | null, tops: [number, number][] = [];
    if (kind === ".sh") src.querySelectorAll("*").forEach((x, i) => { if (x.scrollTop) tops.push([i, x.scrollTop]); });
    if (/^\.(fp-m|pf-menu)$/.test(kind)) { const r = src.getBoundingClientRect(); el.style.cssText += `;position:fixed;margin:0;right:auto;bottom:auto;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; }
    out.push({ kind, el, src, tops, bg: kind === ".sh" && prev?.classList.contains("sh-bg") ? shadowOf(prev) : undefined });
  }
  return out;
};
// 影子放在自己的圖層（shadow root）：App 到處用 document.querySelector(".sh,.dlg-wrap…") 判斷「有沒有面板開著」，
// 影子不可以被找到，不然剛收起來那一下不能返回、不能下拉，鍵盤收起時還會去改它的高度
let gone: HTMLElement[] = [], looks: CSSStyleSheet[] | null = null;
const layer = (): { host: HTMLElement; box: HTMLElement } | null => {
  try {
    if (!looks) { const make = (css: string) => { const s = new CSSStyleSheet(); s.replaceSync(css); return s; }; looks = [make(Array.from(document.head.querySelectorAll("style")).map((s) => s.textContent || "").join("\n")), make("*,*::before,*::after{animation:none!important;transition:none!important;pointer-events:none!important}")]; }
    const host = document.createElement("div"), box = document.createElement("div"), root = host.attachShadow({ mode: "open" });
    root.adoptedStyleSheets = looks; host.className = "ghost"; host.setAttribute("aria-hidden", "true"); box.className = document.documentElement.className; box.style.display = "contents"; // 文字放大（.fs1、.fs2）的排法跟著
    root.append(box); return { host, box };
  } catch (_) { return null; } // Safari 16.3 以前沒有 adoptedStyleSheets：直接收掉，跟原本一樣
};
const leave = (l: Left): void => {
  const on = layer(), sheet = l.kind === ".sh", ms = sheet ? 280 : 140;
  if (!on) return;
  if (l.bg) on.box.append(l.bg); on.box.append(l.el); document.body.append(on.host); gone.push(on.host);
  const kids = l.tops.length ? l.el.querySelectorAll("*") : null;
  for (const [i, y] of l.tops) if (kids![i]) kids![i].scrollTop = y;
  const fade = (e: HTMLElement) => e.animate({ opacity: [1, 0] }, { duration: ms, easing: "ease-out", fill: "forwards" });
  if (sheet) { l.el.animate({ transform: ["none", "translateY(100%)"] }, { duration: ms, easing: EASE, fill: "forwards" }); if (l.bg) fade(l.bg); } else fade(l.el);
  setTimeout(() => { on.host.remove(); gone = gone.filter((e) => e !== on.host); }, ms);
};

// ── 底部頁籤：選到的那塊底色滑過去（iPhone App 用系統自己的，不播） ──
let tabAt: { id: string; x: number } | null = null, tabGo: { from: number[]; t: number } | null = null;
const tabs = (root: HTMLElement): void => {
  const on = root.querySelector<HTMLElement>(".tabbar .tab.on");
  if (!on || document.documentElement.classList.contains("ntab")) { if (!root.querySelector(".loading")) tabAt = tabGo = null; return; }
  const id = on.dataset.tab || "", x = on.offsetLeft, play = (at: number) => {
    const a = on.animate(tabGo!.from.map((v) => ({ transform: `translateX(${v}px)` })), { duration: msOf(tabGo!.from), pseudoElement: "::before" }); a.currentTime = at; };
  if (tabAt && tabAt.id !== id && !still.matches) { tabGo = { from: springTo(tabAt.x - x, 0, 0, 0.28, 0.12), t: performance.now() }; play(0); }
  else if (tabGo) { const at = performance.now() - tabGo.t; if (at >= msOf(tabGo.from)) tabGo = null; else if (!on.getAnimations({ subtree: true }).length) play(at); } // 滑到一半畫面又換了一次（讀取中 → 內容）：接著滑
  tabAt = { id, x };
};

// ── 剛點的那一顆：選起來彈一下、數字滾過去 ──
let tap: { el: HTMLElement; on: boolean; nums: [HTMLElement, string][]; at: number } | null = null;
document.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement).closest?.<HTMLElement>("#root [aria-pressed]");
  const box = el?.closest(".po-vote,.ls-like");
  tap = el ? { el, on: el.getAttribute("aria-pressed") === "true", at: Date.now(), nums: box ? Array.from(box.querySelectorAll<HTMLElement>(".po-v b,.ls-n")).map((n) => [n, n.textContent || ""]) : [] } : null;
}, true);
const rolling = new WeakMap<HTMLElement, () => void>();
const roll = (b: HTMLElement, from: number, to: number): void => {
  rolling.get(b)?.(); // 上一次還沒滾完又按了：先收乾淨，不然兩次的收尾會互相拆
  if (!canAnimate) return; // Safari 17.1 以前：數字直接換
  const mark = () => { const i = document.createElement("i"); i.style.cssText = "display:inline-block;width:0;height:0"; return i; };
  const wrap = document.createElement("span"), nf = new NumberFlow(), m1 = mark(), m2 = mark(), cs = getComputedStyle(b), color = cs.color;
  wrap.setAttribute("aria-hidden", "true"); wrap.style.cssText = `position:absolute;left:0;top:0;white-space:nowrap;pointer-events:none;color:${color}`;
  nf.transformTiming = nf.spinTiming = { duration: 420, easing: EASE }; nf.opacityTiming = { duration: 200, easing: "ease-out" };
  const was = b.getAttribute("style"); // 對齊基線：兩邊各放一個看不見的記號，量出差多少
  b.style.position = "relative"; if (cs.display === "inline") b.style.display = "inline-block";
  b.append(m1); wrap.append(m2, nf); b.append(wrap); nf.update(from);
  wrap.style.top = `${m1.getBoundingClientRect().bottom - m2.getBoundingClientRect().bottom}px`; m1.remove(); b.style.color = "transparent";
  nf.update(to);
  const t = setTimeout(() => end(), 460), end = () => { clearTimeout(t); rolling.delete(b); wrap.remove(); if (was === null) { b.getAttribute("style"); b.removeAttribute("style"); } /* 先讀再拿掉：Chrome 沒寫回屬性時只會清成空字串 */ else b.setAttribute("style", was); };
  rolling.set(b, end);
};
const tapped = (): void => {
  const t = tap;
  if (!t || !t.el.isConnected || still.matches) return;
  const on = t.el.getAttribute("aria-pressed") === "true";
  if (on === t.on) { if (Date.now() - t.at > 8000) tap = null; return; } // 還在等伺服器
  tap = null;
  const svg = t.el.querySelector("svg");
  if (on && svg) { const f = springTo(0.7, 1, 0, 0.26, 0.45); svg.animate(f.map((s) => ({ transform: `scale(${s})` })), { duration: msOf(f) }); }
  for (const [b, old] of t.nums) { const now = b.textContent || ""; if (b.isConnected && now !== old && /^-?\d+$/.test(old) && /^-?\d+$/.test(now)) roll(b, +old, +now); }
};

// ── 海報、照片：從網路讀、真的等了一下才到的，淡進來；很快就好、或已經看過的直接出現，不閃 ──
const asked = new WeakMap<HTMLImageElement, number>(), had = new Set<string>();
const images = (root: HTMLElement): void => { const now = performance.now(); root.querySelectorAll("img").forEach((i) => { if (i.complete) { if (i.naturalWidth) had.add(i.src); } else if (!asked.has(i)) asked.set(i, now); }); };
document.addEventListener("load", (e) => {
  const i = e.target as HTMLImageElement;
  if (i.tagName !== "IMG" || !i.src.startsWith("http")) return;
  const t = asked.get(i), first = !had.has(i.src); had.add(i.src);
  if (!first || t === undefined || still.matches || performance.now() - t < 120 || i.classList.contains("wait") || getComputedStyle(i).opacity !== "1") return;
  i.animate({ opacity: [0, 1] }, { duration: 200, easing: "ease-out" });
}, true);

/** src/ui.ts 的外殼載入完才有 __render：由 web/shim.ts 在 loadHTML 之後呼叫一次 */
export const withMotion = (draw: (html: string, to: number, soft?: number) => void) => (html: string, to: number, soft?: number): void => {
  const root = document.getElementById("root")!; let out: Left[] = [];
  try { if (!still.matches && !document.querySelector(".under")) out = leaving(root, html); } catch (e) { console.warn("motion", e); }
  draw(html, to, soft);
  try {
    if (out.length) { for (const e of gone) e.remove(); gone = []; for (const l of out) if (!root.querySelector(l.kind)) leave(l); }
    tabs(root); tapped(); images(root);
  } catch (e) { console.warn("motion", e); } // 動畫出錯不可以讓畫面停住
};
