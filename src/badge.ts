// 徽章（使用者定的，2026-12）：寫過貼文的不同電影滿幾部就有。算片數在評分伺服器（worker/index.js 的 badgeFilms），
// 每一枚的門檻伺服器也有一份（web/social.js 的 BADGES），改一邊要改另一邊。畫面用藍、青、紫，不用橘色。

export interface Badge { id: string; name: string; need: number; how: string; get: string }
export const BADGES: Badge[] = [
  { id: "first", name: "第一個片刻", need: 1, how: "寫下第一則貼文", get: "" },
  { id: "moon", name: "午夜藍", need: 5, how: "寫滿 5 部片", get: "午夜藍圖卡、海報票、前五部連票" },
];

/** 每月主題（使用者定的，2026-12）：順序就是 1～12 月；管理員可以換掉還沒開始的月份，所以徽章代號裡帶著主題（m2027-01:start）。
 *  代號、順序跟 web/month.js 的 THEMES、tools/month.mjs 的 RULES 一樣，改一邊要改另一邊。c／d = 淺色、深色模式的底色；p = 圖案（只用 path：雙片票在畫布上也畫同一個） */
export interface Theme { id: string; name: string; how: string; c: string; d: string; p: string }
const O = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
export const THEMES: Theme[] = [
  { id: "start", name: "新年頭兩部", how: "這個月看的片", c: "#1f4fd8", d: "#3568ee", p: "M4 17h16M7 17a5 5 0 0 1 10 0M12 5v3M5 9l2 2M19 9l-2 2M8 20h8" },
  { id: "joy", name: "賀歲團圓", how: "喜劇、家庭片", c: "#6a3f9c", d: "#8455bd", p: "M12 4v2M7 9c0-2 2-3 5-3s5 1 5 3v5c0 2-2 3-5 3s-5-1-5-3zM10 6.5v10M14 6.5v10M12 17v4" },
  { id: "top", name: "高分補課", how: "IMDb 7.5 分以上的片（至少 1,000 人評分）", c: "#0a4f8f", d: "#1f6fb8", p: "M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9z" },
  { id: "anim", name: "畫出來的世界", how: "動畫片", c: "#0b6f86", d: "#148aa5", p: "M4 18l3-1L18 6l-2-2L5 15zM14 6l2 2M12 19c3-2 5 1 8-1" },
  { id: "home", name: "跟家人看", how: "家庭片", c: "#4b46b8", d: "#6a64d8", p: "M4 12l8-7 8 7M6 11v8h12v-8M12 17.6s-2.6-1.6-2.6-3.200c0-1.500 1.900-1.800 2.600-.5.700-1.300 2.600-1 2.600.5 0 1.600-2.600 3.200-2.600 3.200z" },
  { id: "love", name: "談戀愛", how: "愛情片", c: "#7a4fb5", d: "#9366d0", p: "M12 19s-7-4.500-7-9c0-4 5-5 7-1.500C14 5 19 6 19 10c0 4.500-7 9-7 9z" },
  { id: "act", name: "夏天的大銀幕", how: "動作、冒險片", c: "#0a6fb0", d: "#1f88cc", p: `${O(12, 9, 3.5)}M12 2.500v1M5.500 9h-1M19.500 9h-1M7.400 4.400l.7.7M16.600 4.400l-.7.7M4 16c2.700-2 4 2 8 0s5.300 2 8 0M4 20c2.700-2 4 2 8 0s5.300 2 8 0` },
  { id: "ghost", name: "農曆七月", how: "恐怖、驚悚片", c: "#2b2f55", d: "#4c5288", p: "M6 20V11a6 6 0 0 1 12 0v9l-2-1.500-2 1.500-2-1.500-2 1.500-2-1.500zM10 11v.5M14 11v.5" },
  { id: "old", name: "老片重看", how: "推出超過 20 年的片", c: "#14295f", d: "#2a4796", p: "M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9" },
  { id: "real", name: "真人真事", how: "紀錄片、歷史片", c: "#0b5d6b", d: "#127d8f", p: "M4 8h11v9H4zM15 11l5-2.500v8L15 14M7 8V5M11 8V5" },
  { id: "tw", name: "台灣與影展", how: "台灣出品的片，或今年影展放過的片", c: "#3a5bb0", d: "#4f73cf", p: `M4 20L10 9l3.500 5 2-3L20 20z${O(16.5, 6, 1.5)}` },
  { id: "year", name: "年度補課", how: "今年在台灣上映的片", c: "#1b3a78", d: "#335aa8", p: "M5 5h14v15H5zM5 9h14M9 3v4M15 3v4M9 14.500l2 2 4-4" },
];
export const themeOf = (id: string): Theme | undefined => THEMES.find((t) => t.id === id);
const MONTH_ID = /^m(20\d\d)-(\d\d):([a-z]+)$/;
/** 每月限定的代號拆開：幾年、幾月、哪個主題（不是每月限定、認不得的回 null） */
export const monthBadge = (id?: string): { y: string; m: number; t: Theme } | null => { const x = MONTH_ID.exec(id || ""), t = x && themeOf(x[3]); return x && t ? { y: x[1], m: Number(x[2]), t } : null; };
export const badgeOf = (id?: string): Badge | undefined => {
  const b = BADGES.find((x) => x.id === id), m = b ? null : monthBadge(id);
  return m ? { id: id!, name: m.t.name, need: 2, how: `${m.y} 年 ${m.m} 月限定`, get: "" } : b;
};
/** 每月主題怎麼算（主題頁下面那段說明） */
export const MONTH_RULE = "貼文要在這個月寫，扣掉標點和表情至少 10 個字；以前寫過的片再寫一則也算。只有自己看得到的、從 Letterboxd 匯入的不算。過了月底就拿不到，拿到的下個月起固定留著。";
/** 怎麼算（徽章頁下面那段說明） */
export const BADGE_RULE = "貼文扣掉標點和表情至少 10 個字才算。同一部片算一部，一天最多算 3 部。設成只有自己看得到的、從 Letterboxd 匯入的不算。刪掉貼文會扣回去，補滿就回來。";

