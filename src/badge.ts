// 徽章（使用者定的，2026-12）：寫過貼文的不同電影滿幾部就有，另外有一枚給看午夜場的人。算片數在評分伺服器（worker/index.js 的 badgeFilms），
// 每一枚的門檻伺服器也有一份（web/social.js 的 BADGES、isNight），改一邊要改另一邊。畫面用藍、青、紫，不用橘色。
// 大的都是 3D 模型（web/badge3d/）：收藏盒的小圖是同一個模型先拍好的照片（tools/badge-pics.mjs），點開才下載 3D。

/** need = 圈內下緣幾顆珠子（要寫幾部；午夜場一場）；get = 換到什麼 */
export interface Badge { id: string; name: string; need: number; how: string; get: string }
/** 「第五場」的代號是 moon：以前寫滿 5 部叫「午夜藍」，代號不改，已經拿到的人、舊版 App 才不會亂掉。現在的「午夜藍」是 night */
export const BADGES: Badge[] = [
  { id: "first", name: "第一個片刻", need: 1, how: "寫下第一則貼文", get: "" },
  { id: "moon", name: "第五場", need: 5, how: "寫滿 5 部片", get: "深藍圖卡、海報票" },
  { id: "night", name: "午夜藍", need: 1, how: "看一場午夜場", get: "" },
];

/** 每月主題（使用者定的，2026-12）：前 12 個照順序就是 1～12 月；管理員可以換掉還沒開始的月份，所以徽章代號裡帶著主題（m2027-01:start）。
 *  代號、順序跟 web/month.js 的 THEMES、tools/month.mjs 的 RULES 一樣，改一邊要改另一邊。c／d = 淺色、深色模式的底色；p = 圖案（只用 path：雙片票在畫布上也畫同一個） */
/** need = 要寫幾部（沒寫 = 2） */
export interface Theme { id: string; name: string; how: string; c: string; d: string; p: string; need?: number }
const O = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
export const THEMES: Theme[] = [
  { id: "ama", name: "阿嬤講的話", how: "片單上的片", c: "#0f6f69", d: "#1c8c84", p: "M3.400 0H20.600M-.800 19.500H24.800M2 22.800V10a5.300 5.300 0 0 1 10.600 0a3.100 3.100 0 0 1-6.200 0M22.200 22.600V15a3.100 3.100 0 0 0-6.200 0" },
  { id: "hist", name: "歷史不忘", how: "片單上的片", need: 3, c: "#3546ad", d: "#6072dc", p: "M12 12.500C10 9 10 5.500 12 3c2 2.500 2 6 0 9.500zM12 13C12 8.500 14.500 5 20 4.500c-3 2-3 6-8 8.500zM12 13C12 8.500 9.500 5 4 4.500c3 2 3 6 8 8.500zM12 13v8M12 20c.500-3 3-4.500 6-4" },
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
  // 沒有固定月份的，管理員可以換上去
  { id: "start", name: "新年頭兩部", how: "這個月看的片", c: "#1f4fd8", d: "#3568ee", p: "M4 17h16M7 17a5 5 0 0 1 10 0M12 5v3M5 9l2 2M19 9l-2 2M8 20h8" },
  { id: "joy", name: "賀歲團圓", how: "喜劇、家庭片", c: "#6a3f9c", d: "#8455bd", p: "M12 4v2M7 9c0-2 2-3 5-3s5 1 5 3v5c0 2-2 3-5 3s-5-1-5-3zM10 6.5v10M14 6.5v10M12 17v4" },
];
export const themeNeed = (id: string): number => themeOf(id)?.need || 2;
export const themeOf = (id: string): Theme | undefined => THEMES.find((t) => t.id === id);
const MONTH_ID = /^m(20\d\d)-(\d\d):([a-z]+)$/;
/** 每月限定的代號拆開：幾年、幾月、哪個主題（不是每月限定、認不得的回 null） */
export const monthBadge = (id?: string): { y: string; m: number; t: Theme } | null => { const x = MONTH_ID.exec(id || ""), t = x && themeOf(x[3]); return x && t ? { y: x[1], m: Number(x[2]), t } : null; };
export const badgeOf = (id?: string): Badge | undefined => {
  const b = BADGES.find((x) => x.id === id), m = b ? null : monthBadge(id);
  return m ? { id: id!, name: m.t.name, need: m.t.need || 2, how: `${m.y} 年 ${m.m} 月限定`, get: "" } : b;
};
/** 每月主題怎麼算（主題頁下面那段說明） */
export const MONTH_RULE = "貼文要在這個月寫，扣掉標點和表情至少 10 個字；以前寫過的片再寫一則也算。只有自己看得到的、從 Letterboxd 匯入的不算。過了月底就拿不到，拿到的下個月起固定留著。";
/** 怎麼算（徽章頁下面那段說明） */
export const BADGE_RULE = "貼文扣掉標點和表情至少 10 個字才算。同一部片算一部，一天最多算 3 部。設成只有自己看得到的、從 Letterboxd 匯入的不算。刪掉貼文會扣回去，補滿就回來。午夜場是在影城看、23:00 到隔天 05:00 前開演的場次，記看過時填上場次時間就算。";

