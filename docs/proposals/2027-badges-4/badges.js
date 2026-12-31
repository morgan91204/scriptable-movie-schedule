/* 四枚徽章的完整畫面。window.mountBadge(el, id)：id 是 ball、can、sign、ribbon；再呼叫別的 id 就換一枚。
   需要 badges.css、mini.js；立體模型 badge3d.js 在第一次呼叫時才下載。圖和字型都照這支檔案的位置找 */
(() => {
  const BASE = new URL(".", document.currentScript.src).href;
  const B = {
    ball: { name: "兩好三壞", when: "2027 年 10 月", need: 2, how: "2027 年 10 月限定款", date: "2027/10/9",
      films: ["大聯盟", "野球少女"],
      note: "一顆棒球。兩道紅縫線，是你寫的兩部片。",
      intro: "兩好三壞，下一球還沒投，什麼都說不準。場上的人屏住呼吸，看台上的人也是。為什麼一顆小小的球，可以讓這麼多人記一輩子？電影裡那些打球的人，又是為了什麼站上打擊區？" },
    can: { name: "鳳梨到期日", when: "2027/5/1～5/7", need: 1, how: "2027 限定款", date: "2027/5/1",
      films: ["重慶森林"], back: "《重慶森林》", face: "罐底",
      note: "一個 5 月 1 日到期的鳳梨罐頭。紙標最前面的那一片鳳梨，是你寫的那一部片。",
      intro: "《重慶森林》裡，有人每天買一罐 5 月 1 日到期的鳳梨罐頭，等一個人回來。三十幾年過去，那些罐頭早就過期了。放在心裡很久的人呢，也有保存期限嗎？" },
    sign: { name: "海灘開放日", when: "2027/6/1～6/7", need: 1, how: "2027 限定款", date: "2027/6/1",
      pre: ["5/25～5/31 預告", "海灘還沒開", "告示牌上寫著：6 月 1 日開放。", "還有 7 天"],
      films: ["再見機器人"], back: "《再見機器人》",
      note: "海邊的告示牌，寫著海灘開放的日子。沙上那一顆貝殼，是你寫的那一部片。",
      intro: "海灘關了，告示牌上寫著 6 月 1 日才會再開放。《再見機器人》裡的小狗進不去，只能等到那一天。你有沒有也為了見一個人，把某個日期記得特別清楚？" },
    rose: { name: "八月的最後一天", when: "2027/8/31～9/6", need: 1, how: "2027 限定款", date: "2027/8/31", back: "《八月三十一日，我在奧斯陸》",
      films: ["八月三十一日，我在奧斯陸"],
      note: "一朵快要謝了的白玫瑰，開在夏天的最後一天。",
      intro: "《八月三十一日，我在奧斯陸》的故事只有一天。有個人回到熟悉的城市，見了幾個老朋友，走過幾條以前常走的路。夏天的最後一天，你在哪裡，又想起了誰？",
      help: "觀影提示：片中談到成癮和自殺，請謹慎觀看。想找人說說話，可以打安心專線 1925，24 小時免付費。" },
    ribbon: { name: "今天不逞強", when: "2027/10/10～10/16", need: 1, how: "2027 限定款", date: "2027/10/10",
      films: ["腦筋急轉彎"],
      note: "綠絲帶，心理健康的標誌。10 月 10 日是世界心理健康日。",
      intro: "你有沒有過明明什麼事都沒發生，卻覺得今天特別難熬的時候？有些事情很難向別人解釋，也不是一句加油就能解決的。電影裡的人，又是怎麼度過那些日子的？",
      help: "想找人說說話，可以打安心專線 1925，24 小時免付費。" },
  };
  const OLD = [["ama", "阿嬤講的話"], ["hist", "歷史不忘"], ["trans", "跨性別現身日"], ["rainbow", "國際不再恐同日"]];
  const NEW = ["can", "sign", "rose", "ball", "ribbon"]; // 照日期排
  const img = (id) => `${BASE}img/badge-${id}.webp`, WHO = "小美";
  const LOCK = '<svg class="bp-lk" viewBox="0 0 16 18" aria-hidden="true"><path d="M4.5 8V5.5a3.5 3.5 0 0 1 7 0V8" fill="none" stroke="currentColor" stroke-width="2"/><rect x="2" y="8" width="12" height="9" rx="2.5" fill="currentColor"/></svg>';
  const worn = {}, calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches; // 有沒有放在暱稱旁邊：預設沒有，自己按才放
  let lib = null, st = null, seq = 0, leave = null;
  const load = () => lib || (lib = new Promise((ok, no) => { if (window.Badge3D) return ok(); const s = document.createElement("script"); s.src = BASE + "badge3d.js"; s.onload = ok; s.onerror = no; document.head.append(s); }));
  const text = (b) => ({ name: b.name, who: WHO, how: b.back || b.how, date: b.date });
  const mini = (id) => window.BADGE_MINI[id];
  const row = (id) => `<div class="bp-row"><i class="bp-av">美</i><div><p><b>${WHO}</b><i class="bp-m">${mini(id)}</i></p><span>這部片我看了兩次，第二次才看懂結局。</span></div></div>`;
  const tile = (id, name, on) => { const t = `<i class="bp-hole"><img src="${img(id)}" alt="" loading="lazy"></i><b>${name}</b>`; return B[id] ? `<button type="button" class="bp-t${on ? " on" : ""}" data-bp="${id}"${on ? ' aria-current="true"' : ""}>${t}</button>` : `<div class="bp-t">${t}</div>`; };

  window.mountBadge = (el, id) => {
    const b = B[id], me = ++seq; if (!b) return;
    if (st) st.unmount();
    el.innerHTML = `<div class="bp">
      <div class="bp-top">
        <div class="bp-l"><div class="bp-stage"><img class="bp-ph" src="${img(id)}" alt="${b.name}的徽章"></div>
          <div class="bp-seg" role="group" aria-label="看哪一面"><button type="button" data-face="0" aria-pressed="true">正面</button><button type="button" data-face="1" aria-pressed="false">${b.face || "背面"}</button></div><button type="button" class="bp-play"${b.todo ? " hidden" : ""}>看拿到時的畫面</button></div>
        <div class="bp-r"><h2>${b.name}</h2><p class="bp-w">${b.when}・寫 ${b.need} 部</p><p class="bp-n">${b.note}</p><p class="bp-i">${b.intro}</p>${b.help ? `<p class="bp-i">${b.help}</p>` : ""}
          ${b.pre ? `<h3>${b.pre[0]}</h3><div class="bp-pre"><div><b>${b.pre[1]}</b><p>${b.pre[2]}</p></div><span>${b.pre[3]}</span></div>` : ""}<h3>暱稱旁邊</h3><div class="bp-minis"><div class="bp-lt">${row(id)}</div><div class="bp-dk">${row(id)}</div></div></div>
      </div>
      <h3>收藏盒</h3><div class="bp-box"><div class="bp-g">${OLD.map(([i, n]) => tile(i, n)).join("")}${NEW.map((i) => tile(i, B[i].name, i === id)).join("")}</div></div>
      ${b.todo ? "" : `<h3>分享影片</h3><video class="bp-v" controls playsinline preload="none" poster="${BASE}film/${id}.jpg" src="${BASE}film/${id}.mp4" width="1080" height="1920" aria-label="${b.name}的分享影片，${id === "rose" ? 14 : 12} 秒，沒有聲音"></video>`}
      <div class="bp-un wait" role="dialog" aria-modal="true" aria-label="拿到徽章" hidden><button type="button" class="bp-x">關閉</button><div class="bp-ust"></div>
        <div class="bp-utx"><span>${b.how}・${b.date} 拿到</span><b>${b.name}</b><p>你為${b.films.map((f) => `《${f}》`).join("")}寫了貼文。</p><p class="bp-who"></p></div>
        <div class="bp-ubt"><button type="button" class="bp-tobox">看我的收藏盒</button><button type="button" class="bp-wear"></button></div></div>
      <div class="bp-dl" role="alertdialog" aria-modal="true" aria-labelledby="bpdt" aria-describedby="bpdp" hidden><div><b id="bpdt">放在暱稱旁邊？</b><p id="bpdp">大家會在你的貼文、留言和個人頁看到它，隨時可以拿下來。</p><p><button type="button" data-no>取消</button><button type="button" data-yes>放上去</button></p></div></div>
    </div>`;
    const box = el.querySelector(".bp-stage"), ph = box.querySelector("img"), seg = [...el.querySelectorAll("[data-face]")];
    let live = false;
    const mark = (k) => seg.forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.face === k)));
    seg.forEach((x) => (x.onclick = () => { const k = +x.dataset.face; mark(k); if (live) st.face(k); else ph.src = img(id + (k ? "-back" : "")); }));
    el.querySelectorAll("[data-bp]").forEach((x) => (x.onclick = () => { const to = x.dataset.bp; if (to === id) return; window.mountBadge(el, to); el.dispatchEvent(new CustomEvent("badge", { detail: to, bubbles: true })); el.scrollIntoView({ block: "start" }); }));
    // ── 拿到時的畫面 ──
    const q = (c) => el.querySelector(c), ov = q(".bp-un"), ust = q(".bp-ust"), dl = q(".bp-dl"), off = new AbortController(), on = { signal: off.signal };
    const sync = () => { const w = worn[id]; q(".bp-wear").textContent = w ? "從暱稱旁邊拿下" : "放在暱稱旁邊"; q(".bp-who").innerHTML = w ? "別人看得到" : LOCK + "只有自己看得到"; };
    const hide = () => { if (ov.hidden) return; ov.hidden = dl.hidden = true; document.body.style.overflow = ""; if (live) { st.skip(); st.mount(box); st.face(0); mark(0); } q(".bp-play").focus({ preventScroll: true }); };
    if (leave) leave(); leave = () => { hide(); off.abort(); };
    sync();
    q(".bp-play").onclick = async () => {
      ov.hidden = false; ov.classList.add("wait"); document.body.style.overflow = "hidden"; q(".bp-x").focus({ preventScroll: true });
      const say = () => { if (me === seq) ov.classList.remove("wait"); };
      await ready; if (me !== seq || ov.hidden) return;
      if (live) { ust.innerHTML = ""; st.mount(ust); st.unlock(say); } else { ust.innerHTML = `<img src="${img(id)}" alt="">`; setTimeout(say, 60); }
    };
    q(".bp-x").onclick = hide;
    q(".bp-tobox").onclick = () => { hide(); q(".bp-box").scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "center" }); };
    q(".bp-wear").onclick = () => { if (worn[id]) { worn[id] = false; sync(); } else { dl.hidden = false; q("[data-no]").focus(); } };
    const shut = (y) => { dl.hidden = true; if (y) { worn[id] = true; sync(); } q(".bp-wear").focus(); };
    q("[data-no]").onclick = () => shut(false); q("[data-yes]").onclick = () => shut(true);
    addEventListener("hashchange", hide, on);
    document.addEventListener("keydown", (e) => {
      if (ov.hidden) return;
      if (e.key === "Escape") return dl.hidden ? hide() : shut(false);
      if (e.key !== "Tab") return;
      const f = [...(dl.hidden ? ov : dl).querySelectorAll("button,canvas")].filter((x) => getComputedStyle(x).visibility !== "hidden"), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }, on);
    const t = text(b);
    const ready = Promise.all([load(), ...[[600, "TC"], [700, "TC"], [400, "Hand"], [400, "Sign"]].map(([w, f]) => document.fonts.load(`${w} 40px "Badge${f}"`, Object.values(t).join("") + ".").catch(() => 0))]).then(() => {
      if (me !== seq) return;
      const back = seg[1].getAttribute("aria-pressed") === "true";
      if (!st) st = window.Badge3D.stage(id, t, { side: (k) => st.mark && st.mark(k) }); else st.show(id, t);
      st.mark = mark; st.mount(box); live = true; ph.hidden = true; if (back) st.face(1);
    }).catch(() => { /* 這台裝置畫不出立體的：留著照片，正反面照樣可以看 */ });
  };
})();
