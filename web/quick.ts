// 快速紀錄「一部一部滑」的那一塊（只有網頁版）：自己畫、自己接手勢，不等 App 重畫；狀態和存檔都在 App（src/main.tsx 的 quickApi）。規則在 docs/rules/record.md
import { quickHead, type QuickApi, type QuickFilm, type QuickState } from "../src/quick";
import { lucide } from "../src/icons";
import { esc } from "../src/jsx";
const KEYS = [["seen", "eye", "看過"], ["fav", "heart", "收藏"], ["watch", "bookmark", "待看"], ["list", "film-list", "片單"]] as const;
const G = globalThis as any, D = document;
const api = (): QuickApi => G.__qk, calm = () => !!G.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;
let box: HTMLElement | null = null, mem: QuickState | null = null, round = -1, hold = 0, ended = false;
const $ = <T extends HTMLElement>(q: string) => box!.querySelector<T>(q)!;
const say = (t: string) => { $(".qd-say").textContent = t; };
const img = (f: QuickFilm, near = true) => `<img src="https://image.tmdb.org/t/p/w500${f.p}" alt="" loading="${near ? "eager" : "lazy"}" decoding="async" draggable="false">`;
/** 請 App 開面板、確認框或換頁：走畫面上那顆藏起來的按鈕，跟一般按鈕同一條路 */
const op = (a: string) => { const i = D.querySelector<HTMLInputElement>("#root .qd-pg input[name=qkop]"), b = D.querySelector<HTMLElement>("#root .qd-pg .qd-op"); if (i && b) { i.value = a; b.click(); } };
const sumOf = (r: ReturnType<QuickApi["of"]>) => (r.s ? `${r.s} 分` : r.seen ? "看過" : r.watch ? "待看" : r.fav ? "" : r.lists ? "片單" : "");
const cover = () => !!D.querySelector(".sh,.dlg-wrap,.bx-un,.tour");

