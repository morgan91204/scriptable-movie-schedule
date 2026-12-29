/* 四枚徽章的完整畫面。window.mountBadge(el, id)：id 是 ball、can、sign、ribbon；再呼叫別的 id 就換一枚。
   需要 badges.css、mini.js；立體模型 badge3d.js 在第一次呼叫時才下載。圖和字型都照這支檔案的位置找 */
(() => {
  const BASE = new URL(".", document.currentScript.src).href;
  const B = {
    ball: { name: "兩好三壞", when: "2027 年 10 月", need: 2, how: "2027 年 10 月限定款", date: "2027/10/9",
      note: "一顆棒球。兩道紅縫線，是你寫的兩部片。",
      intro: "兩好三壞，下一球還沒投，什麼都說不準。場上的人屏住呼吸，看台上的人也是。為什麼一顆小小的球，可以讓這麼多人記一輩子？電影裡那些打球的人，又是為了什麼站上打擊區？" },
    can: { name: "鳳梨到期日", when: "2027/5/1～5/7", need: 1, how: "2027 限定款", date: "2027/5/1",
      note: "一個 5 月 1 日到期的鳳梨罐頭。紙標上切好的那一片，是你寫的那一部片。",
      intro: "《重慶森林》裡，有人每天買一罐 5 月 1 日到期的鳳梨罐頭，等一個人回來。三十幾年過去，那些罐頭早就過期了。放在心裡很久的人呢，也有保存期限嗎？" },
    sign: { name: "海灘開放日", when: "2027/6/1～6/7", need: 1, how: "2027 限定款", date: "2027/6/1",
      pre: ["5/25～5/31 預告", "海灘還沒開", "告示牌上寫著：6 月 1 日開放。", "還有 7 天"],
      note: "海邊的告示牌，寫著海灘開放的日子。沙上那一顆貝殼，是你寫的那一部片。",
      intro: "海灘關了，告示牌上寫著 6 月 1 日才會再開放。《再見機器人》裡的小狗進不去，只能等到那一天。你有沒有也為了見一個人，把某個日期記得特別清楚？" },
    ribbon: { name: "今天不逞強", when: "2027/10/10～10/16", need: 1, how: "2027 限定款", date: "2027/10/10",
      note: "綠絲帶，心理健康的標誌。10 月 10 日是世界心理健康日。",
      intro: "你有沒有過明明什麼事都沒發生，卻覺得今天特別難熬的時候？有些事情很難向別人解釋，也不是一句加油就能解決的。電影裡的人，又是怎麼度過那些日子的？",
      help: "想找人說說話，可以打安心專線 1925，24 小時免付費。" },
  };
  const OLD = [["ama", "阿嬤講的話"], ["hist", "歷史不忘"], ["trans", "跨性別現身日"], ["rainbow", "國際不再恐同日"]];
  const NEW = ["can", "sign", "ball", "ribbon"]; // 照日期排
  const img = (id) => `${BASE}img/badge-${id}.webp`, WHO = "小美";
  let lib = null, st = null, seq = 0;
  const load = () => lib || (lib = new Promise((ok, no) => { if (window.Badge3D) return ok(); const s = document.createElement("script"); s.src = BASE + "badge3d.js"; s.onload = ok; s.onerror = no; document.head.append(s); }));
  const text = (b) => ({ name: b.name, who: WHO, how: b.how, date: b.date });
  const mini = (id) => window.BADGE_MINI[id];
  const row = (id) => `<div class="bp-row"><i class="bp-av">美</i><div><p><b>${WHO}</b><i class="bp-m">${mini(id)}</i></p><span>這部片我看了兩次，第二次才看懂結局。</span></div></div>`;
  const tile = (id, name, on) => { const t = `<i class="bp-hole"><img src="${img(id)}" alt="" loading="lazy"></i><b>${name}</b>`; return B[id] ? `<button type="button" class="bp-t${on ? " on" : ""}" data-bp="${id}"${on ? ' aria-current="true"' : ""}>${t}</button>` : `<div class="bp-t">${t}</div>`; };

  window.mountBadge = (el, id) => {
    const b = B[id], me = ++seq; if (!b) return;
    if (st) st.unmount();
    el.innerHTML = `<div class="bp">
      <div class="bp-top">
        <div class="bp-l"><div class="bp-stage"><img class="bp-ph" src="${img(id)}" alt="${b.name}的徽章"></div>
          <div class="bp-seg" role="group" aria-label="看哪一面"><button type="button" data-face="0" aria-pressed="true">正面</button><button type="button" data-face="1" aria-pressed="false">背面</button></div></div>
        <div class="bp-r"><h2>${b.name}</h2><p class="bp-w">${b.when}・寫 ${b.need} 部</p><p class="bp-n">${b.note}</p><p class="bp-i">${b.intro}</p>${b.help ? `<p class="bp-i">${b.help}</p>` : ""}
          ${b.pre ? `<h3>${b.pre[0]}</h3><div class="bp-pre"><div><b>${b.pre[1]}</b><p>${b.pre[2]}</p></div><span>${b.pre[3]}</span></div>` : ""}<h3>暱稱旁邊</h3><div class="bp-minis"><div class="bp-lt">${row(id)}</div><div class="bp-dk">${row(id)}</div></div></div>
      </div>
      <h3>收藏盒</h3><div class="bp-box"><div class="bp-g">${OLD.map(([i, n]) => tile(i, n)).join("")}${NEW.map((i) => tile(i, B[i].name, i === id)).join("")}</div></div>
    </div>`;
    const box = el.querySelector(".bp-stage"), ph = box.querySelector("img"), seg = [...el.querySelectorAll("[data-face]")];
    let live = false;
    const mark = (k) => seg.forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.face === k)));
    seg.forEach((x) => (x.onclick = () => { const k = +x.dataset.face; mark(k); if (live) st.face(k); else ph.src = img(id + (k ? "-back" : "")); }));
    el.querySelectorAll("[data-bp]").forEach((x) => (x.onclick = () => { const to = x.dataset.bp; if (to === id) return; window.mountBadge(el, to); el.dispatchEvent(new CustomEvent("badge", { detail: to, bubbles: true })); el.scrollIntoView({ block: "start" }); }));
    const t = text(b);
    Promise.all([load(), ...[600, 700].map((w) => document.fonts.load(`${w} 40px "BadgeTC"`, Object.values(t).join("")).catch(() => 0))]).then(() => {
      if (me !== seq) return;
      const back = seg[1].getAttribute("aria-pressed") === "true";
      if (!st) st = window.Badge3D.stage(id, t, { side: (k) => st.mark && st.mark(k) }); else st.show(id, t);
      st.mark = mark; st.mount(box); live = true; ph.hidden = true; if (back) st.face(1);
    }).catch(() => { /* 這台裝置畫不出立體的：留著照片，正反面照樣可以看 */ });
  };
})();
