// 徽章（使用者定的，2026-12）：寫過貼文的不同電影滿幾部就有，另外有一枚給看午夜場的人。算片數在評分伺服器（worker/index.js 的 badgeFilms），
// 每一枚的門檻伺服器也有一份（web/social.js 的 BADGES、isNight），改一邊要改另一邊。畫面用藍、青、紫，不用橘色。
// 大的都是 3D 模型（web/badge3d/）：收藏盒的小圖是同一個模型先拍好的照片（tools/badge-pics.mjs），點開才下載 3D。

/** need = 外框下緣幾顆珠子（要寫幾部；午夜場一場）；get = 換到什麼 */
export interface Badge { id: string; name: string; need: number; how: string; get: string }
/** 「第五場」的代號是 moon：以前寫滿 5 部叫「午夜藍」，代號不改，已經拿到的人、舊版 App 才不會亂掉。現在的「午夜藍」是 night */
export const BADGES: Badge[] = [
  { id: "first", name: "第一個片刻", need: 1, how: "寫下第一則貼文", get: "" },
  { id: "moon", name: "第五場", need: 5, how: "寫滿 5 部片", get: "深藍圖卡、海報票" },
  { id: "night", name: "午夜藍", need: 1, how: "看一場午夜場", get: "" },
];

/** 每月主題（使用者定的，2026-12）：前 12 個的順序就是 1～12 月（最後的 start 是備用的，只能用在 1 月）；管理員可以換掉還沒開始的月份，所以徽章代號裡帶著主題（m2027-01:ama）。
 *  代號、順序跟 web/month.js 的 THEMES、tools/month.mjs 的 RULES 一樣，改一邊要改另一邊。c／d = 淺色、深色模式的底色；p = 圖案（只用 path：雙片票在畫布上也畫同一個） */