function build(s: QuickState): void {
  mem = s; round = s.round; ended = false;
  box!.innerHTML = `<div class="qd-bg" aria-hidden="true"></div><div class="qd-mid"><div class="qd-strip" tabindex="-1">${s.films.map((f, n) => `<section class="qd-sl" aria-label="${esc(f.t)}（${f.y}）"><button class="qd-po" data-to="${n}" tabindex="-1" aria-label="${esc(f.t)}">${img(f, Math.abs(n - s.i) < 3)}</button></section>`).join("")}<section class="qd-sl end" aria-label="這一輪結束"></section></div>
  <button class="qd-nv l" data-step="-1" aria-label="上一部"><i class="cv l" aria-hidden="true"></i></button><button class="qd-nv r" data-step="1" aria-label="下一部"><i class="cv r" aria-hidden="true"></i></button></div>
  <footer class="qd-foot"><div class="qd-acts">${KEYS.map(([k, ic, t]) => `<button class="qd-a q-${k}" data-k="${k}"><span class="qd-ic" aria-hidden="true">${lucide(ic, 34)}${lucide(ic + "!", 34, "on")}${k === "seen" ? lucide("star!", 34, "stf") : ""}</span><b>${t}</b></button>`).join("")}</div><div class="qd-two"></div><div class="qd-msg" role="status"></div></footer><div class="qd-say sr" aria-live="polite"></div>`;
  const st = $(".qd-strip"); let t = 0;
  st.addEventListener("scroll", () => { cancelAnimationFrame(t); t = requestAnimationFrame(() => {
    if (!box || !st.isConnected) return;
    if (performance.now() < hold) return void to(s.i, true);
    const c = st.scrollLeft + st.clientWidth / 2; let b = 0, d = 1e9;
    [...st.children].forEach((x, n) => { const e = Math.abs(mid(x as HTMLElement, st) - c); if (e < d) { d = e; b = n; } });
    if (b !== s.i) { api().go(b); draw(); }
  }); }, { passive: true });
  draw(); to(s.i, true); if (!s.round && !s.i) scrollTo(0, 0);
  if (s.first && !s.round && !s.i && !calm()) { s.first = false; st.classList.add("nudge"); st.addEventListener("animationend", () => st.classList.remove("nudge"), { once: true }); }
}
const mid = (x: HTMLElement, st: HTMLElement) => x.offsetLeft - st.offsetLeft + x.offsetWidth / 2;
function to(n: number, now = false): void {
  const st = $(".qd-strip"), x = st.children[Math.max(0, Math.min(st.children.length - 1, n))] as HTMLElement | undefined;
  if (x) st.scrollTo({ left: mid(x, st) - st.clientWidth / 2, behavior: now || calm() ? ("instant" as ScrollBehavior) : "smooth" });
}
/** 照 App 的狀態把按鈕、分數、訊息畫對（不動海報那一排） */
function draw(pop = ""): void {
  if (!box || !mem) return;
  const s = mem, a = api(), N = s.films.length, fin = s.i >= N, f = s.films[s.i];
  box.classList.toggle("fin", fin);
  box.querySelectorAll(".qd-sl").forEach((x, n) => { x.classList.toggle("now", n === s.i); const im = x.querySelector("img"); if (im && Math.abs(n - s.i) < 3) im.loading = "eager"; });
  const c = D.querySelector("#root .qd-pg .qd-n"); if (c) c.textContent = fin ? "" : `${s.i + 1} / ${N}`;
  ($(".qd-nv.l") as HTMLButtonElement).disabled = !s.i; ($(".qd-nv.r") as HTMLButtonElement).disabled = fin;
  // 片名在標題列（跟 App 畫的同一個格式）；背景換成這一部的光，總結留著最後一部的
  const bt = D.querySelector<HTMLElement>("#root .qd-pg .bar-title");
  if (bt) { const [t, y] = quickHead(s), k = t + y; if (bt.dataset.k !== k || bt.querySelector(".t")?.textContent !== t) { bt.dataset.k = k; bt.innerHTML = `<div class="t ${headSize(t)}">${esc(t)}</div>${y ? `<div class="s">${esc(y)}</div>` : ""}`; } }
  glow(s.films[Math.min(s.i, N - 1)]);
  const m = a.msg(), mb = $(".qd-msg"), key = m ? m.text + (m.act || "") : "";
  if (mb.dataset.k !== key) { mb.dataset.k = key; mb.className = "qd-msg" + (m && m.bad ? " bad" : ""); mb.innerHTML = m ? `<span>${esc(m.text)}</span>${m.act ? `<button data-do="${m.act}">${m.label}</button>` : ""}` : ""; }
  const two = $(".qd-two"); let rp = box.querySelector<HTMLElement>(".qd-rp");
  if (fin) { box.classList.remove("qd-pick"); if (!ended) { ended = true; end(s); } rp?.remove(); two.innerHTML = `<button class="btn ${s.more ? "secondary" : "primary"}" data-do="done">完成</button>${s.more ? '<button class="btn primary" data-do="next">再來 20 部</button>' : ""}`; return; }
  ended = false; two.innerHTML = "";
  const r = a.of(f);
  const at = D.activeElement as HTMLElement | null, was = box.classList.contains("qd-pick");
  box.classList.toggle("qd-pick", s.rating);
  if (!s.rating) { const back = rp?.contains(at); rp?.remove(); if (back) $(".qd-acts .q-seen").focus({ preventScroll: true }); }
  else {
    if (!rp) { rp = D.createElement("div"); rp.className = "qd-rp"; $(".qd-acts").after(rp); }
    const h = `<div class="cm-pick" role="group" aria-label="分數">${Array.from({ length: 10 }, (_, n) => `<button class="cm-num${r.s === n + 1 ? " on" : ""}" data-s="${n + 1}" aria-label="${n + 1} 分" aria-pressed="${r.s === n + 1}">${n + 1}</button>`).join("")}</div><div class="qd-rh"><button class="qd-cl" data-do="close" aria-label="收起分數"><i class="cv l" aria-hidden="true"></i></button><span>1 不推薦・10 必看</span><button data-do="${r.s ? "unrate" : "unseen"}">${r.s ? "取消評分" : "取消看過"}</button></div>`;
    if (rp.dataset.s !== String(r.s)) { rp.dataset.s = String(r.s); const n = at?.dataset?.s; rp.innerHTML = h; if (n) rp.querySelector<HTMLElement>(`[data-s="${n}"]`)?.focus(); }
    if (!was && at?.dataset?.k === "seen") rp.querySelector<HTMLElement>("[data-s]")?.focus({ preventScroll: true }); // 按鈕那一列換掉了：鍵盤、讀螢幕接到分數上
  }
  for (const b of box.querySelectorAll<HTMLElement>(".qd-acts .qd-a")) {
    const k = b.dataset.k as "seen" | "fav" | "watch" | "list", on = k === "list" ? r.lists > 0 : r[k], was = b.getAttribute("aria-pressed") === "true";
    b.setAttribute("aria-pressed", String(on));
    if (k === "seen") { b.querySelector("b")!.textContent = r.s ? `${r.s} 分` : "看過"; b.classList.toggle("rated", !!r.s); b.setAttribute("aria-label", r.s ? `看過，${r.s} 分` : "看過"); b.setAttribute("aria-expanded", String(s.rating)); }
    b.classList.toggle("pop", on && (pop === k || (pop === "list" && k === "list" && !was)));
  }
}
const headSize = (t: string) => (t.length > 20 ? "xlong" : t.length > 12 ? "long" : "");
/** 海報暈開的光：新的一張讀好才淡入，舊的淡出後拿掉；用最小的圖就夠 */
function glow(f?: QuickFilm): void {
  const g = box!.querySelector<HTMLElement>(".qd-bg"); if (!g || !f || g.dataset.p === f.p) return;
  g.dataset.p = f.p;
  const im = new Image(); im.alt = ""; im.decoding = "async";
  im.onload = () => { if (g.dataset.p !== f.p) return; const old = [...g.children]; g.append(im); void im.offsetWidth; im.classList.add("on"); setTimeout(() => old.forEach((x) => x.remove()), 700); };
  im.src = `https://image.tmdb.org/t/p/w92${f.p}`;
}
/** 沉浸頁（開始、滑片）：手機狀態列的字改成白的、瀏覽器上下的底色跟著變暗；離開就改回來 */
let dim = false;
function shade(on: boolean): void {
  if (on === dim) return; dim = on;
  D.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => { m.dataset.was ||= m.content; m.content = on ? "#0d0d10" : m.dataset.was; });
  try { G.Capacitor?.Plugins?.SystemBars?.setStyle({ style: on ? "DARK" : "DEFAULT" })?.catch?.(() => 0); } catch (_) {}
}
function end(s: QuickState): void {
  const a = api(), g = s.films.map((f, n) => ({ f, n, r: a.of(f) })).filter(({ r }) => r.seen || r.fav || r.watch || r.lists), c = (t: (r: (typeof g)[0]["r"]) => unknown) => g.filter((x) => t(x.r)).length;
  const part = ([["seen", "eye", "看過", c((r) => r.seen)], ["fav", "heart", "收藏", c((r) => r.fav)], ["star", "star", "評分", c((r) => r.s)], ["watch", "bookmark", "待看", c((r) => r.watch)], ["list", "film-list", "片單", c((r) => r.lists)]] as const).filter((x) => x[3]);
  $(".qd-sl.end").innerHTML = g.length
    ? `<h2>這一輪記了 ${g.length} 部</h2><div class="qd-sum">${part.map(([k, ic, t, n]) => `<span class="q-${k}">${lucide(ic + "!", 17)}${t} <b>${n}</b></span>`).join("")}</div><div class="qd-got">${g.map(({ f, n, r }) => `<button data-to="${n}" aria-label="${esc(f.t)}，${[sumOf(r), r.fav && "收藏"].filter(Boolean).join("，")}">${img(f)}<em>${r.fav ? lucide("heart!", 13) : ""}${sumOf(r)}</em></button>`).join("")}</div>`
    : `<h2>這一輪沒有記下電影</h2>${s.more ? "<p>換 20 部看看，也許有你看過的。</p>" : ""}`;
}
function tap(k: "seen" | "fav" | "watch" | "list"): void {
  const a = api(), f = mem!.films[mem!.i], go = a.tap(k);
  if (go) { op(go); return; }
  const r = a.of(f); draw(k);
  say(`${f.t}：${[r.seen && "看過", r.s && `${r.s} 分`, r.fav && "收藏", r.watch && "待看"].filter(Boolean).join("、") || "沒有紀錄"}`);
}
function score(n: number): void {
  const s = mem!, at = s.i; api().score(n); draw(); say(`${n} 分`);
  setTimeout(() => { if (mem === s && s.i === at && s.rating) { s.rating = false; draw("seen"); } }, calm() ? 0 : 420);
}
function act(d: string): void {
  if (d === "retry") api().retry();
  else if (d === "unseen") { api().unseen(); draw(); say("已從看過移除"); }
  else if (d === "close") { mem!.rating = false; draw(); }
  else if (d === "unrate") op("ask-rate");
  else if (d === "next") { api().next(); build(mem!); $(".qd-strip").focus({ preventScroll: true }); }
  else op(d); // mine、done
}
D.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest?.<HTMLElement>("#qk button"); if (!b || !box || !mem || !box.contains(b)) return;
  const d = b.dataset;
  if (d.k) tap(d.k as "seen"); else if (d.s) score(+d.s); else if (d.do) act(d.do); else if (d.step) to(mem.i + +d.step); else if (d.to && +d.to !== mem.i) to(+d.to);
});
D.addEventListener("keydown", (e) => {
  if (!box || !box.isConnected || !mem || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || cover()) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); to(mem.i + (e.key === "ArrowRight" ? 1 : -1)); }
  else if (e.key === "Escape") { if (mem.rating) { mem.rating = false; draw(); } else op("back"); }
});
// 轉向、改視窗大小時瀏覽器自己會捲：先不當成換片，捲回原本那一部
addEventListener("resize", () => { if (!box || !box.isConnected || !mem) return; hold = performance.now() + 300; to(mem.i, true); });
G.__qkDraw = () => { if (box && box.isConnected && mem) draw(); };
/** App 每次畫完叫一次：這一塊是空的（剛進來、從別頁返回）就畫，已經有的只把狀態對好 */
export function quickMount(): void {
  shade(!!D.querySelector("#root .qd-pg,#root .qd-st"));
  const el = D.querySelector<HTMLElement>("#root #qk"), s = el && G.__qk ? api().st() : null;
  if (!el || !s) { box = null; mem = null; return; }
  if (el !== box || !el.firstChild || mem !== s || round !== s.round) { box = el; build(s); } else { ended = false; draw("list"); }
}