/** 小圖（web/public/badges.webp）裡的位置：4 欄 4 列，順序跟 web/badge3d/look.js 的 all() 一樣 */
const PICS = [...BADGES.map((b) => b.id), ...THEMES.map((t) => t.id)];
/** 徽章的照片（3D 模型拍的）。每月限定的照主題找，不帶年月 */
export const badgePic = (id: string): string => {
  const m = monthBadge(id), i = Math.max(0, PICS.indexOf(m ? m.t.id : id));
  return `<i class="bdg-ph" style="background-position:${((i % 4) * 100 / 3).toFixed(2)}% ${(Math.floor(i / 4) * 100 / 3).toFixed(2)}%" aria-hidden="true"></i>`;
};
/** 「歷史不忘」的百合（使用者選的「甲」，2026-12）：只有一朵花，花瓣連在一起，中間的縫是底色。形狀不要改 */
const LILY = ["M12 1.200C14.700 4 14.900 8.500 12 14C9.100 8.500 9.300 4 12 1.200z", "M12 14.500C12.400 8 15.600 3.600 21.300 2.600C21.600 8.300 18 13 12 14.500z", "M12 14.500C11.600 8 8.400 3.600 2.700 2.600C2.400 8.300 6 13 12 14.500z", "M12.500 14C15.200 9.400 21.800 8.200 23.900 14.600C20.300 12.700 17 13.700 13.700 17z", "M11.500 14C8.800 9.400 2.200 8.200 .100 14.600C3.700 12.700 7 13.700 10.300 17z", "M8.700 11.800C10.400 12 11.500 12.900 12 14.300C12.500 12.900 13.600 12 15.300 11.800C15.300 15.400 14.300 18.300 13.100 21L10.900 21C9.700 18.300 8.700 15.400 8.700 11.800z"].map((d) => `<path class="pt" d="${d}"/>`).join("");
/** 花放在圓的正中央；k = 放多大 */
const lily = (k: number): string => `<g class="ly" transform="rotate(-8 50 50) translate(${50 - 12 * k} ${50 - 11.2 * k}) scale(${k})">${LILY}</g>`;
/** 還沒拿到的：只有外形和珠子（要寫幾部有幾顆，寫一部亮一顆），不露圖案（使用者定的，2026-12-26：沒拿到之前不爆雷）。th = 每月限定的主題，空的 = 常設；need = 0 不畫珠子（還沒到的月份）。
 *  「歷史不忘」的珠子是三顆花蕊，所以在中間偏上；看不到花 */
export const badgeDark = (th: string, need: number, n = 0): string => {
  const at = (i: number): [number, number] => { if (th === "hist") return [[36, 34.5], [48.5, 30], [62, 31.5]][i] as [number, number]; const a = -Math.PI / 2 + (i - (need - 1) / 2) * 0.2; return [50 + 36.6 * Math.cos(a), 50 - 36.6 * Math.sin(a)]; };
  const beads = Array.from({ length: need }, (_, i) => { const [x, y] = at(i); return `<circle class="${i < n ? "l" : "d"}${th === "hist" ? " st" : ""}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${th === "hist" ? 2.9 : 1.9}"/>`; }).join("");
  return `<svg viewBox="-5 -5 110 110" class="bdg-s bdg-dk" aria-hidden="true"><circle class="o" cx="50" cy="50" r="45.5"/><circle class="i" cx="50" cy="50" r="40.5"/>${beads}</svg>`;
};
const INK = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
const ICON: Record<string, string> = {
  first: '<path d="M12 4v16M4 12h16M6.8 6.8l10.4 10.4M17.2 6.8 6.8 17.2"/>',
  moon: '<path d="M4.500 11.500h15v7.500h-15zM4.500 11.500l-.9-3.300 14.500-3.900.9 3.300zM9 6.800l2.300 2.800M13.500 5.600l2.300 2.800"/>',
  night: '<path fill="#fff" d="M19 14.5A7.8 7.8 0 0 1 9.5 5a7.8 7.8 0 1 0 9.5 9.5z"/>',
};
/** 暱稱旁邊那種十幾點大的：平面、沒有內圈、圖案放大才看得清楚，顏色在 ui.ts 的 .bdg-*（深淺色不同） */
export const badgeSvg = (id: string): string => {
  const m = monthBadge(id);
  if (m) return `<svg viewBox="2 2 96 96" class="bdg-s bdg-mon" style="--c:${m.t.c};--d:${m.t.d}" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="48"/>${m.t.id === "hist" ? lily(3.5) : `<g transform="translate(14 14) scale(3)"><path d="${m.t.p}" ${INK} stroke="#fff" stroke-width="2.4"/></g>`}</svg>`;
  return `<svg viewBox="2 2 96 96" class="bdg-s bdg-${id}" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="48"/><g transform="translate(14 14) scale(3)" ${INK} stroke="#fff" stroke-width="2.4">${ICON[id] || ""}</g></svg>`;
};

/** 午夜場（使用者定的，2026-12）：在影城看、23:00 到 05:00 前開演的（伺服器 web/social.js 的 isNight 一樣，改一邊要改另一邊） */
export const isNight = (v: { loc?: string; tm?: string }): boolean => /^c\|/.test(v.loc || "") && !!v.tm && (v.tm >= "23:00" || v.tm < "05:00");
