// 徽章（使用者定的，2026-12）：寫過貼文的不同電影滿幾部就有。算片數在評分伺服器（worker/index.js 的 badgeFilms），
// 每一枚的門檻伺服器也有一份（web/social.js 的 BADGES），改一邊要改另一邊。畫面用藍、青、紫，不用橘色。

export interface Badge { id: string; name: string; need: number; how: string; get: string }
export const BADGES: Badge[] = [
  { id: "first", name: "第一個片刻", need: 1, how: "寫下第一則貼文", get: "" },
  { id: "moon", name: "午夜藍", need: 5, how: "寫滿 5 部片", get: "午夜藍圖卡、海報票、前五部連票" },
];
export const badgeOf = (id?: string): Badge | undefined => BADGES.find((b) => b.id === id);
/** 怎麼算（徽章頁下面那段說明） */
export const BADGE_RULE = "貼文扣掉標點和表情至少 10 個字才算。同一部片算一部，一天最多算 3 部。設成只有自己看得到的、從 Letterboxd 匯入的不算。刪掉貼文會扣回去，補滿就回來。";

const ICON: Record<string, string> = {
  first: '<path d="M12 4v16M4 12h16M6.8 6.8l10.4 10.4M17.2 6.8 6.8 17.2"/>',
  moon: '<path d="M19 14.5A7.8 7.8 0 0 1 9.5 5a7.8 7.8 0 1 0 9.5 9.5z"/>',
};
/** 票券齒邊的外形（一圈 20 個小齒） */
const EDGE = (() => { let d = ""; for (let i = 0; i <= 120; i++) { const a = (i / 120) * 2 * Math.PI, r = 46 + 2.4 * Math.cos(a * 20); d += (i ? "L" : "M") + (50 + r * Math.cos(a)).toFixed(1) + " " + (50 + r * Math.sin(a)).toFixed(1); } return d + "z"; })();
/** 徽章的圖（SVG）。small：暱稱旁邊那種十幾點大的，拿掉內圈、圖案放大才看得清楚。顏色在 ui.ts 的 .bdg-*（深淺色不同） */
export const badgeSvg = (id: string, small = false): string =>
  `<svg viewBox="0 0 100 100" class="bdg-s bdg-${id}" aria-hidden="true"><path class="bg" d="${EDGE}"/>${small ? "" : '<circle cx="50" cy="50" r="38" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/>'}<g transform="${small ? "translate(14 14) scale(3)" : "translate(23 23) scale(2.25)"}" fill="none" stroke="#fff" stroke-width="${small ? 2.6 : 1.9}" stroke-linecap="round" stroke-linejoin="round">${ICON[id] || ""}</g></svg>`;