const ICON: Record<string, string> = {
  first: '<path d="M12 4v16M4 12h16M6.8 6.8l10.4 10.4M17.2 6.8 6.8 17.2"/>',
  moon: '<path d="M19 14.5A7.8 7.8 0 0 1 9.5 5a7.8 7.8 0 1 0 9.5 9.5z"/>',
};
/** 票券齒邊的外形（一圈 20 個小齒） */
const EDGE = (() => { let d = ""; for (let i = 0; i <= 120; i++) { const a = (i / 120) * 2 * Math.PI, r = 46 + 2.4 * Math.cos(a * 20); d += (i ? "L" : "M") + (50 + r * Math.cos(a)).toFixed(1) + " " + (50 + r * Math.sin(a)).toFixed(1); } return d + "z"; })();
/** 每月限定的外形：郵票齒孔（跟常設的圓形一眼分得出來） */
export const STAMP = (() => { let d = "M8 8"; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let i = 0; i < 6; i++) d += `l${a * 3.5} ${b * 3.5}a3.5 3.5 0 0 0 ${a * 7} ${b * 7}l${a * 3.5} ${b * 3.5}`; return d + "z"; })();
const stampSvg = (m: { y: string; m: number; t: Theme }, small: boolean): string =>
  `<svg viewBox="${small ? "6 6 88 88" : "0 0 100 100"}" class="bdg-s bdg-mon" style="--c:${m.t.c};--d:${m.t.d}" aria-hidden="true"><path class="bg" d="${STAMP}"/>${small ? "" : '<rect x="17" y="17" width="66" height="66" rx="2" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/>'}<path transform="${small ? "translate(17 17) scale(2.75)" : "translate(29 19) scale(1.75)"}" d="${m.t.p}" fill="none" stroke="#fff" stroke-width="${small ? 2.4 : 1.7}" stroke-linecap="round" stroke-linejoin="round"/>${small ? "" : `<text x="50" y="76" text-anchor="middle" fill="#fff" font-size="${m.m > 9 ? 10.5 : 11.5}" font-weight="700">${m.y}・${m.m}月</text>`}</svg>`;
/** 徽章的圖（SVG）。small：暱稱旁邊那種十幾點大的，拿掉內圈、圖案放大才看得清楚。顏色在 ui.ts 的 .bdg-*（深淺色不同） */
export const badgeSvg = (id: string, small = false): string => {
  const m = monthBadge(id);
  return m ? stampSvg(m, small) : `<svg viewBox="0 0 100 100" class="bdg-s bdg-${id}" aria-hidden="true"><path class="bg" d="${EDGE}"/>${small ? "" : '<circle cx="50" cy="50" r="38" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/>'}<g transform="${small ? "translate(14 14) scale(3)" : "translate(23 23) scale(2.25)"}" fill="none" stroke="#fff" stroke-width="${small ? 2.6 : 1.9}" stroke-linecap="round" stroke-linejoin="round">${ICON[id] || ""}</g></svg>`;
};