export interface Theme { id: string; name: string; how: string; c: string; d: string; p: string; say?: string /* 人工挑的片單：主題頁的一段話。這種主題的徽章有自己的外形和照片，沒有圖案（p 是空的）、3D 和雙片票 */ }
const O = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
export const THEMES: Theme[] = [
  { id: "ama", name: "阿嬤講的話", how: "片單上的片", c: "#0f766e", d: "#12837a", p: "", say: "台語、客語、原住民族的語言、台灣手語：有人是阿嬤教的，有人是跟同學學的，有人長大才開始學。也有很多家庭，因為過去的國語政策，慢慢就不說了。挑一部開始，看完寫下你想說的。" },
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
  { id: "start", name: "新年頭兩部", how: "這個月看的片", c: "#1f4fd8", d: "#3568ee", p: "M4 17h16M7 17a5 5 0 0 1 10 0M12 5v3M5 9l2 2M19 9l-2 2M8 20h8" },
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
export const BADGE_RULE = "貼文扣掉標點和表情至少 10 個字才算。同一部片算一部，一天最多算 3 部。設成只有自己看得到的、從 Letterboxd 匯入的不算。刪掉貼文會扣回去，補滿就回來。午夜場是在影城看、23:00 到隔天 05:00 前開演的場次，記看過時填上場次時間就算。";

/** 有自己外形的每月限定（不是圓角方章）：照片單獨一張，不放進 3D、不出雙片票 */
export const ownBadge = (id?: string): boolean => { const m = monthBadge(id); return !!m && !!m.t.say; };
/** 小圖（web/public/badges.webp）裡的位置：5 欄 3 列，照拍的時候的順序寫死（web/badge3d/look.js 的 all() 也讀這一份）；主題換月份不會動到它 */
export const PICS = ["first", "moon", "night", "start", "joy", "top", "anim", "home", "love", "act", "ghost", "old", "real", "tw", "year"];
/** 徽章的照片（3D 模型拍的）。每月限定的照主題找，不帶年月 */
export const badgePic = (id: string): string => {
  const m = monthBadge(id), i = PICS.indexOf(m ? m.t.id : id);
  if (m && m.t.id === "ama") return '<i class="bdg-ph bdg-ama" aria-hidden="true"></i>';
  return i < 0 ? "" : `<i class="bdg-ph" style="background-position:${(i % 5) * 25}% ${Math.floor(i / 5) * 50}%" aria-hidden="true"></i>`; // 認不得的不畫，不要拿別枚頂替
};
/** 這一枚的格子是不是圓角方形（有自己外形的放在圓格子裡） */
export const badgeSq = (id: string): boolean => !!monthBadge(id) && !ownBadge(id);
/** 圓角方章：沒有自己外形的每月限定 */
export const STAMP = "M24 8h52a16 16 0 0 1 16 16v52a16 16 0 0 1-16 16h-52a16 16 0 0 1-16-16v-52a16 16 0 0 1 16-16z";
/** 還沒拿到的：一律同一個圓凹槽，看不出是哪一枚；外框下緣的光點＝要寫幾部，寫一部亮一顆（使用者定的，2026-12-29：每月限定也用圓的）。need = 0 不畫光點（還沒到的月份）；mon = 每月限定，光點是黃的 */
export const badgeDark = (need: number, n = 0, mon = false): string => {
  const at = (i: number): [number, number] => { const a = -Math.PI / 2 + (i - (need - 1) / 2) * 0.17; return [50 + 42.1 * Math.cos(a), 50 - 42.1 * Math.sin(a)]; };
  return `<svg viewBox="-5 -5 110 110" class="bdg-s bdg-dk${mon ? " mon" : ""}" aria-hidden="true"><circle class="o" cx="50" cy="50" r="45.5"/><circle class="i" cx="50" cy="50" r="40.5"/>${Array.from({ length: need }, (_, i) => { const [x, y] = at(i); return `<circle class="${i < n ? "l" : "d"}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.7"/>`; }).join("")}</svg>`;
};
/** 阿嬤的收音機：暱稱旁邊那種小的（跟照片同一份座標，刻度和金屬線拿掉、旋鈕放大） */
const RADIO = '<svg viewBox="4 5.5 92 92" class="bdg-s" aria-hidden="true"><g transform="rotate(-6 50 50)"><path d="M77 34 37 13" fill="none" stroke="#12837a" stroke-width="5.5" stroke-linecap="round"/><circle cx="36" cy="12.500" r="6" fill="#12837a"/><rect x="7" y="30" width="86" height="60" rx="11" fill="#12837a"/><path d="M18 36h64q5 0 5 5v11H13V41q0-5 5-5z" fill="#f7e6bb"/><path d="M61 33h8v19h-8z" fill="#d8322a"/><circle cx="35" cy="71" r="13" fill="#f7e6bb"/><path d="M27 66.500h16M27 75.500h16" stroke="#0b3b3a" stroke-width="4"/><circle cx="73" cy="62" r="6.400" fill="#ffc62e"/><circle cx="73" cy="79" r="6.400" fill="#ffc62e"/></g></svg>';
const INK = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
const ICON: Record<string, string> = {
  first: '<path d="M12 4v16M4 12h16M6.8 6.8l10.4 10.4M17.2 6.8 6.8 17.2"/>',
  moon: '<path d="M4.500 11.500h15v7.500h-15zM4.500 11.500l-.9-3.300 14.500-3.900.9 3.300zM9 6.800l2.300 2.800M13.500 5.600l2.300 2.800"/>',
  night: '<path fill="#fff" d="M19 14.5A7.8 7.8 0 0 1 9.5 5a7.8 7.8 0 1 0 9.5 9.5z"/>',
};
/** 暱稱旁邊那種十幾點大的：平面、沒有內圈、圖案放大才看得清楚，顏色在 ui.ts 的 .bdg-*（深淺色不同） */
export const badgeSvg = (id: string): string => {
  const m = monthBadge(id);
  if (m && m.t.id === "ama") return RADIO;
  return m
    ? `<svg viewBox="6 6 88 88" class="bdg-s bdg-mon" style="--c:${m.t.c};--d:${m.t.d}" aria-hidden="true"><path class="bg" d="${STAMP}"/><path transform="translate(17 17) scale(2.75)" d="${m.t.p}" ${INK} stroke="#fff" stroke-width="2.4"/></svg>`
    : `<svg viewBox="2 2 96 96" class="bdg-s bdg-${id}" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="48"/><g transform="translate(14 14) scale(3)" ${INK} stroke="#fff" stroke-width="2.4">${ICON[id] || ""}</g></svg>`;
};

/** 午夜場（使用者定的，2026-12）：在影城看、23:00 到 05:00 前開演的（伺服器 web/social.js 的 isNight 一樣，改一邊要改另一邊） */
export const isNight = (v: { loc?: string; tm?: string }): boolean => /^c\|/.test(v.loc || "") && !!v.tm && (v.tm >= "23:00" || v.tm < "05:00");
