// 在瀏覽器裡執行：照 DESIGN.md 量版面。給 tools/design-check.mjs 用（文字被切掉、疊在一起由 textsize-measure.mjs 量）
// 回傳 bad（要修）和 note（要人看過截圖再決定）
export const design = () => {
  const bad = [], note = [], seen = new Set(), root = document.getElementById("root");
  const nm = (e) => (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : e.tagName.toLowerCase());
  const add = (list, k, e, more) => { const id = k + " " + nm(e); if (seen.has(id)) return; seen.add(id); list.push(`${id} ${more}「${(e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 12)}」`); };
  const shown = (e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && c.visibility !== "hidden" && +c.opacity > 0.05; };
  const px = (v) => parseFloat(v) || 0;

  // 1. 同一層的卡片左右要對在同一條線（--gut）
  const content = [...root.querySelectorAll(".content")].find(shown);
  if (content) {
    const b = content.getBoundingClientRect(), c = getComputedStyle(content), L = b.left + px(c.paddingLeft), R = b.right - px(c.paddingRight);
    for (const e of content.querySelectorAll(":scope>.group,:scope>.sec>.group,:scope>.field,:scope>.sec>.field,:scope>.seg")) {
      if (!shown(e)) continue; const r = e.getBoundingClientRect();
      if (Math.abs(r.left - L) > 1 || Math.abs(r.right - R) > 1) add(bad, "對齊", e, `左${(r.left - L).toFixed(1)} 右${(r.right - R).toFixed(1)}`);
    }
  }

  // 2. 可以點的東西：小於 28 要修；28～43 列出來（連同 ::after／::before 撐大的範圍一起算）
  for (const e of root.querySelectorAll("button,a[href],[role=button],input:not([type=hidden])")) {
    if (!shown(e) || e.closest("[aria-hidden=true]")) continue;
    let { width: w, height: h } = e.getBoundingClientRect();
    if (e.matches(".cr-n,.cr-more") || /^inline/.test(getComputedStyle(e).display) && [...e.parentElement.childNodes].some((k) => k.nodeType === 3 && k.data.trim())) continue; // 一段字裡的連結（演員名單、說明裡的網址）跟著行高走
    if (e.tagName === "INPUT" && e.closest("label,.field,.pw-time")) continue;
    for (const p of ["::before", "::after"]) { const s = getComputedStyle(e, p); if (s.content !== "none" && s.position === "absolute") { w = Math.max(w, px(s.width)); h = Math.max(h, px(s.height)); } }
    const m = Math.min(w, h); if (m < 27.5) add(bad, "太小", e, `${w.toFixed(0)}×${h.toFixed(0)}`); else if (m < 43.5) add(note, "點擊範圍", e, `${w.toFixed(0)}×${h.toFixed(0)}`);
  }

  // 3. 文字對比：底色是純色才量得準，底下有圖片、漸層的略過
  const cv = document.createElement("canvas"); cv.width = cv.height = 1; const cx = cv.getContext("2d", { willReadFrequently: true });
  const rgba = (s) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (f, b) => { const a = f[3] + b[3] * (1 - f[3]); return a ? [0, 1, 2].map((i) => (f[i] * f[3] + b[i] * b[3] * (1 - f[3])) / a).concat(a) : [0, 0, 0, 0]; };
  const lum = (c) => { const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  // 從字往外一層一層疊：每層的底色和透明度都算進去，回傳 [字, 底] 實際看到的顏色；遇到圖片、漸層就放棄
  const colors = (e) => {
    let f = rgba(getComputedStyle(e).color), b = [0, 0, 0, 0];
    for (let a = e; a; a = a.parentElement) {
      const c = getComputedStyle(a); if (c.backgroundImage !== "none") return null;
      if (a !== e && [...a.children].some((k) => !k.contains(e) && getComputedStyle(k).position === "absolute" && (k.tagName === "IMG" || k.querySelector("img")))) return null;
      const q = rgba(c.backgroundColor), o = +c.opacity; if (o < 0.05) return null; /* 還沒淡入的標題 */ f = over(f, q); b = over(b, q); f[3] *= o; b[3] *= o; if (b[3] > 0.995) break;
    }
    return [over(f, [255, 255, 255, 1]), over(b, [255, 255, 255, 1])];
  };
  const tw = document.createTreeWalker(root, 4); let n;
  while ((n = tw.nextNode())) {
    if (!/[\p{L}\p{N}]/u.test(n.data)) continue; const e = n.parentElement;
    if (!shown(e) || e.closest("svg,style,script,.sr,.av,.tabbar,:disabled,.off,.past")) continue;
    const p = colors(e); if (!p) continue; const c = getComputedStyle(e), [fg, bg] = p;
    const a = lum(fg), b = lum(bg), v = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), s = px(c.fontSize), big = s >= 24 || (s >= 18.5 && +c.fontWeight >= 700);
    if (v < (big ? 3 : 4.5) - 0.02) add(bad, "對比", e, v.toFixed(2));
  }

  // 4. 按鈕裡的字上下置中：量整塊內容跟框的上下留白
  for (const e of root.querySelectorAll(".btn,.fp,.chip,.seg button,.pill")) {
    if (!shown(e)) continue; const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(), r = e.getBoundingClientRect(); if (!q.height) continue;
    const d = (q.top - r.top) - (r.bottom - q.bottom); if (Math.abs(d) > 2) add(bad, "沒置中", e, `上下差${d.toFixed(1)}`);
  }

  // 5. 說明文字一行太長（寬螢幕）：超過 45 個中文字就難讀
  for (const e of root.querySelectorAll(".hint,.note,.ab,p")) { if (!shown(e)) continue; const s = px(getComputedStyle(e).fontSize), g = document.createRange(); g.selectNodeContents(e); const w = Math.max(0, ...[...g.getClientRects()].map((r) => r.width)); if (w / s > 45) add(note, "行太長", e, `${Math.round(w / s)}字`); }

  // 6. 圖片沒有 alt
  for (const e of root.querySelectorAll("img:not([alt])")) add(bad, "沒有alt", e, "");
  return { bad, note, w: content ? Math.round(content.getBoundingClientRect().width) : 0 };
};
