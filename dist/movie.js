// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-purple; icon-glyph: film; share-sheet-inputs: url, plain-text;
// @movie-schedule-app 電影行程 v2027.01.03-0158
// 由 src/main.tsx 編譯產生（esbuild），請改原始碼後重新編譯。

// src/platform.ts
var current = null;
function setPlatform(p) {
  current = p;
}
function platform() {
  if (!current) throw new Error("platform 尚未設定");
  return current;
}

// src/flows.ts
var DATA_FLOWS = [
  { id: "meta", label: "場次與電影資料", what: "各影城場次、四大評分、海報、即將上映、影展", every: "每小時整點", lateH: 3 },
  { id: "boxoffice", label: "票房", what: "官方約每週二公布上一週的數字", every: "每小時檢查", lateH: 3 },
  { id: "community", label: "片刻評分", what: "清單上的片刻評分和貼文數；電影頁裡的是即時的", every: "每 30 分鐘", lateH: 2 },
  { id: "ratings", label: "歷年電影評分", what: "年度排行裡舊片的四大評分，分批補齊", every: "每 6 小時", lateH: 14 },
  { id: "backup-user", label: "使用者資料備份", what: "評分、貼文、看過的片、特典、收藏、帳號", every: "每天凌晨 4 點", lateH: 30, admin: true },
  { id: "backup", label: "電影資料備份", what: "場次、評分總表、影展劇照", every: "每週一凌晨 3 點", lateH: 24 * 8.5, admin: true },
  { id: "app-live", label: "手機 App 換新版", what: "把網站跑滿 6 小時的程式放給手機 App；沒有新的就不放", every: "每天清晨 5 點", lateH: 24 * 8, admin: true, own: true },
  { id: "mac", label: "Mac Mini 官網場次", what: "秀泰、新光、威秀和十幾間擋雲端機房的影城官網（從站長的 Mac Mini 讀；點進去看每一間）", every: "每小時", lateH: 3, admin: true, own: true }
];

// src/event-name.ts
var EVENT_WORD = "(?:台詞應援場|海報特別場|粉絲特典場|海報場|特典場|特別場|特殊場|特映場|特別放映|粉絲場|應援場|加映場|限定場|優先場|搶先場|口碑場)";
var EVENT_FEAST = "(?:聖誕|耶誕|跨年|元旦|新年)";
var EVENT_NAME = "(?:" + EVENT_FEAST + "*" + EVENT_WORD + ")";
var EVENT_EVE = "(?:" + EVENT_FEAST + "+(?:倒數|跑趴|派對)?場)";
var EVENT_DAY = EVENT_FEAST + "[\\u4e00-\\u9fff]{0,4}?場";
var EVENT_HEAD = new RegExp("^\\s*[【\\[(（]?" + EVENT_NAME + "[】\\])）]?\\s*[-－–—:：_＿｜|]?\\s*");
var EVENT_TAIL = new RegExp("(?:[\\s\\-－–—:：_＿｜|]+(?:20\\d\\d\\s*年?\\s*)?" + EVENT_FEAST + "+(?=[\\s\\-－–—:：_＿｜|【\\[(（]))?[\\s\\-－–—:：_＿｜|]*[【\\[(（]?(?:20\\d\\d\\s*年?\\s*(?=" + EVENT_FEAST + "))?(?:第\\s*[一二三四五六七八九十\\d]+\\s*[週周])?" + EVENT_NAME + "[】\\])）]?(?:\\s*最終[回場])?\\s*$");
var EVE_HEAD = new RegExp("^\\s*(?:[【\\[(（]" + EVENT_EVE + "[】\\])）]\\s*[-－–—:：_＿｜|]?|" + EVENT_EVE + "(?:\\s*[-－–—:：_＿｜|]|\\s))\\s*");
var EVE_TAIL = new RegExp("(?:[\\s\\-－–—:：_＿｜|]*[【\\[(（]" + EVENT_EVE + "[】\\])）]|[\\s\\-－–—:：_＿｜|]+" + EVENT_EVE + ")\\s*$");
var stripEventWords = (title) => {
  const t = String(title || "").replace(EVENT_HEAD, "").replace(EVENT_TAIL, "").replace(EVE_HEAD, "").replace(EVE_TAIL, "").trim();
  return Array.from(t).length >= 2 ? t : String(title || "");
};

// src/at-list.ts
var AT_COVERED = new Set("t02c01 t03510 t02a01 t02a08 t02a09 t02a11 t02a12 t02a13 t02b01 t02b03 t02b05 t02b06 t02b07 t02b08 t02b14 t02b16 t02d02 t02d03 t02d04 t02d05 t02d20 t02e07 t02e10 t02e11 t02e12 t02e13 t02e15 t02e17 t02e18 t02e20 t02e21 t02g04 t03304 t03307 t03308 t03315 t03317 t03505 t03508 t03701 t03801 t03803 t04401 t04402 t04407 t04409 t04410 t04411 t04412 t04413 t04504 t05504 t05505 t06607 t06609 t06610 t06611 t06628 t06902 t07702 t07703 t07705 t07707 t07708 t07728 t07729 t07730 t08701 t08703 t08902".split(" "));

// src/core.ts
var PLAN_AFTER = 30 * 6e4;
var PLAN_WITHIN = 7 * 864e5;
var PLAN_KEEP = 14 * 864e5;
var DATA_LAG_MS = 10 * 6e4;
var DOWN_KEEP = 7 * 864e5;
var DATA_HOURLY_MS = 75 * 6e4;
var CINEMAS_TTL = 6 * 36e5;
var LANG_ONE = { 華: "華語", 國: "華語", 中: "華語", 英: "英語", 日: "日語", 韓: "韓語", 台: "台語", 粵: "粵語", 法: "法語", 德: "德語", 泰: "泰語", 俄: "俄語", 義: "義大利語", 西: "西班牙語" };
var LANG_MULTI = "中文|華語|國語|西班牙|義大利|葡萄牙|印度|印尼|越南|菲律賓|波蘭|阿拉伯|希伯來|土耳其|荷蘭|瑞典|丹麥|挪威|芬蘭|捷克|希臘|匈牙利|冰島|波斯|馬來|烏克蘭|羅馬尼亞|蒙古|客家|閩南|其他|多元";
var LANG_L = "(^|[\\s/／‧・·｜|\\-、(（]|[A-Za-z0-9+])";
var LANG_R = "(?=$|[\\s/／‧・·｜|\\-、)）(（])";
var LANG_RE = new RegExp(`${LANG_L}(${LANG_MULTI}|[${Object.keys(LANG_ONE).join("")}])(語|文)?版?(?:\\((?:CHI|ENG|JPN|KOR|TWN)\\))?${LANG_R}`, "g");
var LANG_COMBO = new RegExp(`(^|[\\s/／‧・·｜|\\-])((?:[${Object.keys(LANG_ONE).join("")}]、?){2,})語${LANG_R}`, "g");
var VARIANTS = { 祕: "秘", 臺: "台", 裏: "裡", 艶: "艷", 羣: "群", 峯: "峰", 砲: "炮" };
var memoStr = (fn) => {
  const m = /* @__PURE__ */ new Map();
  return (t) => {
    const k = String(t || "");
    let v = m.get(k);
    if (v === void 0) {
      if (m.size > 2e4) m.clear();
      v = fn(k);
      m.set(k, v);
    }
    return v;
  };
};
var TV_KEY = /^tv:[1-9]\d{0,8}$/;
var isTv = (k) => typeof k === "string" && TV_KEY.test(k);
var tvId = (k) => isTv(k) ? Number(String(k).slice(3)) : 0;
var tvMem = /* @__PURE__ */ new Map();
var tvSeeded = false;
var TV_NAMES = "tv-names.json";
function tvSeed() {
  if (tvSeeded) return;
  tvSeeded = true;
  try {
    for (const b of JSON.parse(platform().cacheGet(TV_NAMES) || "[]")) if (b && b.id > 0 && b.t && !tvMem.has(b.id)) tvMem.set(b.id, b);
  } catch (_) {
  }
}
var tvKnown = (k) => {
  tvSeed();
  return tvMem.get(typeof k === "number" ? k : tvId(k)) || null;
};
var shownTitle = (title) => isTv(title) ? (tvKnown(title) || { t: "影集" }).t : title;
globalThis.__tvName = (s) => isTv(s) ? shownTitle(s) : s;
var normTitle = memoStr((t) => isTv(t) ? t : t.toLowerCase().replace(/[\s:：·・\-–—_＿!！?？,，.。'"’‘“”「」『』《》〈〉＜＞<>()（）\[\]【】／/]/g, "").replace(/[祕臺裏艶羣峯砲]/g, (c) => VARIANTS[c] || c));
var REISSUE_WORDS = "全新|加碼|數位|[248]K|修復|重映|重製|再映|經典|紀念|[\\d一二三四五六七八九十百]*週年";
var DECOR_LEAD = /^\s*(?:[（(\[【][^）)\]】]{1,12}[）)\]】]|[A-Z]\d?-|(?:法文|中文|英文|日文|韓文|台語|國語|粵語)版[-－:：]?)\s*/;
var DECOR_TAIL = /\s*(?:[（(\[【]\s*(?:真人版|\d{4}|[^）)\]】]{0,8}版)\s*[）)\]】]|[-－:：]?\s*(?:海報)?特別場|[-－:：]?\s*(?:粉絲)?特典場|[-－:：]?\s*LIVE VIEWING|應援場|現場直播|安可重播|特別版|口白場|中文配音版?|(?:日|英|韓|法|國|台)語版)\s*$/;
var isMono = (t) => /黑白版/.test(String(t || ""));
var monoCut = (t) => String(t || "").replace(/\s*[（(\[【]\s*黑白版\s*[）)\]】]\s*|黑白版/g, " ").replace(/^[\s\-－–—:：]+|[\s\-－–—:：]+$/g, "").replace(/\s+/g, " ");
var isAudio = (t) => /口述影像/.test(String(t || ""));
var filmTitle = (t) => {
  const s = String(t || "");
  if (isTv(s)) return s;
  return isAudio(s) ? s.replace(/\s*[（(\[【]\s*口述影像(?:版|場)?\s*[）)\]】]\s*|口述影像(?:版|場)?/g, " ").replace(/^[\s\-－–—:：]+|[\s\-－–—:：]+$/g, "").replace(/\s+/g, " ") || s : s;
};
var baseTitle = memoStr(baseTitleRaw);
function baseTitleRaw(t) {
  if (isTv(t)) return t;
  if (isAudio(t)) {
    const o = filmTitle(t);
    return o !== t ? `${baseTitleRaw(o)} 口述影像` : o.trim();
  }
  if (isMono(t)) {
    const o = monoCut(t);
    return o ? `${baseTitleRaw(o)} 黑白版` : String(t || "").trim();
  }
  let s = String(t || "").replace(/[《》]/g, "").trim();
  for (let i = 0; i < 4; i++) {
    const before = s;
    s = s.replace(DECOR_LEAD, "").replace(DECOR_TAIL, "");
    s = s.replace(new RegExp(`\\s*[（(\\[【][^）)\\]】]*(?:${REISSUE_WORDS})[^）)\\]】]*[）)\\]】]\\s*$`, "i"), "");
    s = s.replace(new RegExp(`[\\s:：\\-–—_＿]*(?:${REISSUE_WORDS})+(?:版本?)?\\s*$`, "i"), "");
    if (s === before) break;
  }
  return s.trim() || String(t || "").trim();
}
var META_PATCH_KEEP = 3 * 36e5;
var TWP_KEEP = 7 * 864e5;
var FORMAT_WORD = "(?:REAL\\s*D(?:\\s*3D)?|INFINITY\\s*VISION|IV|LUXE|MX4D|4DX|SCREEN\\s*X|IMAX|DOLBY(?:\\s*(?:CINEMA|ATMOS|VISION))*|ATMOS|TITAN|D-?BOX|ULTRA|LASER|[23]D|數位|巨幕|末日模式)(?:版|廳)?";
var EGG = "彩蛋版?";
var FORMAT_IN = "[(（\\[【『]\\s*(?:" + FORMAT_WORD + "|" + EGG + ")(?:[\\s\\-－&＆+＋、,，/／]*(?:" + FORMAT_WORD + "|" + EGG + "))*\\s*[)）\\]】』]";
var FORMAT_PAREN = new RegExp("\\s*" + FORMAT_IN + "\\s*$", "i");
var FORMAT_HEAD = new RegExp("^\\s*" + FORMAT_IN + "\\s*", "i");
var FORMAT_BARE = /[\s_＿\-－]*(?:(?:REAL\s*D\s*)?3D|2D|IMAX|4DX|MX4D|SCREEN\s*X|INFINITY\s*VISION)(?:版)?\s*$/i;
var FORMAT_LIST = new RegExp("\\s+" + FORMAT_WORD + "(?:\\s*[/／]\\s*" + FORMAT_WORD + ")+\\s*$", "i");
var EGG_BARE = /[\s_＿\-－]*彩蛋版\s*$/;
var stripFormatWords = memoStr(stripFormatRaw);
function stripFormatRaw(title) {
  let t = String(title || "");
  for (let i = 0; i < 4; i++) {
    const b = t;
    t = t.replace(FORMAT_HEAD, "").replace(FORMAT_PAREN, "").replace(EGG_BARE, "").replace(FORMAT_LIST, "").replace(FORMAT_BARE, "");
    if (t === b) break;
  }
  t = t.trim();
  return Array.from(t).length >= 2 ? t : String(title || "");
}
var sameMovieKey = memoStr((title) => sameKeyOf(String(title || "").replace(/[０-９Ａ-Ｚａ-ｚ]/g, (c) => c.normalize("NFKC"))));
var sameKeyOf = (title) => normTitle(stripFormatWords(baseTitle(stripFormatWords(stripEventWords(title)))) || baseTitle(title)).replace(/祕/g, "秘").replace(/臺/g, "台");
var showtimesAt = Date.now();
var RATE_HIDDEN = (() => {
  try {
    const a = globalThis.__HIDE_RATINGS;
    return new Set(Array.isArray(a) ? a.filter((x) => /^(imdb|tmdb|tomato|popcorn)$/.test(String(x))).map(String) : []);
  } catch (_) {
    return /* @__PURE__ */ new Set();
  }
})();
var GENRE_INTERACTIVE = 1;
var GENRES = {
  [GENRE_INTERACTIVE]: "互動式電影",
  28: "動作",
  12: "冒險",
  16: "動畫",
  35: "喜劇",
  80: "犯罪",
  99: "紀錄片",
  18: "劇情",
  10751: "家庭",
  14: "奇幻",
  36: "歷史",
  27: "恐怖",
  10402: "音樂",
  9648: "懸疑",
  10749: "愛情",
  878: "科幻",
  10770: "電視電影",
  53: "驚悚",
  10752: "戰爭",
  37: "西部"
};
var GENRE_LIST = Object.keys(GENRES).map((c) => ({ code: Number(c), label: GENRES[Number(c)] }));
var CATCH_MS = 5 * 6e4;
var FESTIVAL_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/festival.json";
var FESTIVAL_INDEX_URL = FESTIVAL_URL.replace(/festival\.json$/, "festival-index.json");
var WINDOWS = [
  { id: "soon", label: "接下來 3 小時", from: -1, to: -1, todayOnly: true },
  { id: "morning", label: "中午前", from: 0, to: 12 * 60 },
  { id: "afternoon", label: "下午 12–17 點", from: 12 * 60, to: 17 * 60 },
  { id: "evening", label: "晚上 17–21 點", from: 17 * 60, to: 21 * 60 },
  { id: "night", label: "深夜 21 點後", from: 21 * 60, to: 29 * 60 },
  { id: "all", label: "整天", from: 0, to: 29 * 60 }
];
var SITE_URL = "https://movietimetw.com";
var ABOUT_URL = SITE_URL + "/about/";
var PRIVACY_URL = SITE_URL + "/privacy/";
var TERMS_URL = SITE_URL + "/terms/";
var REVIEW_TAGS = [
  { group: "推薦程度", single: true, tags: [{ id: "stream", label: "等串流就好" }, { id: "cinema", label: "值得進戲院" }, { id: "again", label: "想二刷" }] },
  { group: "亮點", max: 3, tags: [{ id: "story", label: "劇情", say: "劇情精彩" }, { id: "cast", label: "演員", say: "演員出色" }, { id: "visual", label: "畫面", say: "畫面好看" }, { id: "music", label: "配樂", say: "配樂好聽" }, { id: "pace", label: "節奏", say: "節奏很棒" }, { id: "ending", label: "結局有力" }] },
  { group: "氛圍", max: 3, tags: [
    { id: "funny", label: "好笑" },
    { id: "tears", label: "催淚" },
    { id: "brainy", label: "燒腦" },
    { id: "tense", label: "緊張" },
    { id: "healing", label: "療癒" },
    { id: "heavy", label: "沉重" },
    { id: "hype", label: "熱血" },
    { id: "romance", label: "浪漫" },
    { id: "scary", label: "恐怖" },
    { id: "warm", label: "溫馨" },
    { id: "bleak", label: "壓抑" },
    { id: "rush", label: "爽快" },
    { id: "puzzled", label: "困惑" }
  ] },
  { group: "觀影提醒", tags: [{ id: "credits", label: "有片尾彩蛋" }, { id: "prequel", label: "建議先看前作" }, { id: "bigscreen", label: "適合大銀幕" }, { id: "nokids", label: "不適合小孩" }, { id: "long", label: "片長有感" }] }
];
var TAG_LABEL = {};
for (const g of REVIEW_TAGS) for (const t of g.tags) TAG_LABEL[t.id] = t.label;
var INVITE_KEEP = 30 * 864e5;
var APP_ICON = "https://is1-ssl.mzstatic.com/image/thumb/";
var STREAM_ICON = {
  "MyVideo": APP_ICON + "Purple211/v4/1c/42/a8/1c42a853-9031-6420-6242-840400320c7d/AppIcon-0-0-1x_U007emarketing-0-11-0-0-85-220.png/100x100bb.jpg",
  "friDay 影音": APP_ICON + "Purple221/v4/7e/29/24/7e292447-bcbe-0b21-7d6e-7fbd3eba39cb/AppIcon-0-0-1x_U007emarketing-0-7-0-85-220.png/100x100bb.jpg",
  "LiTV": APP_ICON + "Purple211/v4/0b/03/ad/0b03add8-cc9d-10df-78d1-6547cd8148b7/LiTV_App_Icon-0-0-1x_U007epad-0-1-0-sRGB-85-220.png/100x100bb.jpg",
  "Hami Video": APP_ICON + "Purple211/v4/7c/bb/f0/7cbbf0e3-6ede-0a50-ca26-1c619fad8f72/AppIcon-1x_U007emarketing-0-8-0-85-220-0.png/100x100bb.jpg"
};
var FACE = "w235_and_h235_face";
var FACE_ERR = `this.src.indexOf('${FACE}')>0?this.src=this.src.replace('${FACE}','w185'):this.style.display='none'`;
var OS_CHOICES = [
  ["iPhone", [27, 26, 18, 17, 16].map((n) => `iOS ${n}`)],
  ["iPad", [27, 26, 18, 17, 16].map((n) => `iPadOS ${n}`)],
  ["Android", [17, 16, 15, 14, 13, 12, 11, 10].map((n) => `Android ${n}`)],
  ["電腦", ["Windows 11", "Windows 10", "macOS", "Linux"]]
];

// src/icons.ts
var LUCIDE = {
  "shuffle": '<path d="m18 14 4 4-4 4" /><path d="m18 2 4 4-4 4" /><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22" /><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2" /><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" />',
  "film-list": '<rect x="3" y="3" width="5.5" height="7.5" rx="1.2" /><rect x="3" y="13.5" width="5.5" height="7.5" rx="1.2" /><path d="M12.5 5H21M12.5 8.5H18M12.5 15.5H21M12.5 19H18" />',
  // 片單專用，自己畫的（兩張海報＋片名），不是 Lucide
  "copy": '<rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />',
  "palette": '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor" /><circle cx="17.5" cy="10.5" r=".5" fill="currentColor" /><circle cx="8.5" cy="7.5" r=".5" fill="currentColor" /><circle cx="6.5" cy="12.5" r=".5" fill="currentColor" /><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />',
  x: '<path d="M18 6 6 18" /><path d="m6 6 12 12" />',
  "circle-user": '<circle cx="12" cy="12" r="10" /><circle cx="12" cy="10" r="3" /><path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" />',
  "film": '<rect width="18" height="18" x="3" y="3" rx="2" /><path d="M7 3v18" /><path d="M3 7.5h4" /><path d="M3 12h18" /><path d="M3 16.5h4" /><path d="M17 3v18" /><path d="M17 7.5h4" /><path d="M17 16.5h4" />',
  "gift": '<rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13" /><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" /><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />',
  "clapperboard": '<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z" /><path d="m6.2 5.3 3.1 3.9" /><path d="m12.4 3.4 3.1 4" /><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />',
  "search": '<circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />',
  "zoom-in": '<circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /><path d="M11 8v6" /><path d="M8 11h6" />',
  "star": '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />',
  "refresh-cw": '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" />',
  "map-pin": '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" />',
  "a-large-small": '<path d="m15 16 2.536-7.328a1.02 1.02 1 0 1 1.928 0L22 16" /><path d="M15.697 14h5.606" /><path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16" /><path d="M3.304 13h6.392" />',
  "tag": '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" /><circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />',
  "briefcase": '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /><rect width="20" height="14" x="2" y="6" rx="2" />',
  "building-2": '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" /><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" /><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" /><path d="M10 6h4" /><path d="M10 10h4" /><path d="M10 14h4" /><path d="M10 18h4" />',
  "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />',
  "user": '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />',
  "eye": '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" /><circle cx="12" cy="12" r="3" />',
  "cards": '<rect x="7" y="3" width="10" height="18" rx="2" /><path d="M3 6v12M21 6v12" />',
  // 快速紀錄，自己畫的
  "bookmark": '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />',
  "heart": '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />',
  "image": '<rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />',
  "bell-off": '<path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5" /><path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /><path d="m2 2 20 20" />',
  "smartphone": '<rect width="14" height="20" x="5" y="2" rx="2" ry="2" /><path d="M12 18h.01" />',
  "calendar": '<path d="M8 2v4" /><path d="M16 2v4" /><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M3 10h18" />',
  "calendar-check": '<path d="M8 2v4" /><path d="M16 2v4" /><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M3 10h18" /><path d="m9 16 2 2 4-4" />',
  "calendar-plus": '<path d="M8 2v4" /><path d="M16 2v4" /><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M3 10h18" /><path d="M10 16h4" /><path d="M12 14v4" />',
  "square-pen": '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />',
  "ellipsis": '<circle cx="5" cy="12" r="1.8" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.8" fill="currentColor" stroke="none" />',
  "calendar-days": '<path d="M8 2v4" /><path d="M16 2v4" /><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M3 10h18" /><path d="M8 14h.01" /><path d="M12 14h.01" /><path d="M16 14h.01" /><path d="M8 18h.01" /><path d="M12 18h.01" /><path d="M16 18h.01" />',
  "timer": '<line x1="10" x2="14" y1="2" y2="2" /><line x1="12" x2="15" y1="14" y2="11" /><circle cx="12" cy="14" r="8" />',
  "navigation": '<polygon points="3 11 22 2 13 21 11 13 3 11" />',
  "shield": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />',
  "ban": '<circle cx="12" cy="12" r="10" /><path d="m4.9 4.9 14.2 14.2" />',
  "bell": '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />',
  "share": '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" x2="12" y1="2" y2="15" />',
  "megaphone": '<path d="m3 11 18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />',
  "message-circle": '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />',
  "globe": '<circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" />',
  "triangle-alert": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" />',
  "info": '<circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />',
  "id-card": '<path d="M16 10h2" /><path d="M16 14h2" /><path d="M6.17 15a3 3 0 0 1 5.66 0" /><circle cx="9" cy="11" r="2" /><rect x="2" y="5" width="20" height="14" rx="2" />',
  "list-checks": '<path d="m3 17 2 2 4-4" /><path d="m3 7 2 2 4-4" /><path d="M13 6h8" /><path d="M13 12h8" /><path d="M13 18h8" />',
  "eraser": '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" /><path d="M22 21H7" /><path d="m5 11 9 9" />',
  "mic-vocal": '<path d="m11 7.601-5.994 8.19a1 1 0 0 0 .1 1.298l.817.818a1 1 0 0 0 1.314.087L15.09 12" /><path d="M16.5 21.174C15.5 20.5 14.372 20 13 20c-2.058 0-3.928 2.356-6 2-2.072-.356-2.775-3.369-1.5-4.5" /><circle cx="16" cy="7" r="5" />',
  "hand-heart": '<path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16" /><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9" /><path d="m2 15 6 6" /><path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12Z" />',
  "map": '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" /><path d="M15 5.764v15" /><path d="M9 3.236v15" />',
  "trash-2": '<path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /><line x1="10" x2="10" y1="11" y2="17" /><line x1="14" x2="14" y1="11" y2="17" />',
  "arrow-up-down": '<path d="m21 16-4 4-4-4" /><path d="M17 20V4" /><path d="m3 8 4-4 4 4" /><path d="M7 4v16" />',
  "clock": '<circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />',
  "history": '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" />',
  "link": '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />',
  "lock": '<rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />',
  "tv": '<rect width="20" height="15" x="2" y="7" rx="2" ry="2" /><polyline points="17 2 12 7 7 2" />',
  "camera": '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" />',
  "mail": '<rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />',
  "download": '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" />',
  "notebook-pen": '<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4" /><path d="M2 6h4" /><path d="M2 10h4" /><path d="M2 14h4" /><path d="M2 18h4" /><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z" />',
  "chart-line": '<path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="m19 9-5 5-4-4-3 3" />',
  "save": '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" /><path d="M7 3v4a1 1 0 0 0 1 1h7" />',
  "armchair": '<path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3" /><path d="M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z" /><path d="M5 18v2" /><path d="M19 18v2" />',
  "crown": '<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z" /><path d="M5 21h14" />',
  "house": '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" /><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />',
  "award": '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526" /><circle cx="12" cy="8" r="6" />',
  "trophy": '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" /><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" /><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />',
  "ticket": '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /><path d="M13 5v2" /><path d="M13 17v2" /><path d="M13 11v2" />',
  "popcorn": '<path d="M18 8a2 2 0 0 0 0-4 2 2 0 0 0-4 0 2 2 0 0 0-4 0 2 2 0 0 0-4 0 2 2 0 0 0 0 4" /><path d="M10 22 9 8" /><path d="m14 22 1-14" /><path d="M20 8c.5 0 .9.4.8 1l-2.6 12c-.1.5-.7 1-1.2 1H7c-.6 0-1.1-.4-1.2-1L3.2 9c-.1-.6.3-1 .8-1Z" />',
  "sparkles": '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" /><path d="M20 3v4" /><path d="M22 5h-4" /><path d="M4 17v2" /><path d="M5 18H3" />',
  "settings": '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" />',
  "circle-plus": '<circle cx="12" cy="12" r="10" /><path d="M8 12h8" /><path d="M12 8v8" />',
  "play": '<polygon points="6 3 20 12 6 21 6 3" />',
  "pencil": '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" />',
  "flag": '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" x2="4" y1="22" y2="15" />',
  "tent": '<path d="M3.5 21 14 3" /><path d="M20.5 21 10 3" /><path d="M15.5 21 12 15l-3.5 6" /><path d="M2 21h20" />',
  "wrench": '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />',
  "check": '<path d="M20 6 9 17l-5-5" />',
  "circle-check": '<circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" />',
  "lightbulb": '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" /><path d="M9 18h6" /><path d="M10 22h4" />',
  "chart-column": '<path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" />',
  "key-round": '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" /><circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />',
  "log-out": '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" x2="9" y1="12" y2="12" />',
  "clipboard-list": '<rect width="8" height="4" x="8" y="2" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M12 11h4" /><path d="M12 16h4" /><path d="M8 11h.01" /><path d="M8 16h.01" />',
  "vote": '<path d="m9 12 2 2 4-4" /><path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7Z" /><path d="M22 19H2" />',
  "alarm-clock": '<circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2" /><path d="M5 3 2 6" /><path d="m22 6-3-3" /><path d="M6.38 18.7 4 21" /><path d="M17.64 18.67 20 21" />',
  "moon": '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />',
  "sun": '<circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />',
  "newspaper": '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" /><path d="M18 14h-8" /><path d="M15 18h-5" /><path d="M10 6h8v4h-8V6Z" />',
  "party-popper": '<path d="M5.8 11.3 2 22l10.7-3.79" /><path d="M4 3h.01" /><path d="M22 8h.01" /><path d="M15 2h.01" /><path d="M22 20h.01" /><path d="m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10" /><path d="m22 13-.82-.33c-.86-.34-1.82.2-1.98 1.11c-.11.7-.72 1.22-1.43 1.22H17" /><path d="m11 2 .33.82c.34.86-.2 1.82-1.11 1.98C9.52 4.9 9 5.52 9 6.23V7" /><path d="M11 13c1.93 1.93 2.83 4.17 2 5-.83.83-3.07-.07-5-2-1.93-1.93-2.83-4.17-2-5 .83-.83 3.07.07 5 2Z" />',
  "flame": '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />',
  "user-search": '<circle cx="10" cy="7" r="4" /><path d="M10.3 15H7a4 4 0 0 0-4 4v2" /><circle cx="17" cy="17" r="3" /><path d="m21 21-1.9-1.9" />',
  "pin": '<path d="M12 17v5" /><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />',
  "puzzle": '<path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z" />',
  "landmark": '<line x1="3" x2="21" y1="22" y2="22" /><line x1="6" x2="6" y1="18" y2="11" /><line x1="10" x2="10" y1="18" y2="11" /><line x1="14" x2="14" y1="18" y2="11" /><line x1="18" x2="18" y1="18" y2="11" /><polygon points="12 2 20 7 4 7" />',
  "drama": '<path d="M10 11h.01" /><path d="M14 6h.01" /><path d="M18 6h.01" /><path d="M6.5 13.1h.01" /><path d="M22 5c0 9-4 12-6 12s-6-3-6-12c0-2 2-3 6-3s6 1 6 3" /><path d="M17.4 9.9c-.8.8-2 .8-2.8 0" /><path d="M10.1 7.1C9 7.2 7.7 7.7 6 8.6c-3.5 2-4.7 3.9-3.7 5.6 4.5 7.8 9.5 8.4 11.2 7.4.9-.5 1.9-2.1 1.9-4.7" /><path d="M9.1 16.5c.3-1.1 1.4-1.7 2.4-1.4" />',
  "book-open": '<path d="M12 7v14" /><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />',
  "upload": '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" />',
  "package": '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" /><path d="M12 22V12" /><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7" /><path d="m7.5 4.27 9 5.15" />',
  "flask-conical": '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2" /><path d="M8.5 2h7" /><path d="M7 16h10" />',
  "radio-tower": '<path d="M4.9 16.1C1 12.2 1 5.8 4.9 1.9" /><path d="M7.8 4.7a6.14 6.14 0 0 0-.8 7.5" /><circle cx="12" cy="9" r="2" /><path d="M16.2 4.8c2 2 2.26 5.11.8 7.47" /><path d="M19.1 1.9a9.96 9.96 0 0 1 0 14.1" /><path d="M9.5 18h5" /><path d="m8 22 4-11 4 11" />',
  "sticky-note": '<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z" /><path d="M15 3v4a2 2 0 0 0 2 2h4" />',
  "video": '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" /><rect x="2" y="6" width="14" height="12" rx="2" />',
  "file-text": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" />',
  "repeat": '<path d="m17 2 4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" /><path d="m7 22-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" />',
  "plus": '<path d="M5 12h14" /><path d="M12 5v14" />'
};

// src/jsx.tsx
var tabSvg = (n) => `<svg viewBox="0 0 24 24">${LUCIDE[n] || ""}</svg>`;
var TAB_ICONS = { house: tabSvg("house"), people: tabSvg("users"), bell: tabSvg("bell"), film: tabSvg("film"), building: tabSvg("building-2"), tv: tabSvg("tv"), gear: tabSvg("settings") };
var LAUREL = (() => {
  let s = "";
  for (let i = 0; i < 6; i++) for (const k of [1, -1]) {
    const d = 112 + i * 21, a = d * Math.PI / 180, h2 = d + 90 + k * 38, q = h2 * Math.PI / 180;
    const x = (27 + 19 * Math.cos(a) + 4 * Math.cos(q)).toFixed(1), y = (24 + 19 * Math.sin(a) + 4 * Math.sin(q)).toFixed(1);
    s += `<ellipse cx="${x}" cy="${y}" rx="4.2" ry="1.7" transform="rotate(${h2} ${x} ${y})"/>`;
  }
  return `<svg viewBox="0 0 26 48" width="12" height="22" fill="currentColor" aria-hidden="true">${s}</svg>`;
})();

// src/ui.ts
var ON_WEB = typeof globalThis.document !== "undefined" && /^(https?|capacitor):$/.test(String(globalThis.location?.protocol || ""));
var CSS = `
:root{color-scheme:light dark;
 --bg:#f2f2f7;--card:#fff;--fg:#1c1c1e;--fg2:#66666b;--line:rgba(60,60,67,.12);
 --gut:16px;--inset:14px;--gap-xs:4px;--gap-s:8px;--gap-note:12px;--gap-m:16px;--page:720px;
 /* 圓角、高度、陰影：意思和用法見 DESIGN.md，改數值兩邊一起改（node tools/design-lint.mjs 會比對） */
 --r-xs:4px;--r-sm:6px;--r-md:8px;--r-ctl:10px;--r-box:12px;--r-card:14px;--r-dlg:16px;--r-sheet:18px;--r-hero:20px;--r-full:999px;
 --sh-1:0 1px 3px rgba(0,0,0,.12);--sh-menu:0 8px 28px rgba(0,0,0,.22);--sh-dlg:0 12px 40px rgba(0,0,0,.25);--sh-sheet:0 -4px 24px rgba(0,0,0,.18);
 /* 動態：--ease 是 iOS 面板那條曲線（一開始快、慢慢停下來）；長短見 DESIGN.md「動態」 */
 --ease:cubic-bezier(.32,.72,0,1);--d-tap:.25s;--d-pop:.2s;--d-move:.32s;
 /* 文字大小：--fs 是使用者的放大倍率（1～1.5；web/shim.ts 的 __fs 放在 <html> 上，跟著系統字級或設定的「文字大小」）。--fh 給 20px 以上的大標題、--fb 給裝文字的固定高度框（按鈕、膠囊），都跟著長一部分。
    <html> 另外有 .fs1（1.1 以上）、.fs2（1.3 以上）給要換排法的地方用。新的框要裝文字：高度寫 calc(Npx*var(--fb)) 或 min-height，不要寫死 */
 --fs:1;--fh:calc(1 + (var(--fs) - 1)*.6);--fb:calc(1 + (var(--fs) - 1)*.6);
 --h-s:calc(32px*var(--fb));--h-m:calc(36px*var(--fb));--h-l:calc(40px*var(--fb));--h-tap:calc(44px*var(--fb));
 /* 字級：文字一律用這幾級，不另外寫數字（頭像、表情符號、圖示的大小跟著框，不算在內） */
 --t-mini:calc(11px*var(--fs));--t-cap2:calc(12px*var(--fs));--t-cap:calc(13px*var(--fs));--t-foot:calc(14px*var(--fs));--t-sub2:calc(14px*var(--fs));--t-sub:calc(15px*var(--fs));--t-call:calc(16px*var(--fs));--t-body:calc(17px*var(--fs));--t-h3:calc(20px*var(--fh));--t-h2:calc(24px*var(--fh));--t-h1:calc(28px*var(--fh));--t-big:calc(34px*var(--fh));
 /* 字型：App 和分享圖卡同一份（web/shim.ts 的 FONT 跟這裡一樣） */
 --font:-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif;
 /* --accent-bg：白字的實心按鈕底色（深色模式也用深藍，白字在亮藍上對比不到 4.5）；--accent-c、--red-c：灰底（--chip）上的藍字、紅字；--accent-dim：還不能按的右上角按鈕（對比至少 3：1，看得到、按了會說缺什麼） */
 --bar:rgba(242,242,247,.86);--accent:#0066cc;--accent-bg:#0066cc;--accent-c:#0066cc;--accent-dim:#528ad0;--accent-rgb:10,132,255;--tint:rgba(var(--accent-rgb),.09);--green-t:#157030;--orange-t:#a04800;--red-t:#c4001a;--red-c:#c4001a;--up-t:#b13a08;--down-t:#4357d6;--gold-t:#855800;--green:#30d158;--orange:#ff9f0a;--red:#ff453a;--chip:#e9e9ee;--chip-off:#eeeef3;--chip-fg:#1c1c1e}
@media(prefers-color-scheme:dark){:root{--bg:#000;--tint:rgba(var(--accent-rgb),.2);--card:#1c1c1e;--fg:#f2f2f7;--fg2:#98989d;--line:rgba(84,84,88,.5);--chip:#2c2c2e;--chip-off:#161618;--chip-fg:#f2f2f7;--bar:rgba(0,0,0,.8);--accent:#0a84ff;--accent-c:#3d9bff;--accent-dim:#5f7690;--green-t:#30d158;--orange-t:#ff9f0a;--red-t:#ff453a;--red-c:#ff6961;--up-t:#ff6a00;--down-t:#5e7bff;--gold-t:#e0a100}}
/* 主題色（會員功能；main.tsx 的 APP_COLORS）：整個 App 放在 <html data-theme>，會員頁的示範放在那一塊上。每一色白字按鈕、字和淡底的對比都量過 4.5 以上 */
[data-theme=blue]{--accent:#0066cc;--accent-bg:#0066cc;--accent-c:#0066cc;--accent-dim:#528ad0;--accent-rgb:10,132,255}[data-theme=red]{--accent:#b3303c;--accent-bg:#b3303c;--accent-c:#b3303c;--accent-dim:#c8707a;--accent-rgb:224,68,79}[data-theme=corn]{--accent:#855400;--accent-bg:#855400;--accent-c:#855400;--accent-dim:#a87f3c;--accent-rgb:240,160,32}[data-theme=plum]{--accent:#6a3fc4;--accent-bg:#6a3fc4;--accent-c:#6a3fc4;--accent-dim:#9379d0;--accent-rgb:138,99,240}[data-theme=green]{--accent:#1b6847;--accent-bg:#1b6847;--accent-c:#1b6847;--accent-dim:#5a9078;--accent-rgb:47,158,109}
@media(prefers-color-scheme:dark){[data-theme=blue]{--accent:#0a84ff;--accent-c:#3d9bff;--accent-dim:#5f7690}[data-theme=red]{--accent:#ff7a80;--accent-c:#ff8d92;--accent-dim:#96686b}[data-theme=corn]{--accent:#f5b942;--accent-c:#f5b942;--accent-dim:#8c7340}[data-theme=plum]{--accent:#b197ff;--accent-c:#b9a2ff;--accent-dim:#7c7199}[data-theme=green]{--accent:#5cc796;--accent-c:#5cc796;--accent-dim:#557a69}}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;background:var(--bg);color:var(--fg);font:var(--t-call)/1.4 var(--font);-webkit-text-size-adjust:100%}
button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;text-align:left}
/* 按下去馬上有反應，放開才慢慢回來（所有點得到的東西共用；各自寫了 transition 的照自己的） */
[data-act]{transition:opacity var(--d-tap) ease-out,background-color var(--d-tap) ease-out}[data-act]:active{transition-duration:0s}
.page{min-height:100vh;display:flex;flex-direction:column}
/* iPhone 的 App 和主畫面版（web/shim.ts 決定）：整頁固定不動，只捲 #root，固定在底部的東西才不會被捲走。
   #root 要有 position:relative，裡面用 absolute 擺的東西才會跟著捲、不會露到外面 */
html.boxed,html.boxed body{height:100%;overflow:hidden;overscroll-behavior:none}
html.boxed #root{position:relative;height:100%;overflow-x:hidden;overflow-y:auto}
html.boxed .page:not(.nw){min-height:100%} /* .nw（新增紀錄、編輯貼文）自己照看得到的範圍定高度：鍵盤打開時要縮得下去，不可以被這條撐回整個螢幕 */
html.boxed .page:not(.nw)>.bar{top:var(--kb-top,0px)} /* 鍵盤把整個畫面往上推時，標題列跟著看得到的範圍往下移（barFit） */
/* 返回手勢（iPhone App）：上一頁墊在 #root 下面；移動的是標題列和內容，頁籤列留在原地 */
.under{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none;background:var(--bg);will-change:transform}
.under-dim{position:fixed;inset:0;background:#000;opacity:.12}
html.peel #root{z-index:1;overflow-y:hidden}
html.peel #root .content{background:var(--bg);box-shadow:-6px 0 18px rgba(0,0,0,.14)}
html.peel #root .bar{background:linear-gradient(var(--bar),var(--bar)),var(--bg);-webkit-backdrop-filter:none;backdrop-filter:none}
html.boxed:has([data-still]):not(:has(input:focus,textarea:focus)) #root,html.boxed:has(.mb-full) #root{overscroll-behavior-y:none}
.bar{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:var(--gap-s);padding:calc(env(safe-area-inset-top) + 8px) max(12px,calc((100% - var(--page))/2 - 4px)) 8px;
 background:var(--bar);backdrop-filter:saturate(180%) blur(18px);-webkit-backdrop-filter:saturate(180%) blur(18px);border-bottom:1px solid var(--line)}
@media(hover:none){.bar{cursor:pointer}} /* iPhone 的 Safari：不是按鈕的地方要有這個才收得到點擊（點標題列捲回最上面） */
.back{display:flex;align-items:center;gap:var(--gap-xs);color:var(--accent);font-size:var(--t-body);padding:6px 8px 6px 0;min-width:64px;white-space:nowrap}
.cv.bk{display:flex;align-items:center;justify-content:center;width:12px;height:18px;flex:none}.cv.bk::before{width:10px;height:10px;border-width:2.2px;transform:translateX(2px) rotate(45deg)}
.back-spacer{min-width:64px}
.bar-title{flex:1;text-align:center;min-width:0}
.bar-title .t{font-weight:600;font-size:var(--t-body);line-height:1.25;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:break-word}
.bar-title .s{font-size:var(--t-cap);line-height:1.3;color:var(--fg2);overflow-wrap:anywhere}
.bar-save{padding:6px 2px 6px 12px;font-size:var(--t-body);font-weight:600;color:var(--accent)}
.bar-right{min-width:64px;text-align:right;font-size:var(--t-foot);color:var(--fg2);white-space:nowrap}
.bar-right:has(.bell),.bar-right:has(.fav){display:flex;justify-content:flex-end}
.bar-acts{display:flex;align-items:center;gap:var(--gap-s)}.bar:has(.bar-acts .share) .back{min-width:76px}
.bar-left{min-width:64px;display:flex;justify-content:flex-start}
.bar-left .bell{margin:-6px 0 -6px -4px}
.plus{position:relative;display:block;width:22px;height:22px}
.plus::before,.plus::after{content:"";position:absolute;left:50%;top:50%;width:22px;height:2.2px;border-radius:2px;background:currentColor;transform:translate(-50%,-50%)}
.plus::after{transform:translate(-50%,-50%) rotate(90deg)}
.pw-box{padding:4px var(--inset) 12px}
.pw-box .pw-ta{margin-top:8px;min-height:96px}
.pw-date{position:relative}
.pw-tms{display:flex;align-items:center;gap:var(--gap-s);flex:none}
.pw-time{position:relative;display:flex;align-items:center;justify-content:center;height:var(--h-s);min-width:72px;padding:0 12px;line-height:1;cursor:pointer}
.pw-time input{width:auto;min-width:0;height:100%;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:center;-webkit-appearance:none;appearance:none}
.pw-time input::-webkit-calendar-picker-indicator{display:none}
.pw-time:not(.on)>input{position:absolute;inset:0;width:100%}
.pw-time:not(.on):not(:focus-within)>input{opacity:0}
.pw-time:not(.on):focus-within>span,.pw-time.on>span{display:none}
.pw-tx{display:flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0!important}
.pw-ph{display:flex;flex-wrap:wrap;gap:var(--gap-s);margin-top:10px}
.pw-th,.pw-add{position:relative;width:68px;height:68px;border-radius:var(--r-ctl);overflow:hidden;flex:none}
.pw-th img{width:100%;height:100%;object-fit:cover;display:block}
.pw-th button{position:absolute;top:3px;right:3px;display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff}
.pw-th.busy{display:flex;align-items:center;justify-content:center;background:var(--chip);font-size:var(--t-cap2);color:var(--fg2)}
.pw-add{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:1.5px dashed var(--line);color:var(--accent);font-size:var(--t-cap);font-weight:600;cursor:pointer}
.pw-add svg{width:22px;height:22px}
.pw-add input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:var(--t-call)}
.pw-tip{margin-top:8px;font-size:var(--t-cap);line-height:1.45;color:var(--fg2)}
.ph{display:grid;gap:3px;margin-top:10px;border-radius:var(--r-box);overflow:hidden}
.ph.n2,.ph.n3,.ph.n4{grid-template-columns:1fr 1fr}
.ph button{display:block;padding:0;aspect-ratio:1/1;background:var(--chip);overflow:hidden}
.ph.n1 button{aspect-ratio:4/3}
.ph.n3 button:first-child{grid-row:span 2;aspect-ratio:auto}
.ph img{width:100%;height:100%;object-fit:cover;display:block}
.ph.sm-g{display:flex;gap:var(--gap-xs);border-radius:0;margin-top:8px}
.ph.sm-g button{width:56px;height:56px;aspect-ratio:auto;border-radius:var(--r-md);flex:none}
.ph-big{display:flex;justify-content:center}
.ph-big img{max-width:100%;max-height:70vh;border-radius:var(--r-box);display:block}
.ph-nav{display:flex;justify-content:center;gap:var(--gap-s);margin-top:var(--gap-note)}
.ph-nav button{display:flex;align-items:center;justify-content:center;height:var(--h-l);padding:0 18px;border-radius:var(--r-full);background:var(--card);color:var(--accent);font-size:var(--t-sub)}
.ph-nav button.off{opacity:.35}
.sm{margin-right:6px;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:var(--r-md);font-style:normal;font-size:var(--t-cap);font-weight:700;letter-spacing:-.3px;line-height:1}
.sm.s{font-size:9.5px}
.sm-w{position:relative;display:block;width:32px;height:32px;margin-right:6px}
.sm-w .sm{margin-right:0}.group:has(.ico>.sm,.ico>.sm-w) .item .ico{width:32px;margin-right:2px}.item .ico>.sm,.item .ico>.sm-w{margin-right:0}.sm.st-none{background:var(--chip);color:var(--fg2)}
/* 有圖就不墊色塊（會從圓角邊透出來），加一圈細框：白底的圖示在白底上才看得出邊；圖載不到時 img 會被拿掉，色塊再出來 */
.sm-w:has(img) .sm{visibility:hidden}.sm-w:has(img)::after{content:"";position:absolute;inset:0;border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line);pointer-events:none}
.sm-w img{position:absolute;inset:0;width:32px;height:32px;border-radius:var(--r-md);object-fit:cover}
@media(prefers-color-scheme:dark){.sm{box-shadow:0 0 0 1px rgba(255,255,255,.18) inset}}
.pw-date input{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;font-size:var(--t-call);cursor:pointer;-webkit-appearance:none;appearance:none}
.po.focus{box-shadow:0 0 0 2px var(--accent) inset}
.po-hd .nt-sp{flex:none}
.po-hd .nt-score{flex:none;white-space:nowrap}
.po-name.dim{color:var(--fg2)}
.po-sp{flex:1}
.po-ib{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;color:var(--fg2)}
.po-ib.on,.po-ib:active{background:var(--chip)}
.po-menu{margin-top:var(--gap-s);border-radius:var(--r-box);background:var(--chip);overflow:hidden}
.po-menu>*{display:flex;align-items:center;gap:10px;width:100%;min-height:var(--h-tap);padding:0 12px;font-size:var(--t-sub);color:var(--fg);text-align:left}
.po-menu>*+*{border-top:1px solid var(--line)}
.po-menu>span{color:var(--fg2)}
.po-menu svg{flex:none;width:20px;height:20px;color:var(--fg2)}
.po-menu .danger,.po-menu .danger svg{color:var(--red-c)}
.po-menu button:active{background:rgba(127,127,127,.2)}
.po .th-gone{color:var(--fg2);font-size:var(--t-sub2)}
.content>.cmt-bar{margin-top:var(--gap-s);padding:0}
.group>.cmt-quiet{padding-bottom:10px}
.content>.group{margin-top:var(--gap-s)}
.po-with{margin-top:8px;font-size:var(--t-foot);line-height:1.5;color:var(--fg2)}
.po-with b{font-weight:600;color:var(--fg)}
.po-with button{font-size:var(--t-foot);font-weight:600;color:var(--fg)}
.po-with button.po-untag{font-weight:400;color:var(--accent)}
.po-vote.off .po-v{color:var(--fg2)}
.po-vote.off .po-v svg{opacity:.45}.po-vote.off .po-v:active{background:none}
.bell{position:relative;display:flex;align-items:center;justify-content:center;width:40px;height:40px;margin:-6px -4px -6px 0;padding:0;border-radius:50%;color:var(--fg)}
.bell:active{background:var(--chip)}
.bell-n{position:absolute;top:2px;left:21px;display:flex;align-items:center;justify-content:center;min-width:17px;height:calc(17px*var(--fb));padding:0 4.5px;box-sizing:border-box;border-radius:var(--r-full);background:#ff3b30;color:#fff;font-size:var(--t-cap2);font-weight:700;line-height:1;font-variant-numeric:tabular-nums;box-shadow:0 0 0 2px var(--bar-bg,var(--bg))}
.bell-n.off{display:none}
.ac-po{width:44px;height:44px;border-radius:var(--r-md);object-fit:cover;display:block}
/* 寬螢幕：內容最多 --page 寬、置中（用內距留白，底色照舊滿版） */
.content{flex:1;--side:max(var(--gut),calc((100% - var(--page))/2));padding:8px var(--side) calc(env(safe-area-inset-bottom) + 32px)}
.page.with-tabs .content{padding-bottom:calc(max(env(safe-area-inset-bottom) - 12px,12px) + 104px)}
.tabbar{touch-action:pinch-zoom;position:fixed;left:50%;transform:translateX(-50%);bottom:max(calc(env(safe-area-inset-bottom) - 12px),12px);z-index:10;width:min(92vw,420px);
 display:flex;align-items:center;padding:5px;border-radius:var(--r-full);
 background:rgba(255,255,255,.9);-webkit-backdrop-filter:blur(28px) saturate(190%);backdrop-filter:blur(28px) saturate(190%);
 border:1px solid rgba(255,255,255,.55);box-shadow:0 10px 36px rgba(0,0,0,.16),0 1px 2px rgba(0,0,0,.06),inset 0 1px 0 rgba(255,255,255,.7)}
@media(prefers-color-scheme:dark){.tabbar{background:rgba(40,40,44,.9);border-color:rgba(255,255,255,.1);box-shadow:0 10px 36px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.08)}}
.tab{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 4px 6px;border-radius:var(--r-full);color:var(--fg2);font-size:var(--t-mini);font-weight:600;line-height:1}
.tab svg{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
/* 選到的底色畫在 ::before：換頁籤時滑過去（web/motion.ts），圖示和字不動 */
.tab.on{color:var(--accent)}.tab.on::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;background:rgba(var(--accent-rgb),.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.35)}
@media(prefers-color-scheme:dark){.tab.on::before{background:rgba(var(--accent-rgb),.22)}}
.tab:active{opacity:.6}
/* iPhone App 用系統的頁籤列時（web/shim.ts 的 GlassTabs）：網頁這一條變透明、照舊佔位置；示範打亮其中一格時才現身 */
html.ntab:not(.ntab-web) .tabbar{opacity:0;-webkit-backdrop-filter:none;backdrop-filter:none}
.tab{position:relative}
.tab span{white-space:nowrap}
.tab-av{display:flex;align-items:center;justify-content:center;width:24px;height:24px}.tab-av .av{width:24px;height:24px;font-size:var(--t-mini)}
.tab.on .tab-av .av{box-shadow:0 0 0 2px var(--accent)}.tab-av.none svg{width:22px;height:22px}
.bell.dot::after{content:"";position:absolute;top:7px;right:7px;width:8px;height:8px;border-radius:var(--r-xs);background:#ff3b30;box-shadow:0 0 0 1.5px var(--bar-bg,var(--bg))}
.tab-dot{position:absolute;top:5px;left:calc(50% + 7px);width:8px;height:8px;border-radius:var(--r-xs);background:#ff3b30;box-shadow:0 0 0 1.5px var(--bg)}
.newdot{display:inline-block;width:8px;height:8px;border-radius:var(--r-xs);background:#ff3b30;margin-right:6px;vertical-align:1px}
.sec{margin:var(--gap-m) 0 0}
/* 一頁最上面就是卡片（沒有區段標題）：跟搜尋框、切換列開頭的頁面同一個高度 */
.content>.sec:first-child:has(>.group:first-child){margin-top:var(--gap-s)}
/* 首頁「我的收藏」：切換鈕放在卡片裡，下面接那一種的清單 */
/* 首頁「我的收藏」：四種各一列，一次只展開一種。展開的那一列標題變色、箭頭朝下，
   清單放在標題下方內縮一圈的深色框裡，跟其他三列分得開，不會看成同一層 */
/* 區段標題右邊的小按鈕（回報）：標題靠左、按鈕靠右，共用卡片的左右對齊線 */
.sec-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 var(--inset) var(--gap-s)}
.sec-head .sec-title{margin:0;min-width:0}
.sec-act{flex:none;display:flex;align-items:center;justify-content:center;gap:var(--gap-xs);height:calc(24px*var(--fb));margin:-4px 0;padding:0 9px;border-radius:var(--r-full);background:var(--chip);color:var(--fg2);font-size:var(--t-foot);font-weight:600}
.sec-act svg{flex:none;width:12px;height:12px}
.sec-act:active{opacity:.6}
.bar-save.off{color:var(--accent-dim)}
.bar:has(.pf-head .bell+.bell)>.back{min-width:80px}.bar:has(.bar-wide)>.back{min-width:92px}.bar-wide{min-width:92px;text-align:right}
/* 回報場次有誤：選到的場次變紅、選整間的影城整塊淡紅 */
.srp.all{background:rgba(255,69,58,.08)}
.srp .sr-head{align-items:center}
.srp .sr-head span:last-child{font-size:var(--t-foot)}
.ck.sr-box.on{background:#ff453a;border-color:#ff453a}
.srp.all .sr-head span:last-child{color:var(--red-t);font-weight:600}
.tm.bad{background:#d70015;color:#fff}
.fb-area.sr-area{min-height:72px}
/* 只有一排膠囊的卡片：上下留一樣的距離（.nt-form 是上 4 下 14，給下面還有輸入框的表單用的） */
.sr-why{padding:12px var(--inset)}
.sr-own{padding:0 var(--inset) 12px}.fb-in{display:block;width:100%;box-sizing:border-box;height:var(--h-tap);margin:0;padding:0 14px;border:0;border-radius:var(--r-box);background:var(--chip);color:var(--fg);font:inherit;font-size:var(--t-call);outline:none}
.sec-title{margin:0 var(--inset) var(--gap-s);font-size:var(--t-foot);font-weight:600;color:var(--fg2);letter-spacing:.3px}
.group{background:var(--card);border-radius:var(--r-card);overflow:hidden}
.content>.hint:first-child{margin-top:var(--gap-s)} /* 整頁的說明放在第一張卡片之前 */
.hint{margin:var(--gap-note) var(--inset) 0;font-size:var(--t-foot);color:var(--fg2)}
.hint a{color:var(--accent);text-decoration:none}
.hlink{color:var(--accent);text-decoration:underline;text-underline-offset:2px}
.item{display:flex;align-items:center;gap:10px;padding:11px var(--inset);border-bottom:1px solid var(--line);min-height:46px}
a.item,a.btn{text-decoration:none;color:inherit;-webkit-touch-callout:none}
@media (display-mode: standalone){body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input,textarea,[contenteditable]{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}}
html.shell body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}html.shell input,html.shell textarea,html.shell [contenteditable]{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
.group .item:last-child{border-bottom:0}
.item.tap:active{background:var(--line)}
.item .ico{font-size:20px;width:26px;text-align:center;flex:none}
/* 線條圖示（Lucide）：列表直接畫線條；面板、選單裡的列放在灰色圓底裡 */
.lu{display:block;flex:none}
.lu.lead{display:inline-block;vertical-align:-.18em;margin-right:5px}
.fav-g{white-space:nowrap}
.lu.fav-mk{display:inline-block;vertical-align:-.1em;margin-left:6px;color:#ff2d55}
.lu.hv-on{color:#ff2d55}
.item .ico.lu-i{display:flex;align-items:center;justify-content:center;color:var(--fg)}
.item.danger .ico.lu-i{color:var(--red,#ff3b30)}
.sh .item .ico.lu-i,.dlg .item .ico.lu-i{width:34px;height:34px;border-radius:50%;background:var(--chip)}
.sh .item .ico.lu-i .lu,.dlg .item .ico.lu-i .lu{width:19px;height:19px}
.empty .big .lu{margin:0 auto;color:var(--fg2)}
.item .act .lu{margin:0 auto}
.cv.ar{display:inline-flex;align-items:center;justify-content:center;width:10px;height:10px;margin-left:4px;vertical-align:middle;flex:none}
.cv.ar::before{width:6px;height:6px;border-width:1.8px}
.cv.ar.r::before{transform:translateX(-1.5px) rotate(-135deg)}
.cv.ar.d::before{transform:translateY(-1.5px) rotate(-45deg)}
.cv.ar.u::before{transform:translateY(1.5px) rotate(135deg)}
.item .act .cv.ar{margin:0}
.item .cv.chev,.me-inv .cv.chev,.item.me-perk>.cv{display:flex;align-items:center;justify-content:center;width:12px;height:14px;color:var(--fg2);opacity:.55;flex:none}
.item .cv.chev::before,.me-inv .cv.chev::before,.item.me-perk>.cv::before{width:8px;height:8px;border-width:2px}
.ck{flex:none;display:block;position:relative;box-sizing:border-box;width:22px;height:22px;border-radius:50%;border:1.8px solid var(--fg2);opacity:.55}
.ck.on{background:var(--accent);border-color:var(--accent);opacity:1}
.ck.pad{visibility:hidden}
.ck.on::after{content:"";position:absolute;left:50%;top:50%;width:10px;height:5px;margin:-4.5px 0 0 -6px;border-left:2.4px solid #fff;border-bottom:2.4px solid #fff;border-radius:1px;transform:rotate(-45deg)}
.item>.ck{margin:0 2px}
.item .rank{flex:none;width:calc(34px*var(--fb));text-align:center;font-size:var(--t-body);font-weight:700;font-variant-numeric:tabular-nums;color:var(--fg2);white-space:nowrap;overflow:hidden}
.item .rank.d3{font-size:calc(15px*var(--fb))}
.item .rank.d4{font-size:calc(13px*var(--fb));letter-spacing:-.2px}
.item .rank.top{color:var(--orange-t)}
.item .thumb{flex:none;width:44px;height:66px;border-radius:var(--r-sm);object-fit:cover;background:var(--chip)}
.item .thumb.none{display:block}
.gen{position:relative;overflow:hidden;display:flex!important;flex-direction:column;color:#fff;text-align:center}
.gen>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.gen>img.still-bg{filter:blur(10px) brightness(.6);transform:scale(1.3)}
.gen>img.still{object-fit:contain}
.gen .clap{flex:none;height:17%;background:repeating-linear-gradient(115deg,#fff 0 14%,#17181c 14% 28%);border-bottom:1px solid rgba(0,0,0,.35)}
.gen .gt{flex:1;min-height:0;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:0 7%;font-weight:800;line-height:1.2;font-size:9px;text-shadow:0 1px 2px rgba(0,0,0,.25)}
.gen .gt>span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;word-break:break-word}
.gen .gt.m{font-size:8px}.gen .gt.l{font-size:7px}
.gen .perf{flex:none;height:9%;opacity:.5;background:repeating-linear-gradient(90deg,transparent 0 6%,#fff 6% 15%,transparent 15% 20%);background-size:70% 50%;background-position:center;background-repeat:no-repeat}
.poster.gen .gt{font-size:19px;padding:0 9%}.poster.gen .gt.m{font-size:15px}.poster.gen .gt.l{font-size:12px}
.poster.gen .gt>span{-webkit-line-clamp:4}
.poster.gen .clap{border-bottom-width:3px}
.g0{background:linear-gradient(160deg,#3b4a6b,#1f2a44)!important}.g1{background:linear-gradient(160deg,#6b3b4a,#3d1f2a)!important}.g2{background:linear-gradient(160deg,#2f5d50,#16352d)!important}.g3{background:linear-gradient(160deg,#5a4a2f,#33290f)!important}.g4{background:linear-gradient(160deg,#4a3b6b,#281f44)!important}.g5{background:linear-gradient(160deg,#3a3d42,#1f2125)!important}
.item .body{flex:1;min-width:0}
.item .title{font-size:var(--t-call);overflow-wrap:anywhere}
.item .sub{font-size:var(--t-foot);color:var(--fg2);margin-top:2px;white-space:pre-line;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
/* 用換行分開的幾行說明：每行各自一段，放不下就換行（不截成「…」） */
.item .sub .sgm{display:inline-block;max-width:100%}
/* 幾段短資訊排成一串：整段換行，不截字。段和段之間的小圓點畫在每一段的左邊；外層裁掉左邊多出來的那一格，所以每一行開頭不會有圓點，行尾也不會留分隔符號 */
.item .sub.segs{display:block;overflow:hidden;white-space:normal;-webkit-line-clamp:unset;text-overflow:clip}
.item .sub.segs>div,.rs .segs>div{display:flex;flex-wrap:wrap;margin-left:-13px;row-gap:1px}
.item .sub.segs span,.rs .segs span{position:relative;padding-left:13px;max-width:100%;min-width:0}
.item .sub.segs span::before,.rs .segs span::before{content:"";position:absolute;left:5px;top:50%;width:3px;height:3px;margin-top:-1.5px;border-radius:50%;background:currentColor;opacity:.55}
.rs .segs{overflow:hidden}
.item .sub.one{display:block;white-space:normal;overflow:visible;-webkit-line-clamp:unset}
.item .sub.full{display:block;overflow:visible;-webkit-line-clamp:unset}
.item.danger .title{color:var(--red-t)}
.tg{flex:none;position:relative;width:46px;height:28px;margin-left:10px;border-radius:var(--r-full);background:var(--chip);transition:background var(--d-move) var(--ease)}
.tg i{position:absolute;left:2px;top:2px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform var(--d-move) var(--ease)}
.tg.on{background:var(--green)}
.tg.on i{transform:translateX(18px)}
.steps{flex:none;display:flex;gap:3px;margin-left:10px;padding:3px;border-radius:var(--r-ctl);background:var(--chip)}
.steps i{min-width:26px;padding:4px 5px;border-radius:7px;font-style:normal;font-size:var(--t-foot);text-align:center;color:var(--fg2)}
.steps i.on{background:var(--card);color:var(--fg);font-weight:700;box-shadow:0 1px 2px rgba(0,0,0,.15)}
.newbar{display:flex;align-items:stretch;margin:8px 0 4px;border-radius:var(--r-box);background:rgba(var(--accent-rgb),.14);overflow:hidden}
.newbar-main{flex:1;min-width:0;padding:9px 4px 9px 12px;text-align:left}
.newbar-main b{display:block;font-size:var(--t-sub2);color:var(--accent)}
.newbar-main b:after{content:" ›"}
.newbar-main span{display:block;margin-top:1px;font-size:var(--t-foot);color:var(--fg2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.newbar-x{flex:none;width:44px;color:var(--fg2);font-size:var(--t-sub2)}
.sec-title .cl-sum{margin-left:8px;font-weight:400}
.cl{padding:4px var(--inset) 6px}
.cl-g{padding:10px 0 6px}
.cl-g+.cl-g{border-top:1px solid var(--line)}
.cl-h{display:inline-block;padding:2px 9px;border-radius:var(--r-xs);font-size:var(--t-cap);font-weight:700}
.cl-h.new{background:rgba(48,209,88,.18);color:var(--green-t)}
.cl-h.better{background:rgba(var(--accent-rgb),.15);color:var(--accent-c)}
@media(prefers-color-scheme:dark){.cl-h.new{color:var(--green)}}
.cl-list{margin:6px 0 0;padding:0;list-style:none}
.cl-list li{position:relative;padding:6px 0 6px 14px;font-size:var(--t-sub);line-height:1.5;color:var(--fg)}
.cl-list li:before{content:"";position:absolute;left:2px;top:15px;width:5px;height:5px;border-radius:50%;background:var(--fg2);opacity:.6}
.cl-list li.fresh:before{background:var(--accent);opacity:1}
.cl-new{margin-right:6px;padding:1px 6px;border-radius:var(--r-sm);background:var(--accent-bg);color:#fff;font-style:normal;font-size:var(--t-cap2);font-weight:700;vertical-align:1px}
.yr-undated{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 10px;width:100%;padding:11px var(--inset);border-radius:var(--r-box);background:var(--card);font-size:var(--t-sub2);color:var(--fg);text-align:left}
.yr-undated b{color:var(--accent);font-weight:600;white-space:nowrap}
.seg+.yr-undated{margin-top:10px}
.diary-seg{margin-top:var(--gap-m)}.diary-seg .seg{margin:0} /* 我的片單：切換列跟上下的區段各隔一個區段間距 */
.wt-hint{margin-top:6px;font-size:var(--t-foot);line-height:1.45;color:var(--fg2)}
.cl-more .cv{display:flex;align-items:center;justify-content:center;width:10px;height:12px;margin-left:6px}.cl-more .cv::before{width:7px;height:7px;border-width:2px}
.cl-more{display:flex;align-items:center;justify-content:center;width:100%;padding:11px 0;border-top:1px solid var(--line);color:var(--accent);font-size:var(--t-sub);font-weight:600;text-align:center}
.cl-more:first-child{border-top:0}
.poster-add{position:relative;flex:none;display:block;padding:0;line-height:0;border-radius:var(--r-box)}
.poster-add:active{opacity:.7}
.poster-add-tag{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);padding:4px 9px;border-radius:var(--r-xs);background:rgba(0,0,0,.6);color:#fff;font-size:var(--t-cap2);line-height:1.2;white-space:nowrap}
.gr-ask{display:flex;align-items:center;gap:var(--gap-s);margin:8px 0 2px;padding:9px 12px;border-radius:var(--r-box);background:var(--card)}
.gr-q{flex:1;min-width:0;font-size:var(--t-sub2);color:var(--fg)}
.gr-q b{margin:0 2px;font-weight:700}
.gr-no{flex:none;padding:5px 12px;border-radius:var(--r-full);background:var(--line);color:var(--fg);font-size:var(--t-sub2)}
.gr-link{display:block;margin:2px auto 0;padding:6px 10px;font-size:var(--t-foot);color:var(--accent);text-align:center}
.gr-link:active{opacity:.6}
.gr-same{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-note);padding:var(--gap-note) var(--inset);border-bottom:1px solid var(--line)}
.gr-same:last-child{border-bottom:0}
.gr-same b{display:block;font-size:var(--t-call);font-weight:600}.gr-same b.ok{color:var(--green-t)}.gr-same b.no{color:var(--orange-t)}
.gr-same small{display:block;font-size:var(--t-sub2);color:var(--fg2)}
.gr-same>span{flex:none;display:flex;gap:var(--gap-m)}
.gr-site{display:flex;align-items:center;min-height:var(--h-tap);margin:-10px 0;font-size:var(--t-sub);color:var(--accent);text-decoration:none}
.gr-same:has(+.gr-two){border-bottom:0;padding-bottom:0}
.gr-two{display:flex;gap:var(--gap-s);padding:var(--gap-note) var(--inset);border-bottom:1px solid var(--line)}
.gr-two:last-child{border-bottom:0}
.gr-two>i{flex:none;width:24px;margin-top:84px;font-style:normal;color:var(--fg2)}
.gr-c{flex:1 1 0;min-width:0;max-width:200px}
.gr-c span,.gr-c small{display:block;font-size:var(--t-sub2);color:var(--fg2)}.gr-c b{display:block;font-size:var(--t-sub);font-weight:600}
.gr-c img,.gr-nopic{display:flex;align-items:center;justify-content:center;width:96px;height:144px;margin:var(--gap-xs) 0 var(--gap-s);border-radius:var(--r-md);object-fit:cover;background:var(--chip);color:var(--fg2);font-size:var(--t-cap);font-style:normal}
.tk-c button{display:block;max-width:100%;margin-top:var(--gap-xs)}.tk-c img{display:block;width:auto;height:auto;max-width:100%;max-height:240px;margin:0;border-radius:var(--r-sm);object-fit:contain;background:none}.tk-dot{display:inline-block;vertical-align:-2px}.gr-same small.ok{color:var(--green-t)}.gr-same small.no{color:var(--orange-t)}
.gr-seg{margin-top:var(--gap-m)}.gr-seg .seg{margin:0}
.gr-chips{display:flex;flex-wrap:wrap;gap:var(--gap-s);padding:var(--inset)}
.sv-v{padding:var(--gap-note) var(--inset);border-bottom:1px solid var(--line)}.sv-v:last-child{border-bottom:0}.sv-v>span{display:block;margin-bottom:var(--gap-s);font-size:var(--t-sub2);color:var(--fg2)}.sv-v .gr-chips{padding:0}.gr-same small.sv-say{margin-top:var(--gap-xs);color:var(--fg);overflow-wrap:anywhere}
.gr-chips .fl-c{min-height:var(--h-tap)}
.gr-chips .gr-add{background:var(--tint);color:var(--accent-c);font-weight:600}.gr-chips .gr-out{background:var(--chip-off);color:var(--fg2);text-decoration:line-through}
.gr-foot .btn:first-child{flex:0 0 auto;width:auto;padding-left:24px;padding-right:24px}
.gr-foot.none .btn:last-child{background:var(--chip);color:var(--fg2)}
.gr-apply{flex:none;padding:5px 16px;border-radius:var(--r-full);background:var(--accent-bg);color:#fff;font-size:var(--t-sub2);font-weight:600}
.warnbar{display:flex;align-items:center;gap:10px;margin:8px 0 4px;padding:10px 12px;border-radius:var(--r-box);background:rgba(255,159,10,.16);font-size:var(--t-sub2);line-height:1.4}
.warnbar span{flex:1;min-width:0}
.warnbar-go{flex:none;padding:6px 14px;border-radius:var(--r-full);background:var(--accent-bg);color:#fff;font-size:var(--t-sub2);font-weight:600}
.item .sub.dim{font-size:var(--t-cap);margin-top:1px}
/* 窄螢幕（320）：一列能放的字少，說明多留一行才不會被截 */
@media (max-width:359px){.item .sub{-webkit-line-clamp:3}}
.item .right{font-size:var(--t-sub2);color:var(--fg2);flex:0 1 auto;max-width:62%;text-align:right}
.it-dot{display:inline-block;width:8px;height:8px;margin-right:6px;border-radius:50%;background:#ff3b30;vertical-align:calc(.35em - 4px)}
/* 左邊只有一行標題、右邊是值的列（在哪裡看｜影城名稱）：標題照自己的寬度、不被右邊擠到換行，剩下的寬度都給右邊的值 */
.item .body:has(>.title:only-child):has(~.right){flex:0 0 auto;max-width:55%}
.item .body:has(>.title:only-child)~.right{flex:1 1 auto;min-width:0;max-width:none}
/* 右邊只有一個展開箭頭（沒有字）：標題不用讓位，整行給標題 */
.item .body:has(>.title:only-child):has(~.right>.cv:only-child){flex:1 1 auto;max-width:none}.item .body:has(>.title:only-child)~.right:has(>.cv:only-child){flex:none}
.item .hi{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:1px;max-width:38%;text-align:right;color:var(--fg)}
.item .hi .hv{display:flex;align-items:center;gap:var(--gap-xs);white-space:nowrap}
.item .hi b{font-size:var(--t-body);font-weight:700;font-variant-numeric:tabular-nums;line-height:1.15}
.item .hi small{font-size:var(--t-mini);font-weight:600;color:var(--fg2);white-space:nowrap}
.item .hi i{font-style:normal}
.item .hi .tmdb{background:linear-gradient(90deg,#90cea1,#01b4e4);color:#0d253f;font-size:8.5px;font-weight:800;display:inline-flex;align-items:center;height:12.5px;line-height:1;padding:1px 4.5px 0;border-radius:var(--r-full);letter-spacing:-.3px}.item .hi.none .tmdb{opacity:.5}
.item .hi .imdb{background:#f5c518;color:#000;font-size:9px;font-weight:800;padding:1px 3px;border-radius:3px;letter-spacing:-.2px}
.item .hi .emo{font-size:14px}
.item .hi .star{color:var(--accent)}
.item .hi.good b{color:var(--green-t)}.item .hi.mid b{color:var(--orange-t)}.item .hi.bad b{color:var(--red-t)}
.item .hi.none b{color:var(--fg2);font-weight:600}
.item .hi.none .emo{filter:grayscale(1);opacity:.6}.item .hi.none .imdb{opacity:.5}
.item .hi.money b,.item .hi.cinemas b,.item .hi.date b{color:var(--fg)}
@media(prefers-color-scheme:dark){.item .hi.good b{color:#30d158}.item .hi.mid b{color:#ffb340}.item .hi.bad b{color:#ff6961}}
.pill{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:var(--r-xs);font-size:var(--t-cap2);font-weight:700;line-height:1.5;vertical-align:middle;white-space:nowrap}
.pill.now{background:rgba(48,209,88,.2);color:var(--green-t)}
.pill.off{background:rgba(255,69,58,.18);color:var(--red-t)}
.pill.few{background:rgba(255,204,0,.28);color:#8a6d00}
@media(prefers-color-scheme:dark){.pill.few{color:#ffd60a}}
.pill.soon,.pill.pre{background:rgba(255,159,10,.2);color:var(--orange-t)}
.pill.gone,.pill.none,.pill.next{background:var(--chip);color:var(--fg2)}
@media(prefers-color-scheme:dark){.pill.now{color:#30d158}.pill.off{color:#ff6961}.pill.soon,.pill.pre{color:#ffb340}}
.item .title .pill{position:relative;top:-2px;margin-left:0}
.item .title.tagged .tg-t{margin-right:6px}/* 距離算在片名這邊：標籤換到下一行時才會對齊片名左緣 */
.item.kv .right .pill{margin-left:0;font-size:var(--t-cap);padding:2px 9px}
.item.kv .body{flex:0 0 auto}
.item.kv .right .rv{display:inline-block;padding:3px 10px;border-radius:var(--r-full);background:var(--chip);color:var(--fg)}
/* 電腦版（有滑鼠）：能點的地方游標變手指、滑過去有回饋；用鍵盤 Tab 走到的按鈕有外框 */
@media(hover:hover) and (pointer:fine){[data-act]{cursor:pointer}.item.tap:hover{background:rgba(127,127,127,.09)}.wk-b:not(.off):hover,.wk-l:hover,.fav:hover,.item .act:hover{filter:brightness(.9)}.pp[data-act]:hover,.pp:has(>.pp-go:hover){background:rgba(127,127,127,.09)}.pp-act:hover{background:var(--line)}}
button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.wk-nav{margin-left:auto;display:flex;align-items:center;gap:6px}
/* 框裡的箭頭用畫的（兩條邊轉 45 度），不用字型裡的 ‹ ›：字型的符號在不同裝置上高低不一樣，對不準框的正中間 */
.cv::before{content:"";display:block;width:8px;height:8px;border-left:2.5px solid currentColor;border-bottom:2.5px solid currentColor}
.cv.l::before{transform:translateX(2px) rotate(45deg)}
.cv.r::before{transform:translateX(-2px) rotate(-135deg)}
.item.wk{min-height:46px;padding-top:0;padding-bottom:0}
.wk-b{flex:none;display:flex;align-items:center;justify-content:center;padding:0;width:32px;height:32px;border-radius:var(--r-dlg);background:var(--chip);color:var(--fg)}
.wk-b.off{opacity:.3}
.dlg-wrap{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:24px;overscroll-behavior:contain;animation:dlg-in .16s ease-out}
.dlg-bg{position:absolute;inset:0;background:rgba(0,0,0,.4)}
.dlg{animation:dlg-pop var(--d-pop) var(--ease);position:relative;width:100%;max-width:320px;max-height:100%;display:flex;flex-direction:column;border-radius:var(--r-dlg);background:var(--card);overflow:hidden;box-shadow:var(--sh-dlg)}
.dlg-tx{padding:20px 20px 16px;overflow-y:auto;text-align:left}
.dlg-tx b{display:block;font-size:var(--t-body);font-weight:600;text-align:center;margin-bottom:10px}
.dlg-tx p,.dlg-tx ul{margin:0;font-size:var(--t-sub2);line-height:1.5;color:var(--fg2)}
.dlg-tx ul{padding-left:18px}.dlg-tx li+li{margin-top:4px}
.dlg-tx .dlg-in{margin-top:var(--gap-m);background:var(--chip);text-align:center;font-size:var(--t-h3);font-weight:600;-moz-appearance:textfield;appearance:textfield}.dlg-in::-webkit-inner-spin-button,.dlg-in::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.dlg-act{flex:none;display:flex;border-top:1px solid var(--line)}
.dlg-act button{flex:1;min-width:0;height:calc(48px*var(--fb));display:flex;align-items:center;justify-content:center;font-size:var(--t-body);color:var(--accent)}
.dlg-act button+button{border-left:1px solid var(--line)}
.dlg-col{flex:none;display:flex;flex-direction:column;border-top:1px solid var(--line)}
.dlg-col button{height:calc(48px*var(--fb));display:flex;align-items:center;justify-content:center;font-size:var(--t-body);color:var(--accent)}
.dlg-col button+button{border-top:1px solid var(--line)}
.dlg-col .ok{font-weight:600}.dlg-col .danger{color:var(--red-t)}.dlg-col button:active{background:var(--chip)}
.dlg-act .ok{font-weight:600}.dlg-act .danger{color:var(--red-t)}
.dlg-act button:active{background:var(--chip)}
@keyframes dlg-in{from{opacity:0}to{opacity:1}}@keyframes dlg-pop{from{transform:scale(1.06)}}@keyframes menu-in{from{opacity:0;transform:scale(.94)}}
.tour{position:fixed;inset:0;z-index:95;animation:dlg-in .2s ease-out}
.tour-hole{position:absolute;border-radius:var(--r-box);box-shadow:0 0 0 9999px rgba(0,0,0,.6);transition:top .35s ease,left .35s ease,width .35s ease,height .35s ease;pointer-events:none}
.tour-hole::after{content:"";position:absolute;inset:-3px;border-radius:var(--r-card);border:2px solid #fff;animation:tour-ring 1.6s ease-out infinite}
.tour-tap{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(var(--accent-rgb),.35);border:2px solid #fff;animation:tour-tap 1.4s ease-in-out infinite}
.tour-tip{position:absolute;left:50%;width:min(340px,calc(100vw - 32px));transform:translateX(-50%);padding:16px;border-radius:var(--r-dlg);background:var(--card);color:var(--fg);box-shadow:0 12px 40px rgba(0,0,0,.3);transition:top .35s ease}
.tour-tip b{display:block;font-size:var(--t-body);font-weight:600;margin-bottom:4px}
.tour-tip p{margin:0;font-size:var(--t-sub2);line-height:1.5;color:var(--fg2)}
.tour-foot{display:flex;align-items:center;gap:var(--gap-note);margin-top:14px}
.tour-dots{display:flex;gap:6px;margin-right:auto}
.tour-dots i{width:6px;height:6px;border-radius:50%;background:var(--line)}.tour-dots i.on{background:var(--accent)}
.tour-foot button{height:var(--h-m);padding:0 14px;border-radius:var(--r-full);display:flex;align-items:center;justify-content:center;font-size:var(--t-sub);font-weight:600}
.tour-skip{color:var(--fg2)}.tour-next{background:var(--accent-bg);color:#fff}
@keyframes tour-ring{0%{opacity:.9;transform:scale(1)}70%,100%{opacity:0;transform:scale(1.08)}}
@keyframes tour-tap{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(.7);opacity:.5}}
@media(prefers-reduced-motion:reduce){.tour-hole,.tour-tip{transition:none}.tour-hole::after,.tour-tap{animation:none}}
.gs-bar{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-note);min-height:32px;margin-top:var(--gap-s);padding-left:var(--inset)}
.gs-n{font-size:var(--t-foot);font-weight:600;color:var(--fg2)}
.gs-pill{position:relative;overflow:hidden;flex:none;display:flex;align-items:center;justify-content:center;gap:6px;height:var(--h-s);padding:0 12px;border-radius:var(--r-full);background:var(--chip);color:var(--accent-c);font-size:var(--t-sub2);font-weight:600;white-space:nowrap}
.gs-pill svg{flex:none;width:16px;height:16px}
.gs-acts{flex:none;display:flex;gap:var(--gap-s)}
.gs-pill.on{background:var(--accent-bg);color:#fff}
.gs-pill b{display:flex;align-items:center;justify-content:center;min-width:18px;height:calc(18px*var(--fb));padding:0 5px;border-radius:var(--r-full);background:#fff;color:var(--accent);font-size:var(--t-cap);font-weight:700}
.gs-pill .gs-s{display:none}
@media (max-width:379px){.gs-pill .gs-l{display:none}.gs-pill .gs-s{display:inline}}
.gs-n{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cv.d::before{transform:translateY(-2px) rotate(-45deg)}
.cv.u::before{transform:translateY(2px) rotate(135deg)}
/* 年度前十的調整名單：名次、海報、片名、右邊一排操作鈕 */
.tp-row{display:flex;align-items:center;gap:var(--gap-note);padding:10px var(--inset)}
.tp-row+.tp-row{border-top:1px solid var(--line)}
.tp-n{flex:none;display:flex;align-items:center;justify-content:center;width:22px;font-size:var(--t-call);font-weight:700;font-variant-numeric:tabular-nums;color:var(--fg2)}
.tp-row:first-child .tp-n{color:var(--gold-t)}
.tp-b{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.tp-t{font-size:var(--t-sub);font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.tp-b small{font-size:var(--t-cap);line-height:1.35;color:var(--fg2)}
.tp-row.bad small{color:var(--red-t)}
.tp-acts{display:flex;align-items:center;gap:var(--gap-s);margin-top:6px}
.tp-acts button{display:flex;align-items:center;justify-content:center;width:40px;height:30px;padding:0;border-radius:var(--r-md);background:var(--chip);color:var(--fg);font-size:var(--t-foot);font-weight:600}
.tp-acts button[aria-disabled=true]{opacity:.3;pointer-events:none}
.tp-acts .cv::before{width:7px;height:7px;border-width:2px}
.tp-save{display:flex;flex-direction:column;gap:var(--gap-s)}
.gd-row{padding:12px var(--inset)}
.gd-row+.gd-row{border-top:1px solid var(--line)}
.gd-top{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-s);margin-bottom:var(--gap-s)}
.gd-topic{min-width:0;display:flex;align-items:center;gap:6px;height:calc(30px*var(--fb));padding:0 10px;border-radius:var(--r-md);background:var(--chip);color:var(--accent-c);font-size:var(--t-foot);font-weight:600}
.gd-topic span{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.gd-topic .cv::before{width:6px;height:6px;border-width:2px}
.gd-clr{flex:none;display:flex;align-items:center;justify-content:center;height:calc(30px*var(--fb));padding:0 10px;border-radius:var(--r-md);background:var(--chip);color:var(--fg2);font-size:var(--t-foot);font-weight:600}
.gd-pick{display:flex;align-items:center;gap:var(--gap-note);width:100%;text-align:left;color:var(--fg)}
.gd-pick>.cv{flex:none;color:var(--fg2)}
.gd-row.bad small{color:var(--red-t)}
.gd-empty{display:flex;align-items:center;justify-content:center;width:100%;height:100%;box-sizing:border-box;border:1.5px dashed var(--line);border-radius:var(--r-sm);color:var(--fg2);font-size:var(--t-h3)}
/* 自己寫題目：輸入框和按鈕一樣高、在卡片裡上下置中（蓋掉 .nt-form 的上 4 下 14 和按鈕的 margin-top） */
.nt-form.gd-own{display:flex;align-items:stretch;gap:var(--gap-s);padding:var(--inset)}
.nt-form.gd-own .field{flex:1;min-width:0;margin:0}
.nt-form.gd-own .btn{flex:none;width:auto;margin:0;padding:0 16px;display:flex;align-items:center;justify-content:center}
.page.nw{position:fixed;left:0;right:0;top:0;height:100vh;height:100dvh;min-height:0;background:var(--bg);z-index:4}
.btn.nw-del{display:flex;align-items:center;justify-content:center;width:100%}
.nw-dots{display:block;width:4px;height:4px;border-radius:50%;background:currentColor;box-shadow:-7px 0 0 currentColor,7px 0 0 currentColor}
.cmp.nw-cmp{flex:1;min-height:0;display:flex;flex-direction:column;margin:0;border-radius:0;background:none}
.content.nw-body{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:var(--gap-s) var(--gut) var(--gap-m)}
.nw-film{display:flex;align-items:center;gap:var(--gap-note);padding:10px 12px;border-radius:var(--r-card);background:var(--card)}
.nw-film-b{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.nw-film-b b{font-size:var(--t-body);font-weight:700;line-height:1.3;overflow-wrap:anywhere}
.nw-film-b small{font-size:var(--t-foot);color:var(--fg2)}
.nw-chips{display:flex;gap:var(--gap-s);margin-top:var(--gap-note)}
.nw-chips+.nw-chips{margin-top:var(--gap-s)}
.nw-chip{flex:0 1 auto;min-width:0;display:flex;align-items:center;justify-content:center;height:var(--h-s);padding:0 12px;border-radius:var(--r-md);box-shadow:inset 0 0 0 1px var(--line);color:var(--fg2);font-size:var(--t-sub2)}
.nw-chip span{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.nw-chip.nw-fix{flex:none}
.nw-chip.on{box-shadow:none;background:var(--chip);color:var(--fg);font-weight:600}
.nw-chip.nw-spo.on{background:var(--accent-bg);color:#fff}
.cmp .cmp-ta.nw-ta{min-height:120px;margin:0;padding:0;border-radius:0;background:none;font-size:var(--t-body);line-height:calc(24px*var(--fs))}
.nw-ta::placeholder{color:var(--fg2);opacity:1}
.nw-box{margin-top:var(--gap-s);padding:12px 14px;border-radius:var(--r-card);background:var(--card)}
.nw-box+.nw-chips{margin-top:var(--gap-note)}
.nw-addph{position:relative;display:flex;align-items:center;justify-content:center;width:38px;height:38px;margin:4px -8px -8px auto;border-radius:var(--r-ctl);color:var(--fg2);cursor:pointer;overflow:hidden}
.nw-addph svg{width:22px;height:22px}
.nw-addph:active{background:rgba(127,127,127,.2)}
.nw-addph input[type=file]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.page.nw.typing .nw-addph{display:none}
.page.nw:not(.typing) .nw-foot{display:none}
.page.nw:not(.typing) .content.nw-body{padding-bottom:calc(var(--gap-m) + env(safe-area-inset-bottom))}
.nw-cmp .cmp-ph{padding:var(--gap-s) 0 0}
.nw-foot{flex:none;padding:0 var(--gut) calc(8px + env(safe-area-inset-bottom))}
.nw.kb .nw-foot{padding-bottom:8px}
.nw-foot .cmp-at{margin:0 0 6px}
.nw-foot .cmp-bar{border-radius:22px;background:var(--chip);padding:0 8px}
@media (min-width:760px){.page.nw{max-width:calc(var(--page) + 2*var(--gut));margin:0 auto}}
.sh.fl{height:auto;max-height:78vh;max-height:78dvh}
.sh-share{padding-bottom:calc(var(--gap-m) + env(safe-area-inset-bottom))}
/* 「現在有什麼可以看」：日期卡、時段膠囊、範圍卡、固定在下面的找場次鈕 */
.nq-lab{display:flex;align-items:baseline;justify-content:space-between;gap:var(--gap-s);margin:var(--gap-m) var(--inset) var(--gap-s);font-size:var(--t-cap);font-weight:600;color:var(--fg2)}
.nq-lab:first-child{margin-top:var(--gap-s)}
.nq-lab em{font-style:normal;font-weight:400}
/* 首頁「本週新片」：一排可以橫滑的海報，左右滑到頁面邊緣；標題和第一張對齊卡片內容左緣 */
.hwk,.fav-home{margin-top:var(--gap-m)}
/* 首頁「我的收藏」：切換列下面直接是內容；影人是一排圓形照片 */
.fav-seg .seg{margin:var(--gap-s) 0 0}.fav-home .fav-seg .seg{margin:0 0 var(--gap-s)}
.fav-home .hwk-row{margin-top:0;padding-top:0}
.hwk-row.ppl{--pw:calc(var(--t-foot)*6 + 4px);--pa:calc(72px*var(--fs));--po:calc((var(--pw) - var(--pa))/2);gap:var(--gap-xs);padding-left:calc(var(--gut) + var(--inset) - var(--po))} /* 一格放得下 6 個字（克里斯多福・），照片跟著文字放大；--po = 照片到格子邊的距離，扣掉它第一張照片才對齊標題 */
.fv-p{flex:none;width:var(--pw);display:flex;flex-direction:column;align-items:center;color:var(--fg)}
.fv-p .pp-av{width:var(--pa);height:var(--pa);font-size:calc(24px*var(--fs))}
.fv-p b{word-break:keep-all;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;max-width:100%;margin-top:6px;font-size:var(--t-foot);font-weight:600;line-height:1.35;text-align:center}
.fv-p small{font-size:var(--t-cap2);line-height:1.35;color:var(--fg2);white-space:nowrap}.fv-p small.on{color:var(--accent);font-weight:600}
.hwk-h{display:flex;align-items:center;justify-content:space-between;margin:0 var(--inset) var(--gap-s)}
.hwk-t{margin:0;word-break:keep-all;font-size:var(--t-body);font-weight:700;line-height:1.3}
.hwk-more{display:flex;flex:none;white-space:nowrap;align-items:center;min-height:var(--h-s);font-size:var(--t-foot);font-weight:600;color:var(--accent)}
.hwk-row{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;margin:-4px calc(-1 * var(--gut)) -4px;padding:4px calc(var(--gut) + var(--inset))}
.hwk-row::-webkit-scrollbar{display:none}
.hwk-c{position:relative;display:flex;flex-direction:column;flex:none;width:112px;min-width:0}
.hwk-p{display:block;flex:none;width:112px;height:168px;border-radius:var(--r-box);background:var(--chip);box-shadow:0 1px 4px rgba(0,0,0,.12)}
.hwk-p.gen .gt{font-size:var(--t-sub2);padding:0 9%}.hwk-p.gen .gt.m{font-size:var(--t-cap)}.hwk-p.gen .gt.l{font-size:var(--t-mini)}
.hwk-d{position:absolute;top:6px;left:6px;display:flex;align-items:center;justify-content:center;height:calc(20px*var(--fb));padding:0 8px;border-radius:var(--r-xs);background:rgba(0,0,0,.62);color:#fff;font-size:var(--t-cap2);font-weight:700;line-height:1;white-space:nowrap}
.hwk-d.on{background:var(--accent-bg)}
.hwk-n{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;margin-top:6px;font-size:var(--t-foot);font-weight:600;line-height:1.35}.hwk-c.hold .hwk-n{min-height:2.7em}.fs2 .hwk-n{-webkit-line-clamp:3}.fs2 .hwk-s{white-space:normal} /* 片名最多兩行（文字放大 1.3 倍以上三行）；讀取中先留兩行高 */
.hwk-s{font-size:var(--t-cap2);line-height:1.35;color:var(--fg2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* 小手機（示範首頁三種樣子）：照比例畫出搜尋框、那一排海報、四格入口、下面的清單。尺寸跟著 --mw 等比縮放 */
.mph{--mw:96px;display:flex;flex-direction:column;flex:none;width:var(--mw);height:calc(var(--mw) * 1.8);padding:calc(var(--mw) * .08) calc(var(--mw) * .06);border:3px solid var(--fg);border-radius:calc(var(--mw) * .17);background:var(--bg);overflow:hidden;text-align:left}
.mph-s{flex:none;display:block;height:calc(var(--mw) * .1);border-radius:calc(var(--mw) * .04);background:var(--card)}
.mph-h{flex:none;display:flex;align-items:center;justify-content:space-between;margin:calc(var(--mw) * .06) 1px calc(var(--mw) * .03)}
.mph-h b{font-size:var(--t-mini);font-weight:700;line-height:1.2;color:var(--fg);white-space:nowrap}
.mph-h i{display:block;width:calc(var(--mw) * .14);height:4px;border-radius:2px;background:var(--accent)}
.mph-r{flex:none;display:flex;gap:3px;overflow:hidden;margin-right:calc(var(--mw) * -.06)}
.mph-p{position:relative;flex:none;display:block;width:calc(var(--mw) * .23);height:calc(var(--mw) * .345);border-radius:3px;overflow:hidden;background:var(--chip)}
.mph-p img{display:block;width:100%;height:100%;object-fit:cover}
.mph-p em{position:absolute;left:2px;top:2px;width:55%;height:4px;border-radius:2px;background:rgba(0,0,0,.62)}
.mph-p em.on{background:var(--accent-bg)}
.mph-g{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:3px;margin-top:calc(var(--mw) * .06)}
.mph-g i{display:block;height:calc(var(--mw) * .15);border-radius:var(--r-xs);background:var(--card)}
.mph-l{flex:none;display:block;height:calc(var(--mw) * .17);margin-top:calc(var(--mw) * .06);border-radius:var(--r-xs);background:var(--card)}
.mph-l.s{width:60%;height:calc(var(--mw) * .1);background:var(--chip)}
.hrc .mph{background:var(--bg)}
/* 首頁的說明卡：小手機每 2.5 秒淡入淡出換一種（三種疊在同一格），旁邊的說明跟著換；下面一題問答 */
.rd{position:relative;margin-top:var(--gap-m);padding:var(--inset);border-radius:var(--r-card);background:var(--card)}
.rd-t{margin:0 40px 0 0;font-size:var(--t-body);font-weight:700;line-height:1.3}
.rd-x{position:absolute;top:10px;right:10px;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:var(--r-dlg);background:var(--chip);color:var(--fg2)}
.rd-demo{display:flex;align-items:center;gap:var(--inset);width:100%;margin-top:var(--gap-note)}
.rd-stack{position:relative;flex:none;display:block;width:96px;height:172.8px}
.rd-stack>.mph{position:absolute;left:0;top:0}
.rd-labs{position:relative;flex:1;min-width:0;display:block;height:64px}
.rd-lab{position:absolute;left:0;right:0;top:0;display:flex;flex-direction:column;justify-content:center;height:100%}
.rd-lab b{font-size:var(--t-sub);font-weight:700;line-height:1.3}
.rd-lab span{margin-top:2px;font-size:var(--t-foot);line-height:1.45;color:var(--fg2)}
.rd-stack>.mph,.rd-lab{opacity:0;animation:rdSwap 7.5s linear infinite}
.rd-stack>.k1,.rd-lab.k1{animation-delay:-5s}
.rd-stack>.k2,.rd-lab.k2{animation-delay:-2.5s}
@keyframes rdSwap{0%,28%{opacity:1}33.33%,94.67%{opacity:0}100%{opacity:1}}
@media(prefers-reduced-motion:reduce){.rd-stack>.mph,.rd-lab{animation:none}.rd-stack>.cur,.rd-lab.cur{opacity:1}}
.rd-q{margin-top:var(--gap-note);font-size:var(--t-sub);font-weight:600;line-height:1.3}
.rd-a{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:var(--h-tap);margin-top:var(--gap-s);padding:0 var(--inset);border-radius:var(--r-box);background:var(--chip);color:var(--chip-fg);font-size:var(--t-sub)}
.rd-a .cv{color:var(--fg2)}
/* 設定「首頁的電影海報」：三個選項各一張卡，左邊小手機、右邊說明，選中的有藍框 */
.hrc-title{margin-top:var(--gap-m)}
.hrc-list{display:flex;flex-direction:column;gap:var(--gap-s)}
.hrc{position:relative;display:flex;align-items:center;gap:var(--inset);width:100%;padding:var(--inset);border-radius:var(--r-card);background:var(--card);box-shadow:inset 0 0 0 2px transparent}
.hrc.on{box-shadow:inset 0 0 0 2px var(--accent)}
.hrc-b{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;padding-right:28px}
.hrc-t{font-size:var(--t-call);font-weight:700;line-height:1.3}
.hrc-d{margin-top:3px;font-size:var(--t-foot);line-height:1.45;color:var(--fg2)}
.hrc-rec{display:flex;align-items:center;justify-content:center;height:calc(22px*var(--fb));margin-top:6px;padding:0 8px;border-radius:var(--r-xs);background:rgba(var(--accent-rgb),.14);color:var(--accent);font-size:var(--t-cap2);font-weight:700;line-height:1}
.hrc-rec.now{background:var(--chip);color:var(--chip-fg)}
@media(prefers-color-scheme:dark){.hrc-rec:not(.now){background:none;box-shadow:inset 0 0 0 1px var(--accent)}}
.hrc-r{position:absolute;top:var(--inset);right:var(--inset);width:22px;height:22px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--fg2);opacity:.5}
.hrc.on .hrc-r{box-shadow:inset 0 0 0 7px var(--accent);opacity:1}
/* 首頁四格入口：兩欄，圖示在左、字在右，整格上下置中 */
.qg{display:grid;grid-template-columns:1fr 1fr;gap:var(--gap-s);margin-top:var(--gap-m)}
.qg-c{display:flex;align-items:center;gap:10px;min-width:0;min-height:64px;padding:10px var(--inset);border-radius:var(--r-card);background:var(--card)}
.qg-i{display:flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;color:var(--accent);font-size:20px}
.qg-b{display:flex;flex-direction:column;min-width:0}
.qg-t{font-size:var(--t-sub);font-weight:600;line-height:1.3}
.qg-s{font-size:var(--t-cap2);line-height:1.35;color:var(--fg2)}
.nq-days{display:flex;gap:var(--gap-s);overflow-x:auto;scrollbar-width:none;margin:0 calc(-1 * var(--gut));padding:0 var(--gut)}
.nq-days::-webkit-scrollbar{display:none}
.nq-day{flex:none;width:calc(62px*var(--fs));height:calc(64px*var(--fb));margin:0;padding:0;border:0;font:inherit;border-radius:var(--r-card);background:var(--card);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-shadow:inset 0 0 0 1px var(--line);cursor:pointer;color:var(--fg)}
.nq-day b{font-size:var(--t-body);font-weight:700}
.nq-day span{font-size:var(--t-cap2);color:var(--fg2)}
.nq-day.on{background:var(--accent);box-shadow:none;color:#fff}
.nq-day.on span{color:#fff}
.nq-pills{display:flex;flex-wrap:wrap;gap:var(--gap-s)}
.nq-pill{height:calc(34px*var(--fb));margin:0;padding:0 14px;border:0;font:inherit;border-radius:var(--r-full);display:flex;align-items:center;justify-content:center;background:var(--card);box-shadow:inset 0 0 0 1px var(--line);font-size:var(--t-sub);cursor:pointer;color:var(--fg)}
.nq-pill.on{background:var(--accent-bg);color:#fff;box-shadow:none;font-weight:600}
.nq-card{display:flex;align-items:center;gap:var(--gap-note);width:100%;margin:0;padding:12px var(--inset);border:0;background:var(--card);border-radius:var(--r-card);min-height:64px;box-sizing:border-box;cursor:pointer;font:inherit;color:var(--fg);text-align:left}
.nq-card+.nq-card{margin-top:var(--gap-s)}
.nq-ic{flex:none;width:40px;height:40px;border-radius:var(--r-box);display:flex;align-items:center;justify-content:center;background:var(--chip);color:var(--accent-c)}
.nq-posters{flex:none;width:40px;height:40px;position:relative}
.nq-posters img{position:absolute;top:0;left:0;width:27px;height:40px;object-fit:cover;border-radius:var(--r-sm);box-shadow:0 0 0 2px var(--card);background:var(--chip)}
.nq-posters img:nth-child(2){left:13px}
.nq-card .body{flex:1;min-width:0;display:block}
.nq-card .t,.nq-card .s{display:block}
.nq-card .t{font-size:var(--t-body);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nq-card .s{font-size:var(--t-cap);color:var(--fg2);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nq-card .s.bad{color:var(--red-t)}
.nq-card .go{flex:none;display:flex;align-items:center;gap:var(--gap-xs);white-space:nowrap;font-size:var(--t-sub);color:var(--accent)}
.nq-go{position:sticky;bottom:calc(12px + env(safe-area-inset-bottom));margin-top:var(--gap-m);z-index:5}
.page.with-tabs .nq-go{bottom:calc(max(env(safe-area-inset-bottom) - 12px,12px) + 80px)}
.nq-gobtn{width:100%;box-sizing:border-box;height:calc(52px*var(--fb));margin:0;padding:0 var(--inset);border:0;border-radius:var(--r-card);background:var(--accent-bg);color:#fff;display:flex;align-items:center;justify-content:center;gap:var(--gap-s);font:inherit;font-size:var(--t-body);font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,.22);cursor:pointer}
.nq-gobtn .lu{margin-right:-2px}
.nq-gobtn span,.nq-gobtn small{display:block;line-height:1}
.nq-gobtn span,.nq-gobtn small{position:relative}
.nq-gobtn span{top:1px}
.nq-gobtn small{top:-.5px}
.nq-gobtn small{font-weight:400;font-size:var(--t-sub)}
.nq-gobtn.off{background:var(--chip);color:var(--fg);box-shadow:none}
.sh.fl .fl-body{padding-top:var(--gap-m);padding-bottom:var(--gap-s)}
.fl-g+.fl-g{margin-top:var(--gap-m)}
.fl-t{display:block;margin-bottom:var(--gap-s);font-size:var(--t-foot);font-weight:600;color:var(--fg2)}
.fl-row{display:flex;flex-wrap:wrap;gap:var(--gap-s)}
.fl-c{display:flex;align-items:center;justify-content:center;min-height:var(--h-m);padding:0 14px;border-radius:var(--r-box);background:var(--chip);color:var(--fg);font-size:var(--t-sub)}
.fl-c.on{background:var(--accent-bg);color:#fff;font-weight:600}
.fl-act{flex:none;padding:var(--gap-s) var(--gut) calc(var(--gap-m) + env(safe-area-inset-bottom))}
.gs-pill:active{opacity:.7}
.wk-s{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;font-size:var(--t-call);-webkit-appearance:none;appearance:none;cursor:pointer}
.wk-l{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:7px;height:var(--h-s);min-width:128px;padding:0 12px;border-radius:var(--r-full);background:var(--chip);color:var(--fg)}
.wk-l b{font-size:var(--t-sub2);font-weight:600;font-variant-numeric:tabular-nums}
.wk-l i{flex:none;width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:5px solid currentColor;opacity:.55}
.wk-l.past{background:rgba(var(--accent-rgb),.16);color:var(--accent)}
.item.kv.on{box-shadow:inset 3px 0 0 var(--accent)}
.item.kv.on .right .rv{background:rgba(var(--accent-rgb),.16);color:var(--accent);font-weight:600}
.item.kv .right{flex:1 1 auto;max-width:none;min-width:0;white-space:nowrap;overflow:hidden}
.item .badge{flex:none;font-size:var(--t-foot);color:var(--fg2)}
.item .title.tagged{display:block;overflow:visible;-webkit-line-clamp:unset;text-overflow:clip}
.item .sel{flex:none;font:inherit;font-size:var(--t-call);color:var(--accent);background:var(--bg);border:0;border-radius:var(--r-ctl);padding:7px 10px;-webkit-appearance:menulist-button;appearance:auto}
.item.muted .title,.item.muted .sub{color:var(--fg2)}
.item.accent .title{color:var(--accent)}
.chips{display:flex;flex-wrap:wrap;gap:var(--gap-s);padding:12px 14px}
.chip{display:flex;flex-direction:column;align-items:center;min-width:84px;padding:8px 12px;border-radius:var(--r-box);background:var(--chip);color:var(--chip-fg)}
.chip:active{opacity:.6}
.chip .l{font-size:var(--t-body);font-weight:600;font-variant-numeric:tabular-nums}
.chip .s{font-size:var(--t-cap2);color:var(--fg2);margin-top:2px}
.chip.muted{background:var(--chip-off);color:var(--fg2)} /* 沒選到的：字要看得清楚（對比 4.5 以上），不用整顆變透明 */
.chip.warn{outline:1.5px solid var(--orange)}
.chips.scroll{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.chips.scroll::-webkit-scrollbar{display:none}
.chips.scroll .chip{flex:0 0 auto;min-width:72px}
.chips.scroll .chip .l{white-space:nowrap}
/* 卡片裡一排可以左右滑的選項（日期、年份、縣市）：選到的用主題色，跟影城頁、電影頁的日期同一種 */
.group>.chips.scroll .chip.muted{background:var(--chip);color:var(--fg)}
.group>.chips.scroll .chip:not(.muted){background:var(--accent-bg);color:#fff}
.group>.chips.scroll .chip:not(.muted) .s{color:#fff}
/* 影展的日期列：不放卡片，直接排在頁面上，可以滑到螢幕邊 */
.fest-days{margin:var(--gap-m) calc(var(--gut)*-1) 0}.fest-days .chips.scroll{padding:0 var(--gut)}.fest-days .chip{background:var(--accent-bg);color:#fff}.fest-days .chip .s{color:#fff}.fest-days .chip.muted{background:var(--card);color:var(--fg)}.fest-days .chip.muted .s{color:var(--fg2)}
/* 篩選列：搜尋框下面一排膠囊（現正上映、即將上映、歷年電影、影展共用）。選項少的在膠囊下面彈出小選單（.fp-m），多的開底部面板（.sh.fl＋.fs-*） */
.fbar{display:flex;flex-wrap:wrap;align-items:center;gap:var(--gap-s);margin-top:var(--gap-s)}
.fp-w{position:relative;display:flex;min-width:0;max-width:100%}
.fp{display:flex;align-items:center;justify-content:center;gap:2px;height:var(--h-m);max-width:100%;padding:0 12px 0 14px;border-radius:var(--r-full);background:var(--card);color:var(--fg);font-size:var(--t-sub)}
.fp:active,.fp-x:active,.fp-o:active,.fs-c:active,.fs-row:active{opacity:.6}
.fp-t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fp .cv.ar{color:var(--fg2)}
.fp.on{background:var(--accent-bg);color:#fff;font-weight:600}
.fp.on .cv.ar{color:#fff}
.fp-x{display:flex;align-items:center;justify-content:center;height:var(--h-m);padding:0 6px;color:var(--accent);font-size:var(--t-sub)}
.fp-bg{position:fixed;inset:0;z-index:58}
.fp-m{position:absolute;z-index:59;top:calc(100% + 6px);left:0;min-width:200px;max-width:calc(100vw - 2 * var(--gut));border-radius:var(--r-card);background:var(--card);box-shadow:var(--sh-menu),0 0 0 1px var(--line);overflow:hidden;transform-origin:20% 0;animation:menu-in var(--d-pop) var(--ease)}
.fp-o{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-m);width:100%;min-height:calc(46px*var(--fb));padding:0 var(--inset);color:var(--fg);font-size:var(--t-body);text-align:left;white-space:nowrap}
.fp-o+.fp-o{border-top:1px solid var(--line)}
.fp-o small{color:var(--fg2);font-size:var(--t-foot);font-weight:400}
.fp-o.on{color:var(--accent);font-weight:600}
.fp-n{margin:0;padding:10px var(--inset);border-top:1px solid var(--line);color:var(--fg2);font-size:var(--t-foot);line-height:1.5;white-space:normal;width:260px;max-width:100%}
.sh.fl .fs-body{padding-bottom:calc(var(--gap-m) + env(safe-area-inset-bottom))}
/* 面板裡的清單：面板本身就是卡片，列、標題、說明都對齊面板的左右內距，不再多縮一層 */
.fs-body>.sec>.group{border-radius:0}.fs-body>.sec>.group>.item{padding-left:0;padding-right:0}
.fs-body>.sec>.sec-title{margin-left:0;margin-right:0}.fs-body>.sec>.hint,.fs-body>.hint,.fs-min>.hint{margin-left:0;margin-right:0;padding-left:0;padding-right:0}
.fs-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--gap-s)}
.fs-c{display:flex;flex-direction:column;align-items:center;justify-content:center;height:calc(56px*var(--fb));border-radius:var(--r-box);background:var(--chip);color:var(--fg)}
.fs-c b{font-size:var(--t-body);font-weight:600}
.fs-c small{margin-top:2px;font-size:var(--t-cap2);color:var(--fg2)}
.ct-top{grid-template-columns:repeat(2,1fr)}
.ct-g{grid-template-columns:repeat(4,1fr)}.ct-g .fs-c{height:var(--h-tap)}.ct-g .fs-c b{font-size:var(--t-sub);white-space:nowrap}
.ct-h{margin:var(--gap-m) 0 var(--gap-xs);font-size:var(--t-foot);font-weight:600;color:var(--fg2)}
.fs2 .ct-g{grid-template-columns:repeat(3,1fr)}
.fs-c:disabled{opacity:.4;cursor:default}
.fg+.fg{margin-top:var(--gap-m)}
.fg-h{display:flex;align-items:center;justify-content:space-between;min-height:var(--h-m);font-size:var(--t-foot)}
.fg-h b{font-weight:600;color:var(--fg2)}.fg-h button{display:flex;align-items:center;min-height:var(--h-tap);color:var(--accent);font-size:var(--t-foot)}
.fg .hint{margin:0 0 var(--gap-s);padding:0}
.fg-g .fs-c{min-width:0;padding:0 var(--gap-xs)}.fg-g .fs-c b{max-width:100%;font-size:var(--t-sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fg-g.two,.fs2 .fg-g{grid-template-columns:repeat(2,1fr)}.fg-g.two .fs-c b{font-size:var(--t-foot)}
.sh.fl.kb{max-height:none}
.fg-rate{padding-bottom:var(--gap-s);border-bottom:1px solid var(--line)}.fg-rate .fs-c{height:var(--h-tap)}.fg-rate .hint{margin:var(--gap-s) 0 0;padding:0}
.fs-c.on{background:var(--accent-bg);color:#fff}
.fs-c.on small{color:#fff}
.fs-seg{display:flex;gap:var(--gap-xs);padding:3px;border-radius:var(--r-box);background:var(--chip);margin-bottom:var(--gap-s)}
.fs-seg button{flex:1;display:flex;align-items:center;justify-content:center;min-width:0;height:calc(34px*var(--fb));border-radius:9px;color:var(--fg);font-size:var(--t-sub);white-space:nowrap}
.fs-seg .on{background:var(--card);font-weight:600;box-shadow:var(--sh-1)}
.fs-row{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-m);width:100%;min-height:56px;padding:8px 0;color:var(--fg);text-align:left}
.fs-row+.fs-row{border-top:1px solid var(--line)}
.fs-b{min-width:0;display:flex;flex-direction:column;gap:2px}
.fs-b b{font-size:var(--t-call);font-weight:400}
.fs-b small{color:var(--fg2);font-size:var(--t-foot)}
.fs-row.on .fs-b b{color:var(--accent);font-weight:600}
.rs{align-items:center;padding:12px 0}.rs+.rs{border-top:1px solid var(--line)}.rs .fs-b{flex:1}.rs .fs-b b{font-weight:600}
.rs-m{flex:none;display:flex;justify-content:center;min-width:48px}
.rs-v{flex:none;display:flex;align-items:center;gap:var(--gap-s);font-size:var(--t-h3);font-weight:700;font-variant-numeric:tabular-nums;color:var(--fg2)}.rs-v.good{color:var(--green-t)}.rs-v.mid{color:var(--orange-t)}.rs-v.bad{color:var(--red-t)}.rs-v .cv{color:var(--fg2)}
.fs-r{flex:none;display:flex;align-items:center;max-width:60%;color:var(--fg2);font-size:var(--t-sub)}
.fs-row.on .fs-r{color:var(--accent)}
.fs-ck{flex:none;width:8px;height:15px;margin-right:6px;border:solid var(--accent);border-width:0 2.4px 2.4px 0;transform:translateY(-2px) rotate(45deg)}
.sortbar{display:flex;align-items:center;gap:6px;padding:0;margin-top:var(--gap-s)}
/* 現正上映（使用者同意的，2027-01-01）：搜尋框＋「篩選」一排，排序＋方向＋「幫我挑一部」一排 */
.srow{display:flex;gap:var(--gap-s);margin-top:var(--gap-s)}
.srow .field{flex:1;min-width:0;margin-top:0}
.flt{flex:none;display:flex;align-items:center;gap:6px;padding:0 var(--inset);border-radius:var(--r-box);background:var(--card);color:var(--fg);font-size:var(--t-sub);white-space:nowrap}
.flt.on{background:var(--accent-bg);color:#fff;font-weight:600}.flt em{font-style:normal;font-variant-numeric:tabular-nums}
.flt:active{opacity:.6}
.sortbar.ord{flex-wrap:wrap;gap:var(--gap-s)}
.ord .dir{position:relative;min-height:var(--h-m);padding:0 10px}.ord .dir::after{content:"";position:absolute;inset:-4px}
.ord .dir.srt{color:var(--fg);font-size:var(--t-sub);gap:6px}.ord .srt .cv{color:var(--fg2)}
.ord-r{margin-left:auto}.ord .pf-btn{font-weight:600}
.ord~.sec,.ord~.hint{margin-top:var(--gap-s)}
.ord~.sec~.sec{margin-top:var(--gap-m)}.ord~.hint+.sec{margin-top:var(--gap-s)}
.sortbar .lbl{flex:none;font-size:var(--t-foot);font-weight:600;color:var(--fg2)}
.sortbar .chips{flex:1;min-width:0;padding:0}
.sortbar .chips.scroll .chip{min-width:0;padding:7px 12px}
.sortbar .dir{flex:none;display:flex;align-items:center;gap:var(--gap-xs);padding:5px 7px 5px 9px;border-radius:var(--r-ctl);background:var(--card);color:var(--accent);font-size:var(--t-foot);font-weight:600;white-space:nowrap;box-shadow:0 0 0 1px rgba(128,128,128,.25)}
.sortbar .dir .arrows{display:flex;flex-direction:column;line-height:1;font-size:7.5px;gap:1px}
.sortbar .dir .arrows i{font-style:normal;color:var(--fg2);opacity:.35}
.sortbar .dir.asc .up,.sortbar .dir.desc .down{color:var(--accent);opacity:1}
.sortbar .dir:active{opacity:.6}
.sortbar.more .chips{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 30px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 30px),transparent)}
.sortbar .more-hint{display:none;flex:none;margin-left:-4px;font-size:var(--t-body);font-weight:700;line-height:1;color:var(--fg2)}
.sortbar.more .more-hint{display:block}
.chips.tabs{flex-wrap:nowrap;gap:6px}.content>.chips.tabs{padding:var(--gap-note) 0 var(--gap-s)} /* 左右跟下面的搜尋框對齊；下面加上搜尋框自己的 8 = 不同組的 16 */
.chips.tabs .chip{flex:1 1 0;min-width:0;padding:9px 2px;justify-content:center}
.chips.tabs .chip .l{font-size:clamp(15px,var(--t-sub),4.6vw);white-space:nowrap}
.btn{display:block;width:100%;padding:14px;border-radius:var(--r-card);text-align:center;font-size:var(--t-body);font-weight:600;margin-top:16px}
/* 固定在畫面下方的按鈕列（底部分頁列的上面）：頁面很長、按鈕又要隨時按得到的頁面用；頁面內容最後放 .fixbar-sp 留出同樣的高度 */
.fixbar{position:fixed;left:0;right:0;bottom:calc(max(env(safe-area-inset-bottom) - 12px,12px) + 70px);z-index:9;display:flex;gap:var(--gap-s);max-width:720px;margin:0 auto;padding:var(--gap-note) var(--gut) var(--gap-s);background:linear-gradient(to top,var(--bg) 78%,transparent)}
.fixbar .btn{flex:1;margin-top:0;display:flex;align-items:center;justify-content:center}
.fixbar .btn.secondary{box-shadow:inset 0 0 0 1px var(--line)}
.fixbar-sp{height:calc(64px*var(--fb))}
.btn.primary{background:var(--accent-bg);color:#fff}
.btn.secondary{background:var(--card);color:var(--accent)}
.btn.danger{background:var(--card);color:var(--red-t)}
.btn:active{opacity:.7}
.note{margin:10px var(--inset) 0;font-size:var(--t-foot);color:var(--fg2);white-space:pre-line}
.guide{background:var(--card);border-radius:var(--r-card);margin:8px 0;overflow:hidden}
.step{display:flex;align-items:center;gap:var(--gap-note);padding:14px 14px;border-bottom:1px solid var(--line)}
.step:last-child{border-bottom:0}
.step-n{flex:none;width:24px;height:24px;border-radius:var(--r-box);background:var(--accent-bg);color:#fff;font-size:var(--t-sub2);font-weight:700;display:flex;align-items:center;justify-content:center}
.step-ico{flex:none;width:44px;height:44px;border-radius:var(--r-box);background:var(--chip);display:flex;align-items:center;justify-content:center;color:var(--accent-c)}
.step-ico svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.step-ico svg circle{fill:currentColor;stroke:none}
.step-body{flex:1;min-width:0}
.step-t{font-size:var(--t-call);font-weight:600}
.step-s{font-size:var(--t-foot);color:var(--fg2);margin-top:2px}
.group>.note{margin:0;padding:13px var(--inset);font-size:var(--t-sub2);line-height:1.45}
.group>.note+.note{padding-top:0}
.nt-form>.note{margin:0 0 10px}
.nt-form>.note:first-child{margin-top:8px}
.note.version{padding:6px 0;-webkit-user-select:none;user-select:none}
.note.version:active{opacity:.5}
.item .act{flex:none;width:40px;height:40px;margin:-4px -6px -4px 0;border-radius:var(--r-hero);font-size:var(--t-body);color:var(--fg2);background:transparent}
.item .act:active{background:var(--line)}
/* 收藏影人清單的愛心：跟收藏電影清單（.item .act）同一種 */
.pp-act{flex:none;width:40px;height:40px;margin:-4px -6px -4px 0;border-radius:var(--r-hero);color:var(--fg2);background:transparent;display:flex;align-items:center;justify-content:center}
.pp-act:active{background:var(--line)}
.item.head.open{background:var(--chip)}
/* 首頁收藏展開的清單：底色退一階、往右縮一格，跟各組的標題列分得出來 */
.item.head .act{width:30px;margin-right:-9px;display:flex;align-items:center;justify-content:center;color:var(--fg2)}
.item.head .act .cv.ar{width:12px;height:14px;opacity:.55}.item.head .act .cv.ar::before{width:8px;height:8px;border-width:2px}.item.head .act .cv.ar.r::before{transform:translateX(-2px) rotate(-135deg)}.item.head .act .cv.ar.d::before{transform:translateY(-2px) rotate(-45deg)}
.auto-more{display:block;width:100%;padding:18px 14px 26px;text-align:center;font-size:var(--t-foot);color:var(--fg2);background:transparent}
.para{padding:12px 14px;font-size:var(--t-sub);line-height:1.6;white-space:pre-line}
.para .dim{margin-top:8px;font-size:var(--t-foot);color:var(--fg2)}
.about-tr{display:flex;align-items:center;gap:var(--gap-note);margin-top:4px;white-space:normal;font-size:var(--t-foot);color:var(--fg2)}
.about-tr button{height:var(--h-m);display:flex;align-items:center;font-size:var(--t-foot);font-weight:600;color:var(--accent)}
.note.warn{color:var(--orange-t)}
.note.error{color:var(--red-t)}
.field{display:block;width:100%;padding:12px var(--inset);border:0;border-radius:var(--r-box);background:var(--card);color:var(--fg);font-size:var(--t-body);margin-top:var(--gap-s);outline:none;-webkit-appearance:none;appearance:none}
.field:focus{box-shadow:0 0 0 2px var(--accent)}
/* 輸入框有內容時，最右邊有一顆清除的小叉叉（點它清空）；沒有內容不顯示。點擊由下面的程式判斷位置 */
input.field[placeholder]:not([inputmode]):not(:placeholder-shown){padding-right:40px;background-repeat:no-repeat;background-position:right 11px center;background-size:20px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Ccircle cx='10' cy='10' r='9' fill='%238e8e93' fill-opacity='.55'/%3E%3Cpath d='M6.8 6.8l6.4 6.4M13.2 6.8l-6.4 6.4' stroke='%23fff' stroke-opacity='.9' stroke-width='1.8' stroke-linecap='round'/%3E%3C/svg%3E")}
input.field::-webkit-search-cancel-button{-webkit-appearance:none;display:none}
/* 電影頁的場次篩選：已選＝藍底白字，可選＝一般字色（不變暗，免得看起來像不能點） */
.tsel .chip.muted{opacity:1;background:var(--chip);color:var(--fg)}
.tsel .chip.muted .s{color:var(--fg2)}
.tsel .chip:not(.muted){background:var(--accent-bg);color:#fff}
.tsel .chip:not(.muted) .s{color:#fff}
.tsel .chips.scroll{padding-bottom:8px}
.tsel .chips.scroll .chip{min-width:66px;padding:7px 10px}
.tsel-row{display:flex;flex-wrap:wrap;gap:var(--gap-s);padding:2px 14px 12px}
.tsel-row::-webkit-scrollbar{display:none}
.sx-arrow{position:fixed;z-index:60;display:none;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border-radius:50%;color:var(--fg);background:var(--card);box-shadow:0 1px 6px rgba(0,0,0,.28);border:1px solid var(--line);cursor:pointer}
.sx-arrow:hover{background:var(--chip)}
.tsel-pill{flex:none;padding:8px 13px;border-radius:var(--r-full);background:var(--chip);color:var(--fg);font-size:var(--t-sub);font-weight:600;white-space:nowrap}
.tsel-pill.on{background:var(--accent-bg);color:#fff}
.tsel-pill:active{opacity:.7}
.tsum{position:sticky;top:calc(env(safe-area-inset-top) + 49px);z-index:4;display:flex;align-items:center;gap:var(--gap-s);width:calc(100% + 8px);margin:8px -4px 0;padding:9px 18px;background:var(--bg);font-size:var(--t-sub2);font-weight:600;color:var(--fg);text-align:left;border-bottom:1px solid var(--line)}
.tsum{word-break:keep-all}
.tsum i{margin-left:auto;font-style:normal;font-weight:400;color:var(--fg2);white-space:nowrap}
.cn{padding:11px 14px 12px}.cn+.cn{border-top:1px solid var(--line)}
.cn-head{display:flex;align-items:baseline;gap:var(--gap-s);width:100%;margin:-8px 0;padding:8px 0;text-align:left}
.cn-head b{flex:1;min-width:0;font-size:var(--t-body);font-weight:600;color:var(--fg)}
.cn-head span{font-size:var(--t-foot);color:var(--fg2);white-space:nowrap}
.cn-head i{font-style:normal;color:var(--fg2);font-size:var(--t-body)}
@media(max-width:359px){.cn-head:not(.sr-head){position:relative;flex-wrap:wrap;gap:2px 8px;padding-right:22px}.cn-head:not(.sr-head) b{flex:1 1 auto;max-width:100%}.cn-head:not(.sr-head) i{position:absolute;right:0;top:8px}}
.cn-head:active{opacity:.6}
.cn-v{margin-top:8px}
.cn.ended .cn-head b{color:var(--fg2);font-weight:400}
.dgap{flex:none;align-self:center;padding:0 2px;color:var(--fg2);font-size:var(--t-sub);letter-spacing:1px}
.tsel-row.rg{padding:12px 14px 8px}
.bn{margin:12px var(--inset) 0}
.bn-top{display:flex;align-items:center;gap:var(--gap-s)}
.bn-new{display:block;min-width:0;padding:0;background:none;color:var(--accent);font-size:var(--t-sub2);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bn-new em{font-style:normal;margin:0 4px 0 6px;padding:2px 8px;border-radius:var(--r-xs);background:var(--chip);font-size:var(--t-foot)}
.bn-more{margin-left:auto;flex:none;padding:0;background:none;color:var(--fg2);font-size:var(--t-foot);white-space:nowrap}
.bn-old{display:flex;flex-wrap:wrap;gap:6px;margin-top:var(--gap-s)}
.bn-old button{padding:5px 10px;border-radius:var(--r-full);background:var(--chip);color:var(--accent-c);font-size:var(--t-foot);font-weight:600;white-space:nowrap}
.bn-new .lg{display:inline}@media(max-width:359px){.bn-new .lg{display:none}}
.bn-new:active,.bn-more:active,.bn-old button:active{opacity:.6}
.bn-in{display:flex;gap:var(--gap-s)}
.bn-in label{flex:1;min-width:0;display:flex;align-items:center;gap:6px;font-size:var(--t-sub2);color:var(--fg2)}
.bn-in .field{min-width:0}
.gf-grid{display:grid;grid-template-columns:repeat(3,minmax(0,150px));gap:14px 10px;padding:12px 14px;grid-auto-flow:dense;container-type:inline-size}
/* 橫的特典圖（圖載入後由 landSync 標上 .land）：收藏牆佔兩格寬、跟旁邊直的一樣高；清單縮圖、選圖的格子改成整張看得到；詳情頁照原本的比例放寬 */
.gf.land{grid-column:span 2}
.gf.land img{aspect-ratio:4/3;height:calc(min(150px,(100cqw - 20px) / 3) * 1.5);aspect-ratio:auto}
.gl.land img{object-fit:contain;background:none;border-radius:0}
.gw-i.land,.gw-i.bg{grid-column:span 2;aspect-ratio:3/2}
.gw-i.bg{aspect-ratio:16/9}
.gw-i.land:not(.bg) img{object-fit:contain}
.gd.land img{width:min(100%,420px);aspect-ratio:auto;height:auto}
.gf-strip{display:flex;align-items:flex-start;gap:10px;padding:12px var(--inset);overflow-x:auto;scrollbar-width:none;scroll-snap-type:x proximity;scroll-padding-left:var(--inset);-webkit-overflow-scrolling:touch}
.gf-strip::-webkit-scrollbar{display:none}
.gf-strip .gf,.gf-more{flex:none;width:104px;scroll-snap-align:start}
.gf-strip .gf img,.gf-strip .gf-none,.gf-more{height:156px;aspect-ratio:auto}
.gf-strip .gf.land{width:218px}
.gf-strip .gf>span:not(.gf-none){display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.gf-more{border-radius:var(--r-md);background:var(--chip);color:var(--accent-c);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:var(--t-foot);font-weight:600}
.gf-more b{font-size:26px;font-weight:700;line-height:1.1}
.gf-more:active{opacity:.7}
.gf{position:relative;display:flex;flex-direction:column;gap:3px;min-width:0;text-align:left}
.gf img,.gf-none{width:100%;aspect-ratio:2/3;border-radius:var(--r-md);object-fit:cover;background:var(--chip)}
.gf-none{display:flex;align-items:center;justify-content:center;font-size:var(--t-big)}
.gf b{font-size:var(--t-foot);font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.gf>span:not(.gf-none){font-size:var(--t-cap2);line-height:1.3;color:var(--fg2);overflow-wrap:anywhere}
.gw:not(:has(.gw-i)){display:none}
.gw{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px;padding:10px 14px 12px;grid-auto-flow:dense}
.gw-i{position:relative;aspect-ratio:2/3;border-radius:var(--r-md);overflow:hidden;background:var(--chip);font-size:var(--t-foot);color:var(--fg2);outline:3px solid transparent;outline-offset:-3px}
.gw-i img{width:100%;height:100%;object-fit:cover;display:block}
.gw-i.on{outline-color:var(--accent)}
#gw-wrap .gw-cardtip{display:none}
#gw-wrap[data-k=card] .gw-cardtip{display:block}
#gw-wrap[data-k=card] .gw-tmdb,#gw-wrap[data-k=card] .gw-tip:not(.gw-cardtip),#gw-wrap[data-k=card] .gw-i:not(.mine){display:none!important}
/* 管理員換圖：現在的圖、語言篩選固定在標題列下面，往下找圖時一直看得到 */
.ag-top{position:sticky;top:calc(env(safe-area-inset-top) + 17px + var(--t-body)*1.25 + var(--t-cap)*1.3);z-index:4;margin:0 calc(-1*var(--gut)) var(--gap-s);padding:var(--gap-note) var(--gut);background:var(--bg);border-bottom:1px solid var(--line)}
.ag-now{display:flex;gap:var(--gap-note);align-items:stretch}
.ag-pic{position:relative;flex:none;height:132px;max-width:46%;border-radius:var(--r-md);overflow:hidden;background:var(--chip)}
.ag-pic img{display:block;height:100%;min-width:88px;max-width:100%;object-fit:cover}
.ag-pic span{position:absolute;right:5px;bottom:5px;display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff}
.ag-now .gl-none{width:88px;height:132px;border-radius:var(--r-md)}
.ag-tx{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:space-between;gap:var(--gap-s)}
.ag-tx .gl-txt{flex:none}.ag-tx .gw-bt{flex:none;background:var(--card)}
.ag-top .gw-langs{margin:var(--gap-note) calc(-1*var(--gut)) 0;padding:0 var(--gut)}.ag-top .gw-l:not(.on){background:var(--card)}
.ag-cmp{display:grid;grid-template-columns:1fr 1fr;gap:var(--gap-s);align-items:start;padding-top:var(--gap-s)}
.ag-cmp button{display:flex;flex-direction:column;gap:var(--gap-s);min-width:0;text-align:left;color:var(--fg)}
.ag-cmp b{font-size:var(--t-sub2);font-weight:600;color:var(--fg2)}
.ag-cmp img{display:block;width:100%;max-height:78vh;object-fit:contain;object-position:left top;border-radius:var(--r-md)}
.up-pic{display:block;padding:var(--gap-note) var(--inset)}.up-pic img{display:block;max-width:100%;max-height:46vh;border-radius:var(--r-box);background:var(--chip)}
.up-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(88px*var(--fb)),1fr));gap:var(--gap-m) var(--gap-s);padding:var(--inset)}.up-grid button{min-width:0;text-align:left}.up-grid img{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:var(--r-md);background:var(--chip)}.up-grid img.off{filter:grayscale(1);opacity:.45}
.up-grid b,.up-grid small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--t-cap);color:var(--fg2)}.up-grid b{margin-top:var(--gap-xs);font-weight:600;color:var(--fg)}.up-grid small.no{color:var(--orange-t)}
.up-row{display:flex;gap:var(--gap-note);align-items:flex-start;padding:10px var(--inset)}
.up-th{width:64px;aspect-ratio:2/3;object-fit:cover;border-radius:var(--r-sm);background:var(--chip);flex:none}
.up-tx{display:flex;flex-direction:column;gap:var(--gap-xs);min-width:0;font-size:var(--t-foot);color:var(--fg2)}
.up-tx b{font-size:var(--t-sub);color:var(--fg)}
.up-act{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:4px}
.up-act button{color:var(--accent);font-size:var(--t-sub2);padding:4px 0}
.gw-share{display:flex;align-items:flex-start;gap:var(--gap-s);padding:0 var(--inset) 12px;font-size:var(--t-foot);line-height:1.45;color:var(--fg2)}
.gw-share input[type=checkbox]{width:18px;height:18px;margin:0;flex:none;accent-color:var(--accent)}
.gw-flag{position:absolute;left:6px;top:6px;width:30px;height:30px;border-radius:50%;background:rgba(0,0,0,.5);color:#fff;font-size:var(--t-sub2);display:flex;align-items:center;justify-content:center}
.gd-rep{margin-left:10px;color:var(--fg2);font-size:var(--t-cap);text-decoration:underline}
.rl{padding:0 var(--inset) 12px}
.rl-sub{margin-top:10px;font-size:var(--t-cap);font-weight:600;color:var(--fg2)}
.rl-strip{display:flex;align-items:flex-start;gap:10px;margin:8px calc(-1 * var(--inset)) 0;padding:0 var(--inset);overflow-x:auto;scrollbar-width:none}
.rl-strip::-webkit-scrollbar{display:none}
.rl-f{flex:none;width:92px;text-align:left;color:var(--fg)}
.rl-p{display:block;position:relative;aspect-ratio:2/3;border-radius:var(--r-md);overflow:hidden;background:var(--chip)}
.rl-p img{width:100%;height:100%;object-fit:cover;display:block}
.rl-f.cur .rl-p{outline:3px solid var(--accent);outline-offset:-3px}
.rl-f b{display:block;margin-top:6px;font-size:var(--t-foot);font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.rl-f small,.rl-t small{display:block;margin-top:2px;font-size:var(--t-cap2);color:var(--fg2)}
.rl-tag{position:absolute;left:5px;top:5px;padding:2px 6px;border-radius:var(--r-sm);font-size:var(--t-mini);font-weight:700;color:#fff;background:var(--accent)}
.rl-tag.soon{background:#ff9f0a}.rl-tag.next{background:#6e6e73}
.rl-me{position:absolute;right:5px;bottom:5px;padding:2px 6px;border-radius:var(--r-sm);font-size:var(--t-mini);font-weight:700;background:#fff;color:var(--green-t)}
.rl-li{display:flex;align-items:center;gap:10px;width:100%;padding:8px 0;border-top:1px solid var(--line);text-align:left;color:var(--fg)}
.rl-sub+.rl-li{border-top:0}
.rl-th{flex:none;width:38px;aspect-ratio:2/3;border-radius:var(--r-sm);overflow:hidden;background:var(--chip)}
.rl-th img{width:100%;height:100%;object-fit:cover;display:block}
.rl-t{flex:1;min-width:0}.rl-t b{display:block;font-size:var(--t-sub);font-weight:600;overflow-wrap:anywhere}
.rl-li i{flex:none;font-style:normal;color:var(--fg2)}
.gw-up{position:relative;cursor:pointer}
.gw-up input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
.gw-up:active{opacity:.7}
.gw-mine{position:absolute;left:6px;top:6px;padding:2px 8px;border-radius:var(--r-full);background:rgba(0,0,0,.6);color:#fff;font-size:var(--t-cap2);font-weight:600}
.gw-ov{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px;background:rgba(0,0,0,.45);color:#fff;font-size:var(--t-foot);font-weight:600;text-align:center;line-height:1.4}
.gw-i.bad .gw-ov{background:rgba(255,59,48,.7)}
.gw-i.on::after{content:"✓";position:absolute;right:8px;bottom:8px;width:28px;height:28px;border-radius:50%;background:var(--accent-bg);color:#fff;font-size:var(--t-call);line-height:28px;text-align:center}
.gw-scr{display:none}.gw-lang{display:flex;align-items:center;gap:10px;padding:var(--inset) 0 0 var(--inset)}
.gw-lab{flex:none;font-size:var(--t-foot);font-weight:600;color:var(--fg2)}
.gw-langs{flex:1;min-width:0;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-right:var(--inset)}
.gw-langs::-webkit-scrollbar{display:none}
.gw-l{flex:none;padding:7px 12px;border-radius:var(--r-full);background:var(--chip);color:var(--fg);font-size:var(--t-sub2);white-space:nowrap}
.gw-l i{font-style:normal;margin-left:5px;font-size:var(--t-cap);color:var(--fg2);font-variant-numeric:tabular-nums}
.gw-l.on{background:var(--accent-bg);color:#fff;font-weight:600}.gw-l.on i{color:rgba(255,255,255,.92)}
.gw-tip{padding:8px var(--inset) 0;font-size:var(--t-foot);color:var(--fg2)}
.gw-tm{display:flex;flex-wrap:wrap;align-items:center;gap:2px 14px;padding:4px var(--inset) 0;font-size:var(--t-foot);color:var(--fg2)}
.gw-tm button{padding:5px 0;font-size:var(--t-foot);font-weight:600;color:var(--accent)}
.gw-n.flash{color:var(--red-t);animation:whyflash 1.2s ease-out}
.gw-n:empty{display:none}
.gw-n{padding:0 var(--inset);margin-top:var(--gap-s);font-size:var(--t-foot);font-weight:600;color:var(--accent)}
.sg{display:flex;flex-direction:column;border-radius:var(--r-box);background:var(--chip);overflow:hidden}
.sg:empty{display:none}
.sg-i{display:flex;align-items:baseline;gap:var(--gap-s);padding:11px 14px;text-align:left;border-top:1px solid var(--line)}
.sg-i:first-child{border-top:0}
.sg-i b{flex:1;min-width:0;font-size:var(--t-sub);font-weight:600}
.sg-i span{flex:none;font-size:var(--t-foot);color:var(--fg2)}
.gw-form{display:flex;flex-direction:column;gap:14px;padding-top:12px}
.gw-f{display:flex;flex-direction:column;gap:6px;min-width:0}
.gw-f>span{font-size:var(--t-foot);color:var(--fg2)}
.gw-cs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 calc(-1 * var(--inset));padding:0 var(--inset)}
.gw-cs::-webkit-scrollbar{display:none}
.gw-c{flex:none;display:flex;align-items:center;justify-content:center;gap:5px;padding:7px 12px;border-radius:var(--r-full);background:var(--chip);color:var(--fg);font-size:var(--t-sub2);font-weight:600;white-space:nowrap}
.gw-c.on{background:var(--accent-bg);color:#fff}
.gw-c:active{opacity:.7}
.gw-sz{margin-top:8px}
.gw-rows{display:flex;flex-direction:column;gap:var(--gap-s)}
.gw-r{display:flex;align-items:center;gap:10px;min-width:0}
.gw-r .field{margin-top:0}
.gw-sg:empty{display:none}
.gw-r>span:first-child{flex:none;width:62px;font-size:var(--t-foot);color:var(--fg2)}
.gw-sg{margin:-6px 0 0 72px}
.gw-r>.field,.gw-rv{flex:1;min-width:0}
/* 記特典：提示條、必選說明、配圖的兩顆按鈕、更多 */
.gw-see{margin-top:var(--gap-s);padding:10px var(--inset);border-radius:var(--r-box);background:var(--tint)}
.gw-see p{margin:0;font-size:var(--t-foot);line-height:1.5;color:var(--fg)}
.gw-see+.gw-form,.hint+.gw-form{margin-top:var(--gap-s)}
.group.gw-form{padding:12px var(--inset) var(--inset)}
.gw-why{margin:10px 0 0;padding:0;font-size:var(--t-foot);line-height:1.45;color:var(--fg2)}
.gw-form .wt-pick{padding:9px 12px}.gw-form .wt-text{font-size:var(--t-call);font-weight:400}.gw-form .wt-pick.on{box-shadow:none}.gw-form .wt-pick:not(.on) .wt-text{color:var(--accent-c)}
.gw-form .field{margin-top:0;height:var(--h-l);padding:0 12px;font-size:var(--t-call);font-family:inherit}.gw-form .field.gw-sz{margin-top:var(--gap-s)}
.gw-two{display:flex;gap:var(--gap-s);padding:12px var(--inset)}
.gw-pics:has(.gw-i) .gw-two,.gw-pics.open .gw-two{padding-bottom:0}
.gw-bt{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:6px;height:var(--h-l);border-radius:var(--r-box);background:var(--chip);color:var(--accent-c);font-size:var(--t-sub2);font-weight:600;white-space:nowrap}
.gw-bt:active{opacity:.7}.gw-bt svg{flex:none}
.gw-pics .gw{padding:12px var(--inset)}
.gw-pics:not(.open) .gw-i:not(.on):not(.own):not(.busy):not(.bad){display:none!important}
.gw-pics:not(.open) .gw-i.on{display:block!important}
.gw-pics:not(.open) .gw{grid-template-columns:repeat(auto-fill,92px);gap:var(--gap-s)}
.gw-pics:not(.open):not(:has(.gw-i.on,.gw-i.own,.gw-i.busy,.gw-i.bad)) .gw{display:none}
.gw-pics:not(.open):not(:has(.gw-i.on,.gw-i.own,.gw-i.busy,.gw-i.bad)) .gw-two{padding-bottom:12px}
.gw-pics .gw-tm{padding-bottom:12px}
.gw-bad{display:flex;align-items:baseline;justify-content:space-between;gap:var(--gap-note);padding-bottom:4px}.gw-bad button{flex:none;color:var(--accent);font-weight:600}
.gw-pics .gw-tip{padding-top:12px}.gw-pics.open:not(:has(.gw-i)) .gw-tip:last-of-type{padding-bottom:12px}
.group.gw-moreg{margin-top:var(--gap-m)}.gw-moreb .cv{color:var(--fg2)}.gw-moreg .gw-moreb{border-bottom:0}.gw-moreg .gw-morec{display:none}.gw-moreg.open .gw-morec{display:flex;padding-top:4px}.gw-moreg.open .gw-moreb .cv{transform:rotate(180deg)}
.gw-moreb .right{font-size:var(--t-foot)}
@media (max-width:399px){.gw-r{flex-direction:column;align-items:stretch;gap:6px}.gw-r>span:first-child{width:auto}.gw-sg{margin-left:0}}
/* 我的紀錄 */
.rec-top>.lg-film{border-bottom:1px solid var(--line)}
.rec-none{margin:0;padding:12px var(--inset);font-size:var(--t-sub2);line-height:1.5;color:var(--fg2)}
.rec-none b{display:block;color:var(--fg);font-size:var(--t-sub);font-weight:600}
.rec-gift{width:100%;padding-left:calc(var(--inset) + 16px)!important;min-height:0}
.rec-gift .title{font-size:var(--t-sub2)}
.rec-gift-l{flex:none;font-size:var(--t-cap);color:var(--fg2)}
.rec-gift-i{flex:none;display:flex;align-items:center;justify-content:center;width:28px;height:36px;border-radius:var(--r-sm);object-fit:cover;background:var(--chip);color:var(--fg2)}
.gl-n{margin-bottom:0}
.gf-add{padding:14px var(--inset)}
.yr-pv{display:flex;justify-content:center;padding:var(--inset) var(--inset) 0}
.yr-pv img{display:block;width:auto;height:auto;max-width:100%;max-height:calc(100vh - 440px);max-height:calc(100dvh - 440px);min-height:260px;border-radius:var(--r-card);box-shadow:0 2px 14px rgba(0,0,0,.35)}
.yr-btns{display:flex;gap:var(--gap-s);padding:var(--gap-note) var(--inset) var(--inset)}
.yr-txt{padding:0 var(--inset) var(--inset)}
.yr-txt .cm-taghead{display:block;margin-bottom:var(--gap-s)}
.yr-txt .fb-area{margin-top:0;min-height:150px}
.yr-tip{margin-top:var(--gap-s);font-size:var(--t-foot);line-height:1.45;color:var(--fg2)}
.yr-btns .btn{flex:1 1 0;min-width:0;width:auto;margin:0;padding-left:6px;padding-right:6px;white-space:nowrap;overflow:visible}
.gl-list{padding:2px 0}
.gl{display:flex;align-items:center;gap:var(--gap-note);width:100%;padding:10px 14px;text-align:left;color:var(--fg)}
.gl+.gl{border-top:1px solid var(--line)}
.gl img,.gl-none{flex:none;width:52px;aspect-ratio:2/3;border-radius:var(--r-sm);object-fit:cover;background:var(--chip)}
.gl-none{display:flex;align-items:center;justify-content:center;font-size:var(--t-h2)}
.gl-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.gl-txt b,.gl-txt .gl-main{font-size:var(--t-call);font-weight:600;line-height:1.3;overflow-wrap:anywhere;color:var(--fg)}
.gl-txt span{font-size:var(--t-sub2);line-height:1.35;color:var(--fg);overflow-wrap:anywhere}
.gl-txt em{font-style:normal;font-size:var(--t-foot);line-height:1.35;color:var(--fg2);overflow-wrap:anywhere}
.gl>i{flex:none;font-style:normal;font-size:18px;color:var(--fg2);opacity:.6}
.gd{padding:16px 14px 12px}
.gd figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:var(--gap-s)}
.gd img,.gd-none{width:min(62%,240px);aspect-ratio:2/3;border-radius:var(--r-ctl);object-fit:cover;background:var(--chip)}
.gd-none{display:flex;align-items:center;justify-content:center;font-size:64px}
.gd figcaption{font-size:var(--t-cap);color:var(--fg2);text-align:center}
.gf-grid+.gf-add{padding-top:2px}
.gf-add .btn{width:100%}
.tv-head{display:flex;align-items:baseline;gap:10px;margin:18px var(--inset) -6px}
.tv-head b{flex:1;min-width:0;font-size:var(--t-call);font-weight:700}
.tv-head button{flex:none;padding:4px 0;font-size:var(--t-sub);font-weight:600;color:var(--accent);white-space:nowrap}
.cn-label{display:block;font-size:var(--t-foot);color:var(--fg2);margin-bottom:5px}
.chip.dotted{position:relative}.chip.dotted .l{padding:0 5px}
.chip-dot{position:absolute;top:5px;right:5px;width:7px;height:7px;border-radius:50%;background:var(--orange)}
.ev-wrap{display:inline-flex;align-items:center;gap:6px;vertical-align:middle;max-width:100%}
.ev-tag{display:inline-flex;align-items:center;justify-content:center;flex:none;height:calc(20px*var(--fb));padding:0 7px;border-radius:var(--r-sm);background:rgba(255,159,10,.16);color:var(--orange-t);font-size:var(--t-cap2);font-weight:600;line-height:1}
/* 場次時間排成等寬的格子：一列能放幾顆就放幾顆（390 寬放 5 顆、320 寬放 4 顆），不會剩一截空白又換行 */
.cn-times{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(56px*var(--fb)),1fr));gap:6px}
.tm{display:flex;align-items:center;justify-content:center;min-width:0;height:calc(34px*var(--fb));padding:0 2px;border-radius:var(--r-ctl);background:var(--chip);color:var(--fg);font-size:var(--t-call);font-weight:600;font-variant-numeric:tabular-nums;text-align:center}
.tm:active{opacity:.6}
.tm.past{opacity:.38;font-weight:400}
.tm.late{outline:1.5px solid var(--orange)}
.cn-night{margin-top:12px}.cn-night>b{display:block;font-size:var(--t-foot);font-weight:600;color:var(--orange-t)}.cn-night>b+.cn-v{margin-top:6px}
.nt-go{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-s);width:100%;min-height:var(--h-tap);margin:var(--gap-s) 0 0;padding:0 var(--inset);font-size:var(--t-sub);color:var(--accent);text-align:left}
.hero-wrap{margin:12px 0 4px}
.hero{display:flex;gap:14px;align-items:flex-start}
.hero-title{margin:0 0 4px;font-size:var(--t-h3);font-weight:700;line-height:1.25;color:var(--fg);overflow-wrap:anywhere}
.hero-notes{margin-top:6px;font-size:var(--t-foot);line-height:1.45;color:var(--fg2)}
.hero-go{display:block;width:100%;margin-top:12px;padding:13px 16px;border-radius:var(--r-card);background:var(--accent-bg);color:#fff;font-size:var(--t-body);font-weight:700;text-align:center}
.hero-go:active{opacity:.75}
.hero-go.dim{background:var(--chip);color:var(--fg2)}
.hero-tag{font-weight:600}
.fx-step{padding:0 var(--inset);margin-bottom:var(--gap-s);font-size:var(--t-foot);color:var(--fg2)}
/* 修正資料頁：上面的步驟、固定在最下面的送出鈕、送出後的完成畫面 */
.rp-steps{display:flex;gap:var(--gap-xs);list-style:none;margin:4px 0 var(--gap-m);padding:0}
.rp-steps li{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:var(--gap-xs);font-size:var(--t-cap);color:var(--fg2);text-align:center}
.rp-steps li+li::before{content:"";position:absolute;top:11px;left:calc(-50% + 16px);right:calc(50% + 16px);height:1px;background:var(--line)}
.rp-n{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:1px solid var(--line);background:var(--bg);font-size:var(--t-cap);font-weight:600}
.rp-n svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.rp-steps li.on{color:var(--fg);font-weight:600}
.rp-steps li.on .rp-n{background:var(--accent);border-color:var(--accent);color:#fff}
.rp-steps li.done .rp-n{border-color:var(--accent);color:var(--accent)}
.rp-t{line-height:1.3}
.rp-foot{position:sticky;bottom:0;z-index:4;margin:var(--gap-m) calc(-1 * var(--gut)) 0;padding:8px var(--gut) calc(8px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid var(--line)}
.rp-foot .btn{margin-top:0;display:flex;align-items:center;justify-content:center}
.rp-foot.off .btn{background:var(--chip);color:var(--fg2)}
/* 確認電影（管理員）：一頁一個問題，下面固定三顆按鈕 */
.au-top{padding:var(--inset)}.au-top b{display:block;font-size:var(--t-h3);line-height:1.35}.au-top p{margin:var(--gap-xs) 0 0;font-size:var(--t-sub);line-height:1.5;color:var(--fg2)}
.au-deck{display:flex;margin-bottom:var(--gap-m)}.au-deck img{width:64px;height:96px;object-fit:cover;border-radius:var(--r-md);margin-right:-20px;box-shadow:0 0 0 2px var(--card);background:var(--chip)}
.au-q,.au-sub,.au-card{overflow-wrap:anywhere}
.au-q{margin:0 var(--inset) var(--gap-xs);font-size:var(--t-h3);line-height:1.35;font-weight:700}.au-sub{margin:0 var(--inset) var(--gap-m);font-size:var(--t-sub);line-height:1.5;color:var(--fg2)}
.au-card{padding:var(--inset)}.au-card h2{margin:0 0 var(--gap-xs);font-size:var(--t-body);line-height:1.35;font-weight:600}.au-card p{margin:0 0 var(--gap-xs);font-size:var(--t-sub2);line-height:1.45;color:var(--fg2)}.au-card p.au-ok{color:var(--green-t)}
.au-film{display:flex;gap:var(--inset)}.au-film>div{flex:1;min-width:0}.au-film>img,.au-film>.au-none{flex:none;width:112px;height:168px;object-fit:cover;border-radius:var(--r-md)}
.au-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--gap-note)}.au-pair img,.au-pair .au-none{width:100%;max-width:130px;aspect-ratio:2/3;object-fit:cover;border-radius:var(--r-md);margin-bottom:var(--gap-s)}.au-pair img{display:block}
.au-none{display:flex;align-items:center;justify-content:center;background:var(--chip);color:var(--fg2);font-size:var(--t-foot)}
.au-res{margin-top:var(--gap-note);padding-top:var(--gap-note);border-top:1px solid var(--line);font-size:var(--t-sub);line-height:1.5}.au-res small{display:block;font-size:var(--t-foot);color:var(--fg2)}.au-res button{display:inline;color:var(--accent);font-size:var(--t-sub);padding:6px 0;margin:-6px 0}
.au-foot{position:sticky;bottom:0;z-index:4;margin:var(--gap-m) calc(-1 * var(--gut)) 0;padding:12px var(--gut) calc(12px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid var(--line);display:grid;gap:var(--gap-s)}
.au-foot .btn{margin:0;display:flex;align-items:center;justify-content:center;padding:12px 8px}.au-foot .btn.secondary{color:var(--fg);font-size:var(--t-call)}
.au-two{display:flex;gap:var(--gap-s)}.au-two .btn{flex:1 1 0;min-width:0}
.au-foot.bare{position:static;border:0;padding:0 var(--gut)}
.au-said{display:flex;align-items:center;gap:var(--gap-note);min-height:var(--h-tap);padding:0 var(--inset);border-radius:var(--r-box);background:var(--chip);font-size:var(--t-sub);line-height:1.4}.au-said span{flex:1;min-width:0;padding:8px 0}.au-said button{flex:none;min-height:var(--h-tap);font-weight:600;color:var(--accent)}
.rp-done{display:flex;flex-direction:column;align-items:center;gap:var(--gap-s);padding:48px var(--inset) 24px;text-align:center}
.rp-done-ico{width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--accent-bg);color:#fff}
.rp-done-ico svg{width:34px;height:34px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.rp-done b{font-size:var(--t-h3)}
.rp-done p{margin:0;font-size:var(--t-sub);line-height:1.5;color:var(--fg2)}
.rp-done .btn{margin-top:var(--gap-m);display:flex;align-items:center;justify-content:center}
.dlg-act.col{flex-direction:column}.dlg-act.col button{flex:none}.dlg-act.col button+button{border-left:0;border-top:1px solid var(--line)}
.hero-sub{display:flex;align-items:center;gap:var(--gap-s);margin-top:var(--gap-s)}
.hero-report{margin-left:auto;flex:none;display:flex;align-items:center;gap:var(--gap-xs);margin-top:-6px;margin-bottom:-6px;padding:6px 0;background:none;color:var(--fg2);font-size:var(--t-foot);white-space:nowrap}
.hero-talk{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:6px;height:calc(34px*var(--fb));padding:0 10px;border-radius:var(--r-ctl);background:rgba(var(--accent-rgb),.16);color:var(--accent);font-size:var(--t-sub2);font-weight:600;white-space:nowrap}
.hero-talk.zero{background:var(--chip);color:var(--fg)}
.hero-talk:active{opacity:.6}
.hero-talk b{min-width:18px;padding:1px 6px;border-radius:var(--r-full);background:var(--accent-bg);color:#fff;font-size:var(--t-cap2);font-weight:700;line-height:calc(16px*var(--fs))}
.hero-talk svg{flex:none}
.hero-talk .bub.alt{display:none}
.hero-talk .tk-s{display:none}
@media(max-width:429px){.hero-talk.zero .tk-l{display:none}.hero-talk.zero .tk-s{display:inline}.trailer:has(~.list) .lg{display:none}.trailer:has(~.list) .sm{display:inline}.fs2 .hero-acts:has(.list){flex-wrap:wrap}.fs2 .hero-acts:has(.list) .hero-talk{flex:1 0 auto;container-type:normal}}
.hero-faces{display:flex;flex:none}
.hero-faces .av{width:22px;height:22px;font-size:11px;margin-left:-7px;box-shadow:0 0 0 2px var(--bg)}
.hero-faces .av:first-child{margin-left:0}
.trailer .sm{display:none;width:auto;height:auto;margin:0;font-size:inherit;letter-spacing:0;box-shadow:none}
@media(max-width:359px){.hero-acts:has(.list){gap:var(--gap-xs)}.hero-acts:has(.list) .hero-talk{padding:0 var(--gap-xs)}.hero-acts:has(.list) .hero-talk.zero svg{display:none}.trailer .lg,.hero-faces{display:none}.trailer .sm{display:inline}.hero-talk .bub.alt{display:block}}
/* 討論區按鈕（有貼文時）：框不夠寬就照順序收起頭像（三位 → 兩位 → 一位，換成圖示）→ 「討論區」三個字（圖示留著，寬度之間不會一下有圖示一下沒有），則數一定完整留在框裡。
   之前內容比框寬時是往兩邊凸出去（頭像蓋到分享鍵、則數超出右邊對齊線）。數字是框的內容寬度（不含左右內距）；不支援的舊瀏覽器照上面的寫法 */
.hero-talk{container-type:inline-size}
.hero-talk b{flex:none}
@media(min-width:760px){.hero-talk{max-width:calc(200px*var(--fb))}} /* 寬螢幕不跟著拉長 */
@container (max-width:130.9px){.hero-talk:not(.zero) .hero-faces .av:nth-child(n+3){display:none}}
@container (max-width:115.9px){.hero-talk:not(.zero) .hero-faces .av:nth-child(n+2){display:none}}
@container (max-width:100.9px){.hero-talk:not(.zero) .hero-faces{display:none}.hero-talk:not(.zero) svg.bub.alt{display:block}}
@container (max-width:94.9px){.hero-talk:not(.zero)>span:not(.hero-faces){display:none}}
.hero-report:active{opacity:.6}
.hero-stream{display:block;min-width:0;margin:-6px 0;padding:6px 0;background:none;color:var(--accent);font-size:var(--t-sub2);text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hero-stream:active{opacity:.6}
.cn-warn{margin-top:2px;color:var(--orange-t);font-size:var(--t-foot)}
.ratings.cap{gap:6px;margin-top:12px;flex-wrap:nowrap}
.ratings.cap .rate{flex:1 1 0;min-width:0;flex-direction:row;flex-wrap:wrap;justify-content:center;align-content:flex-start;padding:8px 3px 6px;font-size:var(--t-call);border-radius:var(--r-box)}
.ratings.cap .rate .cap{flex-basis:100%;margin-top:3px;font-size:var(--t-mini);font-weight:600;text-align:center;white-space:normal;line-height:1.25}
.ratings.cap .rate .cap i{display:inline-block;font-style:normal;white-space:nowrap;padding:0 1.5px}
@media(max-width:360px){.ratings.cap{gap:5px}.ratings.cap .rate{font-size:var(--t-sub);gap:2px}.ratings.cap .rate .tmdb{font-size:8px;height:13px;padding:1px 3.5px 0}.ratings.cap .rate .imdb{font-size:9px;padding:1.5px 2.5px}}
.bar-title{transition:opacity .18s}.bar-title.lead{opacity:0}
#times{scroll-margin-top:calc(env(safe-area-inset-top) + 64px)}
.about.clamp .para-text{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.about.clamp .dim{display:none}
@media(max-width:359px){.field[type=search]::placeholder{font-size:var(--t-sub2)}}
.cr-row{display:flex;gap:var(--gap-s);align-items:baseline}.cr-row+.cr-row{margin-top:4px}
.cr-l{flex:none;color:var(--fg2)}.cr-v{flex:1;min-width:0}
.cr-s{font-style:normal;color:var(--fg)}.cr-n,.cr-more{display:inline;font:inherit;color:var(--accent);padding:0;text-align:left}
.cr{font-size:var(--t-foot);line-height:1.7}
.about.clamp .cr{display:none}
.pp{display:flex;align-items:center;gap:var(--gap-note);width:100%;padding:10px var(--inset);text-align:left;border-bottom:1px solid var(--line)}
.pp:last-child{border-bottom:0}
.pp-av{position:relative;flex:none;width:42px;height:42px;border-radius:50%;overflow:hidden;background:var(--chip);color:var(--fg2);display:flex;align-items:center;justify-content:center;font-size:var(--t-body);font-weight:600}
.pp-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 20%} /* 平常用的是 TMDB 照臉裁好的正方形（personImg）；那張載不出來才換成直的整張照片，靠上裁 */
.pp-av.big{width:64px;height:64px;font-size:24px}
.pp-av i{font-style:normal}.pp-av img:not([style*="none"])+i{visibility:hidden} /* 影人頁：有照片就不先閃出名字的第一個字，載不到才顯示 */
.pp-av img.wait{opacity:0;transition:opacity .18s ease-out}
.pp-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.pp-t b{font-size:var(--t-call);font-weight:600}.pp-t small{font-size:var(--t-foot);color:var(--fg2);line-height:1.4;white-space:pre-line}
.pp-go{flex:1;min-width:0;display:flex;align-items:center;gap:var(--gap-note);text-align:left}
.pp-c{flex:none;color:var(--fg3,var(--fg2));font-size:18px}
.pp-bio{padding:12px var(--inset) 0;font-size:var(--t-sub2);line-height:1.6}
.pp-bio:last-child{padding-bottom:12px}
.pp-facts{color:var(--fg2);font-size:var(--t-foot)}.pp-facts+.pp-bio-t{margin-top:6px}
.pp-bio-t{white-space:pre-line;overflow-wrap:anywhere}
.pp-bio.clamp .pp-bio-t{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.pp-bio-act{display:flex;gap:20px;padding:4px var(--inset) 8px}
.pp-bio-act button{height:var(--h-m);display:flex;align-items:center;font-size:var(--t-sub2);font-weight:600;color:var(--accent)}
.pp-head{display:flex;align-items:center;gap:14px;padding:4px var(--inset) 0}.pp-acts{flex:none;display:flex;align-items:center;gap:var(--gap-s)}.pp-head .pp-t b{font-size:var(--t-h3)}
.about-more{display:block;width:100%;padding:0 14px 12px;font-size:var(--t-sub2);color:var(--accent);text-align:left}
.foot-link{display:block;margin:14px auto 0;padding:8px 10px;font-size:var(--t-foot);color:var(--fg2);text-align:center}
.hero .poster{width:112px;aspect-ratio:2/3;object-fit:cover;border-radius:var(--r-box);background:var(--chip);box-shadow:0 4px 14px rgba(0,0,0,.25);flex:none}
.hero .poster.none{box-shadow:none}
/* 連映場：幾部片的海報疊放（第一部在最前面、左下），清單小圖、電影頁共用；「連映」標籤、連映內容的列 */
.deck{position:relative;display:block!important;background:none!important;box-shadow:none!important;overflow:visible!important;border-radius:0!important}
.deck img{position:absolute;width:76%;height:auto;aspect-ratio:2/3;object-fit:cover;border-radius:var(--r-ctl);box-shadow:0 2px 8px rgba(0,0,0,.35);background:var(--chip)}
.item .deck img{border-radius:var(--r-xs);box-shadow:0 1px 3px rgba(0,0,0,.4)}
.deck .dk0{left:0;bottom:0}.deck.n2 .dk1{right:0;top:0}
.deck.n3 img{width:68%}.deck.n3 .dk1{left:16%;top:8%}.deck.n3 .dk2{right:0;top:0}
.cb-tag{display:inline-flex;align-items:center;justify-content:center;height:1.55em;padding:0 .45em;margin-left:6px;border:1px solid var(--accent);border-radius:var(--r-xs);color:var(--accent);font-size:var(--t-cap);font-weight:600;line-height:1;vertical-align:.12em;white-space:nowrap}
.cb-sec{margin-top:var(--gap-m)}
.cb-row{display:flex;align-items:center;gap:var(--gap-note);width:100%;padding:10px var(--inset);border:0;background:none;color:var(--fg);font:inherit;text-align:left;cursor:pointer}
.cb-row+.cb-row{border-top:1px solid var(--line)}
.cb-n{flex:none;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--chip);color:var(--fg2);font-size:var(--t-foot);font-weight:600}
.cb-row img,.cb-row .cb-np{flex:none;width:44px;aspect-ratio:2/3;object-fit:cover;border-radius:var(--r-sm);background:var(--chip)}
.cb-b{flex:1;min-width:0}.cb-b b{display:block;font-size:var(--t-body);font-weight:600;line-height:1.3}.cb-b small{display:block;margin-top:2px;color:var(--fg2);font-size:var(--t-foot)}
.cb-s{flex:none;display:flex;align-items:center;gap:5px;font-size:var(--t-sub);font-weight:700;color:var(--gold-t)}
.cb-s em{font-style:normal;font-size:var(--t-cap2);font-weight:800;line-height:1;padding:3px 4px;border-radius:3px;background:#f5c518;color:#000}
.cb-also{display:flex;align-items:center;gap:10px;width:100%;margin-top:var(--gap-m);padding:12px var(--inset);border:0;border-radius:var(--r-card);background:var(--card);color:var(--fg);font:inherit;text-align:left;cursor:pointer}
.cb-also .cb-tag{margin-left:0;flex:none}
.cb-also .cb-b b{font-size:var(--t-sub)}
.cb-ops{flex:none;display:flex;align-items:center;gap:var(--gap-s)}
.cb-ops button{display:flex;align-items:center;justify-content:center;min-width:36px;height:var(--h-s);padding:0 10px;border:0;border-radius:var(--r-full);background:var(--chip);color:var(--fg);font:inherit;font-size:var(--t-foot)}
.cb-ops .x{color:var(--red-t)}
.hero .poster.pending{opacity:.5}
.hero-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:var(--gap-xs)}
.hero-line{font-size:var(--t-sub2);color:var(--fg2)}
/* 一行裡用「｜」隔開的幾段：放不下時整段換到下一行；每一行開頭那條分隔線被裁掉（外層 overflow:hidden＋內層往左挪一格） */
.hero-line{line-height:1.4;overflow-wrap:anywhere}
.hero-line.segs{overflow:hidden}
.hero-fest{align-self:flex-start;max-width:100%;margin-top:4px;padding:0;background:none;color:var(--gold-t);text-align:left;display:flex;flex-direction:column;align-items:flex-start;gap:3px}
.hero-fest:active{opacity:.6}
.hf-row{display:flex;align-items:center;gap:2px;height:calc(24px*var(--fb))}
.hf-row svg{flex:none}
.hf-row svg:last-child{transform:scaleX(-1)}
.hf-row b{font-size:var(--t-cap);font-weight:600;line-height:calc(24px*var(--fs));white-space:nowrap}
.hf-row i{font-style:normal}
.hf-more{display:flex;align-items:center;gap:var(--gap-xs);padding-left:14px;font-size:var(--t-cap);line-height:calc(18px*var(--fs))}
/* 國外影展：一行小字（放不下就換行，箭頭跟著最後一個字） */
.hero-abr{align-self:flex-start;max-width:100%;margin-top:4px;padding:0;background:none;color:var(--fg2);text-align:left;font-size:var(--t-cap);line-height:calc(18px*var(--fs))}
.hero-abr:active{opacity:.6}
.hero-abr .cv{display:inline-flex;align-items:center;justify-content:center;width:8px;height:10px;margin-left:3px;vertical-align:1px}
.hero-abr .cv::before{width:6px;height:6px;border-width:1.6px}
/* 影展紀錄清單的一列 */
.fr{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 12px;width:100%;min-height:46px;padding:10px var(--inset);background:none;color:var(--fg);text-align:left}
.fr+.fr{border-top:1px solid var(--line)}
button.fr:active{opacity:.6}
.fr-n{display:flex;align-items:center;gap:2px;min-width:0;color:var(--gold-t)}
.fr-n svg{flex:none;width:13px;height:24px}
.fr-n svg:last-child{transform:scaleX(-1)}
.fr-n b{font-size:var(--t-sub);font-weight:600;line-height:calc(24px*var(--fs))}
.fr-d{display:flex;align-items:center;gap:6px;margin-left:auto;color:var(--fg2);font-size:var(--t-sub2);line-height:calc(24px*var(--fs));white-space:nowrap}
.fr-d .cv{width:8px;height:10px;display:flex;align-items:center;justify-content:center}
.fr-d .cv::before{width:7px;height:7px;border-width:1.8px}
@media(max-width:359px){.hf-row i{display:none}.hf-row{gap:0}.hf-row svg{width:10px}.hf-more{padding-left:10px}}
.hl{display:flex;flex-wrap:wrap;align-items:center;row-gap:2px;margin-left:-1.1em}
.hl>span{position:relative;min-width:0;padding-left:1.1em}
.hl>span::before{content:"";position:absolute;left:.55em;top:.25em;bottom:.25em;border-left:1px solid currentColor;opacity:.45}
.hl>.nw{white-space:nowrap}
/* 分級標籤那一段：框比字高，用 flex 跟同一行的字一起置中（vertical-align 是照西文字母的高度，中文、數字會偏下）。class 不可以叫 .tg（那是設定頁的開關，會套到膠囊底色） */
.hl>.hl-tag{display:flex;align-items:center}
/* 分級的小標籤：只有一兩個字，加外框、用內文的顏色，比旁邊的灰字清楚 */
.about-lead{margin:0;padding:12px var(--inset) 0;font-size:var(--t-sub);font-weight:600;line-height:1.5}
.rt-tag{display:inline-flex;align-items:center;justify-content:center;min-width:1.7em;height:1.55em;padding:0 .35em;border:1px solid currentColor;border-radius:var(--r-xs);font-size:var(--t-cap);font-weight:600;line-height:1;color:var(--fg)}
.ratings{display:flex;flex-wrap:wrap;gap:var(--gap-xs);margin-top:6px;overflow:visible}
.rate{display:flex;align-items:center;gap:3px;padding:4px 6px;border-radius:var(--r-md);font-size:var(--t-sub2);font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap;flex:none;line-height:1.2}
.rate.good{background:rgba(48,209,88,.18);color:var(--green-t)}
.rate.mid{background:rgba(255,159,10,.2);color:var(--orange-t)}
.rate.bad{background:rgba(255,69,58,.18);color:var(--red-t)}
.rate.none{background:var(--chip);color:var(--fg2)}
.rate.none .emo,.rs-m.none .emo{filter:grayscale(1);opacity:.7}
.rate.none .imdb,.rs-m.none .imdb,.rs-m.none .tmdb{filter:grayscale(1)}
@media(prefers-color-scheme:dark){.rate.good{color:#30d158}.rate.mid{color:#ffb340}.rate.bad{color:#ff6961}}
.rate .tmdb,.rs-m .tmdb{background:linear-gradient(90deg,#90cea1,#01b4e4);color:#0d253f;font-size:9.5px;font-weight:800;display:inline-flex;align-items:center;height:14px;line-height:1;padding:1px 5px 0;border-radius:var(--r-full);letter-spacing:-.3px}
.rate.none .tmdb{filter:grayscale(1)}
.rate .imdb,.rs-m .imdb{background:#f5c518;color:#000;font-size:10px;font-weight:800;padding:1.5px 3.5px;border-radius:3.5px;letter-spacing:-.2px}
.rate .emo,.rs-m .emo{font-size:13.5px}
.emo{display:inline-flex;align-items:center}
.emo .ri{width:1.3em;height:1.3em;display:block;flex:none;position:relative;top:-1.5px}
.rs-m .imdb,.rs-m .tmdb{font-size:var(--t-cap2);height:auto;line-height:1.2;padding:3px 6px}.rs-m .emo{font-size:var(--t-h2)}
.rate .n{font-size:var(--t-mini);font-weight:600;opacity:.85}
.rate:active{opacity:.6}
.hero-acts{display:flex;align-items:center;gap:var(--gap-s);margin-top:8px}
.fav{flex:none;width:34px;height:34px;border-radius:var(--r-ctl);background:var(--chip);color:var(--fg2);font-size:var(--t-body);line-height:1;display:flex;align-items:center;justify-content:center}
.fav.on{color:#ff2d55;background:rgba(255,45,85,.14)}
/* 「幫我挑一部」（使用者定的，2026-12-30）：三頁同一顆，沒有底色。現正上映放在排序那一行的右邊（.ord），待看清單、「現在可以看」放在清單上面那一行的左邊 */
.pf-btn.lucky,.lk-side{position:relative;flex:none;display:flex;align-items:center;height:auto;min-height:calc(28px*var(--fb));padding:0;background:none;overflow:visible;font-size:var(--t-sub);white-space:nowrap}
.pf-btn.lucky{color:var(--accent)}
.lucky .ic-em{--s:1.0667;position:relative;top:-1px;margin-right:6px}
.lk-side{gap:var(--gap-xs);color:var(--fg2)}
.lucky::after,.lk-side::after{content:"";position:absolute;inset:50% -8px auto;height:44px;transform:translateY(-50%)}
.lk-side:active{opacity:.6}
.watch-lucky,.lk-2{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-m);margin:var(--gap-m) var(--inset) var(--gap-s)}
.watch-lucky+.sec,.lk-2+.sec{margin-top:0}
@media(max-width:359px){.fs2 .lucky .ic-em{display:none}}
.content:has(>.pk-foot){display:flex;flex-direction:column;padding-bottom:0}
.pk-c{padding:var(--inset);margin-top:var(--gap-s)}
.pk-c .fl-row{display:grid;grid-template-columns:repeat(3,1fr)}.pk-c .fl-row.two,.fs2 .pk-c .fl-row{grid-template-columns:repeat(2,1fr)}
.pk-c .fl-c{min-height:var(--h-tap);text-align:center;padding:var(--gap-xs)}
@media(max-width:359px){.pk-c .fl-row{grid-template-columns:repeat(2,1fr)}}
.pk-foot{margin-top:auto}
.fbar~.pk-card{margin-top:var(--gap-m)}
.fs2 .fs-grid.lk-3{grid-template-columns:repeat(2,1fr)}
.content:has(>.pk-foot)>:not(.pk-foot):nth-last-child(2){margin-bottom:var(--gap-m)}
.pk-foot .fl-row{margin-bottom:var(--gap-s)}
.pk-foot .fl-c{background:var(--card);box-shadow:inset 0 0 0 1px var(--line)}
html.fs2 .pk-foot .fl-row{flex-wrap:nowrap;overflow-x:auto}html.fs2 .pk-foot .fl-c{flex:none} /* 字放大時排成一排，不把上面的條件擠到看不見 */
.pk-say{margin:0 0 var(--gap-s);font-size:var(--t-foot);color:var(--fg2)}
.pk-2{display:flex;gap:var(--gap-s)}
.pk-2 .btn{flex:1 1 0;min-width:0}
.pk-err{display:flex;align-items:center;gap:var(--gap-s);margin:var(--gap-note) var(--inset) 0;font-size:var(--t-foot);color:var(--fg2)}
.pk-err span{flex:1;min-width:0}
.pk-err .pf-btn{flex:none;padding:0 14px}
.pk-w{display:block;width:100%;padding:var(--gap-s) var(--inset);text-align:left;font-size:var(--t-foot);color:var(--accent)}
.pk-card{display:block;width:100%;padding:var(--inset);text-align:left}
.pk-card:active{opacity:.7}
.pk-top{display:flex;gap:var(--inset)}
.pk-p{flex:none;width:104px;height:156px;border-radius:var(--r-md);background:var(--chip);overflow:hidden}
.pk-p img{display:block;width:100%;height:100%;object-fit:cover}
.pk-i{flex:1;min-width:0}
.pk-t{display:flex;align-items:center;gap:var(--gap-s);margin-bottom:var(--gap-xs)}
.pk-t b{flex:1;min-width:0;font-size:var(--t-h3);font-weight:700;line-height:1.3;overflow-wrap:anywhere}
.pk-t .cv.chev{display:flex;align-items:center;justify-content:center;width:12px;height:14px;color:var(--fg2);flex:none}
.pk-t .cv.chev::before{width:8px;height:8px;border-width:2px}
.pk-l,.pk-at{display:block;margin-top:var(--gap-xs);font-size:var(--t-sub2);line-height:1.45;color:var(--fg2)}
.pk-l span{display:inline-block}
.pk-l .rt-tag{display:inline-flex}
.fs-body>.hint:first-child{margin:0 0 var(--gap-note);padding:0}
.fs-grid.lk-g .fs-c{height:auto;min-height:calc(56px*var(--fb));padding:var(--gap-xs)}.lk-g .fs-c b{font-size:var(--t-sub)}
.pk-at{color:var(--fg);font-weight:600}
.pk-s{display:block;margin-top:var(--gap-note);font-size:var(--t-sub);line-height:1.6}
.bm-on{color:var(--accent)}
.fav.watch.on{color:var(--accent);background:rgba(var(--accent-rgb),.14)} /* --accent-bg 是實心的主題色，配 --accent 的圖示會看不見 */
.fav:active{opacity:.6}
.trailer{display:flex;align-items:center;justify-content:center;height:calc(34px*var(--fb));padding:0 12px;border-radius:var(--r-ctl);background:var(--chip);color:var(--fg);font-size:var(--t-sub2);font-weight:600;white-space:nowrap}
.trailer:active{opacity:.7}
.cm{padding:14px var(--inset)}
.cm-avg{flex:none;font-size:var(--t-h1);font-weight:700;line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap;padding:6px 11px;border-radius:var(--r-box);background:var(--chip);color:var(--fg)}
.cm-avg small{font-size:var(--t-cap);font-weight:600;opacity:.8;margin-left:2px}
.cm-avg.good{background:rgba(48,209,88,.18);color:var(--green-t)}
.cm-avg.mid{background:rgba(255,159,10,.2);color:var(--orange-t)}
.cm-avg.bad{background:rgba(255,69,58,.18);color:var(--red-t)}
@media(prefers-color-scheme:dark){.cm-avg.good{color:#30d158}.cm-avg.mid{color:#ffb340}.cm-avg.bad{color:#ff6961}}
.cm-hist{flex:none;width:96px}
.cm-hist .bars{display:flex;align-items:flex-end;gap:3px;height:32px}
.cm-hist .bars i{flex:1;display:block;border-radius:2px;background:var(--accent);opacity:.85}
.cm-hist .bars i.zero{opacity:.18}
.cm-hist .axis{display:flex;justify-content:space-between;font-size:var(--t-mini);color:var(--fg2);margin-top:2px}
.cm-hist .bars,.cm-hist .axis{display:flex}
.cm-pick{display:grid;grid-template-columns:repeat(10,1fr);gap:var(--gap-xs);margin-top:8px}
.cm-num{min-width:0;height:var(--h-tap);padding:0;text-align:center;border-radius:var(--r-ctl);font-size:clamp(15px,var(--t-sub),5vw);font-weight:700;font-variant-numeric:tabular-nums;background:var(--chip);color:var(--fg2)}
@media(max-width:359px){.cm-pick{gap:3px}.cm-num{font-size:clamp(14px,var(--t-sub2),4.6vw)}}
.cm-num.on{background:var(--accent-bg);color:#fff}
.cm-num:active{transform:scale(.92)}
.cm-ends{margin-top:6px;font-size:var(--t-cap2);color:var(--fg2)}
.cm-h{display:flex;align-items:center;gap:var(--gap-s);min-height:32px}
.cm-h b{flex:none;font-size:var(--t-call);font-weight:700}
.cm-h>span{flex:none;font-size:var(--t-sub2);color:var(--fg2)}
.cm-h-n{display:flex;align-items:center;gap:var(--gap-xs);white-space:nowrap;font-variant-numeric:tabular-nums}.cm-h-n i{font-style:normal}
.cm-h .cm-hist{flex:0 1 88px;width:auto;min-width:0;margin-left:auto}.cm-h .cm-hist .bars{height:24px}
.cm-h .cm-retry{margin-left:auto}
@media(max-width:359px){.cm-h .cm-hist .bars{gap:2px}}
.cm-nb{font-style:normal;display:inline-block}
.cm-say{margin:8px 0 0;font-size:var(--t-foot);line-height:1.5;color:var(--fg2)}.cm-say b{font-weight:600;color:var(--fg)}
/* 評分卡的入口：沒記過的是十格，記過的是一顆「新增紀錄」（我的紀錄那一顆是實心的 .go） */
.cm-log{display:flex;align-items:center;justify-content:center;width:100%;height:var(--h-tap);margin-top:var(--gap-note);border-radius:var(--r-card);background:var(--chip);color:var(--accent-c);font-size:var(--t-call);font-weight:600}
.cm-log.go{margin-top:0;background:var(--accent-bg);color:#fff}
.cm-log:active{opacity:.7}
.cm-ask{margin-top:var(--gap-note)}
.cm-ask p{margin:0;font-size:var(--t-sub);font-weight:600}
.pe-score .cm-warn{margin:var(--gap-s) 0 0}
.rec-s{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px var(--gap-note)}
.rec-s b{font-size:var(--t-body);font-weight:700;font-variant-numeric:tabular-nums}
.rec-s span{font-size:var(--t-sub2);color:var(--fg2)}
.cm-feel{margin-top:var(--gap-note)}
.cm-feel-b{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px var(--gap-m);margin-top:var(--gap-s)}
.cm-more{display:flex;align-items:center;justify-content:center;gap:6px;min-height:var(--h-s);padding:0 4px;color:var(--accent);font-size:var(--t-sub2)}
.cm-more .cv{color:inherit}
.cm-row .nw{margin-right:10px}
.cm-nt .cm-pv{margin:0 0 var(--gap-note)}
/* 一列一件事：我的紀錄、草稿、看完的那一場、討論區、你追蹤的人 */
.cm-row{display:flex;align-items:center;gap:var(--gap-s);width:100%;min-height:var(--h-tap);padding:8px 0;border-top:1px solid var(--line);font-size:var(--t-sub2);line-height:1.4;text-align:left;color:var(--fg)}
.cm-log+.cm-row,.cm-log+.cm-nt,.cm-ask+.cm-row,.cm-ask+.cm-nt{margin-top:var(--gap-note)}
.cm-card{padding-bottom:4px}
.cm-row b{flex:none;font-size:var(--t-sub);font-weight:600}.cm-row b .ic-em{margin-right:4px;color:var(--fg2)}
.cm-row>span{flex:1;min-width:0;color:var(--fg2);overflow-wrap:anywhere}
.cm-row em{flex:none;font-style:normal;color:var(--accent)}
.cm-row .cm-cut{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cm-row .cv{flex:none;color:var(--fg2)}.cm-row .cv.on{color:var(--accent)}
.cm-plan{flex-wrap:wrap}.cm-plan>span{color:var(--fg)}
.cm-no{flex:none;display:flex;align-items:center;justify-content:center;height:var(--h-s);padding:0 4px;color:var(--fg2);font-size:var(--t-sub2)}
.cm-rbtn{flex:none;font-size:var(--t-sub2);font-weight:600;padding:6px 14px;border-radius:var(--r-full);background:var(--chip);color:var(--accent-c);white-space:nowrap}
.cm-rbtn.cta{background:var(--accent-bg);color:#fff}
.cm-avg.cm-avg-sm{font-size:var(--t-body);padding:2px 8px;border-radius:var(--r-md)}
.nt-rate{margin:0;padding:12px var(--inset) 14px;border-top:0}
.nt-rate .cm-st{margin-top:0}
.cm-rule{font-size:var(--t-cap);line-height:1.45;color:var(--fg2)}
.cm-ends+.cm-rule{margin-top:4px}
.cm-st{display:flex;align-items:baseline;gap:10px;margin-top:8px;font-size:var(--t-sub);font-weight:600}
.cm-st b{color:var(--accent);font-weight:700}
.cm-st em{font-style:normal;font-weight:400;font-size:var(--t-foot);color:var(--fg2)}
.cm-st em.bad{color:var(--red-t)}
.cm-retry,.cm-more,.gw-tm button,.gd-rep{position:relative}.cm-retry::after,.cm-more::after,.gw-tm button::after,.gd-rep::after{content:"";position:absolute;left:0;right:0;top:50%;height:40px;transform:translateY(-50%)}
.cm-retry{padding:0;font-size:var(--t-foot);font-weight:600;color:var(--accent)}
.cm-num.on{box-shadow:inset 0 0 0 2px rgba(255,255,255,.55)}
.en-watch{margin:0;padding:12px var(--inset) 14px}
.en-watch .cm-tagrow+.cm-tagrow{margin-top:16px}
.en-btns{padding-top:10px}
.item.pw-rq{border-bottom:0;padding-bottom:8px}
.rec-quick{display:flex;flex-wrap:wrap;gap:var(--gap-s);padding:0 var(--inset) 12px 50px;border-bottom:1px solid var(--line)}
.rec-quick .cm-tag{display:flex;align-items:center;justify-content:center;gap:var(--gap-xs);height:var(--h-s);padding:0 12px;line-height:1;cursor:pointer}
.rec-quick .cm-tag svg{width:14px;height:14px;flex:none}
.me-intro{display:flex;flex-direction:column;gap:var(--gap-xs);padding:var(--gap-s) var(--inset) 0}
.me-art{line-height:0;margin:0 0 var(--gap-s) -14px}.me-art svg{width:112px;height:70px}
.me-intro b{font-size:var(--t-h3);font-weight:700}
.me-intro span{font-size:var(--t-sub2);color:var(--fg2)}
.me-perk{display:flex;align-items:center;gap:var(--gap-note);padding-top:12px;padding-bottom:12px}
.me-perk-i{flex:none;width:36px;height:36px;border-radius:var(--r-ctl);display:flex;align-items:center;justify-content:center;background:var(--chip);color:var(--accent-c)}
.me-perk>div{display:flex;flex-direction:column;gap:2px;min-width:0}
.me-perk b{font-size:var(--t-call);font-weight:600}
.me-perk span{font-size:var(--t-foot);color:var(--fg2)}
.me-login .btn{margin-top:var(--gap-m);display:flex;align-items:center;justify-content:center}
.en-posts{margin-bottom:var(--gap-s)}
.en-more{display:flex;margin-bottom:var(--gap-m)}
.en-more:has(+.en-hint){margin-bottom:0}
.en-hint{margin-bottom:var(--gap-m)}
.en-vn{margin-left:6px;vertical-align:2px;white-space:nowrap}
.en-more .pf-btn{flex:1}
.sec+.en-more{margin-top:var(--gap-s)}
.po-pill.danger{color:var(--red-t)}
.cm-tagrow{margin-top:8px}
.cm-taghead{display:block;font-size:var(--t-cap2);color:var(--fg2);margin-bottom:5px}
.cm-tagset{display:flex;flex-wrap:wrap;gap:6px}
.cm-tag{font-size:var(--t-sub2);padding:6px 11px;border-radius:var(--r-full);background:var(--chip);color:var(--fg)}
.cm-tag.on{background:var(--accent-bg);color:#fff;font-weight:600}
.cm-tag:active{transform:scale(.94)}
.cm-tagnote{margin-top:9px;font-size:var(--t-cap2);color:var(--fg2)}
.nt-form{padding:4px var(--inset) 14px}
.nt-form .field{background:var(--chip)}
.nt-form .btn{margin-top:10px}
.nt-check{display:flex;align-items:center;gap:9px;width:100%;margin-top:10px;padding:4px 0;text-align:left;font-size:var(--t-sub);color:var(--fg)}
.nt-check i{font-style:normal}
.nt-check em{flex:1;min-width:0;font-style:normal;font-size:var(--t-cap);color:var(--fg2)}
.nt-list{padding:0 var(--inset)}
.nt{padding:12px 0;border-top:1px solid var(--line)}
.nt:first-child{border-top:0}
.nt-head{display:flex;align-items:center;gap:var(--gap-s);font-size:var(--t-cap);color:var(--fg2)}
.nt-score{font-weight:700;font-variant-numeric:tabular-nums;padding:1px 7px;border-radius:var(--r-sm);background:var(--chip);color:var(--fg)}
.nt-score.good{background:rgba(48,209,88,.18);color:var(--green-t)}
.nt-score.mid{background:rgba(255,159,10,.2);color:var(--orange-t)}
.nt-score.bad{background:rgba(255,69,58,.18);color:var(--red-t)}
@media(prefers-color-scheme:dark){.nt-score.good{color:#30d158}.nt-score.mid{color:#ffb340}.nt-score.bad{color:#ff6961}}
.nt-sp{padding:1px 7px;border-radius:var(--r-sm);background:rgba(255,159,10,.2);color:var(--orange-t);font-weight:600}
@media(prefers-color-scheme:dark){.nt-sp{color:#ffb340}}
.nt-date{flex:1}
.nt-rep{flex:none;font-size:var(--t-cap);color:var(--fg2);padding:4px 0 4px 10px}
.nt-rep.done{opacity:.6}
.nt-text{margin-top:6px;font-size:var(--t-call);line-height:1.5;overflow-wrap:anywhere}
.nt-meta{margin-top:5px;font-size:var(--t-cap);color:var(--fg2);overflow-wrap:anywhere}
.nt-open{display:block;width:100%;padding:0;background:none;color:inherit;text-align:left;font:inherit}
.nt-acts{display:flex;gap:var(--gap-s);margin-top:9px}
.nt-acts button{padding:7px 14px;border-radius:var(--r-md);background:var(--chip);color:var(--accent-c);font-size:var(--t-sub2);font-weight:600}
.nt-acts button.danger{color:var(--red-t);margin-left:auto}
.fb-area{display:block;width:100%;box-sizing:border-box;min-height:120px;padding:12px 14px;border:0;border-radius:var(--r-box);background:var(--chip);color:var(--fg);font:inherit;font-size:var(--t-call);line-height:1.5;margin-top:10px;outline:none;overflow-y:hidden;resize:none;-webkit-appearance:none;appearance:none}
.wt-pick{position:relative;display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:var(--r-box);background:var(--chip);color:var(--fg);overflow:hidden}
.wt-pick.on{box-shadow:0 0 0 1.5px var(--accent) inset}
.wt-ico{flex:none;font-size:18px;line-height:1}
.wt-text{flex:1;min-width:0;font-size:var(--t-call);font-weight:600;font-variant-numeric:tabular-nums}
.wt-pick:not(.on) .wt-text{color:var(--accent-c)}
.wt-pick:focus-within{outline:2px solid var(--accent);outline-offset:2px}
.wt-pick input{cursor:pointer}
.nt-form.stub-f{display:flex;flex-direction:column;gap:var(--gap-s);padding:var(--inset)}
.stub-f button.wt-pick{width:100%;border:0;font:inherit;text-align:left;cursor:pointer;margin:0}
.wt-pick input{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;font-size:var(--t-call);-webkit-appearance:none;appearance:none}
.wt-quick{margin-top:8px}
.fb-area.note{min-height:96px;margin-top:8px}
.fb-cats{display:flex;flex-wrap:wrap;gap:6px}
.fb-who{margin-top:6px;font-size:var(--t-foot);color:var(--fg2)}
.fb-who b{color:var(--fg);font-weight:600}
/* 表單最上面的一排分類膠囊：到卡片上緣、到下面輸入框的距離一樣（12px） */
.nt-form>.fb-cats:first-child{padding-top:8px}
.nt-form>.fb-cats+.fb-area{margin-top:12px}
.fb-os{display:flex;align-items:center;gap:var(--gap-s);width:100%;min-height:var(--h-tap);font-size:var(--t-sub2)}
.fb-os span{flex:1;color:var(--fg2)}.fb-os b{font-weight:600}
.fb-os+.btn{margin-top:4px}
.fs-grid.fb-os2{grid-template-columns:repeat(2,1fr)}
.fs2 .fs-grid.fb-osg{grid-template-columns:repeat(2,1fr)}
.fb-osw{margin:var(--gap-m) 0;background:var(--bg)}
.fb-cats .cm-tag{display:flex;align-items:center;justify-content:center;height:var(--h-s);padding:0 12px;line-height:1}
/* 一排平行選項自己佔一張卡片：上下留一樣多、每顆一樣寬 */
.fb-st{display:flex;gap:6px;padding:12px var(--inset)}
.fb-st .cm-tag{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;padding:8px 2px;white-space:nowrap}
.fb-tag{font-size:var(--t-cap);font-weight:600;padding:1px 7px;border-radius:var(--r-sm);background:var(--chip);color:var(--fg)}
.fb-tag.new{background:rgba(var(--accent-rgb),.16);color:var(--accent)}
.fb-tag.doing{background:rgba(255,159,10,.2);color:var(--orange-t)}
.fb-tag.done{background:rgba(48,209,88,.18);color:var(--green-t)}
@media(prefers-color-scheme:dark){.fb-tag.doing{color:#ffb340}.fb-tag.done{color:#30d158}}
.fb-text{margin-top:6px;font-size:var(--t-call);line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
/* 處理紀錄：左邊一條線串起每一筆（像貨運進度），最新的一筆在最下面、圓點實心 */
.fb-log{margin-top:10px}
.fb-step{position:relative;padding:0 0 10px 18px}
.fb-step:last-child{padding-bottom:0}
.fb-step:not(:last-child)::before{content:"";position:absolute;left:4px;top:17px;bottom:-5px;width:1px;background:var(--line)}
.fb-dot{position:absolute;left:-18px;top:50%;margin-top:-4.5px;width:9px;height:9px;border-radius:50%;box-sizing:border-box;border:1.5px solid var(--fg2);background:var(--card)}
.fb-step.last .fb-dot{border-color:var(--accent);background:var(--accent)}
.fb-sh{position:relative;display:flex;align-items:center;gap:var(--gap-s);min-height:calc(22px*var(--fb));font-size:var(--t-foot);color:var(--fg2)}
.fb-sh time{font-variant-numeric:tabular-nums}
.fb-sh b{font-weight:600;color:var(--fg)}
.fb-step.doing .fb-sh b{color:var(--orange-t)}.fb-step.done .fb-sh b{color:var(--green-t)}
@media(prefers-color-scheme:dark){.fb-step.doing .fb-sh b{color:#ffb340}.fb-step.done .fb-sh b{color:#30d158}}
.fb-say{margin-top:4px;padding:9px 12px;border-radius:var(--r-ctl);background:var(--chip);font-size:var(--t-sub);line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
.fb-step.me .fb-say{background:rgba(var(--accent-rgb),.13)}
.fb-re{display:flex;align-items:center;justify-content:center;min-height:var(--h-m);margin-top:12px;padding:0 18px;border-radius:var(--r-full);background:rgba(var(--accent-rgb),.13);color:var(--accent);font-size:var(--t-sub2);font-weight:600}
.fb-wait{margin-top:10px;font-size:var(--t-foot);color:var(--fg2)}
.fs1 .fb-sh{flex-wrap:wrap;gap:0 8px}.fb-sh>*{white-space:nowrap}
.nt-form.fbr>.fb-area{margin-top:0}.nt-form.fbr{padding-top:var(--inset);padding-bottom:var(--inset)}.fbr-why{margin:8px 0 0;padding:0}
.fb-undo{margin-left:auto;display:flex;align-items:center;justify-content:center;font-size:var(--t-foot);padding:2px 10px;border-radius:var(--r-full);background:var(--chip);color:var(--danger,#ff453a)}
/* 頭像放在哪裡都要一樣高：有大頭貼的頭像用自己專屬的 class（hasph），不可以跟別的元件共用名稱——原本叫 ph，撞到貼文照片格的 .ph（上面多 10px 外距），有照片的頭像就比別人低一截。
   另外頭像不靠文字基準線對齊（裡面沒有字時基準線在最下面）：自己貼齊上緣，包著它的按鈕用 flex 置中 */
.av{flex:none;display:inline-flex;align-items:center;justify-content:center;position:relative;width:32px;height:32px;border-radius:50%;color:#fff;font-size:15px;font-weight:700;line-height:1;vertical-align:top}
.po-av,.fd-av,.cmt-av,.ac-av{display:flex;align-items:center;justify-content:center}
.av.hasph{background:var(--chip)!important;font-size:0!important}
.av>img{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover}
.av.emo{font-size:18px;font-weight:400}
/* 會員外框：頭像外面一圈細的金邊（使用者定的，2026-12-31；原本是彩色漸層），畫在框外、不佔位置 */
.av.mb::after{content:"";position:absolute;inset:-3.5px;border-radius:50%;padding:1.8px;background:conic-gradient(from 210deg,#d9a021,#f6d675,#c98a12,#f2c84b,#a8730c,#d9a021);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);pointer-events:none}
.av.big.mb::after{inset:-6px;padding:3px}.pf-top .av.big.mb{width:76px;height:76px;margin:6px}/* 會員的外圈算在 88 裡面：有沒有會員，暱稱都從同一條線開始 */
.tab-av .av.mb{width:21px;height:21px}.tab-av .av.emo.mb{font-size:14px}.tab-av .av.mb::after{inset:-3px;padding:1.6px}.tab.on .tab-av .av.mb{box-shadow:none}
.nt-by.inline .av.emo{font-size:11px}
.pe-top{display:flex;flex-direction:column;align-items:center;gap:10px;margin:4px 0 var(--gap-m)}
.pe-top .av.big{width:96px;height:96px;font-size:44px}
.pe-top .av.big.emo{font-size:52px}
.pe-change{display:flex;align-items:center;justify-content:center;height:var(--h-s);padding:0 14px;border-radius:var(--r-full);background:var(--chip);color:var(--accent-c);font-size:var(--t-sub2);font-weight:600}
.pe-av{max-width:420px;margin:0 auto;padding-top:14px}
@media (max-width:359px){.pe-av .sw{width:25px;height:25px;border-width:2px}}
.pe-ph{display:flex;gap:var(--gap-s);margin-bottom:14px}
.pe-btn{position:relative;flex:1;display:flex;align-items:center;justify-content:center;height:var(--h-l);border-radius:var(--r-ctl);background:var(--accent-bg);color:#fff;font-size:var(--t-sub);font-weight:600;overflow:hidden;cursor:pointer}
.pe-btn.quiet{background:var(--chip);color:var(--fg)}
.pe-hist{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin-bottom:14px}
.ph-h{position:relative;aspect-ratio:1}
.ph-hb{display:flex;align-items:center;justify-content:center;width:100%;height:100%;padding:0;border:0;border-radius:50%;overflow:hidden;background:var(--chip)}
.ph-hb img{width:100%;height:100%;object-fit:cover}
.ph-hb.on{box-shadow:0 0 0 2px var(--card),0 0 0 4px var(--accent)}
.ph-hx{position:absolute;top:-4px;right:-4px;display:flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:50%;background:var(--fg2);color:var(--card)}
.ph-hx svg{width:8px;height:8px;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;fill:none}
.pe-btn input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.pe-row{display:flex;align-items:center;gap:10px;min-height:48px;padding:0 var(--inset)}
.pe-row+.pe-row{border-top:1px solid var(--line)}
.pe-row>span:first-child{flex:none;width:4.5em;font-size:var(--t-sub);color:var(--fg2)}
.pe-row>i{flex:none;margin-left:-2px;font-style:normal;font-size:var(--t-sub);color:var(--fg2)}
.pe-row>.so,.pe-row>svg{flex:none}.pe-row>.so:first-child{justify-content:flex-start}.pe-row>.so svg{width:18px}
.pe-row input{flex:1;min-width:0;height:calc(48px*var(--fb));padding:0;border:0;background:none;color:var(--fg);font-size:var(--t-call);outline:none}
.pe-row.ml{align-items:flex-start}
.pe-row.ml>span:first-child{line-height:calc(48px*var(--fs))}
.pe-row textarea{flex:1;min-width:0;min-height:calc(48px*var(--fb));padding:12px 0;border:0;background:none;color:var(--fg);font:inherit;font-size:var(--t-call);line-height:calc(24px*var(--fs));outline:none;resize:none}
.crp .dlg{max-width:340px}
.crp-body{display:flex;flex-direction:column;align-items:center;gap:var(--gap-note);padding:18px 16px 14px}
.crp-body b{font-size:var(--t-body);font-weight:600}
.crp-body p{margin:0;font-size:var(--t-foot);color:var(--fg2);text-align:center}
.crp-stage{position:relative;width:100%;max-width:280px;aspect-ratio:1;border-radius:var(--r-box);background:#000;overflow:hidden;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.crp-stage img{position:absolute;left:50%;top:50%;max-width:none;opacity:0;transform-origin:center;pointer-events:none;-webkit-user-drag:none}
.crp-stage i{position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 999px rgba(0,0,0,.55);pointer-events:none}
.crp-body input[type=range]{width:100%;max-width:280px;margin:0}
.em-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:var(--gap-s)}
.em-grid .em{width:100%;height:auto;aspect-ratio:1}
.em.add{font-size:22px;color:var(--accent);background:none;box-shadow:0 0 0 1.5px var(--line) inset}
.em-del{display:block;margin-top:10px;padding:0;font-size:var(--t-foot);color:var(--fg2);text-decoration:underline}
.sw-row{display:flex;justify-content:space-between;align-items:center;gap:var(--gap-xs);margin-top:18px}
.sw.pick{position:relative;flex:none;overflow:hidden;background:conic-gradient(#ff3b30,#ff9500,#ffcc00,#34c759,#00c7be,#007aff,#af52de,#ff2d55,#ff3b30)}
.sw.pick input{position:absolute;inset:-6px;width:200%;height:200%;opacity:0;padding:0;border:0}
.sw-note{margin-top:8px;font-size:var(--t-foot);color:var(--fg2);text-align:right}
.em{display:inline-flex;align-items:center;justify-content:center;padding:0;width:40px;height:40px;border-radius:var(--r-ctl);background:var(--chip);font-size:var(--t-h3);line-height:1;color:var(--fg2)}
.em.on{box-shadow:0 0 0 2px var(--accent) inset}
.sw-custom{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:var(--t-sub2);color:var(--fg2)}
.sw-custom.on{color:var(--fg);font-weight:600}
.sw-custom input{width:44px;height:34px;padding:0;border:0;border-radius:var(--r-md);background:none}
.pf-sec{margin-top:var(--gap-m)}.pf-sec .pf-btns{padding:0}.pf-sec .pf-blk{padding:0}/* 個人頁最上面這一段直接放在頁面上，不裝在卡片裡（照 Instagram，使用者定的，2026-12-31） */
.pf{padding:0 0 16px}
.pf-top{display:flex;align-items:center;gap:20px}
.av.big{width:88px;height:88px;font-size:40px}
.av.big.emo{font-size:48px}
.pf-body{min-width:0;flex:1}
.pf-name{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;font-size:var(--t-h3);font-weight:700;line-height:1.25;overflow-wrap:anywhere}
.pf-nums{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);margin-top:12px}.pf-nums .pf-stat{gap:2px;padding:8px 0}/* 上下各多 8：一格五十幾點高才好按 */
.pf-stat{min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;padding:0;text-align:center;color:var(--fg)}
.pf-stat b{max-width:100%;font-size:var(--t-body);font-weight:700;font-variant-numeric:tabular-nums;line-height:1.15;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pf-stat span{font-size:var(--t-foot);color:var(--fg2);white-space:nowrap}
.pf-bio{margin-top:8px;font-size:var(--t-sub);line-height:1.45;overflow-wrap:anywhere;white-space:pre-line}
.pf-note{margin-top:8px;font-size:var(--t-cap);color:var(--fg2);overflow-wrap:anywhere}
.pf-mutual{display:flex;align-items:center;gap:9px;width:100%;margin-top:12px;padding:0;text-align:left;font-size:var(--t-foot);color:var(--fg2);line-height:1.35}
.pf-mutual>span:last-child{min-width:0;text-wrap:balance}/* 換行時兩行差不多長，不要只掉一個字 */
.pf-faces{flex:none;display:inline-flex}
.pf-faces .av{width:26px;height:26px;font-size:13px;margin-left:-8px;box-shadow:0 0 0 2px var(--card)}
.pf-faces .av:first-child{margin-left:0}
.pf-faces .av.emo{font-size:15px}
.pf-btns{display:flex;gap:var(--gap-s);padding:0 var(--inset) 16px}
/* 邀請朋友：放映廳（一張固定的圖，頭像照座位疊上去，大小跟著圖寬走）。銀幕是亮的，深淺色模式都用深色字 */
.hall{position:relative;width:100%;max-width:480px;margin:var(--gap-s) auto 0;border-radius:var(--r-hero);overflow:hidden;background:#12070a;container-type:inline-size}
.hall>img{display:block;width:100%;height:auto}
/* 疊在圖片上的字一律用思源黑體（跟分享圖卡同一套，各種手機看到的一樣）；字型用到才下載（main.tsx 的 imgFont） */
.hall,.mb-card,.mb-full{font-family:"Noto Sans TC",var(--font)}
.hall-scr{position:absolute;left:19%;right:19%;top:6%;height:34%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.3cqw;text-align:center;color:#2b1030}
.hall-scr b{font-size:10.4cqw;font-weight:900;line-height:1.1;letter-spacing:.06em;margin-right:-.06em}
.hall-scr span:not(.av){font-size:3.5cqw;font-weight:600;line-height:1.4;letter-spacing:.04em;color:#43203f;overflow-wrap:anywhere}
.hall-scr strong{font-size:4.7cqw;font-weight:700;line-height:1.35;letter-spacing:.03em;overflow-wrap:anywhere}
.hall-scr .av{width:12cqw;height:12cqw;font-size:6.4cqw;margin-bottom:1cqw;box-shadow:0 0 0 2px rgba(255,255,255,.75)}
.hall-s{position:absolute;display:flex;transform:translate(-50%,-50%)}
.hall-s .av{width:8.8cqw;height:8.8cqw;font-size:4.6cqw;box-shadow:0 0 0 1.5px rgba(255,255,255,.55),0 1.6cqw 3.6cqw rgba(0,0,0,.55)}
.hall-s.far .av{width:7cqw;height:7cqw;font-size:3.7cqw}
.hall-s .av.anon{background:rgba(255,226,206,.32);color:#fff1e6}
.hall-s .av.anon svg{width:62%;height:62%}
.iv-btns{margin-top:var(--gap-m)}.iv-btns>.btn{margin-top:0}
.iv-link{display:flex;align-items:center;justify-content:center;max-width:100%;min-height:var(--h-tap);margin:0 auto var(--gap-note);padding:0 16px;border-radius:var(--r-full);background:var(--card);color:var(--fg);font-size:var(--t-sub)}
.iv-link span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.iv-link .ic-em{margin-right:8px}.iv-link:active{opacity:.6}
@media(max-width:360px){.iv-link{padding:0 12px;font-size:var(--t-sub2)}}
.iv-2{display:flex;gap:var(--gap-s);margin-top:var(--gap-s)}
.iv-2 .pf-btn{height:calc(50px*var(--fb));border-radius:var(--r-card);background:var(--card);display:flex;align-items:center;justify-content:center}
.iv-code{position:relative;display:inline;padding:0;border:0;background:none;color:var(--accent);font:inherit;font-weight:600;letter-spacing:.5px;white-space:nowrap;cursor:pointer}
.iv-code .ic-em{margin-left:5px}.iv-code:active{opacity:.55}
.iv-code::after{content:"";position:absolute;inset:-12px -14px}
.iv-h{margin:var(--gap-m) var(--inset) 0;font-size:var(--t-h1);font-weight:700;line-height:1.3;overflow-wrap:anywhere}
.item.iv-row{display:flex;align-items:center;gap:var(--gap-note);width:100%;text-align:left}
.iv-row .av{width:36px;height:36px;font-size:18px}
.iv-n{flex:1;min-width:0;font-size:var(--t-call);overflow-wrap:anywhere}
.iv-d{flex:none;font-size:var(--t-foot);color:var(--fg2)}
.iv-no{flex:none;display:flex;align-items:center;height:var(--h-m);padding:0 4px 0 12px;font-size:var(--t-sub);color:var(--accent)}
.iv-from{margin-bottom:var(--gap-m)}
.iv-more{display:flex;align-items:center;justify-content:center;width:100%;height:calc(46px*var(--fb));border-top:1px solid var(--line);font-size:var(--t-sub);color:var(--accent)}
/* 個人頁上的入口 */
.me-inv{display:flex;align-items:center;gap:var(--inset);width:100%;margin-top:var(--gap-m);padding:var(--gap-note) var(--inset);border-radius:var(--r-card);background:var(--card);color:var(--fg);text-align:left}
.me-inv img{flex:none;display:block;width:64px;height:64px;border-radius:var(--r-ctl)}
.me-inv .mi-b{flex:1;min-width:0;display:flex;flex-direction:column}
.me-inv b{font-size:var(--t-call);font-weight:600}
.me-inv .mi-b>span{font-size:var(--t-foot);color:var(--fg2)}
.me-inv .mi-bar{display:block;height:6px;margin-top:8px;border-radius:3px;background:var(--chip);overflow:hidden}
.me-inv .mi-bar i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#6d7cff,#d94fa0,#ff7a59,#ffc45c)}
.me-qs{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);padding:var(--inset) 4px}
.me-q{display:flex;flex-direction:column;align-items:center;color:var(--fg)}
.me-q .mq-i{display:flex;align-items:center;justify-content:center;width:44px;height:32px;margin-bottom:6px;color:var(--accent)}
.me-q b{font-size:var(--t-foot);font-weight:600}
.me-q .mq-s{font-size:var(--t-cap);color:var(--fg2)}
.ac-mark.invite{background:#c2410c}
/* 「我」頁的捷徑：一排三格（待看、特典、年度回顧），跟卡片同寬、同圓角 */
.pf-btn{text-align:center;flex:1 1 0;min-width:0;height:var(--h-m);padding:0 10px;border-radius:var(--r-ctl);background:var(--chip);color:var(--fg);font-size:var(--t-sub);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* 窄螢幕（320）：數字和按鈕字縮一點才放得下 */
@media (max-width:359px){.pf-top{gap:10px}.pf-top .av.big{width:64px;height:64px;font-size:30px}.pf-top .av.big.emo{font-size:36px}.pf-top .av.big.mb{width:56px;height:56px;margin:4px}.pf-top .av.big.mb::after{inset:-4px;padding:2.5px}.pf-stat b{font-size:var(--t-call)}.pf-btn{font-size:var(--t-sub2);padding-left:6px;padding-right:6px}}
.pf-btn.go{background:var(--accent-bg);color:#fff}
.pf-btn .sm{display:none}@media (max-width:359px){.pf-btns .pf-btn .lg{display:none}.pf-btns .pf-btn .sm{display:inline}}
.pf-btn.icon{flex:none;width:40px;font-size:var(--t-call);font-weight:400;padding:0;display:inline-flex;align-items:center;justify-content:center}.pf-btn.icon svg{display:block}
.pf-btn.so-btn{flex:none;width:40px;padding:0;display:inline-flex;align-items:center;justify-content:center}
.pf-btn.so-btn .so{width:21px;height:21px}
.so{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;vertical-align:middle;color:var(--fg)}
.so svg{width:100%;height:100%;fill:currentColor}
.pf-handle{display:flex;align-items:center;gap:var(--gap-s);margin-top:8px;padding:0 12px;height:44px;border-radius:var(--r-ctl);background:var(--chip)}
.pf-handle>span:not(.so){flex:none;font-size:var(--t-sub2);color:var(--fg2);white-space:nowrap}
.pf-handle input{flex:1;min-width:0;height:100%;border:0;background:none;color:var(--fg);font-size:var(--t-call);outline:none}
.at{display:inline;padding:0;font:inherit;color:var(--accent);font-weight:600}
.ac-mark.mention{background:#8e5cf7}
.ac-mark.request{background:#ff9f0a}
.ac-mark.accepted{background:#30b158}
.ac-nb{white-space:nowrap}
.ac.req{flex-wrap:wrap;row-gap:10px}
.ac-acts{flex:0 0 100%;display:flex;gap:var(--gap-s);box-sizing:border-box;padding-left:56px}
.ac-acts .ac-btn{flex:1 1 0;max-width:150px;text-align:center}
.us-lock{margin-left:5px;font-style:normal;font-size:var(--t-cap2)}
/* 粉絲、追蹤中：暱稱下面一行小字；點擊範圍 44px 高，排版上不多佔高度 */
.pf-fol{display:flex;flex-wrap:wrap;gap:24px 16px;margin-top:10px}
.pf-fol>*{display:flex;align-items:baseline;gap:var(--gap-xs);padding:12px 8px;margin:-12px -8px;font-size:var(--t-sub);line-height:calc(20px*var(--fs));color:var(--fg)}/* 一行小字，上下各多 12：點擊範圍 44 */
.pf-fol b{font-weight:700;font-variant-numeric:tabular-nums}.pf-fol>*>span{color:var(--fg2);white-space:nowrap}
/* 片單：清單上的一份（海報疊著、名稱、幾部・幾人喜歡、介紹兩行） */
.ls-fan{display:flex;isolation:isolate}
.ls-fan>i{position:relative;flex:none;width:26%;aspect-ratio:2/3;border-radius:var(--r-sm);overflow:hidden;background:var(--chip);box-shadow:0 0 0 2px var(--card)}
.ls-fan>i+i{margin-left:-7.5%}
.ls-fan>i:nth-child(1){z-index:5}.ls-fan>i:nth-child(2){z-index:4}.ls-fan>i:nth-child(3){z-index:3}.ls-fan>i:nth-child(4){z-index:2}
.ls-fan .thumb{display:block;width:100%;height:100%;object-fit:cover}.ls-fan .thumb.none{background:var(--chip)}
.ls-row{display:block;width:100%;padding:var(--inset);text-align:left;color:var(--fg)}
.ls-row+.ls-row{border-top:1px solid var(--line)}.ls-row:active{background:var(--line)}
.ls-b{display:block;min-width:0;margin-top:var(--gap-note)}
.ls-t{display:block;font-size:var(--t-body);font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.ls-m{display:flex;flex-wrap:wrap;align-items:center;margin-top:2px;font-size:var(--t-foot);line-height:1.5;color:var(--fg2)}
.ls-m .av{width:20px;height:20px;margin-right:5px;font-size:var(--t-mini)}
.ls-by{min-width:0;overflow-wrap:anywhere}
.ls-lk{display:inline-flex;margin-left:5px;vertical-align:-2px}.ls-hd small .ls-lk{margin:0 4px 0 0}
.ls-bad{display:block;font-size:var(--t-foot);color:var(--red-t)}
.ls-x{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin-top:6px;font-size:var(--t-sub2);line-height:1.5;overflow-wrap:anywhere}
@media(min-width:760px){.ls-row{display:flex;align-items:center;gap:24px}.ls-row .ls-fan{flex:none;width:300px}.ls-b{flex:1;margin-top:0}}
/* 別人個人頁上的一排片單 */
.ls-strip{display:flex;gap:var(--gap-m);padding:12px var(--inset) 14px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.ls-strip::-webkit-scrollbar{display:none}
.ls-sl{flex:none;width:176px;padding:0;text-align:left;color:var(--fg)}
.ls-sl .ls-fan>i{width:41.4%}.ls-sl .ls-fan>i+i{margin-left:-12.1%}
.ls-sl b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin-top:8px;font-size:var(--t-sub);font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.ls-sl small{display:block;margin-top:2px;font-size:var(--t-foot);color:var(--fg2)}
/* 一份片單 */
.ls-hd{padding:16px var(--inset) 14px}
.ls-hd h1{margin:0;font-size:var(--t-h3);font-weight:700;line-height:1.3;overflow-wrap:anywhere}
.ls-who{display:flex;align-items:center;gap:var(--gap-s);max-width:100%;min-height:44px;margin:0 0 -4px;padding:0;font-size:var(--t-sub);text-align:left;color:var(--fg)}
.ls-who .av{width:26px;height:26px;font-size:var(--t-foot)}
.ls-hd p{margin:6px 0 0;font-size:var(--t-sub);line-height:1.55;white-space:pre-line;overflow-wrap:anywhere}
.ls-hd small{display:block;margin-top:8px;font-size:var(--t-foot);line-height:1.5;color:var(--fg2)}
.ls-like{display:flex;align-items:center;justify-content:center;gap:6px}.ls-like .ic-em{display:flex}.ls-like.on .lu{color:#ff2d55}
.ls-f{display:flex;align-items:center;padding-right:4px}.ls-f+.ls-f{border-top:1px solid var(--line)}
.ls-fm{flex:1;min-width:0;display:flex;align-items:center;gap:var(--gap-note);padding:11px 0 11px var(--inset);text-align:left;color:var(--fg)}
.ls-ft{min-width:0}.ls-ft b{display:block;font-size:var(--t-call);font-weight:600;line-height:1.35;overflow-wrap:anywhere}
.ls-ft small{display:block;margin-top:3px;font-size:var(--t-foot);color:var(--fg2)}
.ls-w{flex:none;display:flex;align-items:center;justify-content:center;width:48px;height:48px;padding:0;color:var(--fg2)}.ls-w.on{color:var(--accent)}
.ls-none{padding:var(--inset)}.ls-none .ls-fan{margin-bottom:var(--gap-m)}
.ls-none b{display:block;font-size:var(--t-h3);font-weight:700;line-height:1.3}.ls-none p{margin:var(--gap-xs) 0 0;font-size:var(--t-sub);line-height:1.5;color:var(--fg2)}
.ls-none .btn{display:flex;align-items:center;justify-content:center}
@media(min-width:760px){.ls-none{display:flex;align-items:center;gap:24px}.ls-none .ls-fan{flex:none;width:340px;margin-bottom:0}.ls-none div{flex:1}.ls-none>div:only-child .btn{width:340px}}
.ls-gone{padding:22px var(--inset)}.ls-gone b{display:block;font-size:var(--t-body);font-weight:600}.ls-gone p{margin:8px 0 0;font-size:var(--t-sub2);line-height:1.5;color:var(--fg2)}
/* 編輯片單：紅色減號（移除）、海報、片名、「⋯」、三條線；左滑露出紅底的「移除」（--x 是往左滑了幾點） */
.pe-row textarea.fb-area{margin:0;border-radius:0}
.pe-row.n2>span:first-child{width:3em}
.le-add{padding:12px var(--inset)}.le-add .btn{min-height:var(--h-tap);margin:0;padding:8px 14px;border-radius:var(--r-ctl);background:var(--chip);color:var(--accent-c);font-size:var(--t-call)}
.le-list{border-top:1px solid var(--line)}.le-list:empty{display:none}
.le-r{--x:0px;position:relative;display:flex;align-items:center;padding:10px 0;overflow:hidden;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.le-r+.le-r{border-top:1px solid var(--line)}
.le-r>*{transform:translateX(var(--x));transition:transform .2s}
.le-r img{-webkit-user-drag:none;pointer-events:none}
.le-b{flex:1;min-width:0;padding:0 4px 0 var(--gap-note)}
.le-b b{display:block;font-size:var(--t-sub);font-weight:600;line-height:1.35;overflow-wrap:anywhere}
.le-b small{display:block;text-wrap:balance;margin-top:2px;font-size:var(--t-foot);line-height:1.4;color:var(--fg2)}
.le-m,.le-g{flex:none;align-self:stretch;display:flex;align-items:center;justify-content:center;width:44px;min-height:44px;margin:-10px 0;padding:0;color:var(--fg2)}
.le-d{flex:none;align-self:stretch;display:flex;align-items:center;justify-content:flex-start;width:48px;min-height:44px;margin:-10px 0;padding:0 0 0 var(--inset)}
.le-d i{position:relative;width:22px;height:22px;border-radius:50%;background:#d70015}.le-d i::after{content:"";position:absolute;left:6px;top:10px;width:10px;height:2px;border-radius:1px;background:#fff}
.le-g{flex-direction:column;gap:var(--gap-xs);width:48px;touch-action:none;cursor:grab}
.le-g i{width:18px;height:2px;border-radius:1px;background:var(--fg2)}
.le-x{position:absolute;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;width:calc(0px - var(--x));padding:0;overflow:hidden;white-space:nowrap;background:#d70015;color:#fff;font-size:var(--t-sub);font-weight:600;visibility:hidden}
.le-r>.le-x{transform:none;transition:width .2s}
.le-r.sw-o>.le-x{visibility:visible}.le-r.sw-m>*,.le-r.sw-m>.le-x{transition:none}
.sorting,.sorting *{cursor:grabbing!important;-webkit-user-select:none;user-select:none}
.sorting .le-r{transition:transform .16s}
.sorting .le-r.up{z-index:2;transition:none;background:var(--card);box-shadow:var(--sh-menu);border-top-color:transparent}
.le-mb{position:fixed;inset:0;z-index:20;touch-action:none}
.le-menu{position:fixed;z-index:21;min-width:180px;margin:0;visibility:hidden;box-shadow:var(--sh-menu)}
@media(prefers-reduced-motion:reduce){.le-r>*,.le-r>.le-x,.sorting .le-r{transition:none}}
/* 今年看過的片 */
.ly-sum{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px;margin:var(--gap-m) var(--inset) 0;font-size:var(--t-sub)}
.ly-sum b{font-size:var(--t-h2);font-weight:700;line-height:1.25;font-variant-numeric:tabular-nums}.ly-sum span{color:var(--fg2)}
.ly-un{margin-top:var(--gap-m)}
.pf-lock{padding:18px var(--inset)}
.pf-lock b{display:block;font-size:var(--t-body);font-weight:600}
.pf-lock b i{margin-right:6px}
.pf-lock p{margin:8px 0 0;font-size:var(--t-sub2);line-height:1.5;color:var(--fg2)}
.pf-btn:active{opacity:.7}
.us-main{display:flex;align-items:center;gap:10px;flex:1;min-width:0;text-align:left;color:var(--fg);padding:4px 0}
.us-name{font-size:var(--t-call);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.us-sub{flex:none;font-size:var(--t-foot);color:var(--fg2)}
.us-follow{flex:none;margin-left:10px;padding:6px 14px;border-radius:var(--r-full);background:var(--accent-bg);color:#fff;font-size:var(--t-sub2);font-weight:600}
.us-follow.on{background:var(--chip);color:var(--fg2)}
.us-two{display:flex;flex-direction:column;min-width:0}
.tmdb-cr{display:flex;flex-direction:column;gap:6px;margin-top:var(--gap-m);padding:0 var(--inset);font-size:var(--t-foot);line-height:1.45;color:var(--fg2)}
.tmdb-cr a{display:inline-flex;align-self:flex-start;padding:8px 0;margin:-8px 0}
.tmdb-cr img{display:block;height:13px;width:auto}
.tmdb-cr p{margin:0}
.pf-head{position:relative}
.pf-head .bell.on{background:var(--chip)}
.pf-menu-bg{position:fixed;inset:0;z-index:1}
.pf-menu{position:absolute;top:calc(100% + 8px);right:0;z-index:2;min-width:200px;margin-top:0;white-space:nowrap;box-shadow:var(--sh-menu);transform-origin:90% 0;animation:menu-in var(--d-pop) var(--ease)}
.pf-blk{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-s);padding:0 var(--inset) 16px;font-size:var(--t-sub);color:var(--fg2)}
.pf-blk .us-follow{margin-left:0}
.cb-bar{position:relative;height:4px;margin-top:14px;border-radius:2px;background:var(--chip);overflow:hidden}
.cb-bar i{position:absolute;top:0;bottom:0;left:-40%;width:40%;border-radius:2px;background:var(--accent);animation:cb-run 1.1s ease-in-out infinite}
@keyframes cb-run{to{left:100%}}
@media (prefers-reduced-motion:reduce){.cb-bar i{animation-duration:2.4s}}
/* 產圖的進度視窗（web/shim.ts 的 prog）：有確定進度的橫條，不是來回跑的那種 */
.pg-bar{height:6px;margin-top:14px;border-radius:3px;background:var(--chip);overflow:hidden}
.pg-bar i{display:block;height:100%;width:0;border-radius:3px;background:var(--accent);transition:width .25s ease-out}
.pg-dlg .dlg-tx{padding-bottom:20px}.pg-dlg .dlg-tx p{text-align:center;min-height:1.5em}
.sw{flex:none;width:32px;height:32px;padding:0;border-radius:50%;border:3px solid transparent}
.sw.on{border-color:var(--fg);box-shadow:0 0 0 2px var(--card) inset}
.nt-by{display:flex;align-items:center;gap:7px;margin-bottom:6px;font-size:var(--t-sub2);font-weight:600;color:var(--fg)}
.nt-by.inline{display:inline-flex;margin:0;font-size:var(--t-cap);gap:5px;min-width:0}
.nt-by.inline .av{width:18px;height:18px;font-size:10px}
.nt-by.inline span:not(.av){overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:9em}
.nt-by em{font-style:normal;font-weight:400;color:var(--accent)}
.en-title{flex:1;min-width:0;font-size:var(--t-call);font-weight:600;line-height:1.35;color:var(--fg);overflow-wrap:anywhere}
.en-list{padding:0}
.en{display:flex;align-items:flex-start;gap:13px;padding:13px 0}
.en+.en{border-top:1px solid var(--line)}
.en-poster{flex:none;padding:0;width:52px;height:78px;border-radius:var(--r-sm);overflow:hidden;background:var(--chip)}
.en-poster .thumb{display:block;width:52px;height:78px;border-radius:var(--r-sm);object-fit:cover}
.en-poster .thumb.none{background:var(--chip)}
.en-body{flex:1;min-width:0}
.en-top{display:flex;align-items:flex-start;gap:var(--gap-s);min-height:26px}
.en-top .en-title{padding-top:2px}
.en-top .nt-score{flex:none}
.en-top .nt-rep{flex:none}
.en-meta{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-top:3px;font-size:var(--t-foot);color:var(--fg2)}
/* 這一筆的分享（紙飛機）：靠右，放在日期那一行；用負的外距讓點擊範圍大、又不把那一行撐高 */
.en-share{flex:none;display:flex;align-items:center;justify-content:center;width:32px;height:32px;margin:-8px -7px -8px auto;border-radius:50%;color:var(--fg2)}
.en-share svg{width:16px;height:16px}
.en-share:active{background:var(--chip)}
.sec-act.pri{color:var(--accent-c)}
.md-i{font-style:italic}
.md-sp{border-radius:var(--r-xs);background:var(--fg2);color:transparent;cursor:pointer;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.md-sp *{color:transparent!important;text-decoration-color:transparent}
.md-sp.on{background:rgba(127,127,127,.18);color:inherit;cursor:auto}
.md-sp.on *{color:inherit!important;text-decoration-color:currentColor}
.md-sp.on .at{color:var(--accent)!important}
.md-q{display:block;margin:4px 0;padding:1px 0 1px 10px;border-left:3px solid var(--line);color:var(--fg2)}
.md-ul{margin:4px 0;padding-left:20px}
.md-ul li{margin:1px 0}
.po-tx .md-q,.po-tx .md-ul{white-space:normal}
.cmp{margin-top:8px;border-radius:var(--r-card);background:var(--chip)}
.cmp .cmp-ta{display:block;min-height:96px;margin-top:0;padding:12px 14px 4px;background:none;border-radius:var(--r-card) var(--r-card) 0 0}
.cmp-ph{display:flex;flex-wrap:wrap;gap:var(--gap-s);padding:8px 12px 0}
.cmp-at{margin:4px 6px 0;max-height:176px;overflow-y:auto;border-radius:var(--r-box);background:var(--chip)}
.cmp-at[hidden]{display:none}
.cmp-at-i{display:flex;align-items:center;gap:10px;width:100%;min-height:var(--h-tap);padding:0 10px;color:var(--fg);font-size:var(--t-sub);text-align:left}
.cmp-at-i+.cmp-at-i{border-top:1px solid var(--line)}
.cmp-at-i:active{background:rgba(127,127,127,.2)}
.cmp-at-n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.cmp-at-s{flex:none;color:var(--fg2);font-size:var(--t-cap)}
.cmp-bar{display:flex;align-items:center;gap:6px;min-height:44px;padding:0 6px}
.cmp-main,.cmp-fmt{flex:1;min-width:0;align-items:center;gap:2px}
.cmp-main{display:flex}
.cmp-fmt{display:none;overflow-x:auto;scrollbar-width:none}
.cmp-fmt::-webkit-scrollbar{display:none}
.cmp.fmt .cmp-main{display:none}
.cmp.fmt .cmp-fmt{display:flex}
.cmp-k{position:relative;flex:none;display:flex;align-items:center;justify-content:center;min-width:38px;height:calc(38px*var(--fb));padding:0 4px;border-radius:var(--r-ctl);color:var(--fg2);font-size:var(--t-call);cursor:pointer;overflow:hidden}
.cmp-k svg{width:22px;height:22px}
.cmp-k:active{background:rgba(127,127,127,.2)}
.cmp-k b,.cmp-k s,.cmp-k .md-i{font-size:var(--t-body);color:var(--fg)}
.cmp-k .md-i{font-family:Georgia,"Times New Roman",serif}
.cmp-k.cmp-aa{font-size:var(--t-body);font-weight:600;color:var(--fg)}
.cmp-k.cmp-w{padding:0 8px;font-size:var(--t-sub2);font-weight:600;color:var(--fg)}
.cmp-k input[type=file]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.cmp-sep{flex:none;width:1px;height:20px;margin:0 2px;background:var(--line)}
.fc-cmp{margin-top:0;border-radius:var(--r-hero)}
.fc-cmp .fc-ta{display:flex}
.fc-cmp textarea{flex:1;min-width:0;box-sizing:border-box;min-height:var(--h-l);max-height:120px;padding:10px 14px 2px;border:0;background:none;color:var(--fg);font:inherit;font-size:var(--t-call);line-height:1.4;outline:none;resize:none;-webkit-appearance:none;appearance:none}
.fc-cmp .cmp-bar{min-height:42px}
.fc-cmp .fc-send{flex:none;display:flex;align-items:center;justify-content:center;height:calc(34px*var(--fb));padding:0 14px;border-radius:var(--r-full);background:var(--accent-bg);color:#fff;font-size:var(--t-sub2);font-weight:600;white-space:nowrap}
.fc-cmp .fc-send svg{width:17px;height:17px;transform:translateX(-1px)}
.fc .ph{margin-top:6px;max-width:160px}
/* App 版的登入頁：Apple、Google 兩顆一樣大（Apple 的規定） */
.si{display:flex;flex-direction:column;gap:var(--gap-s);padding:var(--inset)}
.si p{margin:0 0 4px;font-size:var(--t-sub);color:var(--fg2);line-height:1.5}
.si .si-e{margin:4px 0 0;color:var(--red-t)}
.si-b{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin:0;padding:0 16px;border:0;border-radius:var(--r-card);font:600 var(--t-body)/1.3 var(--font);background:#fff;color:#1f1f1f;box-shadow:inset 0 0 0 1px #747775}
.si-b.ap{background:#000;color:#fff;box-shadow:inset 0 0 0 1px #747775}
.si-b>span{display:block}.si-b .ic-em{--s:1.1;margin-right:8px}
.lq{display:flex;align-items:center;gap:var(--gap-m);padding:var(--inset)}
.lq-q{flex:none;display:flex;align-items:center;justify-content:center;width:148px;height:148px;border-radius:var(--r-box);background:var(--chip);color:var(--fg2);font-size:var(--t-foot);overflow:hidden}
.lq-q.on{background:#fff;outline:1px solid var(--line);outline-offset:-1px}.lq-q svg{display:block}.lq-q.on svg{width:100%;height:100%}
.lq-q b{font-size:calc(var(--t-big)*1.6);font-weight:700;line-height:1;color:var(--fg);font-variant-numeric:tabular-nums}
.lq-b{flex:1;min-width:0}.lq-b p{margin:0;font-size:var(--t-call);line-height:1.5}
.lq-b .lq-s{margin-top:var(--gap-s);font-size:var(--t-foot);color:var(--fg2)}.lq-s b,.qk p b{color:var(--fg);font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}
.lq-b .pf-btn{display:flex;align-items:center;justify-content:center;height:var(--h-tap);margin-top:var(--gap-note);padding:0 16px}
@media(max-width:359px){.lq{flex-wrap:wrap}.lq-b{flex-basis:100%}}
.group .qr-pc .item{border-bottom:1px solid var(--line)}
.qk{padding:var(--inset)}.qk>b{display:block;font-size:var(--t-body);font-weight:600;line-height:1.4}
.qk p{margin:var(--gap-xs) 0 0;font-size:var(--t-sub);line-height:1.5;color:var(--fg2)}
.qk p+p{margin-top:var(--gap-s)}
.qk-n{display:flex;gap:var(--gap-s);padding:var(--inset)}
.qk-n button{flex:1;display:flex;align-items:center;justify-content:center;min-height:calc(64px*var(--fb));border-radius:var(--r-box);background:var(--chip);color:var(--fg);font-size:var(--t-h1);font-weight:600;font-variant-numeric:tabular-nums}
.qk-n button.on{background:var(--accent-bg);color:#fff}
.qk-2{display:flex;gap:var(--gap-s);margin-top:var(--gap-m)}
.qk-2 .btn{flex:1;margin:0;display:flex;align-items:center;justify-content:center}
.sy-top{display:flex;align-items:center;gap:var(--gap-note);padding:16px var(--inset) 14px}
.sy-ok{flex:none;display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:rgba(48,209,88,.16);color:var(--green-t)}
.sy-ok svg{width:22px;height:22px}
.sy-b{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.sy-b b{font-size:var(--t-body);font-weight:600;line-height:1.3}
.sy-b span{font-size:var(--t-foot);color:var(--fg2);overflow-wrap:anywhere}
.sy-acts{display:flex;gap:var(--gap-s);padding:0 var(--inset) 14px}
.sy-acts .pf-btn{flex:1}
.sy-del{align-items:flex-start}
.sy-ic{flex:none;display:flex;align-items:center;justify-content:center;width:32px;height:32px;margin-top:1px;border-radius:var(--r-md);background:rgba(255,69,58,.14);color:var(--red-t)}
.sy-ic svg{width:18px;height:18px}
.sy-del .title{color:var(--red-t)}
.sy-sub{margin-top:3px;font-size:var(--t-foot);line-height:1.45;color:var(--fg2)}
.en-poster.p44,.en-poster.p44 .thumb{width:44px;height:66px;border-radius:var(--r-sm)}
.en-poster.p32,.en-poster.p32 .thumb{width:32px;height:48px;border-radius:var(--r-sm)}
.rc-film{display:flex;align-items:center;gap:var(--gap-note);padding:12px var(--inset)}
.rc-pick{padding:0 var(--inset) 12px;border-top:1px solid var(--line)}
.rc-post{padding:12px var(--inset)}
.rc-post+.rc-post{border-top:1px solid var(--line)}
.rc-post-x{font-size:var(--t-sub);line-height:1.45;overflow-wrap:anywhere}
.rc-post-x .nt-sp{margin-right:6px;font-size:var(--t-cap2)}
.rc-post-m{display:flex;align-items:center;gap:var(--gap-note);min-height:calc(24px*var(--fb));margin-top:8px;font-size:var(--t-foot);color:var(--fg2)}
.rc-post-m>span,.rc-post-m>button{display:flex;align-items:center;gap:var(--gap-xs)}
.rc-post-m svg{width:14px;height:14px}
.rc-post-m .sp{flex:1}
.rc-post-m .ed{height:calc(24px*var(--fb));padding:0 9px;margin-right:-9px;color:var(--accent);font-weight:600}
.rc-empty{padding:12px var(--inset);font-size:var(--t-sub2);color:var(--fg2)}
.rc-del{display:flex;align-items:center;justify-content:center;width:100%;min-height:calc(46px*var(--fb));padding:0 var(--inset);color:var(--red-t);font-size:var(--t-call);font-weight:600}
.rc-which{display:flex;flex-wrap:wrap;gap:var(--gap-s);padding:12px var(--inset);border-bottom:1px solid var(--line)}
.en-list+.item{border-top:1px solid var(--line)}
.dy{display:flex;gap:var(--gap-note);padding:11px var(--inset)}
.dy+.dy{border-top:1px solid var(--line)}
.dy-b{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:5px}
.dy-main{display:flex;flex-direction:column;gap:5px}
.dy-top{display:flex;align-items:flex-start;gap:var(--gap-s)}
.dy-top .en-title{line-height:1.3}
.dy-top .nt-score{flex:none}
.dy-segs{overflow:hidden;font-size:var(--t-foot);color:var(--fg2)}
.dy-segs>div{display:flex;flex-wrap:wrap;gap:2px 0;margin-left:-13px}
.dy-segs span{position:relative;padding-left:13px;max-width:100%;overflow-wrap:anywhere}
.dy-segs span::before{content:"";position:absolute;left:5px;top:50%;width:3px;height:3px;margin-top:-1.5px;border-radius:50%;background:currentColor;opacity:.6}
.dy-marks{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-height:calc(20px*var(--fb));font-size:var(--t-cap);color:var(--fg2)}
.dy-marks i{font-style:normal;display:flex;align-items:center;gap:3px;height:20px;padding:0 7px;border-radius:var(--r-sm);background:var(--chip);white-space:nowrap}
.dy-marks i svg{width:12px;height:12px}
.dy-marks .en-share{margin:-6px -7px -6px auto}
.pc{padding:12px var(--inset)}
.pc+.pc{border-top:1px solid var(--line)}
.pc-hd{display:flex;align-items:center;gap:10px}
.pc-b{flex:1;min-width:0}
.pc-t{font-size:var(--t-sub);font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.pc-s{display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;margin-top:1px;font-size:var(--t-foot);color:var(--fg2)}
.pc-hd .nt-score{flex:none}
.pc-x{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden;width:100%;margin-top:9px;padding:0;text-align:left;font-size:var(--t-sub);line-height:1.5;color:var(--fg);overflow-wrap:anywhere}
.pc-x .nt-sp{margin-right:6px;font-style:normal;font-size:var(--t-cap2)}
.pc-x:active{opacity:.6}
.pc .en-cover{margin-top:9px}
.pc .ph{margin-top:9px}
.pc-ft{display:flex;align-items:center;gap:14px;min-height:calc(24px*var(--fb));margin-top:9px;font-size:var(--t-foot);color:var(--fg2)}
.pc-ft>span,.pc-ft>button{display:flex;align-items:center;gap:var(--gap-xs);color:var(--fg2)}
.pc-ft svg{width:15px;height:15px}
.pc-ft .sp{flex:1}
.pc-ft .en-share{margin:-4px -7px -4px 0}
.pc-ft .en-share svg{width:16px;height:16px}
.pc-more{display:flex;margin-top:var(--gap-s)}
.pc-more .pf-btn{flex:1}
.en-note{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;width:100%;margin-top:7px;padding:0;text-align:left;font-size:var(--t-sub);line-height:1.45;color:var(--fg);overflow-wrap:anywhere}
.en-note .nt-sp{margin-right:6px;font-style:normal;font-size:var(--t-cap2)}
.en-note:active{opacity:.6}
.en-cover{display:inline-block;margin-top:7px;padding:4px 10px;border-radius:var(--r-md);background:var(--chip);color:var(--fg2);font-size:var(--t-foot)}
.cm-hist.wide{width:100%}
.cm-hist.wide .bars{height:56px}
.cmt-new{display:flex;align-items:center;gap:10px;width:100%;padding:12px var(--inset);text-align:left}
.cmt-new i{flex:none;font-style:normal;font-size:var(--t-sub2);font-weight:600;color:var(--accent)}
.hid{display:none}
.cm-nt .cm-pv{display:block;width:100%;margin-top:8px;padding:10px 12px;border-radius:var(--r-box);background:var(--chip);text-align:left;color:var(--fg)}
.cm-pv-h{display:block;font-size:var(--t-cap);color:var(--fg2)}
.cm-pv-x{display:-webkit-box;margin-top:3px;font-size:var(--t-sub2);line-height:1.45;overflow:hidden;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.nt-meta{display:flex;align-items:baseline;gap:10px;margin-top:6px;font-size:var(--t-cap);color:var(--fg2)}
.nt-meta span:first-child{flex:1;min-width:0}
.nt-count{flex:none;font-variant-numeric:tabular-nums}
.nt-count.over{color:var(--red-t);font-weight:600}
.nt-ex{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.nt-ex .cm-tag{font-size:var(--t-foot);padding:5px 11px;color:var(--fg2)}
.nt-form .fb-area.note{min-height:64px;margin-top:8px}
.cmt-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin-top:8px}
.cmt-row .sp{flex:1}
.cmt-row button{padding:7px 0;font-size:var(--t-sub2);color:var(--fg2)}
.cmt-row button.danger{color:var(--red-t)}
.cmt-row button.go{padding:7px 18px;border-radius:var(--r-full);background:var(--accent-bg);color:#fff;font-weight:600}
.cmt-spoil{display:inline-flex;align-items:center;gap:7px}
.cmt-spoil i{font-style:normal}
.cmt-spoil.on{color:var(--fg)}
.cmt-bar{display:flex;align-items:center;gap:var(--gap-s);padding:12px var(--inset) 4px}
.cmt-filters{display:flex;flex-wrap:wrap;gap:6px;flex:1;min-width:0}
.cmt-filters .cm-tag{font-size:var(--t-foot);padding:5px 11px}
.cmt-bar .sel{flex:none;max-width:9.5em;font-size:var(--t-foot)}
.cmt-quiet{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:10px var(--inset) 2px;font-size:var(--t-foot);color:var(--fg2)}
.cmt-quiet button{display:inline-flex;align-items:center;gap:5px;color:var(--fg);font-size:var(--t-foot)}
.cmt-quiet .av{width:18px;height:18px;font-size:10px}
.cmt-quiet b{font-weight:600;color:var(--fg2)}
.cmt-quiet i{font-style:normal;color:var(--fg2)}
.fr-row{display:flex;align-items:center;gap:10px;min-height:34px}
.fr-who{display:inline-flex;align-items:center;gap:7px;min-width:0;max-width:55%;color:var(--fg);font-size:var(--t-sub);font-weight:600}
.fr-who span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fr-who .av{flex:none;width:22px;height:22px;font-size:12px}
.fr-sum{flex:1;min-width:0;font-size:var(--t-sub2);color:var(--fg2)}
.fr-sum button{color:var(--accent);font-size:var(--t-sub2)}
.fr-list{padding:6px var(--inset)}
.fr-list .fr-row{min-height:44px;border-top:1px solid var(--line)}
.fr-list .fr-row:first-child{border-top:0}
.cmt-list{padding:10px var(--inset) 14px}
.cmt{display:flex;align-items:flex-start;gap:9px;margin-top:12px}
.cmt:first-child{margin-top:0}
.cmt-foot{align-items:center}
.cmt-vote{margin-left:auto;display:inline-flex;align-items:center;gap:2px}
.cmt-foot .cmt-vote .vb{width:34px;height:28px;padding:0;font-size:var(--t-sub);line-height:calc(28px*var(--fs));text-align:center;color:var(--fg2);opacity:.75;font-weight:400}
.cmt-foot .cmt-vote .vb.off{opacity:.2}
.cmt-foot .cmt-vote .vb.up{color:var(--up-t);opacity:1}
.cmt-foot .cmt-vote .vb.down{color:var(--down-t);opacity:1}
.cmt-vote b{min-width:1.6em;text-align:center;font-size:var(--t-sub2);font-weight:700;font-variant-numeric:tabular-nums;color:var(--fg2)}
.cmt-vote b.pos{color:var(--up-t)}
.cmt-vote b.neg{color:var(--down-t)}
.cmt-av{flex:none;padding:0;line-height:0}
.cmt-av .av{width:34px;height:34px;font-size:16px}
.cmt-av .av.emo{font-size:20px}
.av.anon{background:var(--chip);color:var(--fg2);font-weight:600}
.cmt-main{flex:1;min-width:0}
.cmt-bub{display:inline-block;max-width:100%;padding:9px 13px;border-radius:var(--r-dlg);background:var(--chip)}
.cmt.mine .cmt-bub{box-shadow:0 0 0 1.5px var(--accent) inset}
.cmt-head{display:flex;flex-wrap:wrap;align-items:center;gap:4px 7px;font-size:var(--t-cap)}
.cmt-name{font-size:var(--t-sub2);font-weight:700;color:var(--fg);padding:0;max-width:11em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmt-name.dim{color:var(--fg2);font-weight:600}
.cmt-text{margin-top:3px;font-size:var(--t-call);line-height:1.45;overflow-wrap:anywhere}
.cmt-bub .nt-cover{background:var(--card);margin-top:5px}
.cmt-foot{display:flex;flex-wrap:wrap;gap:4px 12px;margin:4px 0 0 13px;font-size:var(--t-cap);color:var(--fg2)}
.cmt-foot button{padding:0;font-size:var(--t-cap);font-weight:600;color:var(--fg2)}
.cmt-foot .f{color:var(--accent)}
.cmt-foot .warn{color:var(--orange-t)}
/* 跟文字排在同一行的圖示：照「字的方框」對齊，不照行高置中（各家字型的行高上下留白不一樣，照行高置中圖示會偏下）。
   中文字的筆畫在字框正中間，筆畫的中心量出來在基線上方約 0.35em；所以 --s 倍字高的圖示，底邊放在基線上方 (0.35 − s/2)em，圖示中心就對到字的中心 */
.ic-em{--s:1;display:inline-block;width:calc(var(--s)*1em);height:calc(var(--s)*1em);vertical-align:calc((.35 - var(--s)/2)*1em);font-style:normal;flex:none}
.ic-em svg{display:block;width:100%;height:100%}
/* 徽章。.bdg-s 是暱稱旁邊那種小的（深淺色各一套顏色，深色底上要亮一點才看得到）；大的是照片（.bdg-ph：3D 模型先拍好的 15 枚排成一張，src/badge.ts 的 badgePic） */
.bdg-s{display:block;flex:none}
.bdg-ph{display:block;flex:none;aspect-ratio:1;background:url(/badges.webp?v=1) 0 0/500% 300% no-repeat}
.bdg-ph.bdg-ama{background:url(/badge-ama.webp?v=2) center/contain no-repeat}
.bdg-ph.bdg-hist{background:url(/badge-hist.webp?v=1) center/contain no-repeat}
.bdg-dk .o{fill:#1d2750;stroke:#4b5788;stroke-width:.8}.bdg-dk .i{fill:#131b3d;stroke:#38447a;stroke-width:.8}.bdg-dk .d{fill:#070c22;stroke:#5c69a0;stroke-width:.7}.bdg-dk .l{fill:#fff;stroke:#8fb4ff;stroke-width:1.2}
.bdg-dk.mon .d{stroke:#7f8cc4;stroke-width:.9}.bdg-dk.mon .l{fill:#ffc62e;stroke:#ffe08a;stroke-width:.9}
.bdg-first .bg{fill:#1f4fd8}.bdg-moon .bg{fill:#5b43d6}.bdg-night .bg{fill:#14295f}
@media(prefers-color-scheme:dark){.bdg-first .bg{fill:#3568ee}.bdg-moon .bg{fill:#7560e8}.bdg-night .bg{fill:#2a4796}}
.bdg-mon .bg{fill:var(--c)}
@media(prefers-color-scheme:dark){.bdg-mon .bg{fill:var(--d)}}
.lg-film .sub.mon-h{color:var(--accent)}
.bdg-m{--s:1.15;margin-left:.3em}
.us-name .bdg-m,.pf-name .bdg-m{--s:1}
.nm-b{display:flex;align-items:baseline;min-width:0}
.nm-b>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nm-b>i{flex:none;font-style:normal}
.bdg-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--gap-note);width:100%;padding:14px var(--inset);text-align:left;color:var(--fg)}
/* 會員頁 */
.mb-card{position:relative;max-width:480px;margin:var(--gap-s) auto 0;border-radius:var(--r-hero);overflow:hidden;background:#3a1238 url(/member-aura.jpg) center/cover;color:#fff;container-type:inline-size;padding:3cqw}
.mb-ring{position:relative;width:min(86cqw,360px);aspect-ratio:1;margin:-3cqw auto -5cqw;flex:none}
.mb-ring>img{position:absolute;inset:0;width:100%;height:100%}
.mb-ring>svg{position:absolute;inset:0;width:100%;height:100%;animation:mbturn 60s linear infinite}
.mb-ring{cursor:grab;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.mb-ring .av{position:absolute;left:24%;top:24%;width:52%;height:52%;font-size:88px;container-type:size;cursor:pointer;touch-action:manipulation;transition:transform .32s cubic-bezier(.3,1.9,.5,1)}
.mb-ring .av.dn{transform:scale(.96);transition:transform .07s ease-out}
.mb-ring .av.emo{font-size:104px}
@keyframes mbturn{from{transform:rotate(0)}to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.mb-ring>svg{animation:none}}
.mb-gl{position:relative;border-radius:var(--r-sheet);background:rgba(22,12,32,.5);-webkit-backdrop-filter:blur(24px) saturate(140%);backdrop-filter:blur(24px) saturate(140%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
.mb-id{position:relative;display:flex;flex-direction:column;align-items:center;padding:0 0 var(--gap-m);text-align:center}
.mb-card.inv::before{content:"";position:absolute;inset:45% 0 0;background:linear-gradient(rgba(24,8,30,0),rgba(24,8,30,.62) 45%,rgba(24,8,30,.72))}
.mb-id b{font-size:var(--t-h1);font-weight:700;line-height:1.25;overflow-wrap:anywhere}
.mb-id p{margin:4px 0 0;font-size:var(--t-sub);line-height:1.5;color:#fff}
.mb-id .iv-link{margin:var(--gap-note) 0 0;background:rgba(255,255,255,.18);box-shadow:inset 0 0 0 1px rgba(255,255,255,.26);color:#fff}
.mb-f>.right{color:var(--fg2)}
/* 滿 10 位的那一頁、解鎖導覽：整個畫面一張圖 */
.mb-full{position:relative;display:flex;flex-direction:column;min-height:100vh;min-height:100dvh;padding:calc(env(safe-area-inset-top) + 16px) 20px calc(env(safe-area-inset-bottom) + 24px);background:#1a1026 url(/member-aura.jpg) center/cover;color:#fff;overflow:hidden}
.mb-full.dusk{background-image:url(/member-dusk.jpg)}
/* 圖的亮處壓一層暗，白字才讀得到 */
.mb-full:not(.done)::before{content:"";position:absolute;inset:0;max-width:none;background:linear-gradient(rgba(24,8,30,.62),rgba(24,8,30,.5) 210px,rgba(24,8,30,0) 340px)}
.mb-full>*{position:relative}.mb-full:not(.done)::before{position:absolute}
.mb-full>*{width:100%;max-width:440px;margin-left:auto;margin-right:auto}
.mb-top{display:flex;align-items:center;justify-content:space-between}
.mb-c{width:44px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:rgba(30,12,40,.42);box-shadow:inset 0 0 0 1px rgba(255,255,255,.26);color:#fff}
.mb-dots{display:flex;gap:6px}.mb-dots i{width:6px;height:6px;border-radius:3px;background:rgba(255,255,255,.45)}.mb-dots i.on{width:22px;background:#fff}
.mb-full h1{margin-top:20px;margin-bottom:0;font-size:var(--t-big);font-weight:900;line-height:1.25;letter-spacing:.02em}
.mb-full .mb-l{margin-top:6px;margin-bottom:0;font-size:var(--t-call);line-height:1.6;color:#fff}
.mb-demo{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--gap-m);padding:20px 0;container-type:inline-size}
.mb-go{display:flex;align-items:center;justify-content:center;height:calc(54px*var(--fb));border-radius:var(--r-full);background:#fff;color:#17101c;font-size:var(--t-body);font-weight:700;text-align:center;flex:none}
.mb-later{display:flex;align-items:center;justify-content:center;height:calc(46px*var(--fb));color:#fff;font-size:var(--t-sub);flex:none}
.mb-full.done{background:#1a0f24;padding-top:0}
.mb-full.done .hall{position:relative;width:calc(100% + 40px);max-width:520px;margin:0 auto;left:0;border-radius:0;transform:translateX(0);align-self:center;margin-left:-20px;margin-right:-20px;-webkit-mask:linear-gradient(#000 70%,transparent);mask:linear-gradient(#000 70%,transparent)}
@media(min-width:480px){.mb-full.done .hall{margin-left:auto;margin-right:auto;width:100%;-webkit-mask:linear-gradient(#000 70%,transparent),linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);-webkit-mask-composite:source-in;mask:linear-gradient(#000 70%,transparent) intersect,linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent)}}
.mb-full.done h1{margin-bottom:auto;padding-bottom:28px}
.mb-post{width:100%;max-width:340px;padding:var(--inset)}
.mb-post>div{display:flex;align-items:center;gap:var(--gap-note)}
.mb-post>div>span:nth-child(2){flex:1;min-width:0;display:flex;flex-direction:column}
.mb-post b{font-size:var(--t-call);font-weight:700;overflow-wrap:anywhere}.mb-post small{font-size:var(--t-foot);color:#f0dfe9}.mb-post strong{font-size:var(--t-sub);font-weight:700}
.mb-post p{margin:10px 0 0;font-size:var(--t-sub)}
.mb-fan{position:relative;width:100%;height:min(112cqw,430px)}
.mb-fan img{position:absolute;top:50%;left:50%;height:100%;width:auto;border-radius:var(--r-sheet);box-shadow:0 24px 50px rgba(16,4,22,.6);transition:transform .35s,opacity .35s}
.mb-tk{filter:drop-shadow(0 26px 30px rgba(16,4,22,.6));transform:rotate(3deg);height:min(118cqw,450px);width:auto;max-width:100%;object-fit:contain;border-radius:var(--r-ctl)}
.mb-pick{display:flex;gap:var(--gap-s)}
.mb-pick button{display:flex;align-items:center;justify-content:center;height:var(--h-m);padding:0 16px;border-radius:var(--r-full);background:rgba(30,12,40,.5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.26);color:#fff;font-size:var(--t-sub2);font-weight:600}
.mb-pick button.on{background:#fff;color:#17101c}
/* 觀影總覽 */
.mb-card+.yr-undated{margin-top:var(--gap-m)}
.ov{padding:20px 18px;border-radius:var(--r-hero)}
.ov-n{display:flex;align-items:baseline;gap:var(--gap-s);font-size:var(--t-call);font-weight:600}
.ov-n b{font-size:64px;font-weight:900;line-height:1.05;letter-spacing:0;background:linear-gradient(100deg,#ffd27a,#ff9a76 48%,#ffa3d6);-webkit-background-clip:text;background-clip:text;color:transparent}
.ov-b{display:flex;flex-direction:row-reverse;gap:6px;margin-top:16px;overflow-x:auto;scrollbar-width:none}
.ov-b::-webkit-scrollbar{display:none}
.ov-b>span{flex:1 0 38px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:6px;height:172px;font-size:var(--t-foot)}
.ov-b em{font-style:normal;font-weight:700}
.ov-b i{display:block;width:24px;min-height:4px;border-radius:var(--r-box);background:linear-gradient(rgba(255,255,255,.72),rgba(255,255,255,.34))}
.ov-b .top i{background:linear-gradient(#ffd27a,#ff7a59)}
.ov-r{margin-top:16px}
.ov-r>div{display:flex;justify-content:space-between;gap:var(--gap-note);padding:11px 0;border-top:1px solid rgba(255,255,255,.18);font-size:var(--t-sub)}
.ov-r>div:last-child{padding-bottom:0}
.ov-r span{flex:none;color:#f3e4ec}.ov-r b{font-weight:700;text-align:right;overflow-wrap:anywhere}
.ov-l .item{display:flex;align-items:center;gap:var(--gap-note)}
.ov-l .item>span:first-child{flex:1;min-width:0;overflow-wrap:anywhere}
.ov-l .item>b{flex:none;font-size:var(--t-sub);font-weight:600;color:var(--fg2)}
/* 主題色 */
.th-seats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:var(--gap-xs);width:100%;max-width:400px;margin:0 auto}
.th-seats button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px 0;border-radius:var(--r-card);font-size:var(--t-cap);font-weight:600;text-align:center}
.th-seats i{display:block;width:100%;max-width:62px;aspect-ratio:180/260;background:url(/member-seats.webp) 0 0/500% 100%}
.th-seats button.on{box-shadow:inset 0 0 0 2px currentColor}
.mb-demo .th-seats{padding:10px 8px}
.th-demo{width:100%;max-width:340px;margin:0 auto;padding:var(--inset);border-radius:var(--r-sheet);background:var(--card);color:var(--fg);font-family:var(--font)}
.th-demo>div{display:flex;align-items:center;gap:var(--gap-s);flex-wrap:wrap}
.th-demo .t{justify-content:space-between;font-size:var(--t-body);font-weight:700}.th-demo .t span{font-size:var(--t-sub);font-weight:600;color:var(--accent)}
.th-demo .c{margin:var(--gap-note) 0}.th-demo .c span{display:flex;align-items:center;height:var(--h-s);padding:0 13px;border-radius:var(--r-full);background:var(--chip);font-size:var(--t-sub2);font-weight:600}.th-demo .c .on{background:var(--accent-bg);color:#fff}
.th-demo .g{justify-content:center;height:var(--h-tap);border-radius:var(--r-box);background:var(--accent-bg);color:#fff;font-size:var(--t-sub);font-weight:600}
.item.me-perk.tap{width:100%;text-align:left}.me-perk .cv{margin-left:auto;flex:none;color:var(--fg2)}
.tone-r .chips{padding:0;margin-top:var(--gap-s)}
@media(max-width:359px){.bdg-row{gap:var(--gap-s)}}
.bdg-c{display:flex;align-items:center;gap:14px;padding:14px var(--inset)}
.bdg-c+.bdg-c{border-top:1px solid var(--line)}
.bdg-c>.bdg-s,.bdg-c>.bdg-ph{width:72px;height:72px}
.bdg-c>div{flex:1;min-width:0}
.mon-r{list-style:none;margin:0;padding:12px var(--inset);border-top:1px solid var(--line);font-size:var(--t-sub);line-height:1.6}
.mon-r li{position:relative;padding-left:14px}
.mon-r li::before{content:"";position:absolute;left:2px;top:.8em;width:4px;height:4px;margin-top:-2px;border-radius:50%;background:var(--fg2)}
.mon-m{border-top:1px solid var(--line)}
.mon-all{border-top:0}
/* 人工挑片單的主題頁：說明、每部一列（海報、片長、平台另外讀，讀不到就只有文字） */
.mp-say{margin:0;padding:0 var(--inset) var(--gap-note);font-size:var(--t-sub);line-height:1.6}
.mp-l{list-style:none;margin:0;padding:0}
.mp-l>li{position:relative;padding:12px var(--inset)}
.mp-l>li+li::before{content:"";position:absolute;top:0;right:0;left:var(--inset);height:1px;background:var(--line)}
.mp-l p{margin:0}
.mp-l.pic>li{display:grid;grid-template-columns:64px minmax(0,1fr);gap:var(--gap-note)}
.mp-l.pic>li+li::before{left:calc(var(--inset) + 76px)}
.mp-p{display:block;height:96px}
.mp-p>*,.mp-p img{display:block;width:64px;height:96px;border-radius:var(--r-sm);object-fit:cover}
.mp-p>.none{background:var(--chip)}
.mp-n{display:block;width:100%;min-height:28px;margin-top:-3px;font-size:var(--t-call);font-weight:600;line-height:1.35;text-align:left;color:var(--fg);word-break:keep-all;overflow-wrap:anywhere}
.mp-f{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-s);margin-top:var(--gap-s)}
.mp-f>span{min-width:0;font-size:var(--t-foot);line-height:1.4;color:var(--fg2)}
.mp-w{flex:none;display:flex;align-items:center;justify-content:center;min-height:var(--h-m);padding:0 12px;border-radius:var(--r-ctl);background:var(--chip);font-size:var(--t-foot);font-weight:600;color:var(--fg)}
.mp-ok{flex:none;display:flex;align-items:center;min-height:var(--h-m);font-size:var(--t-foot);font-weight:600;color:var(--green-t)}
.mp-m{font-size:var(--t-foot);line-height:1.5;color:var(--fg2)}
.mp-m>span{display:inline-block;margin-right:6px;padding:0 6px;border-radius:var(--r-xs);background:var(--chip);font-size:var(--t-cap);font-weight:600;color:var(--fg)}
.mp-l .mp-s{margin-top:4px;font-size:var(--t-sub);line-height:1.5}
.mp-l .mp-a{margin-top:4px;font-size:var(--t-foot);line-height:1.5;color:var(--orange-t)}
.mp-a span{display:inline-block}
.mon-q{display:flex;align-items:center;height:calc(48px*var(--fb));margin-top:var(--gap-m);padding-top:0;padding-bottom:0;line-height:normal;text-align:left;color:var(--fg2);font-family:inherit}
.bdg-c b,.bdg-c span{display:block;line-height:1.4}
.bdg-c b{font-size:var(--t-call);font-weight:700}
.bdg-c span{font-size:var(--t-foot);color:var(--fg2)}
.bdg-p{display:block;height:6px;margin:6px 0;border-radius:3px;background:var(--chip);overflow:hidden}
.bdg-p>i{display:block;height:100%;border-radius:3px;background:var(--accent)}
/* 徽章收藏盒：深色的展示盒，一格一枚（深淺色模式都一樣深）。.mini = 個人頁那一條 */
.bx{margin-top:var(--gap-s);padding:10px;border-radius:24px;background:linear-gradient(160deg,#35457f,#141c3f 30%,#0c1230 70%,#28356b);box-shadow:0 8px 22px rgba(10,16,48,.35),inset 0 1px 0 rgba(255,255,255,.25);color:#eef1ff}
.bx+.bx{margin-top:var(--gap-m)}
.bx-f{display:block;padding:var(--gap-m) 12px;border-radius:var(--r-dlg);background:radial-gradient(120% 60% at 50% 0,#1c2c66,#0e173c 60%,#0a1130);box-shadow:inset 0 6px 18px rgba(0,0,0,.8),inset 0 0 0 1px rgba(0,0,0,.5)}
.bx-hd{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-s);margin:0 2px var(--gap-note);font-size:var(--t-sub);font-weight:600;line-height:1.35}
.bx-hd>span{flex:none;font-size:var(--t-foot);font-weight:400;color:#aab4dc}
.bx-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 10px}
@media(min-width:700px){.bx-g{grid-template-columns:repeat(6,minmax(0,1fr))}}
.bx-s{display:block;align-self:start;min-width:0;padding:0;text-align:center;font-size:var(--t-foot);line-height:1.35;color:#eef1ff}
.bx-h{display:block;position:relative;aspect-ratio:1;max-width:132px;margin:0 auto 7px;border-radius:50%;background:#070c22;box-shadow:inset 0 5px 12px #000,inset 0 -1px 0 rgba(255,255,255,.14),0 1px 0 rgba(255,255,255,.08)}
.bx-h.sq{border-radius:26%}
.bx-h>.bdg-s,.bx-h>.bdg-ph{position:absolute;inset:2%;width:96%;height:96%} /* 疊在格子上、不撐格子：放在裡面排的話，iPhone（WebKit）會把格子撐成不是正方形 */
.bx-h.now{box-shadow:inset 0 5px 12px #000,0 0 0 2px #6f95ff,0 0 18px rgba(77,123,255,.45)}
.bx-s b{display:block;font-weight:600;overflow-wrap:anywhere}
.bx-s:not(.got) b{color:#c3cbea}
.bx-s small{display:block;overflow-wrap:anywhere;font-size:var(--t-foot);color:#aab4dc}
/* 個人頁那一條：標題在盒子裡、只有一層底，圓角和左右邊跟上下的卡片一樣（使用者選的，2026-12） */
.bx.mini{display:block;width:100%;margin:var(--gap-m) 0 0;padding:var(--inset);border-radius:var(--r-card);background:radial-gradient(120% 90% at 50% 0,#22336f,#0f1940 62%,#0a1130);box-shadow:none;text-align:left}
.bx.mini .bx-g{grid-template-columns:repeat(4,minmax(0,96px));gap:10px}
.bx.mini .bx-h{width:100%;margin-bottom:0;max-width:96px} /* 直接放在格線裡、左右 auto 外距：不寫寬度的話 iPhone 會縮成一點（Chrome 看不出來） */
.bx.mini .bx-hd{margin:0 0 10px}
.bx.mini .bx-hd b{flex:1;min-width:0;font-size:var(--t-call);font-weight:600}
.bx.mini .bx-hd .cv{display:flex;align-items:center;justify-content:center;width:12px;height:14px;color:#aab4dc;flex:none}
.bx.mini .bx-hd .cv::before{width:8px;height:8px;border-width:2px}
.bx-no{display:block;margin:-8px 0 10px;font-size:var(--t-foot);line-height:1.4;color:#aab4dc}
.bx.mini+.group{margin-top:var(--gap-s)}
/* 看一枚徽章、解鎖動畫：滿版，畫在整頁最上層（window.__badge），不在 #root 裡 */
.bx-un{position:fixed;inset:0;z-index:92;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow-y:auto;box-sizing:border-box;padding:calc(56px + env(safe-area-inset-top)) 24px calc(24px + env(safe-area-inset-bottom));color:#eef1ff;font-family:var(--font);background:radial-gradient(circle at 50% 38%,#22357f,#0c1438 58%,#080d24);animation:bxin .25s}
@keyframes bxin{from{opacity:0}}
.bx-un.fly{background:none;pointer-events:none}
.bx-st{position:relative;flex:none;width:min(100vw,48vh,400px);aspect-ratio:1;margin:0 -24px}
.bx-st>.bdg-ph,.bx-st>.bdg-s{position:absolute;inset:3.5%;width:93%;height:93%}
.bx-st>.bdg-ph{animation:bxph .2s .5s both} /* 小圖放大會糊：3D 半秒內準備好就不放它，慢了才先頂著 */
.bx-st.on>.bdg-ph,.bx-st.on>.bdg-s{visibility:hidden;animation-play-state:paused;transition:visibility 0s .2s}
@keyframes bxph{from{opacity:0}}
.bx-cv{position:absolute;inset:0;transition:opacity .2s;width:100%!important;height:100%!important;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.bx-cv:active{cursor:grabbing}.bx-cv:focus{outline:none}.bx-cv:focus-visible{outline:2px solid #8fb0ff;outline-offset:-8px;border-radius:24px}
.bx-tx{width:100%;max-width:360px;text-align:center;text-wrap:balance;transition:opacity .4s,transform .4s}
.bx-tx>*{display:block;margin:0;line-height:1.55}
.bx-tx span{font-size:var(--t-sub2);color:#aab4dc}
.bx-tx b{font-size:var(--t-h1);font-weight:700;line-height:1.35}
.bx-tx p{margin-top:4px;font-size:var(--t-sub);color:#d5dcf7;word-break:keep-all;overflow-wrap:anywhere} /* 片名不從中間斷行 */
.bx-bt{display:grid;gap:var(--gap-s);width:100%;max-width:360px;margin-top:var(--gap-m);transition:opacity .4s}
.bx-un.wait .bx-tx,.bx-un.wait .bx-bt{opacity:0;visibility:hidden}
.bx-un.wait .bx-tx{transform:translateY(16px)}
.bx-bt button{display:flex;align-items:center;justify-content:center;min-height:calc(48px*var(--fb));border-radius:var(--r-card);font-size:var(--t-call);font-weight:600;color:#fff}
.bx-bt button:first-child{background:#3566f0}
.bx-bt button+button{background:rgba(255,255,255,.12)}
.bx-sk{position:absolute;right:12px;top:calc(8px + env(safe-area-inset-top));z-index:2;display:flex;align-items:center;justify-content:center;min-height:var(--h-tap);padding:0 12px;font-size:var(--t-sub);color:#c3cbea}
/* 徽章的分享影片（window.__badge 的 clip） */
.bv{position:fixed;inset:0;z-index:3;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.4);color:var(--fg)}
.bv-c{box-sizing:border-box;width:100%;max-width:480px;max-height:100%;overflow-y:auto;padding:0 var(--inset) calc(var(--gap-m) + env(safe-area-inset-bottom));border-radius:var(--r-dlg) var(--r-dlg) 0 0;background:var(--card);animation:bvin .25s}
@keyframes bvin{from{transform:translateY(40px);opacity:0}}
.bv-h{display:flex;align-items:center;justify-content:space-between;min-height:calc(52px*var(--fb))}
.bv-h b{font-size:var(--t-body);font-weight:600}
.bv-h button{min-width:var(--h-tap);min-height:var(--h-tap);padding:0;font-size:var(--t-body);color:var(--accent);text-align:left}.bv-h .go{font-weight:600;text-align:right}
.bv [hidden]{display:none}
.bv-t{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:calc(52px*var(--fb));padding:0;font-size:var(--t-body);color:var(--fg)}
.bv .mk{display:flex;align-items:center;justify-content:center;width:100%;min-height:calc(48px*var(--fb));margin-top:var(--gap-s);border-radius:var(--r-card);background:var(--accent-bg);color:#fff;font-size:var(--t-call);font-weight:600}
.bv-p{padding:var(--gap-m) 0;font-size:var(--t-sub);font-variant-numeric:tabular-nums}
.bv video{display:block;height:min(62vh,560px);max-width:100%;aspect-ratio:9/16;margin:0 auto;border-radius:var(--r-card);background:#0a1130}
.bv p{margin:var(--gap-s) 0 0;font-size:var(--t-sub);color:var(--fg2);text-align:left}.bv p:empty{display:none}
@media(min-width:760px){.bv{align-items:center}.bv-c{border-radius:var(--r-dlg);padding-bottom:var(--gap-m)}}
@media(prefers-reduced-motion:reduce){.bx-un,.bv-c{animation:none}.bx-tx,.bx-bt{transition:none}}
/* 貼文、留言旁邊的小標籤 */
.po-f1,.fc-tag{flex:none;font-weight:600;font-size:var(--t-cap2);white-space:nowrap;color:var(--accent)}
.po-f1{margin-right:6px}
.fc-tag{padding:1px 6px;border-radius:var(--r-sm);background:var(--chip);color:var(--fg2)}
.fc-tag.oa{background:#1f4fd8;color:#fff}
.fc-ou{margin-top:4px;font-size:var(--t-cap);color:var(--accent)}
.fc-ou .ic-em{margin-right:3px}
.stub-pv.wide img{width:100%;max-height:none}
.pf-lk{--s:.75;margin-left:6px;color:var(--fg2)}
.pf-sub{margin-top:2px;font-size:var(--t-foot);color:var(--fg2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.th.focus{margin:8px -8px 0;padding:10px 8px 6px;border-radius:var(--r-box);background:rgba(var(--accent-rgb),.12);box-shadow:0 0 0 1.5px var(--accent) inset}
.us-days{padding:4px var(--inset) 10px}
.us-copy .btn{margin:0}.us-copy.end{margin-top:var(--gap-m)}
.us-day{padding:12px 0}
.us-day+.us-day{border-top:1px solid var(--line)}
.us-top{display:flex;justify-content:space-between;align-items:baseline;gap:var(--gap-s);font-size:var(--t-sub)}
.us-top span{color:var(--fg2);font-size:var(--t-sub2);font-variant-numeric:tabular-nums}
.us-bar{height:6px;margin:8px 0 6px;border-radius:3px;background:var(--chip);overflow:hidden}
.us-days.quota{padding-bottom:7px}
.us-days.quota .us-bar{margin-bottom:0}
.us-bar i{display:block;height:100%;border-radius:3px;background:var(--accent)}
.us-bar i.warn{background:#ff9f0a}
.us-bar i.bad{background:#ff453a}
.us-sub2{font-size:var(--t-foot);line-height:1.5;color:var(--fg2);overflow-wrap:anywhere}
.us-kv{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:8px 0 0;font-size:var(--t-foot);line-height:1.5}
.us-kv dt{color:var(--fg2);white-space:nowrap}
.us-kv dd{margin:0;min-width:0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
/* 用量頁：要注意的那一則、額度的 %、從哪裡打開的橫條、14 天的直條、說明 */
.us-al{padding:12px var(--inset);border-radius:var(--r-card);background:var(--card);box-shadow:inset 4px 0 0 var(--orange);line-height:1.45}
.us-al.bad{box-shadow:inset 4px 0 0 var(--red)}
.us-al b{display:block;font-size:var(--t-call);font-weight:600;color:var(--orange-t)}.us-al.bad b{color:var(--red-t)}
.us-al span{font-size:var(--t-foot);color:var(--fg2)}
.us-top span b{margin-right:8px;font-size:var(--t-sub);font-weight:600;color:var(--fg)}
.us-from{padding:8px var(--inset)}
.us-from span{flex:none;width:calc(86px*var(--fs,1));white-space:nowrap}
.us-from em{flex:1;min-width:0}.us-from i{display:block;height:10px;border-radius:0 4px 4px 0;background:var(--accent)}
.us-from b{flex:none;min-width:28px;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
.us-tr{padding:12px var(--inset) 8px}
.us-cols{display:flex;gap:2px;align-items:flex-end;height:96px;margin-top:4px;border-bottom:1px solid var(--line)}
.us-cols>div{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center}
.us-cols span{font-size:var(--t-cap2);line-height:18px;color:var(--fg2);white-space:nowrap}
.us-cols i{display:block;width:100%;max-width:24px;border-radius:4px 4px 0 0;background:var(--accent)}.us-cols i.now{opacity:.5}
.us-help{padding:12px var(--inset);font-size:var(--t-sub2);line-height:1.6}.us-help p{margin:0}.us-help p+p{margin-top:8px}
.us-hours{display:flex;align-items:flex-end;gap:2px;height:54px;margin-top:10px}
.us-hours i{flex:1 1 0;min-width:0;border-radius:2px 2px 0 0;background:var(--accent);opacity:.55}
.us-hours i.peak{opacity:1}
.us-cols i.g{background:var(--green)}.us-cols i.g+i{border-radius:0;margin-top:2px}
.us-new{display:grid;grid-template-columns:1fr auto auto auto;gap:8px 20px;align-items:center;padding:12px var(--inset)}
.us-new span{font-size:var(--t-cap2);color:var(--fg2);text-align:right}
.us-new b{display:flex;align-items:center;gap:var(--gap-s);font-size:var(--t-sub);font-weight:400}
.us-new b i{width:10px;height:10px;border-radius:3px;background:var(--accent)}.us-new b i.g{background:var(--green)}
.us-new strong{font-size:var(--t-h3);font-weight:600;text-align:right;font-variant-numeric:tabular-nums}
.us-day{display:block;width:100%;color:var(--fg);text-align:left}
.us-from>button{display:flex;align-items:center;gap:10px;width:100%;min-height:calc(36px*var(--fs,1));color:var(--fg);font-size:var(--t-sub);text-align:left}
.us-day:active,.us-from>button:active,.us-al.go:active,.ad-sum button:active{opacity:.6}
.us-tr+.us-from,.us-from+.item{border-top:1px solid var(--line)}
.us-al.go{position:relative;display:block;width:100%;padding-right:40px;color:var(--fg);text-align:left}.us-al.go .chev{position:absolute;right:16px;top:50%;margin-top:-5px;color:var(--fg2)}
/* 管理員專區：帳號、排行（.item 的這幾條只套在這兩種頁，不動全 App 共用的列） */
.item .right.warn{color:var(--orange-t)}
.group>.note+.item{border-top:1px solid var(--line)}
.ad-sum{padding:14px var(--inset) 8px}
.ad-nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
.ad-nums .pf-stat b{font-size:var(--t-h3)}
.ad-line{display:flex;flex-wrap:wrap;gap:0 14px;margin-top:12px;padding-top:6px;border-top:1px solid var(--line)}
.ad-line button{min-height:32px;font-size:var(--t-cap);color:var(--fg2);font-variant-numeric:tabular-nums;white-space:nowrap}
.ad-head .fbar{flex:none;margin:-6px -8px -6px 0}
.ad-head .fp{height:var(--h-s);padding:0 8px;background:none;color:var(--accent);font-size:var(--t-sub2)}.ad-head .fp .cv.ar{color:var(--accent)}
.ad-head .fp-m{left:auto!important;right:0;min-width:160px}
.ad-rank{display:contents}
.ad-rank .group .item:not(.kv) .body:has(>.title):has(~.right){flex:1 1 0;max-width:none}.ad-rank .group .item:not(.kv) .body:has(>.title)~.right{flex:none;font-variant-numeric:tabular-nums}
.us-hax{display:flex;justify-content:space-between;margin:3px 0 4px;font-size:var(--t-mini);color:var(--fg2)}
.lb-pick{display:block;position:relative;overflow:hidden;text-align:center;text-decoration:none;box-sizing:border-box}
.lb-pick input{position:absolute;inset:0;width:100%;height:100%;opacity:0}
.lb-steps{margin:0;padding:14px 16px 0 34px;font-size:var(--t-sub);line-height:1.6;color:var(--fg)}
.lb-steps li{margin:4px 0}
.lb-prog{padding:22px var(--inset);text-align:center;font-size:var(--t-sub);color:var(--fg2)}
.lb-prog b{display:block;margin-bottom:10px;font-size:var(--t-h2);color:var(--fg);font-variant-numeric:tabular-nums}
.lb-list{padding:0 var(--inset) 6px}
.lb{display:flex;gap:11px;padding:12px 0}
.lb+.lb{border-top:1px solid var(--line)}
.lb.off .lb-top,.lb.off .lb-sub,.lb.off .lb-x{opacity:.45}
.lb-ck{flex:none;display:flex;align-items:center;justify-content:center;width:26px;height:26px;margin-top:1px;padding:0}
.lb-body{flex:1;min-width:0}
.lb-top{display:flex;align-items:baseline;gap:var(--gap-s)}
.lb-top b{flex:1;min-width:0;font-size:var(--t-call);overflow-wrap:anywhere}
.lb-sub{margin-top:2px;font-size:var(--t-foot);color:var(--fg2);overflow-wrap:anywhere}
.lb-x{display:block;width:100%;margin-top:7px;padding:9px 11px;border-radius:var(--r-ctl);background:var(--chip);color:var(--fg);font-size:var(--t-sub);line-height:1.5;text-align:left;overflow-wrap:anywhere}
.lb-x.clamp span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.lb-x i{display:block;margin-top:4px;font-style:normal;font-size:var(--t-foot);color:var(--accent)}
.lb-x.dim{opacity:.5}
.lb-have{margin-top:9px;padding:9px 11px;border-radius:var(--r-ctl);border:1px solid var(--line)}
.lb-haveline{display:flex;align-items:center;gap:var(--gap-s);font-size:var(--t-foot);color:var(--fg2)}
.lb-havex{margin-top:5px;font-size:var(--t-sub2);line-height:1.45;color:var(--fg2);overflow-wrap:anywhere}
.lb-seg{display:flex;margin-top:9px;padding:2px;border-radius:var(--r-ctl);background:var(--chip)}
.lb-seg button{flex:1 1 0;min-width:0;text-align:center;padding:6px 4px;border-radius:var(--r-md);font-size:var(--t-foot);color:var(--fg2);white-space:nowrap}
.lb-seg button.on{background:var(--card);color:var(--fg);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.25)}
.lb-edit{margin-top:8px}
.lb-edit textarea{display:block;width:100%;box-sizing:border-box;min-height:120px;margin:0}
.lb-opts{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}
.lb-opts .cm-tag{padding:4px 10px;font-size:var(--t-foot)}
.lb-films{margin-top:var(--gap-s)}.lb-films button{display:flex;align-items:center;gap:10px;width:100%;min-height:var(--h-tap);padding:6px 0;border-top:1px solid var(--line);font-size:var(--t-sub)}.lb-films button.off span{opacity:.45}.lb-films span{flex:1;min-width:0;overflow-wrap:anywhere}.lb-films small{display:block;font-size:var(--t-cap);color:var(--fg2)}
.lb-bar{display:flex;flex-wrap:wrap;gap:6px;padding:12px var(--inset) 2px}
.nb{display:flex;align-items:center;gap:10px;margin:var(--gap-s) 0 0;padding:11px var(--inset);border-radius:var(--r-card);background:rgba(var(--accent-rgb),.14)}
.nb-top{margin-top:12px}
.nb.pl{flex-wrap:wrap;align-items:flex-start}
.pl-btns{display:flex;flex-wrap:wrap;align-items:center;gap:var(--gap-s);width:100%;padding-left:28px}
.pl-b{padding:6px 12px;border-radius:var(--r-full);background:var(--chip);color:var(--accent-c);font-size:var(--t-sub2);font-weight:600;white-space:nowrap}
.pl-b.dim{color:var(--fg2);font-weight:400}
.nb-app img{flex:none;width:36px;height:36px;border-radius:var(--r-md)}
.nb-i{flex:none;font-size:18px;line-height:1}
/* App 開放測試的邀請：手機是底部面板、電腦是中間的視窗 */
/* Android App 換成獨立的 App 時，搬資料的整頁說明（web/shim.ts 的 movePage） */
.mv{position:fixed;inset:0;z-index:95;overflow-y:auto;background:var(--bg);color:var(--fg)}
.mv-in{box-sizing:border-box;max-width:420px;min-height:100%;margin:0 auto;display:flex;flex-direction:column;justify-content:center;padding:calc(env(safe-area-inset-top) + 24px) 24px calc(env(safe-area-inset-bottom) + 24px)}
.mv img{border-radius:var(--r-card)}.mv h1{margin:var(--gap-m) 0 var(--gap-s);font-size:var(--t-h2);font-weight:700;line-height:1.35}.mv p{margin:0;font-size:var(--t-body);line-height:1.6;color:var(--fg2)}
.mv button{display:flex;align-items:center;justify-content:center;min-height:calc(50px*var(--fb));border-radius:var(--r-card);font-size:var(--t-body);font-weight:600}
.mv .mv-go{margin-top:24px;background:var(--accent-bg);color:#fff}.mv .mv-no{margin-top:var(--gap-s);color:var(--accent)}.mv .mv-e:empty{display:none}
.tst{padding:var(--gap-s) var(--gut) calc(var(--gap-s) + env(safe-area-inset-bottom));overflow-y:auto}
.tst-d{max-width:400px}.tst-d .tst{padding:20px 20px var(--gap-s)}
.tst-h{display:flex;align-items:center;gap:14px}.tst-h img{flex:none;width:56px;height:56px;border-radius:var(--r-card)}
.tst-h b{display:block;font-size:var(--t-h3);font-weight:600;line-height:1.35}.tst-h small{display:block;font-size:var(--t-sub2);line-height:1.4;color:var(--fg2)}
.tst p{margin:var(--gap-note) 0 0;font-size:var(--t-sub);line-height:1.6}.tst p.s{margin-top:var(--gap-s);font-size:var(--t-sub2);color:var(--fg2)}
.tst-q{display:flex;align-items:center;gap:var(--gap-m);margin-top:var(--gap-m)}.tst-q p{margin:0}.tst-q svg{flex:none;width:132px;height:132px;border-radius:var(--r-ctl)}
.tst-go,.tst-no{display:flex;align-items:center;justify-content:center;width:100%;height:48px;border-radius:var(--r-box);font-size:var(--t-body);color:var(--accent)}
.tst-go{margin-top:var(--gap-m);background:var(--accent-bg);color:#fff;font-weight:600}.tst-no{margin-top:4px}
.nb-t{flex:1;min-width:0;font-size:var(--t-sub2);line-height:1.4;color:var(--fg)}
.nb-go{flex:none;padding:6px 13px;border-radius:var(--r-full);background:var(--accent-bg);color:#fff;font-size:var(--t-sub2);font-weight:600;white-space:nowrap}
.nb-x{flex:none;margin:-8px -10px -8px -4px;padding:12px 12px 12px 8px;font-size:var(--t-foot);color:var(--fg2)}
/* 卡片最上面的標題＋說明（問要不要開通知、登入、加到主畫面、匯出）：靠左對齊卡片內容左緣；圖示跟標題同一行，標題換行時對齊第一行的字 */
.nb-ask{padding:var(--inset) var(--inset) 6px}
.nb-ask:last-child{padding-bottom:var(--inset)}
.nb-ask b{display:block;font-size:var(--t-h3);line-height:1.35}
.nb-ask b:has(>.ic-em){padding-left:1.4em;text-indent:-1.4em}
.nb-ask b .ic-em{--s:1.1;margin-right:.3em;text-indent:0;color:var(--accent)}
.nb-ask p{overflow-wrap:anywhere;margin:8px 0 0;font-size:var(--t-sub);line-height:1.55;color:var(--fg2)}
.nb-ask.exp{padding-bottom:0}
.nt-form.exp-f>.hint{margin:var(--gap-s) 0 0}
.nb-ask .nb-warn{color:var(--orange-t)}
.sc{display:flex;align-items:center;gap:13px;box-sizing:border-box;width:100%;margin:18px 0 0;padding:14px 14px 14px 16px;border-radius:var(--r-dlg);text-align:left;color:var(--fg);background:linear-gradient(135deg,rgba(var(--accent-rgb),.22),rgba(94,92,230,.18));box-shadow:0 0 0 1px rgba(var(--accent-rgb),.28) inset}
.sc:active{opacity:.7}
.sc-ico{flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.14);font-size:22px;line-height:1}
.sc-body{flex:1;min-width:0;display:block}
.sc-body b{display:block;font-size:var(--t-body);font-weight:700}
.sc-body span{display:block;margin-top:2px;font-size:var(--t-foot);line-height:1.4;color:var(--fg2)}
.sc-go{flex:none;padding:8px 17px;border-radius:var(--r-full);background:var(--accent-bg);color:#fff;font-size:var(--t-sub);font-weight:700;white-space:nowrap}
@media(prefers-color-scheme:light){.sc{background:linear-gradient(135deg,rgba(var(--accent-rgb),.12),rgba(94,92,230,.1))}.sc-ico{background:rgba(var(--accent-rgb),.14)}}
.sv{margin:14px 14px 2px;padding:14px 16px;border-radius:var(--r-card);background:var(--chip)}
.sv-text{margin:0;font-size:var(--t-body);line-height:1.5;color:var(--fg);overflow-wrap:anywhere}
.sv-url{margin:6px 0 0;font-size:var(--t-sub2);color:var(--accent);overflow-wrap:anywhere}
.tsel-row.rg{flex-wrap:wrap}
.sp-list{padding:6px var(--inset) 2px}
.sp{display:flex;align-items:flex-start;gap:var(--gap-note);width:100%;padding:13px 0;text-align:left;color:var(--fg)}
.sp+.sp{border-top:1px solid var(--line)}
.sp>i{flex:none;box-sizing:border-box;width:22px;height:22px;margin-top:2px;border-radius:50%;border:1.5px solid var(--fg2)}
.sp.on>i{border:6.5px solid var(--accent)}
.sp-body{flex:1;min-width:0;display:block}
.sp-head{display:flex;align-items:center;gap:var(--gap-s)}
.sp-head b{font-size:var(--t-call);font-weight:700}
.sp-head em{font-style:normal;font-size:var(--t-cap2);font-weight:600;padding:1px 7px;border-radius:var(--r-xs);background:var(--chip);color:var(--fg2)}
.sp-head small{margin-left:auto;font-size:var(--t-cap);color:var(--fg2);font-variant-numeric:tabular-nums}
.sp-text{display:block;margin-top:5px;font-size:var(--t-sub);line-height:1.5;color:var(--fg2);overflow-wrap:anywhere}
.sp.on .sp-text{color:var(--fg)}
.fd-list{padding:4px var(--inset) 6px}
.fd{display:flex;align-items:flex-start;gap:var(--gap-note);padding:12px 0}
.fd+.fd{border-top:1px solid var(--line)}
.fd-av>.av{width:44px;height:44px;font-size:20px}
.fd-av>.av.emo{font-size:25px}
.fd-av{flex:none;padding:0;width:44px;height:44px}
.fd-body{flex:1;min-width:0}
.fd-top{display:flex;align-items:baseline;gap:6px;font-size:var(--t-sub2);color:var(--fg2)}
.fd-top .fd-name{flex:0 1 auto;min-width:0;padding:0;font-size:var(--t-sub);font-weight:600;color:var(--fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fd-top em{flex:none;font-style:normal;white-space:nowrap}
.fd-top em::before{content:"· "}
.fd-film-row{display:flex;align-items:flex-start;gap:10px;margin-top:3px}
.fd-film{flex:1;min-width:0;padding:0;font-size:var(--t-body);font-weight:700;line-height:1.35;color:var(--fg);overflow-wrap:anywhere}
.fd-film-row .nt-score{flex:none;margin-top:1px;white-space:nowrap}
/* 社群圖示和頭像、暱稱同一條水平中線；右緣對齊卡片內距（和下面「追蹤中」那格、最右邊的按鈕同一條線） */
.pf-pills{display:flex;flex-wrap:wrap;gap:var(--gap-s);margin-top:12px}
.pf-pill,.pf-mb{height:var(--h-s);border-radius:var(--r-full);display:inline-flex;align-items:center;justify-content:center}
.pf-pill{position:relative;width:var(--h-s);border:1px solid var(--line);color:var(--fg)}.pf-pill::after{content:"";position:absolute;inset:-6px -4px}.pf-pill:active{opacity:.6}
.pf-pill .so{width:16px;height:16px;color:var(--fg)}
.pf-mb{padding:0 12px;border:1px solid var(--gold-t);font-size:var(--t-foot);font-weight:600;color:var(--gold-t);white-space:nowrap}button.pf-mb{position:relative;gap:6px;padding-right:10px}.pf-mb .cv{display:flex;align-items:center;justify-content:center;width:8px;height:10px}.pf-mb .cv::before{width:6px;height:6px;border-width:1.6px}button.pf-mb::after{content:"";position:absolute;inset:-6px -4px}button.pf-mb:active{opacity:.6}/* 會員：金色細框（使用者定的，2026-12-31）；自己的可以點、有箭頭，別人的只是標籤 */
/* 框的中心對齊徽章的中心：::before 是看不見的量尺，底邊當基準線，框的位置就不受字型影響（直接置中的話 Android 會偏高） */
.pf-tag::before{content:"";width:0;height:calc(var(--t-h3)*.69)}
.pf-tag{display:inline-flex;align-items:center;flex:none;height:var(--t-h3);padding:0 8px;line-height:1.3;white-space:nowrap;border-radius:var(--r-xs);font-size:var(--t-cap2);font-weight:600;background:var(--chip);color:var(--fg2)}.pf-tag.bad{color:var(--red-t)}
.pf-name .nw{white-space:nowrap}
.fd-meta{margin-top:2px;font-size:var(--t-foot);color:var(--fg2)}
.fd-note{display:flex;align-items:flex-end;gap:var(--gap-s);width:100%;margin-top:8px;padding:9px 12px;border-radius:var(--r-box);background:var(--chip);color:var(--fg);font-size:var(--t-sub);line-height:1.45;text-align:left;overflow-wrap:anywhere}
.fd-note span{flex:1;min-width:0}
.fd-note i{flex:none;font-style:normal;font-size:var(--t-foot)}
.fd-note:active{opacity:.6}
/* 通知頁：每一則左右都到卡片邊緣，還沒看過的淡底才會連成一整片（圓角只由卡片 .group 裁），不要各自加圓角、外距 */
.ac{display:flex;align-items:center;gap:10px;padding:12px var(--inset)}
.ac.fresh{background:rgba(var(--accent-rgb),.1)}
.ac-main{flex:1;min-width:0;display:flex;align-items:center;gap:var(--gap-note);padding:0;text-align:left;color:var(--fg)}
.ac-av{position:relative;flex:none;width:44px;height:44px}
.ac-av>.av{width:44px;height:44px;font-size:20px}
.ac-av>.av.emo{font-size:25px}
.ac-av2{position:absolute;right:-6px;bottom:-4px}
.ac-av2 .av{width:26px;height:26px;font-size:12px;box-shadow:0 0 0 2px var(--card)}
.ac-mark{position:absolute;right:-4px;bottom:-3px;width:19px;height:19px;border-radius:50%;font-style:normal;font-size:var(--t-mini);line-height:19px;text-align:center;color:#fff;background:var(--fg2);box-shadow:0 0 0 2px var(--card)}
.ac-av2+.ac-mark{right:auto;left:-4px}
.ac-mark.up{background:#ff6a00}
.ac-mark.like{background:#ff6a00}
.po-list{display:flex;flex-direction:column;gap:var(--gap-m)}
.content>.sec+[data-busy]>.po-list{margin-top:var(--gap-s)} /* 討論區沒有篩選列時：發文框跟第一則貼文之間也要有間距 */
.content>.cmt-bar+[data-busy],.content>.group+[data-busy]{margin-top:var(--gap-s)}
.po{padding:var(--gap-m) var(--inset);border-radius:var(--r-card);background:var(--card)}
.po-hd{display:flex;align-items:center;gap:var(--gap-note)}
.po-av{flex:none;padding:0;width:38px;height:38px}
.po-av>.av{width:38px;height:38px;font-size:17px}
.po-av>.av.emo{font-size:22px}
.po-who{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start}
.po-name{max-width:100%;margin:-5px 0;padding:5px 0;font-size:var(--t-sub);font-weight:700;line-height:1.3;color:var(--fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.po-who em{font-style:normal;font-size:var(--t-foot);line-height:1.3;color:var(--fg2)}
.po-tx{display:block;width:100%;margin-top:8px;margin-bottom:-4px;padding:4px 0;text-align:left;font-size:var(--t-sub);line-height:1.5;color:var(--fg);overflow-wrap:anywhere;white-space:pre-wrap}
.po-tx.rv{animation:fadein .18s ease-out}
/* 片名那一列：海報跟頭像同寬（使用者定的，2027-01-02），觀影那一行接在片名下面；不加底色，卡片裡不再包一張卡片 */
.po-film{display:flex;align-items:center;gap:var(--gap-note);width:100%;margin-top:var(--gap-m);padding:0;text-align:left;color:var(--fg)}
div.po-film{position:relative;align-items:flex-start}
button.po-film:active,.pg-film:active,div.po-film:has(>.po-fi>button:active)>*{opacity:.6}
/* 圓角照 Letterboxd 的比例（寬度的 3～5%），海報這麼小只用 2px；邊緣一條細線，深色海報才不會糊進卡片 */
.po-poster{position:relative;flex:none;width:38px;height:56px;border-radius:2px;overflow:hidden;background:var(--chip)}
.po-poster .thumb{display:block;width:100%;height:100%;border-radius:2px;object-fit:cover}
.po-poster::after{content:"";position:absolute;inset:0;border-radius:2px;box-shadow:inset 0 0 0 .5px rgba(127,127,127,.45);pointer-events:none}
.po-fi{flex:1;min-width:0}
.po-fi b{display:block;font-size:var(--t-sub);font-weight:600;line-height:1.3;overflow-wrap:anywhere}
div.po-film>.po-fi{display:flex;flex-direction:column;justify-content:center;min-height:56px}
.po-fi>button{display:block;width:100%;margin:-12px 0 -4px;padding:12px 0 4px;text-align:left}
.po-fi>button::after{content:"";position:absolute;inset:0} /* 整列都點得到；觀影那一行裡的片友、拿掉我疊在上面 */
.po-fi>.po-with{position:relative;z-index:1;margin-top:2px;pointer-events:none}.po-fi .po-with button{pointer-events:auto}
.po-fi .po-with b{display:inline;font-size:inherit}
.po-film>.pm-go{width:24px;margin-top:12px}
.po-film .nt-score{flex:none;white-space:nowrap}
.po-acts{display:flex;align-items:center;gap:var(--gap-s);margin-top:var(--gap-m)}
.po-vote{display:flex;align-items:center;height:var(--h-m);border:1px solid var(--line);border-radius:var(--r-full)}
.po-vote>i{width:1px;height:18px;background:var(--line)}
.po-v{display:flex;align-items:center;justify-content:center;gap:6px;min-width:42px;height:calc(34px*var(--fb));padding:0 10px;border-radius:var(--r-full);color:var(--fg)}
.po-v b{font-size:var(--t-sub2);font-weight:700;font-variant-numeric:tabular-nums}
/* 數字只有大寫高度、沒有下伸部，照整行高置中看起來會偏上：把行框裁到數字本身的上下緣再置中（Safari 18.2、Chrome 133 起支援；舊的維持原樣） */
.po-v b,.po-pill b{text-box:trim-both cap alphabetic}
.po-v:active{background:var(--chip)}
.po-vote.up .po-v.u{color:var(--up-t)}
.po-vote.down .po-v.d,.po-vote.down .po-v.u b{color:var(--down-t)}
.po-vote.up .po-v.u svg,.po-vote.down .po-v.d svg{fill:currentColor}
.po-pill{display:flex;align-items:center;justify-content:center;gap:6px;min-width:46px;height:var(--h-m);padding:0 12px;border:1px solid var(--line);border-radius:var(--r-full);color:var(--fg)}
.po-pill b{font-size:var(--t-sub2);font-weight:700;font-variant-numeric:tabular-nums}
.po-pill:active{background:var(--chip)}
.po-lk{margin-top:var(--gap-note);font-size:var(--t-foot);line-height:1.4;color:var(--fg2)}
.po-lk b{font-weight:600;color:var(--fg)}
.po-cm{display:block;width:100%;margin-top:6px;padding:0;text-align:left;font-size:var(--t-sub2);line-height:1.45;color:var(--fg);overflow-wrap:anywhere}
.po-cm b{margin-right:6px;font-weight:700}
.po-all{display:block;margin-top:1px;margin-bottom:-5px;padding:5px 0;font-size:var(--t-foot);color:var(--fg2)}
.sh-bg{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.4)}
/* ── 共用的貼文卡（討論區、動態、個人頁／貼文清單、單則貼文頁、我的紀錄同一張） ── */
.po-hd .po-ib{width:32px;height:32px;margin-right:-6px}
.po-acts>.po-ib:last-child{margin-right:-8px} /* 小飛機跟右上角的「⋯」對齊 */
.po-who em{max-width:100%;overflow-wrap:anywhere}
.po-who em .ic-em{--s:.95;margin-right:3px}
.po>.po-menu{margin-top:10px}
.pm-go>.cv{flex:none;display:flex;align-items:center;justify-content:center;width:12px;height:12px;color:var(--fg2);opacity:.7}
.pm-go>.cv::before{width:7px;height:7px;border-width:2px}
.po>.po-with{margin-top:var(--gap-note)}
.po-tx[role=button]{cursor:pointer}
.po .nt-cover{margin-top:var(--gap-note)}
.po-film+.nt-cover{margin-top:var(--gap-m)}.po-film+.po-tx{margin-top:12px}
.po.in{background:var(--card)}
.po-list.one{margin-top:0}
@media (max-width:359px){.po-hd,.po-film{gap:10px}.po-poster{width:32px;height:48px}.po-poster .gt>span{-webkit-line-clamp:2}div.po-film>.po-fi{min-height:48px}.po-film>.pm-go{margin-top:8px}.po-av,.po-av>.av{width:32px;height:32px}.po-av>.av{font-size:15px}.po-av>.av.emo{font-size:19px}.po-hd .nt-sp,.po-hd .nt-score{padding:1px 5px}}
/* ── 討論區、單則貼文頁、動態：桌面上內容欄跟留言面板同寬 ── */
@media (min-width:760px){.disc:not(.full){width:100%;max-width:720px;margin-left:auto;margin-right:auto}}
.disc-write{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;height:calc(48px*var(--fb));margin:var(--gap-s) 0 0;padding:0 16px;border-radius:var(--r-card);background:var(--accent-bg);color:#fff;font-size:var(--t-body);font-weight:600}
.disc-write:active{opacity:.75}
.disc-write .ic-em{--s:1.05;margin-right:6px}
.disc .hint.disc-h{margin-top:var(--gap-s)}
.disc>.group,.disc>[data-busy]>.group{margin-top:var(--gap-s)}
.disc>[data-busy]>.po-list{margin-top:var(--gap-s)}
.disc>.fbar+.po-list,.disc.gap{margin-top:var(--gap-s)}
.disc-row{width:100%;text-align:left;border-bottom:0;min-height:48px}
.disc-row .title{font-size:var(--t-sub)}
.disc-row .title.cut{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* 標題太長時只截片名，後面的「・討論區」「・留言」一定看得到 */
.t-tail,.bar-title .t.t-tail{display:flex;justify-content:center;min-width:0}.t-tail>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.t-tail>i{flex:none;font-style:normal;white-space:nowrap}
.sh-hd.fc-hd b.t-tail{justify-content:flex-start}
.disc-row .body{flex:1;min-width:0}
.disc-row+.disc-row{border-top:1px solid var(--line)}
.disc-row>.cv{flex:none;display:flex;align-items:center;justify-content:center;width:12px;height:12px;color:var(--fg2);opacity:.7}
.disc-row>.cv::before{width:7px;height:7px;border-width:2px}
.disc-go{flex:none;display:flex;align-items:center;gap:6px;font-size:var(--t-sub2);color:var(--accent);white-space:nowrap}
.disc-go .cv{display:flex;align-items:center;justify-content:center;width:10px;height:12px}
.disc-go .cv::before{width:7px;height:7px;border-width:2px}
.disc-faces{flex:none;display:flex}
.disc-faces .av{width:26px;height:26px;font-size:13px;margin-left:-8px;box-shadow:0 0 0 2px var(--card)}
.disc-faces .av.emo{font-size:15px}
.disc-faces .av:first-child{margin-left:0}
.disc .cmt-quiet{padding:10px var(--inset) 12px;border-top:1px solid var(--line)}
.disc-st{display:flex;align-items:center;gap:var(--gap-s);min-height:calc(56px*var(--fb));padding:10px var(--inset);font-size:var(--t-sub);line-height:1.4;color:var(--fg)}
.disc-st span{flex:1;min-width:0}
.disc-st .cm-rbtn{display:flex;align-items:center;justify-content:center;height:var(--h-s);padding:0 14px}
.disc-st.col{flex-direction:column;align-items:flex-start;justify-content:center;gap:var(--gap-xs);padding:14px var(--inset)}
.disc-st.col span{flex:none}
.disc-st.col small{font-size:var(--t-foot);color:var(--fg2);line-height:1.45}
.disc-count{margin:var(--gap-m) var(--inset) 0;font-size:var(--t-foot);color:var(--fg2)}
.disc-gone{display:flex;align-items:center;min-height:var(--h-tap);margin-top:var(--gap-s);padding:0 var(--inset);border-radius:var(--r-box);background:rgba(255,159,10,.16);color:var(--fg);font-size:var(--t-sub2)}
.disc-btn{margin-top:var(--gap-m)}
.disc-rows{margin-top:var(--gap-note)}
.fbar .fp.fp-tg{padding:0 14px}
.fp-o.off{color:var(--fg2);opacity:.55}
.fp-act{display:flex;align-items:center;width:100%;min-height:var(--h-tap);padding:0 var(--inset);border-top:1px solid var(--line);color:var(--accent);font-size:var(--t-sub);font-weight:600;text-align:left}
/* ── 分數十格下面：改分數的提醒、取消評分 ── */
.cm-warn{margin:8px 0 0;font-size:var(--t-foot);line-height:1.45;color:var(--fg)}
.cm-unrate{display:flex;align-items:center;justify-content:center;height:var(--h-m);margin-top:10px;padding:0 14px;border-radius:var(--r-full);background:var(--chip);color:var(--red-c);font-size:var(--t-sub2);font-weight:600}
.cm-unrate:active{opacity:.6}
/* ── 留言面板 ── */
.sh-hd.fc-hd{justify-content:flex-start;gap:var(--gap-s);height:calc(48px*var(--fb))}
.sh-hd.fc-hd b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fc-go{flex:none;display:flex;align-items:center;gap:6px;height:var(--h-tap);padding:0 4px;font-size:var(--t-sub2);color:var(--accent);white-space:nowrap}
.fc-go .cv{display:flex;align-items:center;justify-content:center;width:10px;height:12px}
.fc-go .cv::before{width:7px;height:7px;border-width:2px}
.fc-close{flex:none;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:var(--chip);color:var(--fg2)}
.fc-ops{align-items:center}
.fc-ops .fc-dots{display:flex;align-items:center;justify-content:center;width:28px;height:22px;margin:-2px 0;border-radius:var(--r-full)}
.fc-ops .fc-dots.on{background:var(--chip)}
.fc-menu{max-width:220px}
.fc-note{margin:0 4px 8px;font-size:var(--t-foot);line-height:1.45;color:var(--fg2)}
.fc-note.err{color:var(--red-t)}
.fc-send{height:var(--h-s);margin-left:auto;padding:0 14px;border-radius:var(--r-full);background:var(--accent-bg);color:#fff;font-size:var(--t-sub2)}
.fc-send:active{opacity:.75}
@media (max-width:359px){.fc-cmp .cmp-bar{overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}.fc-cmp .cmp-bar::-webkit-scrollbar{display:none}.fc-cmp .cmp-bar>*{flex:none}}
.sh .disc-st{padding-left:0;padding-right:0}
/* ── 編輯貼文 ── */
.pe .bar{flex:none}
.pe .pe-film{margin-top:0}
.pe .pe-lab{margin-top:var(--gap-m)}
.pe .pe-score{padding:12px var(--inset)}
.pe .pe-score .cm-pick{margin-top:0}
.pe .nw-box{margin-top:0}
.nw-box.lg-red{box-shadow:inset 0 0 0 1.5px var(--red-t)}
.hint.why{color:var(--red-t)}
/* 站長公告（管理員專區）：列表、寫公告 */
.btn.bc-new{margin-top:0}
.bc-off{flex:none;display:flex;align-items:center;justify-content:center;height:var(--h-m);padding:0 16px;border-radius:var(--r-full);background:var(--chip);color:var(--accent-c);font-size:var(--t-sub)}
.bc-seg .seg{margin-top:0}
.bc-pv{margin:var(--gap-s) 0 var(--gap-m)}
.bc-pv .nb{margin-top:0}.bc-pv .nb-t{overflow-wrap:anywhere}.bc-pv .bc-dim{opacity:.5}
.bc-push{display:flex;align-items:center;gap:var(--gap-note);padding:var(--inset);border-radius:var(--r-hero);background:var(--card)}
.bc-push img{flex:none;width:38px;height:38px;border-radius:var(--r-md)}
.bc-tx{flex:1;min-width:0;display:flex;flex-direction:column}
.bc-hd{display:flex;align-items:baseline;gap:var(--gap-s)}
.bc-hd b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--t-sub);font-weight:600}
.bc-hd small{flex:none;font-size:var(--t-foot);color:var(--fg2)}
.bc-bd{display:-webkit-box;overflow:hidden;-webkit-line-clamp:4;-webkit-box-orient:vertical;font-size:var(--t-sub);line-height:1.35;overflow-wrap:anywhere}
.bc-f label{display:block;padding:10px var(--inset)}
.bc-f label:not(:first-child){border-top:1px solid var(--line)}
.bc-f .hint{margin:0 var(--inset) 12px}
.bc-l{display:flex;justify-content:space-between;font-size:var(--t-foot);color:var(--fg2);font-variant-numeric:tabular-nums}
.bc-l i{font-style:normal}
.bc-f input,.bc-f textarea{display:block;width:100%;margin:4px 0 0;padding:0;border:0;border-radius:0;outline:none;background:none;color:var(--fg);font-family:inherit;font-size:var(--t-call);line-height:1.5;resize:none;-webkit-appearance:none;appearance:none}
.bc-f input{height:calc(28px*var(--fb));font-size:var(--t-body);font-weight:600}
.btn.bc-test{margin-top:var(--gap-m);background:var(--card);color:var(--accent)}
.bc-del{display:flex;align-items:center;justify-content:center;width:100%;height:var(--h-tap);margin-top:var(--gap-s);color:var(--red-t);font-size:var(--t-sub)}
.bc-g+.bc-g{margin-top:var(--gap-m)}
.bc-g h3{margin:0 0 var(--gap-s);font-size:var(--t-foot);font-weight:600;color:var(--fg2)}
.bc-grid{grid-template-columns:repeat(2,1fr)}.bc-grid.one{grid-template-columns:1fr}
.bc-grid .fs-c{height:calc(48px*var(--fb));font-size:var(--t-sub);text-align:center}.bc-grid .fs-c.on{font-weight:600}
.bc-msg{padding:var(--inset);border-radius:var(--r-card);background:var(--chip);overflow-wrap:anywhere}
.bc-msg b{font-weight:600}.bc-msg p{margin:4px 0 0;font-size:var(--t-sub);line-height:1.5}
.bc-kv{margin-top:var(--gap-s)}
.bc-kv>div{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-m);min-height:48px;padding:6px 0;border-bottom:1px solid var(--line)}
.bc-kv>div>span{flex:none;color:var(--fg2)}
.bc-kv b{min-width:0;font-weight:400;text-align:right;overflow-wrap:anywhere}
.bc-kv small{display:block;font-size:var(--t-foot);color:var(--orange-t)}
.bc-kv+.btn{margin-top:var(--gap-m)}
.bc-lim{margin:var(--gap-note) 0 var(--gap-m);font-size:var(--t-foot);line-height:1.5;color:var(--fg2)}
.btn.bc-new,.btn.bc-test,.bc-act .btn,.bc-kv+.btn{display:flex;align-items:center;justify-content:center}
.bc-act{display:flex;gap:var(--gap-s)}.bc-act .btn{flex:1;margin:0}.bc-act .btn:not(.primary){background:var(--chip);color:var(--fg);font-weight:400}
.hint.why.flash{animation:whyflash 1.2s ease-out}
@keyframes whyflash{0%,60%{background:rgba(255,69,58,.18);box-shadow:0 0 0 6px rgba(255,69,58,.18);border-radius:var(--r-sm)}100%{background:none;box-shadow:none}}
/* ── 新增紀錄（分數、觀影紀錄、貼文、特典同一頁）、選片頁、觀影表單 ── */
.rec .bar{flex:none}
.rec .content.nw-body{padding-top:0}
.rec .nx{display:contents}.rec .wx{display:none}
.rec.hx .nx{display:none}.rec.hx .wx{display:contents}
.lg-sv.off{color:var(--accent-dim)}
.lg-pad{padding:12px var(--inset)}
.lg-pad.pe-score .cm-pick{margin-top:0}
.lg-red,.rec.hx .needx,.rec:not(.hx) .neednx{box-shadow:inset 0 0 0 1.5px var(--red-t)}
.lg-vis{overflow:visible}
button.item{width:100%;text-align:left}
.lg-film .title{font-weight:600}
.lg-go{flex:none;display:flex;align-items:center;gap:var(--gap-xs);min-height:var(--h-s);color:var(--accent);font-size:var(--t-sub2);font-weight:600;white-space:nowrap}
.lg-lost{font-size:var(--t-sub2)!important;font-weight:600}
.lg-row+.lg-row{margin-top:var(--gap-note)}
.lg-lab{font-size:var(--t-foot);color:var(--fg2);line-height:1.3}
.lg-chips{display:flex;flex-wrap:wrap;gap:var(--gap-s);margin-top:6px}
.lg-chips .cm-tag{display:flex;align-items:center;justify-content:center;height:var(--h-s);padding:0 12px;line-height:1;white-space:nowrap;max-width:100%}
.lg-chips .cm-tag span{min-width:0;overflow:hidden;text-overflow:ellipsis;line-height:1.3}
@media(max-width:340px){.lg-chips.few1 .cm-tag:not(.on):not(:last-child):nth-child(n+2){display:none}}
.lg-chips.lg-day{margin-top:0}
.lg-nth{margin-top:var(--gap-note);font-size:var(--t-sub2);line-height:1.5;color:var(--fg)}
.lg-day+.lg-row,.lg-nth+.lg-row{margin-top:var(--gap-note)}
.lg-link.lg-mine{display:block;margin-top:2px;font-size:var(--t-foot);line-height:1.4;text-align:left}.lg-mine .cv{display:inline-block;margin-left:var(--gap-xs)}
.item.lg-feelr{border-top:1px solid var(--line)}.lg-feel>.item.lg-feelr{border-top:0}
.item.lg-feelr[aria-expanded=true]{border-bottom:0;padding-bottom:4px}
.lg-feelr .right{line-height:1.4}
.lg-nb{white-space:nowrap}
.lg-tags{padding:4px var(--inset) 12px}.lg-tags .cm-feel{margin-top:0}.lg-tags .cm-tagrow:first-child{margin-top:0}
.lg-link,.sec-act,.lg-rm{position:relative}.lg-link::after,.sec-act::after,.pw-th button::after,.lg-rm::after{content:"";position:absolute;left:50%;top:50%;width:max(100%,40px);height:40px;transform:translate(-50%,-50%)} /* 字小的按鈕：點擊區撐到 40px，畫面不變 */
.lg-link{display:inline-block;color:var(--accent);font-weight:600;font-size:inherit}
.lg-mwrap{position:relative;display:inline-block}
.lg-menu{max-height:46vh;overflow-y:auto}
.lg-add .title{color:var(--accent);font-weight:600}
.item.lg-add .ico.lu-i{color:var(--accent)}
.cm-warn.red{color:var(--red-t)}
.rec .nw-box{margin-top:0}
.cmp .cmp-ta.nw-ta.lg-ta{min-height:96px}
.lg-tf{display:flex;align-items:center;gap:var(--gap-s);min-height:var(--h-s);margin-top:var(--gap-s)}
.lg-tf .cnt{margin-left:auto;font-size:var(--t-cap);color:var(--fg2);font-variant-numeric:tabular-nums}.lg-tf .cnt b{font-weight:400}
.lg-tf .nw-addph{margin:-3px -8px -3px 0}.rec:not(.hx) .lg-tf .nw-addph{margin-left:auto}
.lg-sent{display:flex;align-items:center;gap:var(--gap-s);font-size:var(--t-sub);line-height:1.45}.lg-sent>span:first-child{flex:1;min-width:0;overflow-wrap:anywhere}
.rec .lg-pad .cmp-ph{padding:var(--gap-s) 0 0}
.item .sub.lg-full{margin-top:0;color:var(--fg)}
.lg-strip{display:flex;align-items:center;gap:10px;margin-top:var(--gap-s);padding:10px 12px;border-radius:var(--r-box);background:var(--chip);font-size:var(--t-sub2);line-height:1.4;color:var(--fg)}
.lg-strip span{flex:1;min-width:0}
.lg-strip button{flex:none;color:var(--accent);font-weight:600;font-size:var(--t-sub2)}
.lg-fail{margin-top:var(--gap-s);margin-bottom:var(--gap-s);padding:12px var(--inset);border-radius:var(--r-card);background:var(--card);box-shadow:inset 0 0 0 1.5px var(--red-t);font-size:var(--t-sub2);line-height:1.5;color:var(--fg)}
.lg-fail p{margin:0}.lg-fail p+p{margin-top:4px}
.lg-fail .bad{color:var(--red-t);font-weight:600}.lg-fail .ok{color:var(--green-t);font-weight:600}
.lg-done{flex:none;display:flex;align-items:center;justify-content:center;height:calc(22px*var(--fb));padding:0 8px;border-radius:var(--r-xs);background:rgba(48,209,88,.14);color:var(--green-t);font-size:var(--t-cap2);font-weight:700}
.lg-pillbtn{flex:none;display:flex;align-items:center;justify-content:center;height:var(--h-s);padding:0 12px;border-radius:var(--r-full);background:var(--chip);color:var(--accent-c);font-size:var(--t-sub2);font-weight:600;white-space:nowrap}
.lg-pillbtn.go{background:var(--accent-bg);color:#fff}
.lg-rm{flex:none;display:flex;align-items:center;justify-content:center;height:var(--h-s);padding:0 4px;color:var(--fg2);font-size:var(--t-sub2)}
.lg-gth{flex:none;display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:var(--r-md);object-fit:cover;background:var(--chip);color:var(--fg2)}
/* 選好的特典圖：照原本的比例、不裁切（使用者定的，2027-01-02）；有橫的時每一列留一樣寬，右邊的字才對齊 */
.lg-gi{flex:none;display:flex;align-items:center;justify-content:center;width:44px}
.lg-gi img{display:block;max-width:100%;max-height:66px;border-radius:var(--r-xs)}
.group:has(.lg-gi.land) .lg-gi,.group:has(.lg-gi.land) .lg-gth{width:66px}
.lg-login{display:flex;align-items:center;gap:10px;padding:11px var(--inset)}
.lg-login+.lg-login{border-top:1px solid var(--line)}
.lg-login span{flex:1;min-width:0;font-size:var(--t-sub2);line-height:1.45;color:var(--fg2)}
.lg-date{flex:none;font-size:var(--t-foot);color:var(--fg2);white-space:nowrap}
.item .lg-sub1{font-size:var(--t-foot);color:var(--fg2);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lg-del{display:flex;align-items:center;justify-content:center;width:100%;height:calc(48px*var(--fb));margin-top:var(--gap-m);border-radius:var(--r-card);background:var(--card);color:var(--red-t);font-size:var(--t-body);font-weight:600;line-height:1}
.sh .lg-who,.sh .lg-combo{padding-top:var(--gap-s)}
.lg-who .group,.lg-combo .group{background:var(--bg)}
.sh .lg-who,.sh .lg-combo{padding-bottom:calc(var(--gap-m) + env(safe-area-inset-bottom))}
.lg-pill{display:none}
.page.lg-busy>*:not(.dlg-wrap){pointer-events:none}
.page.lg-busy .content>*:not(.lg-pill),.page.lg-busy .bar-save{opacity:.45}
.lg-busy .lg-pill{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:20;display:flex;align-items:center;justify-content:center;height:var(--h-l);padding:0 18px;border-radius:var(--r-full);background:var(--fg);color:var(--bg);font-size:var(--t-sub);font-weight:600}
.sh{position:fixed;left:0;right:0;bottom:0;z-index:61;display:flex;flex-direction:column;height:78vh;height:78dvh;max-width:720px;margin:0 auto;border-radius:var(--r-sheet) var(--r-sheet) 0 0;background:var(--card);box-shadow:var(--sh-sheet);overflow:hidden}
.sh.in{animation:shup var(--d-move) var(--ease)}
.sh.big{height:calc(100vh - env(safe-area-inset-top) - 8px);height:calc(100dvh - env(safe-area-inset-top) - 8px)}
.sh-grab,.sh-hd{touch-action:none}
.sh-bg:has(+.sh.in){animation:fadein .2s ease-out}
@keyframes shup{from{transform:translateY(100%)}to{transform:none}}
.sh-grab{flex:none;display:flex;align-items:center;justify-content:center;width:100%;height:28px;padding:0}
.sh-grab i{width:38px;height:4px;border-radius:2px;background:var(--fg2);opacity:.45}
.sh-hd{flex:none;position:relative;display:flex;align-items:center;justify-content:center;height:var(--h-m);padding:0 var(--gut);border-bottom:1px solid var(--line)}
.sh-hd b{font-size:var(--t-call);font-weight:700}
.sh-r{position:absolute;right:var(--gut);top:0;display:flex;align-items:center;height:var(--h-m);padding:0;font-size:var(--t-sub2);color:var(--accent)}
.sh-l{right:auto;left:var(--gut)}
.sh-body{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:0 var(--gut)}
.fc-post{padding:var(--inset) 0;border-bottom:1px solid var(--line)}
.fc-post .po-tx{margin-top:4px}
.fc-list{padding:4px 0 8px}
.fc{display:flex;align-items:flex-start;gap:10px;padding:10px 0}
.fc.to{margin:0 -8px;padding:10px 8px;border-radius:var(--r-box);background:rgba(var(--accent-rgb),.1)}
.fc-av{flex:none;padding:0;width:34px;height:34px}
.fc-av>.av{width:34px;height:34px;font-size:15px}
.fc-av>.av.emo{font-size:20px}
.fc.kid .fc-av,.fc.kid .fc-av>.av{width:26px;height:26px}
.fc.kid .fc-av>.av{font-size:12px}
.fc.kid .fc-av>.av.emo{font-size:15px}
.fc-b{flex:1;min-width:0}
.fc-h{display:flex;align-items:baseline;gap:6px;font-size:var(--t-foot);color:var(--fg2)}
.fc-name{flex:0 1 auto;min-width:0;padding:0;font-size:var(--t-sub2);font-weight:700;color:var(--fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fc-name.dim{color:var(--fg2)}
.fc-h em{flex:none;font-style:normal}
.fc-x{margin-top:2px;font-size:var(--t-sub);line-height:1.45;overflow-wrap:anywhere}
.fc-x.dim{color:var(--fg2);font-size:var(--t-sub2)}
.fc-ops{display:flex;gap:var(--gap-m);margin-top:4px}
.fc-ops button{padding:0;font-size:var(--t-foot);font-weight:600;color:var(--fg2)}
.fc-vote{flex:none;display:flex;flex-direction:column;align-items:center;width:32px;margin-right:-6px;color:var(--fg2)}
.fc-v{display:flex;align-items:center;justify-content:center;width:32px;height:26px;padding:0;color:inherit}
.fc-v svg{width:17px;height:17px}
.fc-vote b{font-size:var(--t-foot);font-weight:700;line-height:1.2;font-variant-numeric:tabular-nums}
/* 數字照本身的上下緣放在兩個箭頭正中間（照整行高放會偏上，離上面的箭頭比較近）；裁掉的行高用上下外距補回來，整組高度不變 */
@supports (text-box:trim-both cap alphabetic){.fc-vote b{text-box:trim-both cap alphabetic;margin:3px 0}}
.fc-vote.off .fc-v{opacity:.3}
.fc-vote.up .fc-v.u,.fc-vote.up b{color:var(--up-t)}
.fc-vote.down .fc-v.d,.fc-vote.down b{color:var(--down-t)}
.fc-vote.up .fc-v.u svg,.fc-vote.down .fc-v.d svg{fill:currentColor}
.fc-kids{margin-left:44px}
.fc-more{display:flex;align-items:center;gap:10px;padding:6px 0 10px;font-size:var(--t-foot);font-weight:600;color:var(--fg2)}
.fc-more i{width:24px;height:1px;background:var(--fg2);opacity:.5}
.fc-empty{padding:18px 0;font-size:var(--t-sub2);color:var(--fg2)}
.fc-bar{flex:none;padding:8px var(--gut) calc(env(safe-area-inset-bottom) + 8px);border-top:1px solid var(--line);background:var(--card)}
.sh.kb .fc-bar,.sh.kb .fl-act{padding-bottom:8px}
.sh.kb .sh-grab{height:16px}.sh.kb .sh-hd.fc-hd{height:var(--h-l)}
.fc-to{display:flex;align-items:center;justify-content:space-between;padding:0 4px 6px;font-size:var(--t-foot);color:var(--fg2)}
.fc-to button{display:flex;align-items:center;justify-content:center;width:28px;height:28px;margin:-6px -6px -6px 0;padding:0;color:var(--fg2)}
.xi{position:relative;display:block;width:12px;height:12px}
.xi::before,.xi::after{content:"";position:absolute;left:50%;top:50%;width:13px;height:1.6px;margin:-.8px 0 0 -6.5px;border-radius:1px;background:currentColor;transform:rotate(45deg)}
.xi::after{transform:rotate(-45deg)}
.fc-in{display:flex;align-items:flex-end;gap:var(--gap-s)}
.fc-ta{flex:1;min-width:0;display:flex}
.fc-in textarea{flex:1;min-width:0;box-sizing:border-box;min-height:var(--h-l);max-height:120px;padding:9px 14px;border:0;border-radius:var(--r-hero);background:var(--chip);color:var(--fg);font:inherit;font-size:var(--t-call);line-height:1.4;outline:none;resize:none;-webkit-appearance:none;appearance:none}
.fc-send{flex:none;display:flex;align-items:center;justify-content:center;height:var(--h-l);padding:0 6px;font-size:var(--t-call);font-weight:600;color:var(--accent)}
/* 社群：為你推薦／追蹤中 */
.feed-seg .seg{margin:var(--gap-s) 0 0}
.feed-seg+.po-list,.feed-top+.po-list{margin-top:var(--gap-m)}
/* 動態：切換列右邊一顆篩選（開了變主題色），不另外佔一排 */
.feed-top{display:flex;align-items:stretch;gap:var(--gap-s);margin-top:var(--gap-s)}
.feed-top .feed-seg{flex:1;min-width:0}.feed-top .feed-seg .seg{margin:0}
.feed-f{display:flex;align-items:center;justify-content:center;width:44px;border-radius:var(--r-box);background:var(--chip);color:var(--fg)}
@media(prefers-color-scheme:dark){.feed-f{background:var(--card)}}
.feed-f.on{background:var(--accent-bg);color:#fff}
.feed-f:active{opacity:.6}
.watch-lucky .feed-f{position:relative;width:calc(28px*var(--fb));height:calc(28px*var(--fb));margin-right:calc((20px - 28px*var(--fb))/2);border-radius:var(--r-md)}.watch-lucky .feed-f:not(.on){background:none;color:var(--fg2)}.watch-lucky .feed-f::after{content:"";position:absolute;left:50%;top:50%;width:44px;height:44px;transform:translate(-50%,-50%)}
.fs-min{min-height:calc(224px*var(--fb))}.fs-min .pk-err{margin:0 0 var(--gap-s)}.fs-min .hint{margin-left:0;margin-right:0}.fs-min .note{margin:0;padding:var(--gap-s) 0}.fs-row .fs-r .fs-ck{margin-right:var(--gap-note)}
.feed-top .fp-m{left:auto!important;right:0}
.po-why{margin:-2px 0 10px;font-size:var(--t-foot);line-height:1.3;color:var(--fg2)}
/* 只評分的一筆：縮成一列 */
.po-mini{padding-top:12px;padding-bottom:12px}
.pm-row{display:flex;align-items:center;gap:var(--gap-note)}
.pm-body{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;padding:0;text-align:left;color:var(--fg)}
.pm-l1{max-width:100%;font-size:var(--t-foot);line-height:1.35;color:var(--fg2);overflow-wrap:anywhere}
.pm-l1 b{font-weight:700;color:var(--fg)}.pm-l1 em{font-style:normal;white-space:nowrap}html.fs2 .pm-l1 em{white-space:normal}
.pm-l2{max-width:100%;font-size:var(--t-sub);font-weight:600;line-height:1.35;overflow-wrap:anywhere}
.pm-row>.nt-score{flex:none;white-space:nowrap}
.pm-vote{flex:none}.pm-vote .po-v{min-width:0;padding:0 var(--gap-s)}
/* 窄螢幕、大字：推數移到下一行，片名才有位置 */
/* 箭頭佔的寬度跟貼文卡的「⋯」一樣：上下幾張卡片的分數才會在同一條線上 */
.pm-go{flex:none;display:flex;align-items:center;justify-content:flex-end;width:32px;height:32px;margin-right:-6px;padding:0 6px 0 0}
@media (max-width:359px){.pm-row{gap:10px}.pm-row>.nt-score{padding:1px 5px}.pm-row{flex-wrap:wrap}.pm-body{flex-basis:110px}.pm-vote{order:1;margin-left:42px}}
html.fs2 .pm-row{flex-wrap:wrap}html.fs2 .pm-body{flex-basis:110px}html.fs2 .pm-vote{order:1;margin-left:50px}
/* 合併的卡片 */
.pg-head{display:block;max-width:100%;font-size:var(--t-sub);font-weight:700;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pg-faces{flex:none;display:flex;align-items:center}
.pg-faces>.av{width:30px;height:30px;font-size:14px;box-shadow:0 0 0 2px var(--card)}
.pg-faces>.av+.av{margin-left:-8px}
.pg-list{display:flex;flex-direction:column;margin-top:var(--gap-s)}
.pg-it{display:flex;align-items:center;gap:10px;min-height:var(--h-l);padding:0;color:var(--fg);font-size:var(--t-sub);text-align:left}
.pg-it>.av{flex:none;width:28px;height:28px;font-size:13px}
.pg-it>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pg-it>b,.pg-film>b{flex:none;white-space:nowrap}
.pg-it>em,.pg-film>em{flex:none;font-style:normal;font-size:var(--t-foot);color:var(--fg2)}
.pg-films{display:flex;flex-direction:column;gap:var(--gap-note);margin-top:var(--gap-m)}
.pg-film{display:flex;align-items:center;gap:var(--gap-note);width:100%;text-align:left;color:var(--fg)}
@media (max-width:359px){.pg-film{gap:10px}}
.pg-t{flex:1;min-width:0;font-size:var(--t-sub);font-weight:600;line-height:1.35;overflow-wrap:anywhere}
.pg-more{display:flex;align-items:center;justify-content:center;width:100%;height:var(--h-m);margin-top:var(--gap-s);border-radius:var(--r-ctl);font-size:var(--t-sub2);color:var(--accent)}
.pg-more:active{background:var(--chip)}
.feed-grp-open{display:flex;flex-direction:column;gap:var(--gap-m)}
/* 你已經看完新動態了 */
.feed-div{display:flex;align-items:center;gap:10px;margin:var(--gap-s) var(--inset);font-size:var(--t-foot);color:var(--fg2)}
.feed-div::before,.feed-div::after{content:"";flex:1;height:1px;background:var(--line)}
/* 你可能想追蹤 */
.fsug{padding:var(--inset) 0;border-radius:var(--r-card);background:var(--card)}
.fsug-hd{display:flex;align-items:center;justify-content:space-between;padding:0 var(--inset);min-height:28px}
.fsug-hd b{font-size:var(--t-sub)}
.fsug-hd .nb-x{margin:0;padding:0;display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;color:var(--fg2)}
.fsug-row{display:flex;gap:var(--gap-s);overflow-x:auto;padding:var(--gap-s) var(--inset) 0;scroll-snap-type:x proximity;scroll-padding-left:var(--inset);-webkit-overflow-scrolling:touch;scrollbar-width:none}
.fsug-row::-webkit-scrollbar{display:none}
.fsug-card{flex:none;width:128px;display:flex;flex-direction:column;align-items:center;padding:12px 10px;border-radius:var(--r-box);background:var(--bg);scroll-snap-align:start}
.fsug-who{display:flex;flex-direction:column;align-items:center;gap:var(--gap-xs);width:100%;padding:0;color:var(--fg)}
.fsug-who>.av{width:56px;height:56px;font-size:24px}
.fsug-who>.av.emo{font-size:30px}
.fsug-who>b{max-width:100%;margin-top:4px;font-size:var(--t-sub2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fsug-who>em{max-width:100%;font-style:normal;font-size:var(--t-cap);color:var(--fg2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fsug-go{display:flex;align-items:center;justify-content:center;width:100%;height:var(--h-s);margin-top:10px;border-radius:var(--r-full);background:var(--accent-bg);color:#fff;font-size:var(--t-sub2);font-weight:600}
.fsug-go.done{background:var(--chip);color:var(--fg2)}
.po-more{display:flex;align-items:center;justify-content:center;height:var(--h-tap);border-radius:var(--r-card);background:var(--card);color:var(--accent);font-size:var(--t-sub)}
.ac-mark.down{background:#5e7bff}
.ac-mark.tag{background:#8e5cf7}.ac-mark.post{background:var(--accent-bg)}.ac-mark.meet,.ac-mark.meetset{background:#0e7f92}
/* 通知頁沒有海報、大頭貼的那幾種：實色底＋白圖示，跟旁邊的海報、大頭貼一樣有顏色（使用者要的，2026-12-24）；白字對底色都在 4.5 以上 */
.ac-ic{background:#c2355b;color:#fff}.ac-ic.news{background:var(--accent-bg)}.ac-ic.week{background:#7446d8}.ac-ic.cweek{background:#0c7486}.ac-ic.ppl{background:#8a5a00}.ac-ic.fest{background:#b02f8c}.ac-ic.fb{background:#1b7a3d}.ac-ic.admin{background:#a04a12}.ac-ic.soc{background:#4357d6}
.ac-av>.av.anon{background:#4357d6;color:#fff}
.ac-mark.reply{background:var(--accent)}
.ac-mark.follow{background:#30b158}
.ac-mark.llike{display:flex;align-items:center;justify-content:center;background:#d6224a}
.ac-text{flex:1;min-width:0;font-size:var(--t-sub);line-height:1.4;overflow-wrap:anywhere}
.ac-text b{font-weight:700}.ac-text .nm-b{display:inline-flex;max-width:100%;vertical-align:bottom}
.ac-text em{font-style:normal;color:var(--fg2);white-space:nowrap}
.ac-quote{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:3px;font-size:var(--t-sub2);line-height:1.4;color:var(--fg2)}
.ac-quote.full{display:block} /* 電影的通知：影城、日期寫在後面，不能截掉（字數是我們自己寫的，有限） */
.ac-state{flex:none;font-size:var(--t-foot);color:var(--fg2);white-space:nowrap}
.ac-btn{flex:none;height:var(--h-s);padding:0 14px;border-radius:var(--r-full);background:var(--chip);color:var(--fg2);font-size:var(--t-sub2);font-weight:600;line-height:calc(32px*var(--fs));white-space:nowrap}
.ac-btn.go{background:var(--accent-bg);color:#fff}
.th-list{padding:6px var(--inset) 12px}
.th{padding-top:14px}
.th-head{display:flex;flex-wrap:wrap;align-items:center;gap:4px 7px;font-size:var(--t-foot);color:var(--fg2)}
.th-av{flex:none;padding:0;line-height:0}
.th-av .av{width:28px;height:28px;font-size:14px}
.th-av .av.emo{font-size:17px}
.th-name{padding:0;font-size:var(--t-sub2);font-weight:700;color:var(--fg);max-width:11em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.th-name.dim{color:var(--fg2);font-weight:600}
.th-f{color:var(--accent)}
.th-text{margin-top:6px;font-size:var(--t-call);line-height:1.5;overflow-wrap:anywhere}
.th.mine>.th-text{border-left:3px solid var(--accent);padding-left:9px}
.th-warn{margin-top:4px;font-size:var(--t-cap);color:var(--orange-t)}
.th-gone{padding:4px 0;font-size:var(--t-sub2);color:var(--fg2);font-style:italic}
.th-acts{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-top:4px;color:var(--fg2)}
.ib{display:inline-flex;align-items:center;justify-content:center;width:34px;height:32px;padding:0;border-radius:var(--r-md);color:var(--fg2)}
.ib:active{background:var(--chip)}
.ib.on{color:var(--accent)}
.ib.off{opacity:.25}
.ib.up{color:var(--up-t)}
.ib.up svg,.ib.down svg{fill:currentColor}
.ib.down{color:var(--down-t)}
.th-vote{display:inline-flex;align-items:center}
.th-vote b{min-width:1.5em;text-align:center;font-size:var(--t-sub2);font-weight:700;font-variant-numeric:tabular-nums;color:var(--fg2)}
.th-vote b.pos{color:var(--up-t)}
.th-vote b.neg{color:var(--down-t)}
.th-menu{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var(--gap-s);margin-top:2px;font-size:var(--t-sub2);color:var(--fg2)}
.th-menu button{padding:6px 12px;border-radius:var(--r-md);background:var(--chip);font-size:var(--t-sub2);color:var(--fg)}
.th-menu button.danger{color:var(--red-t)}
.th-reply{margin-top:4px}
.th-reply .fb-area.note{min-height:56px;margin-top:4px}
.th-kids{margin:2px 0 0 13px;padding-left:13px;border-left:2px solid var(--line)}
.th-kids .th{padding-top:12px}
.nt-text.go{display:flex;align-items:flex-end;gap:var(--gap-s);width:100%;padding:0;text-align:left;color:var(--fg)}
.nt-text.go span{flex:1;min-width:0}
.nt-text.go i{flex:none;font-style:normal;font-size:var(--t-foot);color:var(--accent);white-space:nowrap}
.nt-text.go:active{opacity:.6}
.nt-cover{display:block;width:100%;margin-top:6px;padding:9px 12px;border-radius:var(--r-ctl);background:var(--chip);color:var(--fg2);font-size:var(--t-sub2);text-align:left}
.cm-star{font-size:var(--t-h1);line-height:1;padding:2px 3px;color:var(--line)}
@media(prefers-color-scheme:dark){.cm-star{color:#48484a}}
.cm-star.on{color:#ff9f0a}
/* 快速紀錄（規則在 docs/rules/record.md；滑的那一塊由 web/quick.ts 畫）。四種記號：看過綠、收藏紅、待看主題色、片單紫，按了以後圖示變實心、字變粗，不只靠顏色 */
:root{--q-seen:#1f9d45;--q-star:#e0a100;--q-list:#7a4fd0}@media(prefers-color-scheme:dark){:root{--q-seen:#30d158;--q-list:#b79cff}}
/* 沉浸（使用者要的，2027-01-02）：開始、滑片、總結不分深淺色都是暗的，底是這一部海報暈開的光。變數只蓋在這幾塊，面板、確認框照使用者的深淺色 */
.qd-st,.qd-pg{position:relative;isolation:isolate;background:#0d0d10}html:has(.qd-st,.qd-pg),html:has(.qd-st,.qd-pg) body{background:#0d0d10}
.qd-st,.qd-pg>.bar,#qk{color-scheme:dark;color:var(--fg);--bg:#0d0d10;--bar:transparent;--card:rgba(255,255,255,.14);--chip:rgba(255,255,255,.14);--chip-fg:#fff;--fg:#fff;--fg2:#c7c7cc;--accent:#64b0ff;--accent-c:#64b0ff;--red-t:#ff9d96;--q-seen:#30d158;--q-list:#b79cff}
.qd-st>.bar,.qd-pg>.bar{background:none;border-color:transparent;backdrop-filter:none;-webkit-backdrop-filter:none}.qd-st>.bar .back,.qd-pg>.bar .back{color:var(--fg)}
html.peel #root .qd-st{background:none} /* 往右滑返回：底要透明才看得到上一頁，暗色改放在跟著手指走的標題列、內容上 */
.qd-bg{position:absolute;z-index:-1;inset:0;overflow:hidden;pointer-events:none}.qd-bg img{position:absolute;left:-15%;top:-15%;width:130%;height:130%;object-fit:cover;filter:blur(44px) saturate(1.5) brightness(.42);opacity:0;transition:opacity .6s ease}.qd-bg img.on{opacity:1}.qd-bg::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(13,13,16,.3),rgba(13,13,16,.15) 35%,rgba(13,13,16,.62))}
.qd-st .seg-thumb{background:rgba(255,255,255,.26)}
.qd-as,.qd-acts{display:grid;grid-template-columns:repeat(4,1fr);width:100%;margin:0;padding:0;list-style:none}
.qd-a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--gap-xs);min-width:0;color:var(--fg2);font-size:var(--t-sub);text-align:center}
.qd-a b{font-weight:400;line-height:1.3;white-space:nowrap}.qd-a small{font-size:min(var(--t-cap2),3.9vw);line-height:1.3;color:var(--fg2)}
.qd-ic{position:relative;display:block;width:30px;height:30px}.qd-ic .lu{display:block}.qd-ic .on,.qd-ic .stf{position:absolute;inset:0;opacity:0}
.qd-a.q-seen .on{color:var(--q-seen)}.qd-a.q-fav .on{color:#ff2d55}.qd-a.q-watch .on{color:var(--accent)}.qd-a.q-list .on{color:var(--q-list)}.qd-ic .stf{color:var(--q-star)}.qd-a.q-seen .on circle{fill:var(--bg);stroke:none}
.qd-a[aria-pressed=true]{color:var(--fg)}.qd-a[aria-pressed=true] b{font-weight:600}.qd-a[aria-pressed=true] .on,.qd-as .on{opacity:1}.qd-a[aria-pressed=true] .lu:first-child,.qd-as .lu:first-child{opacity:0}
.qd-a.rated .on{opacity:0!important}.qd-a.rated .stf{opacity:1}
.qd-a.pop .qd-ic{animation:qd-pop .38s var(--ease)}@keyframes qd-pop{0%{transform:scale(.6)}55%{transform:scale(1.18)}100%{transform:scale(1)}}
/* 開始：四個圖示第一次一個接一個亮，亮完就停 */
.qd-as b{color:var(--fg);font-weight:600}.qd-as.play .on{animation:qd-on .01s linear both}.qd-as.play .lu:first-child{animation:qd-on .01s linear reverse both}.qd-as.play .qd-ic{animation:qd-pop .38s var(--ease) both}@keyframes qd-on{from{opacity:0}to{opacity:1}}
.qd-as.play .qd-a:nth-child(1) *{animation-delay:.5s}.qd-as.play .qd-a:nth-child(2) *{animation-delay:1.15s}.qd-as.play .qd-a:nth-child(3) *{animation-delay:1.8s}.qd-as.play .qd-a:nth-child(4) *{animation-delay:2.45s}
.qd-st>.content{display:flex;flex-direction:column;justify-content:center;width:100%;max-width:520px;margin:0 auto;padding:var(--gap-m) var(--gut) calc(env(safe-area-inset-bottom) + 20px)}
.qd-st .ls-fan>i{box-shadow:0 0 0 2px rgba(13,13,16,.55)}.qd-st h2{margin:24px 0 var(--gap-xs);font-size:var(--t-h2);line-height:1.3}.qd-p{margin:0;font-size:var(--t-sub);line-height:1.5;color:var(--fg2)}
.qd-st .qd-as{margin:24px 0}.qd-who{margin-bottom:var(--gap-m)}.qd-who>b{display:block;margin-bottom:var(--gap-s);font-size:var(--t-foot);font-weight:600;color:var(--fg2)}.qd-who p{min-height:3em;margin:var(--gap-s) 0 0;font-size:var(--t-foot);line-height:1.5;color:var(--fg2)}
@media(max-height:620px){.qd-st .ls-fan{width:56%}.qd-st h2{margin-top:12px}.qd-st .qd-as{margin:12px 0}}
/* 一部一部：片名在標題列，海報近乎滿版＝螢幕扣掉標題列、按鈕；多的空間分到海報上面和按鈕下面 */
.qd-pg{height:100vh;height:100dvh;min-height:calc(430px*var(--fb));overflow:hidden;--qW:100vw;--qH:max(100dvh,430px*var(--fb));--qbarh:calc(env(safe-area-inset-top) + 64px*var(--fb));--qrow:calc(130px*var(--fb));--qroom:calc(var(--qH) - var(--qbarh) - var(--qrow) - env(safe-area-inset-bottom) - 20px);--qw:min(calc(100vw - 48px),calc(var(--qroom)*2/3),480px);--qfree:max(0px,calc(var(--qroom) - var(--qw)*1.5))}
.qd-pg>.content{display:flex;flex-direction:column;min-height:0;padding:0}.qd-pg>.bar{flex:none;height:var(--qbarh);padding-bottom:6px;padding-top:calc(env(safe-area-inset-top) + 6px)}.qd-pg .bar-right{min-width:56px;font-size:var(--t-foot);font-variant-numeric:tabular-nums}.qd-pg .back{min-width:56px;min-height:var(--h-tap);font-size:0}.qd-pg .bar-title .t{line-height:1.2;text-wrap:balance}@media(max-width:359px){.qd-pg .bar-title .t{font-size:var(--t-sub)}.qd-rp{margin:0 -8px}}.qd-pg .bar-title .t.long{font-size:var(--t-foot)}.qd-pg .bar-title .t.xlong{font-size:var(--t-cap2)}
#qk{flex:1;min-height:0;display:flex;flex-direction:column}
.qd-mid{position:relative;flex:1;min-height:0;width:var(--qW);margin:0 auto}
.qd-strip{display:flex;gap:10px;height:100%;padding:0 calc((var(--qW) - var(--qw))/2);overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;scrollbar-width:none;outline:none}.qd-strip::-webkit-scrollbar{display:none}
.qd-sl{flex:none;width:var(--qw);scroll-snap-align:center;scroll-snap-stop:always;display:flex;flex-direction:column;justify-content:flex-end}
.qd-po{flex:none;display:block;width:100%;aspect-ratio:2/3;border-radius:var(--r-box);overflow:hidden;background:var(--chip);box-shadow:0 0 0 1px rgba(255,255,255,.12),0 14px 44px rgba(0,0,0,.45);transition:opacity .25s}.qd-sl:not(.now) .qd-po{opacity:.45}.qd-po img{display:block;width:100%;height:100%;object-fit:cover}
.qd-sl h2{margin:0;font-weight:700;line-height:1.25}
.qd-nv{display:none;position:absolute;top:calc(100% - var(--qw)*.75 - 22px);width:44px;height:44px;border-radius:50%;background:rgba(28,28,32,.72);color:#fff;box-shadow:var(--sh-1);align-items:center;justify-content:center}.qd-nv.l{left:4px}.qd-nv.r{right:4px}.qd-nv[disabled]{visibility:hidden}.qd-nv .cv::before{width:10px;height:10px;border-width:2.2px}
@media(hover:hover) and (pointer:fine){.qd-nv{display:flex}}
@media(min-width:760px){.qd-nv{display:flex}.qd-nv.l{left:var(--gut)}.qd-nv.r{right:var(--gut)}.qd-strip{-webkit-mask:linear-gradient(90deg,transparent 0,#000 22%,#000 78%,transparent);mask:linear-gradient(90deg,transparent 0,#000 22%,#000 78%,transparent)}}
#qk.fin .qd-sl:not(.end){opacity:0}.qd-strip.nudge{animation:qd-nudge 1s .5s ease-in-out}@keyframes qd-nudge{0%,100%{transform:none}45%{transform:translateX(-36px)}}
.qd-foot{flex:none;width:100%;max-width:432px;min-height:calc(var(--qrow) - 10px);margin:0 auto;padding:10px var(--gut) 0;box-sizing:content-box;padding-bottom:calc(env(safe-area-inset-bottom) + 12px + var(--qfree)*.5)}.qd-foot{width:calc(100% - 2*var(--gut));max-width:400px}
.qd-acts .qd-ic,.qd-acts .qd-ic .lu{width:34px;height:34px}.qd-acts .qd-a{min-height:calc(78px*var(--fb));border-radius:var(--r-box)}.qd-acts .qd-a:active{opacity:.7}
#qk.fin .qd-acts,#qk.qd-pick .qd-acts,#qk:not(.fin) .qd-two,#qk.qd-pick .qd-msg:empty{display:none}.qd-two{display:flex;gap:var(--gap-s);padding-top:10px}.qd-two .btn{flex:1;margin:0;padding:14px 6px;white-space:nowrap}
.qd-msg{display:flex;align-items:center;flex-wrap:wrap;gap:0 6px;min-height:calc(28px*var(--fb));font-size:var(--t-foot);color:var(--fg2)}.qd-msg.bad{color:var(--red-t)}.qd-msg button{min-height:calc(28px*var(--fb));padding:0 var(--gap-xs);color:var(--accent);font-weight:600;white-space:nowrap}
/* 給分：在按鈕那一列原地換成 1～10（使用者要的，像 Letterboxd），不蓋到海報 */
.qd-rp{min-height:calc(78px*var(--fb));animation:qd-in .18s ease-out}.qd-rp .cm-pick{margin:0}@keyframes qd-in{from{opacity:0}}
.qd-rh{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-s);min-height:var(--h-m);font-size:var(--t-cap);color:var(--fg2)}.qd-rh span{flex:1}.qd-rh button{min-height:var(--h-m);color:var(--accent);font-size:var(--t-sub);font-weight:600;white-space:nowrap}.qd-rh .qd-cl{display:flex;align-items:center;justify-content:center;width:32px;margin-left:-8px;color:var(--fg)}
.qd-sl.end{width:min(calc(100vw - 32px),400px);margin-left:20px;overflow-y:auto;justify-content:flex-start;padding:var(--gap-m) 0;scrollbar-width:none}.qd-sl.end>*{flex:none}.qd-sl.end>:first-child{margin-top:auto}.qd-sl.end>:last-child{margin-bottom:auto}.qd-sl.end>p{margin:var(--gap-xs) 0 auto;font-size:var(--t-sub);color:var(--fg2)}.qd-sl.end h2{display:block;font-size:var(--t-h2)}
.qd-sum{display:flex;flex-wrap:wrap;gap:var(--gap-xs) var(--gap-m);margin:var(--gap-s) 0 var(--gap-m);font-size:var(--t-sub);color:var(--fg2)}.qd-sum span{display:flex;align-items:center;gap:var(--gap-xs)}.qd-sum b{color:var(--fg)}.qd-sum .q-seen .lu{color:var(--q-seen)}.qd-sum .q-seen circle{fill:var(--bg);stroke:none}.qd-sum .q-fav .lu{color:#ff2d55}.qd-sum .q-star .lu{color:var(--q-star)}.qd-sum .q-watch .lu{color:var(--accent)}.qd-sum .q-list .lu{color:var(--q-list)}
.qd-got{display:grid;grid-template-columns:repeat(5,1fr);gap:var(--gap-note) var(--gap-s)}.qd-got button{min-width:0;text-align:center;font-size:var(--t-cap);color:var(--fg2)}.qd-got img{display:block;width:100%;aspect-ratio:2/3;object-fit:cover;border-radius:var(--r-sm);background:var(--chip);margin-bottom:var(--gap-xs)}.qd-got em{display:flex;align-items:center;justify-content:center;gap:var(--gap-xs);min-height:18px;font-style:normal;white-space:nowrap}.qd-got .lu{color:#ff2d55}
.fs2 .qd-pg{--qrow:calc(138px*var(--fb))}.fs2 .qd-pg .bar-title .t{font-size:var(--t-foot)}.fs2 .qd-pg .bar-title .t.long,.fs2 .qd-pg .bar-title .t.xlong{font-size:12px}.fs2 .qd-got{grid-template-columns:repeat(3,1fr)}
@media(max-height:500px){.qd-pg{min-height:500px;--qH:500px}}
@media(prefers-reduced-motion:reduce){.qd-pg *,.qd-st *{animation:none!important;transition:none!important}}
/* 加入片單：建立新的那幾格 */
.la-new{display:grid;gap:var(--gap-note);margin-top:var(--gap-note)}.la-new .field{margin:0;background:var(--chip)}.la-new .btn,.la-new .seg{margin:0}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.cm-star:active{transform:scale(.9)}
.item.long{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 28px);transform:translateX(-50%);z-index:20;background:rgba(40,40,44,.92);color:#fff;
 padding:10px 18px;border-radius:22px;font-size:var(--t-sub);pointer-events:none;animation:toast 1.8s ease forwards;
 /* 寬度照文字長度，最多到螢幕寬扣兩邊外緣：不設的話，left:50% 會讓它最寬只有半個螢幕，短短一句也被折成兩行 */
 width:max-content;max-width:calc(100vw - var(--gut) * 2);box-sizing:border-box;text-align:center}
.toast.act{bottom:calc(env(safe-area-inset-bottom) + 84px);display:flex;align-items:center;gap:14px;padding:0 6px 0 18px;min-height:44px;pointer-events:auto}
.toast.act button{display:flex;align-items:center;justify-content:center;height:var(--h-s);padding:0 12px;border-radius:var(--r-full);color:#64a8ff;font-size:var(--t-sub);font-weight:700}
/* 網頁版底部有分頁列：提示浮在分頁列上方，不要疊在上面 */
body:has(.tabbar) .toast{bottom:calc(max(calc(env(safe-area-inset-bottom) - 12px),12px) + 76px)}
body:has(.tabbar) .toast.act{bottom:calc(max(calc(env(safe-area-inset-bottom) - 12px),12px) + 132px)}
/* 手機 App 換新版的進度（web/shim.ts 的「手機 App 換新版」）：浮在頁籤列上方；沒有頁籤列的頁（表單、滿版）和示範時不出現 */
.lv{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(max(calc(env(safe-area-inset-bottom) - 12px),12px) + 70px*var(--fb));z-index:9;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;column-gap:12px;
 width:max-content;min-width:200px;max-width:calc(100vw - 2*var(--gut));min-height:44px;padding:6px 18px;border-radius:22px;overflow:hidden;line-height:1.35;background:rgba(40,40,44,.94);color:#fff;font-size:var(--t-sub);animation:lvin .25s ease-out}
.lv span{flex:0 1 auto;min-width:0}
.lv b{font-weight:600;font-variant-numeric:tabular-nums}
.lv.done{padding-right:6px}
.lv button{display:flex;align-items:center;justify-content:center;min-height:var(--h-s);padding:0 12px;border-radius:var(--r-full);color:#64a8ff;font-size:var(--t-sub);font-weight:700;flex:none;white-space:nowrap}
.lv-bar,.lv-go{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,.18)}
.lv-bar i{display:block;height:100%;background:#64a8ff;transform:scaleX(0);transform-origin:left;transition:transform .25s ease-out}
.lv-go{background:linear-gradient(90deg,transparent,#64a8ff,transparent) 0/50% 100% no-repeat,rgba(255,255,255,.18);animation:lvgo 1.1s linear infinite}
@keyframes lvin{from{opacity:0;transform:translate(-50%,8px)}}
@keyframes lvgo{from{background-position:-100% 0,0 0}to{background-position:200% 0,0 0}}
body:not(:has(.tabbar)) .lv,body:has(.tour) .lv{display:none}
body:has(.tabbar):has(.lv) .toast{bottom:calc(max(calc(env(safe-area-inset-bottom) - 12px),12px) + 132px)}
body:has(.tabbar):has(.lv) .toast.act{bottom:calc(max(calc(env(safe-area-inset-bottom) - 12px),12px) + 188px)}
@media(prefers-reduced-motion:reduce){.lv,.lv-go{animation:none}.lv-bar i{transition:none}}
@keyframes toast{0%{opacity:0;transform:translate(-50%,8px)}12%,75%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}
.loading,.empty{text-align:center;color:var(--fg2);padding:72px 20px;white-space:pre-line}
/* 上面已經有一列「在全部裡找」：空狀態往上靠，落在那一列和底部分頁列中間 */
.empty-near .empty{padding:36px 20px}
.empty .big{font-size:44px;margin-bottom:8px}
/* 觀影紀念票：預覽圖置中，不超過螢幕六成高；回報頁的色票小圓點、要附的照片縮圖 */
.stub-pv{display:flex;justify-content:center;margin:var(--gap-s) 0}
.stub-pv img{display:block;max-width:100%;max-height:60vh;border-radius:var(--r-ctl)}
.stub-dot{flex:none;width:14px;height:14px;border-radius:50%;border:1px solid var(--line);margin-right:6px}
.nt-form.stub-up{display:flex;align-items:center;gap:var(--gap-s);padding:var(--inset)}
/* 回報頁：要附的照片（點一下抓顏色）、抓到的位置、抓到的顏色 */
.stub-pk{padding:var(--inset) var(--inset) 0}
.stub-ph{position:relative;display:flex;justify-content:center;width:fit-content;max-width:100%;margin:0 auto;cursor:crosshair}
.stub-ph img{display:block;max-width:100%;max-height:300px;border-radius:var(--r-md)}
.stub-mk{position:absolute;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1.5px #000;pointer-events:none}
.stub-got{display:flex;align-items:center;gap:6px;margin:var(--gap-s) 0 0;font-size:var(--t-foot);color:var(--fg2)}
.stub-got[hidden],.stub-mk[hidden]{display:none}
.stub-got i{flex:none;width:16px;height:16px;border-radius:50%;border:1px solid var(--line)}
.stub-got b{color:var(--fg);font-weight:600}
/* 揪人看 */
.mt-by{display:flex;align-items:center;gap:var(--gap-note);margin-top:var(--gap-s);padding:4px var(--inset)}
.mt-by .av{flex:none;width:44px;height:44px;font-size:22px}
.mt-by .ico{flex:none;width:28px;color:var(--accent-c)}
.mt-by b{display:block;font-size:var(--t-h3);font-weight:700;line-height:1.3;overflow-wrap:anywhere}
.mt-by div>span{display:block;margin-top:2px;font-size:var(--t-sub);line-height:1.45;color:var(--fg2);overflow-wrap:anywhere}
.mt-set .done-ok{color:var(--green-t)}
.mt-n{flex:none;font-size:var(--t-body);font-weight:700}
.mt-bad{color:var(--red-t)!important}
.mt-row .sub{display:block;overflow:visible;overflow-wrap:anywhere}
.mt-go{margin-top:var(--gap-m)}
.done-hd{padding:14px var(--inset);border-bottom:1px solid var(--line)}
.done-ok{color:var(--green,#34c759);font-size:var(--t-foot);font-weight:600;margin-bottom:4px}
.done-t{font-size:var(--t-h3);font-weight:700;line-height:1.3;margin-bottom:4px}
.done-l{color:var(--fg2);font-size:var(--t-sub);line-height:1.45}
.dnd-tip{padding:14px var(--inset);font-size:var(--t-sub);line-height:1.5}
.dnd-tip p{margin:0;color:var(--fg2)}
.dnd-tip ol{margin:var(--gap-s) 0;padding-left:1.4em}
.clap{display:block;width:60px;height:56px;margin:0 auto 14px;overflow:visible}
.clap-d{fill:#3a3a3c}.clap-w{fill:#f2f2f7}
@media(prefers-color-scheme:dark){.clap-d{fill:#48484a}}
.clap-p{fill:var(--orange);stroke:var(--orange);stroke-width:3;stroke-linejoin:round}
.clap-arm,.clap-base,.clap-p{transform-box:view-box;transform-origin:7px 18px;animation:clap 1.8s infinite}
.clap-base{animation-name:clapbase}
.clap-p{transform-origin:32px 44px;animation-name:clapplay}
/* 瀏覽器自己的下拉重新整理也一樣：不是資料頁（沒有 data-ptr）、或有視窗蓋著的時候關掉 */
html:not(:has(.page[data-ptr])),html:not(:has(.page[data-ptr])) body,html:has(.sh-bg,.dlg-bg,.sheet,.cmp),html:has(.sh-bg,.dlg-bg,.sheet,.cmp) body,
html:has([data-still]),html:has([data-still]) body,html:has(.mb-full),html:has(.mb-full) body{overscroll-behavior-y:none}
/* 往下拉：三格底片（使用者要換掉倒數片頭，2027-01-01）。拉的時候中間一格先出現、左右兩格滑出來，拉夠了中間變主題色；更新時一格一格往左走 */
html.pt,html.pt body,html.pt #root{overscroll-behavior-y:none} /* 停在最上面時關掉手機自己的回彈：不然標題列會跟著掉下來，跟下面這個動畫疊成兩次 */
.ptr{--pt-e:cubic-bezier(.2,.8,.2,1);position:fixed;left:0;right:0;z-index:4;height:0;overflow:hidden;pointer-events:none}
.ptr i{position:absolute;left:50%;top:50%;width:14px;height:20px;margin:-10px 0 0 -7px;border-radius:var(--r-xs);background:var(--fg);opacity:0}
.ptr .f0{transform:scale(calc(.5 + .5*var(--q,0)));opacity:calc(.5*var(--q,0));transition:background-color .15s,opacity .15s}
.ptr .f1{transform:translateX(calc(18px*var(--s,0))) scale(.7);opacity:calc(.28*var(--s,0))}
.ptr .f2{transform:translateX(calc(-18px*var(--s,0))) scale(.7);opacity:calc(.28*var(--s,0))}
.ptr.on .f0{background:var(--accent);opacity:1}.ptr.on:not(.go) .f0{animation:ptpop .28s ease-out}
.ptr.go i{animation:pt3 .8s cubic-bezier(.5,0,.2,1) infinite}
.ptr.go .f1{animation-name:pt1}.ptr.go .f0{animation-name:pt0}.ptr.go .f2{animation-name:pt2}
@keyframes ptpop{50%{transform:scale(1.2)}}
@keyframes pt3{0%,12%{transform:translateX(36px) scale(.5);opacity:0}100%{transform:translateX(18px) scale(.7);opacity:.28}}
@keyframes pt1{0%,12%{transform:translateX(18px) scale(.7);opacity:.28;background-color:var(--fg)}100%{transform:none;opacity:1;background-color:var(--accent)}}
@keyframes pt0{0%,12%{transform:none;opacity:1;background-color:var(--accent)}100%{transform:translateX(-18px) scale(.7);opacity:.28;background-color:var(--fg)}}
@keyframes pt2{0%,12%{transform:translateX(-18px) scale(.7);opacity:.28}100%{transform:translateX(-36px) scale(.5);opacity:0}}
@keyframes ptdim{50%{opacity:.35}}
@media(prefers-reduced-motion:reduce){.ptr.on:not(.go) .f0,.ptr.go i{animation:none}.ptr.go .f0{animation:ptdim 1.6s ease-in-out infinite}}
@keyframes clap{0%{transform:rotate(0);animation-timing-function:cubic-bezier(.3,0,.2,1)}34%,44%{transform:rotate(-26deg);animation-timing-function:cubic-bezier(.6,0,1,.7)}53%{transform:rotate(0);animation-timing-function:ease-out}60%{transform:rotate(-5deg);animation-timing-function:ease-in}67%,100%{transform:rotate(0)}}
@keyframes clapbase{0%,52%{transform:none}56%{transform:translateY(2px)}67%,100%{transform:none}}
@keyframes clapplay{0%,52%{transform:none}58%{transform:scale(1.22)}74%,100%{transform:none}}
.content.fade-in{animation:fadein .18s ease-out}
@keyframes fadein{from{opacity:0}to{opacity:1}}
.skel{margin:10px 14px;border-radius:var(--r-card);background:var(--card);overflow:hidden;position:relative}
.skel i{display:block;height:13px;margin:14px 16px;border-radius:var(--r-sm);background:var(--chip)}
.skel i:nth-child(1){width:46%}.skel i:nth-child(2){width:78%}.skel i:nth-child(3){width:60%}
.skel::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(127,127,127,.12) 50%,transparent 70%);transform:translateX(-100%);animation:skel 1.2s ease-in-out infinite}
@keyframes skel{to{transform:translateX(100%)}}
.content.busy>*{opacity:.45;transition:opacity .15s}
.seg{position:relative;display:flex;margin:10px 0 0;padding:3px;border-radius:var(--r-box);background:var(--chip)}
.seg-thumb{position:absolute;top:3px;bottom:3px;left:3px;width:calc((100% - 6px)/var(--n));border-radius:9px;background:var(--card);box-shadow:0 1px 3px rgba(0,0,0,.18);transform:translateX(calc(var(--i)*100%));transition:transform var(--d-move) var(--ease)}
@media(prefers-color-scheme:dark){.seg{background:var(--card)}.seg-thumb{background:#48484a}}
.seg button{position:relative;z-index:1;flex:1 1 0;min-width:0;padding:8px 2px;text-align:center;font-size:clamp(15px,var(--t-sub),5vw);font-weight:600;color:var(--fg2);white-space:nowrap;transition:color .18s}
.seg button.on{color:var(--fg)}
.seg.tight .seg-n{display:none}
.pre-row .seg{flex:none;width:172px;margin:0;background:var(--chip)}
.seg-dot{display:inline-block;width:7px;height:7px;margin-left:5px;border-radius:50%;background:var(--accent);vertical-align:2px}
.field.mag{padding-left:40px;background-repeat:no-repeat;background-position:13px 50%;background-size:18px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%238e8e93' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='8.5' cy='8.5' r='5.5'/%3E%3Cpath d='M13 13l4.5 4.5'/%3E%3C/svg%3E")}
input.field.mag[placeholder]:not([inputmode]):not(:placeholder-shown){background-position:13px 50%,right 11px center;background-size:18px,20px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%238e8e93' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='8.5' cy='8.5' r='5.5'/%3E%3Cpath d='M13 13l4.5 4.5'/%3E%3C/svg%3E"),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Ccircle cx='10' cy='10' r='9' fill='%238e8e93' fill-opacity='.55'/%3E%3Cpath d='M6.8 6.8l6.4 6.4M13.2 6.8l-6.4 6.4' stroke='%23fff' stroke-opacity='.9' stroke-width='1.8' stroke-linecap='round'/%3E%3C/svg%3E")}
.fd-note.rv{animation:fadein .18s ease-out}
/* 設定的「文字大小」 */
.tz-row .item:last-child{border-bottom:1px solid var(--line)}
.tz{padding:14px var(--inset)}.tz b{display:block;font-size:var(--t-body);font-weight:600}.tz span{display:block;margin-top:2px;font-size:var(--t-foot);color:var(--fg2)}.tz p{margin:8px 0 0;font-size:var(--t-sub);line-height:1.6}
/* 文字放大時換排法（web/shim.ts 的 __fs）：放不下的換短字、換行，不把字切掉 */
.fs1 .hero-talk.zero .tk-l{display:none}.fs1 .hero-talk.zero .tk-s{display:inline}
.fs1 .pf-btns .pf-btn .lg{display:none}.fs1 .pf-btns .pf-btn .sm{display:inline}
.fs2 .trailer .lg{display:none}.fs2 .trailer .sm{display:inline}
.fs2 .cn-head:not(.sr-head){position:relative;flex-wrap:wrap;gap:2px 8px;padding-right:22px}.fs2 .cn-head:not(.sr-head) b,.fs2 .cn-head:not(.sr-head) span{flex:1 0 100%;white-space:normal}.fs2 .cn-head:not(.sr-head) i{position:absolute;right:0;top:0}
.fs2 .item .sub.segs span{overflow-wrap:anywhere}.fs2 .hl>.nw{white-space:normal}.fs2 .hero-stream{white-space:normal}
.fs2 .me-q b{font-size:max(13px,min(var(--t-foot),4.6vw))}
@media(max-width:359px){.fs2 .pf-fol{column-gap:12px}.fs2 .pf-fol>*{font-size:var(--t-cap);padding:12px 6px;margin:-12px -6px}.fs2 .pf-nums{margin-top:16px}.fs2 .pf-nums .pf-stat b{font-size:var(--t-cap)}.fs2 .item .rank{width:26px;font-size:17px}.fs2 .item .rank.d3{font-size:13px}.fs2 .item .rank.d4{font-size:11px}.fs2 .hero-talk{padding:0 4px}.fs2 .hero-talk.zero svg{display:none}.fs2 .pf-btns .pf-btn:not(.icon):not(.so-btn){flex:1 1 auto;padding:0 6px}}
.fs1 .bar-title .t.t-tail{flex-wrap:wrap}.fs1 .t-tail>span{max-width:100%}
.fs1 .page:has(.hero-title) .bar-title .t{-webkit-line-clamp:1}.fs1 .page:has(.hero-title) .bar-title .s{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fs2 .us-main{flex-wrap:wrap;gap:0 10px}.fs2 .us-main>.us-name{flex:1;min-width:0}.fs2 .us-main>.us-sub{flex:1 0 100%;padding-left:42px}
.fs2 .iv-2 .pf-btn{padding:0 4px;white-space:normal;line-height:1.2}
@media(min-width:760px){.hwk-row{margin-left:0;margin-right:0;padding-left:var(--inset);padding-right:var(--inset)}.hwk-row.ppl{padding-left:calc(var(--inset) - var(--po))}.nq-days{margin:0;padding:0}} /* 寬螢幕：可以滑的那一排停在卡片邊緣，不凸出去（手機是滑到螢幕邊） */
@media(max-width:319px){.chips.tabs .chip .l{font-size:4.4vw}}
@media(prefers-reduced-motion:reduce){.sh.in,.dlg,.fp-m,.pf-menu{animation:none}.tg,.tg i{transition:none}.clap-arm,.clap-base,.clap-p,.skel::after,.content.fade-in,.fd-note.rv{animation:none}.clap-arm{transform:rotate(-14deg)}.seg-thumb,.seg button{transition:none}}
`;
var SHELL = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<style>${CSS}</style></head><body><div id="root"></div>
<script>
window.__pending=null;
// 只捲 #root 的時候（html.boxed）：把 window 的捲動位置、捲動、捲動事件都接到 #root，其他程式照舊用 window.scrollY／scrollTo／scroll 事件
window.__box=document.documentElement.classList.contains('boxed')?document.getElementById('root'):null;
window.__home=function(){}; // 整頁被鍵盤推歪時推回原位（只有 boxed 有作用：整頁本來就該停在 0）
(function(){var b=window.__box;if(!b)return;var raw=window.scrollTo.bind(window),y={configurable:true,get:function(){return b.scrollTop;}};
  Object.defineProperty(window,'scrollY',y);Object.defineProperty(window,'pageYOffset',y);
  window.scrollTo=window.scroll=function(x,t){if(x&&typeof x==='object')b.scrollTo(x);else b.scrollTo(0,t||0);};
  b.addEventListener('scroll',function(){window.dispatchEvent(new Event('scroll'));},{passive:true});
  window.__home=function(){raw(0,0);};
  window.__toTop=function(){b.scrollTo({top:0,behavior:'smooth'});};})(); // App：點螢幕最上面的狀態列（ios-app 的 MainViewController 呼叫）
// 記錄特典的海報牆：換語言（g）時，只改每一格要不要顯示，不重畫整頁。換到別的語言時，已經選的還是算數（上面會寫已選幾張），只是暫時看不到
window.__gw=function(g){var w=document.getElementById('gw');if(!w)return;w.setAttribute('data-g',g);
  var lv=document.getElementById('gw-lang-v');if(lv)lv.value=g;var ls=document.querySelectorAll('#gw-langs .gw-l');for(var q=0;q<ls.length;q++){var on=ls[q].getAttribute('data-g')===g;ls[q].classList.toggle('on',on);ls[q].setAttribute('aria-checked',on?'true':'false');}
  w.querySelectorAll('.gw-i').forEach(function(x){var xg=x.getAttribute('data-g');x.style.display=xg==='mine'||g==='all'||xg===g?'':'none';});};
// 記特典：點圖（one = 編輯，只能選一張；新增最多 10 張）、換類型／尺寸／影廳、選日期都只改畫面和隱藏欄位，不重畫整頁
window.__gwTap=function(b,one){var g=document.getElementById('gw');if(!g||b.classList.contains('busy')||b.classList.contains('bad'))return;var on=!b.classList.contains('on');
  if(on&&one)g.querySelectorAll('.gw-i.on').forEach(function(x){x.classList.remove('on');});else if(on&&g.querySelectorAll('.gw-i.on').length>=10)return;
  b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');__gwSync();};
window.__gwPick=function(b){var r=b.parentNode,v=b.getAttribute('data-v'),h=r.parentNode.querySelector('input[type=hidden]');
  r.querySelectorAll('.gw-c').forEach(function(x){var o=x===b;x.classList.toggle('on',o);x.setAttribute('aria-checked',o?'true':'false');});h.value=v;
  if(h.name==='kind'){document.getElementById('gw-size').style.display=v==='poster'?'':'none';var y=document.getElementById('gw-why');if(y)y.style.display='none';var w=document.getElementById('gw-wrap');
    if(w){w.setAttribute('data-k',v);if(v==='card'){w.querySelectorAll('.gw-i.on:not(.mine)').forEach(function(x){x.classList.remove('on');});__gwSync();}}}
  if(h.name==='size'){var t=document.getElementById('gw-sz');t.style.display=v==='other'?'':'none';if(v==='other')t.focus();}
  __gwCan();};
window.__gwDay=function(i){var l=i.parentNode,v=i.value,a=v.split('-'),y=new Date().getFullYear(),t=v?(Number(a[0])===y?'':a[0]+'/')+Number(a[1])+'/'+Number(a[2]):'';
  l.querySelector('.wt-text').textContent=v?t+'（'+'日一二三四五六'.charAt(new Date(v+'T00:00:00Z').getUTCDay())+'）':'選日期';l.classList.toggle('on',!!v);
  var s=document.getElementById('gw-see');if(s)s.textContent=s.getAttribute('data-t').replace('%',v?t:'沒有日期');__gwCan();};
// 照片還在上傳就按了右上角：捲到配圖下面那句說明、閃一下（等按下去的重畫做完）
window.__gwWait=function(){setTimeout(function(){var n=document.getElementById('gw-n');if(!n)return;n.classList.remove('flash');void n.offsetWidth;n.classList.add('flash');n.scrollIntoView({block:'center',behavior:'smooth'});},150);};
// 右上角的按鈕要不要變淡：還沒選類型、或編輯時什麼都沒改（跟 giftFormView 的 sig 同一種寫法）；改過沒存的時候不自動換新版
window.__gwCan=function(){var f=document.getElementById('gw-form');if(!f)return;var v={};document.querySelectorAll('#root input[name]').forEach(function(i){v[i.name]=i.value;});var t=function(x){return String(x||'').trim();},p=v.kind==='poster';
  var sig=[v.kind||'',p?v.size||'':'',p&&v.size==='other'?t(v.sizeText):'',v.hall||'',t(v.name),t(v.cinema),v.d||'',v.img||'',(v.img||'').indexOf('i.ibb.co')>=0?v.share||'':''].join('|');
  var ch=(v.busy||'0')!=='0'||sig!==f.getAttribute('data-sig'),b=document.querySelector('#root .bar-save');if(b)b.classList.toggle('off',!v.kind||(v.busy||'0')!=='0'||(!!f.getAttribute('data-edit')&&!ch));
  if(ch)f.setAttribute('data-hold','1');else f.removeAttribute('data-hold');};
// 上傳到一半的格子不在 App 畫的內容裡：重畫前先拿下來、畫好再放回去（同一張表單才放）
var gwKept=null;function gwHold(){var g=document.getElementById('gw'),f=document.querySelector('.gw-up');gwKept=null;if(!g||!f)return;var a=[].slice.call(g.querySelectorAll('.gw-i.busy,.gw-i.bad'));if(!a.length)return;a.forEach(function(x){x.remove();});gwKept={k:f.getAttribute('data-m'),a:a};}
function gwBack(){var x=gwKept;gwKept=null;if(!x)return;var g=document.getElementById('gw'),f=document.querySelector('.gw-up');if(!g||!f||f.getAttribute('data-m')!==x.k)return;for(var i=x.a.length-1;i>=0;i--)g.insertBefore(x.a[i],g.firstChild);__gwSync();}
// 記錄特典：上傳自己拍的照片。先在手機縮成長邊 1280px 的 JPEG（重新畫一次，拍攝地點等資訊就不會帶上去），再交給伺服器轉存 ImgBB。
// 每張照片在最前面多一格（顯示進度），傳好就選起來
window.__gwSync=function(){var g=document.getElementById('gw');if(!g)return;var a=[],u=[],busy=0,own=0;g.querySelectorAll('.gw-i').forEach(function(x){var p=x.getAttribute('data-p'),on=x.classList.contains('on');if(x.classList.contains('busy'))busy++;else if(p){if(on)a.push(p);if(x.classList.contains('own')){u.push(p);if(on)own++;}}});
  var set=function(id,v){var e=document.getElementById(id);if(e)e.value=v;};set('gw-img',a.join(','));set('gw-ups',u.join(','));set('gw-busy',String(busy));
  var s=document.getElementById('gw-share-row');if(s)s.style.display=own||busy?'':'none';
  var n=document.getElementById('gw-n');if(n)n.textContent=busy?'照片上傳中，傳好才能存。':a.length>1?'已選 '+a.length+' 張，會記成 '+a.length+' 件':'';__gwCan();};
window.__gwUp=function(inp){var g=document.getElementById('gw'),up=inp.closest('.gw-up');if(!g||!up)return;var pick=up.getAttribute('data-pick')||'',one=!!up.getAttribute('data-one');
  var files=Array.prototype.slice.call(inp.files||[],0,10);inp.value='';var q=__gwUp.q||(__gwUp.q=[]);
  // 上一次離開頁面時還卡著的（那一格已經不在畫面上）：清掉，不要擋住這一次
  for(var qi=q.length-1;qi>=0;qi--)if(!q[qi].t.isConnected)q.splice(qi,1);__gwUp.live=(__gwUp.live||[]).filter(function(x){return x.isConnected;});__gwUp.on=__gwUp.live.length;
  // 每張先放一格（排隊中），最多同時傳 3 張，其他排隊
  files.forEach(function(f){
    var t=document.createElement('button');t.type='button';t.className='gw-i mine own busy';t.setAttribute('data-g','mine');t.setAttribute('aria-label','自己上傳的照片');
    var im=document.createElement('img');im.alt='';var src=URL.createObjectURL(f);im.src=src;t.appendChild(im);
    var tag=document.createElement('span');tag.className='gw-mine';tag.textContent='我的照片';t.appendChild(tag);
    var ov=document.createElement('span');ov.className='gw-ov';ov.textContent='等待上傳…';t.appendChild(ov);
    g.insertBefore(t,g.firstChild);q.push({t:t,ov:ov,src:src});});
  __gwSync();
  var run=function(){if((__gwUp.on||0)>=3)return;var it=q.shift();if(!it)return;__gwUp.on=(__gwUp.on||0)+1;var t=it.t,ov=it.ov,over=0;__gwUp.live.push(t);
    var next=function(){if(over)return;over=1;clearTimeout(wd);__gwUp.live=__gwUp.live.filter(function(x){return x!==t;});__gwUp.on=__gwUp.live.length;__gwSync();run();};
    // 最多等 60 秒：伺服器或圖床沒回應就當失敗，換下一張（不會整排卡住）
    var xr=null,wd=setTimeout(function(){if(xr)try{xr.abort();}catch(e){}fail('等太久沒回應');},60000);
    var fail=function(msg){if(over)return;t.classList.remove('busy');t.classList.add('bad');ov.textContent=msg+'，點一下移除';t.onclick=function(){t.remove();__gwSync();};next();};
    var img=new Image();img.onerror=function(){fail('讀不到這張照片');};
    img.onload=function(){
      var k=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);var data=c.toDataURL('image/jpeg',0.8);
      var tok='';try{tok=localStorage.getItem('ms:sync-token')||'';}catch(e){}
      var x=new XMLHttpRequest();xr=x;x.open('POST',(window.__api||'')+'/api/social/gift-upload');x.setRequestHeader('content-type','application/json');
      x.upload.onprogress=function(e){if(e.lengthComputable)ov.textContent=e.loaded>=e.total?'處理中…':'上傳中 '+Math.round(e.loaded/e.total*100)+'%';};
      x.onerror=function(){fail('網路不穩，上傳失敗');};
      x.onload=function(){if(over)return;var d=null;try{d=JSON.parse(x.responseText);}catch(e){}
        if(x.status===200&&d&&d.url){t.setAttribute('data-p',d.url);t.classList.remove('busy');ov.remove();
          var gg=t.parentNode;if(gg){if(one)gg.querySelectorAll('.gw-i.on').forEach(function(z){z.classList.remove('on');});if(gg.querySelectorAll('.gw-i.on').length<10)t.classList.add('on');}t.setAttribute('onclick',pick);next();}
        else fail(x.status===429?'今天上傳太多張了':x.status===503||(d&&d.error==='host refused')?'圖床暫時不能用':x.status===401?'要先登入':x.status===413?'照片太大':x.status===504?'圖床沒回應':'上傳失敗');};
      var sh=document.getElementById('gw-share');ov.textContent='上傳中 0%';x.send(JSON.stringify({token:tok,img:data,m:up.getAttribute('data-m')||'',share:!sh||sh.value==='1'}));};
    img.src=it.src;run();};
  run();};
// 記錄特典：檢舉別人分享的照片（先問一次）。送出後這一格就收起來，不會再選到
window.__gwRep=function(t){if(!t||!confirm('檢舉這張照片？管理員會來看。'))return;var tok='';try{tok=localStorage.getItem('ms:sync-token')||'';}catch(e){}
  fetch((window.__api||'')+'/api/social/upload-report',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:tok,url:t.getAttribute('data-p')})}).then(function(r){if(r.ok){t.remove();__gwSync();}else alert('檢舉沒有送出，請再試一次');},function(){alert('檢舉沒有送出，請再試一次');});};
// 影城建議清單（記錄特典的「領取影城」）：輸入框的 data-list 放 [名稱, 縣市＋區, 別名]，打字就在下面列出符合的（最多 8 間），點了填進去
window.__cinSug=function(inp){var box=document.getElementById('gw-sug');if(!box)return;
  var norm=function(t){return String(t||'').toLowerCase().split('臺').join('台').split(' ').join('').split('_').join('');};
  var q=norm(inp.value);box.innerHTML='';if(!q)return;
  var list=[];try{list=JSON.parse(inp.getAttribute('data-list')||'[]');}catch(e){}
  var hit=[],rest=[];for(var i=0;i<list.length;i++){var n=norm(list[i][0]);if(n===q){hit=[];rest=[];break;}
    if(n.indexOf(q)>=0)hit.push(list[i]);else if(norm(list[i][1]+list[i][2]).indexOf(q)>=0)rest.push(list[i]);}
  hit.concat(rest).slice(0,8).forEach(function(c){var b=document.createElement('button');b.type='button';b.className='sg-i';
    var t=document.createElement('b');t.textContent=c[0];var s=document.createElement('span');s.textContent=c[1];b.appendChild(t);b.appendChild(s);
    b.onclick=function(){inp.value=c[0];box.innerHTML='';if(window.__gwCan)__gwCan();};box.appendChild(b);});};
function send(id){var vals={};
  document.querySelectorAll('input[name],select[name],textarea[name]').forEach(function(i){vals[i.name]=i.value;});
  if(window.__pending){var f=window.__pending;window.__pending=null;f(JSON.stringify({id:id,vals:vals,y:window.scrollY}));}}
// 長按 0.5 秒：觸發 data-long，並取消接下來的點擊
var lp=null,lpFired=false,lx=0,ly=0;
document.addEventListener('touchstart',function(e){var el=e.target.closest('[data-long]');lpFired=false;if(!el)return;
  var t=e.touches[0];lx=t.clientX;ly=t.clientY;
  lp=setTimeout(function(){lp=null;lpFired=true;send(el.getAttribute('data-long'));},500);},{passive:true});
document.addEventListener('touchmove',function(e){if(!lp)return;var t=e.touches[0];if(Math.abs(t.clientX-lx)>8||Math.abs(t.clientY-ly)>8){clearTimeout(lp);lp=null;}},{passive:true});
document.addEventListener('touchend',function(){if(lp){clearTimeout(lp);lp=null;}});
document.addEventListener('contextmenu',function(e){if(e.target.closest('[data-long]'))e.preventDefault();});
// 功能示範：依序把畫面上的幾個地方打亮（周圍變暗、外框閃動），旁邊一張說明卡，按「下一步」往下走。
// steps = [{sel, title, text, tap, fixed, x}]；x = 在可以左右滑的那一排裡，先捲到看得到；sel 在目前最上面那一頁裡找（fixed 的在整個畫面找）。第一步的目標不在畫面上就不開始（回傳 false）
window.__tour=function(steps){if(document.querySelector('.tour,.bx-un'))return false;
  var find=function(s){var pg=document.querySelectorAll('.page'),root=s.fixed?document:(pg[pg.length-1]||document),all=root.querySelectorAll(s.sel);
    for(var k=0;k<all.length;k++){var r=all[k].getBoundingClientRect();if(r.width>0&&r.height>0)return all[k];}return null;};
  if(!find(steps[0]))return false;
  var el=function(c,t){var x=document.createElement(t||'div');x.className=c;return x;};
  var w=el('tour'),hole=el('tour-hole'),tip=el('tour-tip'),tb=el('','b'),tp=el('','p'),foot=el('tour-foot'),dots=el('tour-dots'),skip=el('tour-skip','button'),next=el('tour-next','button'),tap=el('tour-tap');
  w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-label','功能示範');skip.type=next.type='button';skip.textContent='略過';
  steps.forEach(function(){dots.appendChild(el('','i'));});foot.appendChild(dots);foot.appendChild(skip);foot.appendChild(next);tip.appendChild(tb);tip.appendChild(tp);tip.appendChild(foot);w.appendChild(hole);w.appendChild(tip);
  var i=0,timer=0,done=function(){clearInterval(timer);w.remove();};
  var place=function(){var s=steps[i],t=find(s);if(!t){done();return;}var r=t.getBoundingClientRect(),pad=6,vh=window.innerHeight;
    hole.style.left=(r.left-pad)+'px';hole.style.top=(r.top-pad)+'px';hole.style.width=(r.width+pad*2)+'px';hole.style.height=(r.height+pad*2)+'px';
    var th=tip.offsetHeight,below=r.bottom+pad+14,above=r.top-pad-14-th;tip.style.top=Math.max(12,(below+th<=vh-12?below:above>=12?above:vh-th-12))+'px';};
  var show=function(){var s=steps[i],t=find(s);if(!t){done();return;}tb.textContent=s.title;tp.textContent=s.text;next.textContent=i===steps.length-1?'知道了':'下一步';skip.style.display=i===steps.length-1?'none':'';
    for(var k=0;k<dots.children.length;k++)dots.children[k].className=k===i?'on':'';
    if(s.tap)hole.appendChild(tap);else tap.remove();
    if(!s.fixed){var r=t.getBoundingClientRect();if(s.x||r.top<80||r.bottom>window.innerHeight-260)t.scrollIntoView({block:'center',inline:s.x?'center':'nearest',behavior:'smooth'});}
    place();};
  skip.onclick=done;next.onclick=function(){if(i>=steps.length-1){done();return;}i++;show();};
  document.body.appendChild(w);show();timer=setInterval(place,120);return true;};
// 看一枚徽章／解鎖動畫（main.tsx 的 badgeOpen、badgeDue 叫的）：蓋在整頁上面，不在 #root 裡，頁面重畫不會打斷它。3D 用到才下載（window.__b3，web/shim.ts）；還沒下載好先放照片，不支援 3D 就一直是照片。
// o：id、date、who 背面刻的暱稱、un 播解鎖動畫、dark 還沒拿到、lit 亮幾顆珠子、pic 照片或剪影、kind／name／text 文字、clip 可以做分享影片（{films 片名，空的 = 不能放片名, file 檔名, use 計次}）、btns [{t, f, cell}]（cell = 按了飛回收藏盒的那一格）、end 關掉時
window.__badge=function(o){if(document.querySelector('.bx-un'))return false;
  var calm=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches),shut=false,c3=null,play=!!o.un,T0=0;
  var w=document.createElement('div');w.className='bx-un'+(o.un?' wait':'');w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-label',(o.un?'拿到徽章：':'')+o.name);w.setAttribute('data-hold','1');
  w.innerHTML='<button type="button" class="bx-sk">'+(o.un?'略過':'關閉')+'</button><div class="bx-st">'+o.pic+'</div><div class="bx-tx" aria-live="polite"><span></span><b></b><p></p></div><div class="bx-bt"></div>';
  var q=function(s){return w.querySelector(s);},st=q('.bx-st'),tx=q('.bx-tx'),bt=q('.bx-bt'),sk=q('.bx-sk'),was=document.activeElement;
  tx.children[0].textContent=o.kind;tx.children[1].textContent=o.name;if(o.text)tx.children[2].textContent=o.text;else tx.children[2].remove();
  if(o.btns.length)o.btns.forEach(function(b){var x=document.createElement('button');x.type='button';x.textContent=b.t;x.onclick=function(){if(shut)return;if(b.cell){shut=true;b.f();home(b.cell);}else{close();b.f();}};bt.appendChild(x);});else if(!o.clip)bt.remove();
  // 分享影片：3D 準備好、這台能做影片才留著（先佔位子，畫面不會跳一下）
  var cb=null;if(o.clip){cb=document.createElement('button');cb.type='button';cb.textContent='分享影片';cb.style.visibility='hidden';bt.appendChild(cb);}
  var noclip=function(){if(cb)cb.remove();cb=null;if(!bt.children.length)bt.remove();};
  var gone=function(){clearTimeout(T0);if(pan)pan();if(c3)c3.close();w.remove();document.removeEventListener('keydown',key,true);if(was&&was.isConnected&&was.focus)was.focus({preventScroll:true});};
  var close=function(){if(shut)return;shut=true;gone();if(o.end)o.end();};
  var text=function(){w.classList.remove('wait');},done=function(){play=false;text();sk.textContent='關閉';};
  var skip=function(){if(!play)return close();if(c3)c3.skip();else done();};
  var key=function(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(pan)pan();else skip();return;}
    if(e.key==='Tab'){var f=[].slice.call((q('.bv')||w).querySelectorAll('button,canvas,video')).filter(function(x){return getComputedStyle(x).visibility!=='hidden';}),i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();}};
  // 分享影片：在這台裝置上做好、先看過再分享（使用者同意的樣子，2026-12）；片名預設不放
  var pan=null,clip=function(m){var p=document.createElement('div'),job=0,url='',blob=null,on=false,from=document.activeElement,S=c3&&c3.film,fs=o.clip.films;p.className='bv';p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');p.setAttribute('aria-label','分享影片');
    p.innerHTML='<div class="bv-c"><div class="bv-h"><button type="button" class="x">取消</button><b>分享影片</b><button type="button" class="go" style="visibility:hidden">分享</button></div><div class="bv-0">'+(fs?'<button type="button" class="bv-t" role="switch" aria-checked="false">放上片名<span class="tg"><i></i></span></button>':'')+'<button type="button" class="mk">製作影片</button></div><div class="bv-p" hidden><span></span><div class="pg-bar" role="progressbar" aria-label="影片進度" aria-valuemin="0" aria-valuemax="100"><i></i></div></div><video playsinline muted loop controls hidden aria-label="徽章影片預覽"></video><p role="status"></p></div>';
    var g=function(s){return p.querySelector(s);},x=g('.x'),go=g('.go'),v=g('video'),msg=g('p'),t=g('.bv-t');
    var step=function(k){var n=Math.round(k*100);g('.bv-p span').textContent='製作影片 '+n+'%';g('.pg-bar i').style.width=n+'%';g('.pg-bar').setAttribute('aria-valuenow',n);};
    pan=function(){pan=null;job++;v.pause();v.removeAttribute('src');if(url)URL.revokeObjectURL(url);p.remove();if(from&&from.isConnected)from.focus({preventScroll:true});};
    x.onclick=function(){if(pan)pan();};p.onclick=function(e){if(e.target===p&&!g('.bv-0').hidden&&pan)pan();};
    if(t)t.onclick=function(){on=!on;t.setAttribute('aria-checked',on);t.firstElementChild.classList.toggle('on',on);};
    g('.mk').onclick=function(){var me=++job;msg.textContent='';g('.bv-0').hidden=true;g('.bv-p').hidden=false;step(0);x.focus({preventScroll:true});if(o.clip.use)o.clip.use('bvideo');
      m.video(S,on?fs:null,function(k){if(me===job)step(k);},function(){return me!==job;},window.__vcodec).catch(function(){return null;}).then(function(b){if(me!==job)return;g('.bv-p').hidden=true;
        if(!b){g('.bv-0').hidden=false;msg.textContent='影片沒有做好，請再試一次。';return;}
        blob=b;url=URL.createObjectURL(b);v.src=url;v.hidden=false;v.play().catch(function(){});go.style.visibility='';x.textContent='關閉';go.focus({preventScroll:true});});};
    go.onclick=function(){if(!blob)return;ShareSheet.sendBlob(blob,o.clip.file).then(function(r){if(r==='fail')msg.textContent='這台裝置沒辦法分享影片。';else if(r==='saved')msg.textContent='影片存好了。';if(r!=='fail'&&r!=='cancel'&&o.clip.use)o.clip.use('bvshare');});};
    w.appendChild(p);x.focus({preventScroll:true});};
  // 飛回收藏盒的那一格：頁面可能還在讀，等那一格出現（最多 4 秒）；等不到就直接關掉
  var home=function(sel){var n=0;(function wait(){var c=document.querySelector(sel);if(!c&&n++<40)return setTimeout(wait,100);
      var fin=function(){gone();if(o.end)o.end();};
      if(!c||calm||!w.animate){fin();return;}
      var r=c.getBoundingClientRect(),vh=window.innerHeight;if(r.top<90||r.bottom>vh-90){window.scrollTo(0,Math.max(0,window.scrollY+r.top-vh/2+r.height/2));r=c.getBoundingClientRect();}
      var s=st.getBoundingClientRect(),x=r.left+r.width/2-s.left-s.width/2,y=r.top+r.height/2-s.top-s.height/2,inn=c.firstElementChild;
      if(inn)inn.style.visibility='hidden';if(c3)c3.face();[tx,bt,sk].forEach(function(e){e.style.visibility='hidden';});w.classList.add('fly');
      st.animate([{transform:'none'},{transform:'translate('+x+'px,'+y+'px) scale('+(r.width*1.03/s.width)+')'}],{duration:560,easing:'cubic-bezier(.5,0,.2,1)',fill:'both'}).onfinish=function(){if(inn)inn.style.visibility='';if(window.__tick)window.__tick();fin();if(c.isConnected)c.animate([{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:320});};})();};
  var start=function(m){return m.open(st,{id:o.id,date:o.date,who:o.who,dark:o.dark,lit:o.lit,gone:function(){st.classList.remove('on');c3=null;noclip();if(pan)pan();if(play)done();}}).then(function(c){if(shut||!w.isConnected){c.close();return;}c3=c;st.classList.add('on');if(cb)m.canVideo(window.__vcodec).then(function(y){if(!cb)return;if(!y||!c.film)return noclip();cb.style.visibility='';cb.onclick=function(){if(!shut&&!pan&&!play&&c3)clip(m);};});if(o.un&&!calm&&play)c.unlock(text,done);else{c.show();if(play)done();}});};
  sk.onclick=skip;
  var put=function(){if(w.isConnected)return;document.addEventListener('keydown',key,true);document.body.appendChild(w);sk.focus({preventScroll:true});};
  var load=window.__b3?window.__b3():Promise.reject();
  if(!o.un){put();load.then(start).catch(noclip);return true;}
  // 解鎖：先把 3D 準備好才蓋上來（最多等 6 秒，等不到就放照片）
  st.classList.add('on');Promise.race([load,new Promise(function(r,j){setTimeout(j,6000);})]).then(function(m){if(o.ok&&!o.ok()){shut=true;return;}put();return start(m);}).catch(function(){if(shut||(o.ok&&!w.isConnected&&!o.ok()))return;st.classList.remove('on');noclip();put();done();});
  return true;};
// 會員外框那一圈字：點大頭貼就順時針轉一把、慢慢減速，連點會越轉越快，照片跟著縮一下再彈回來（使用者定的，2026-12）；也可以用手撥字圈。轉過一格（12 度）震一下（window.__tick，web/shim.ts），放手有慣性，停下來後接回原本的慢慢自轉。
// 導覽那一頁整個圓都能轉；會員頁只有外圈能轉，中間照舊可以滑動頁面
(function(){
  var STEP=12,IDLE=6,KICK=1400,MAXV=3000,g=null,raf=0,cur=null,tp=null; // cur：正在慣性轉的那一圈；tp：手指按在大頭貼上、還不知道是點還是滑
  function deg(e){var m=/matrix\\(([^)]+)\\)/.exec(getComputedStyle(e).transform);if(!m)return 0;var p=m[1].split(',');return Math.atan2(+p[1],+p[0])*180/Math.PI;}
  function put(o,a){o.a=a;o.svg.style.transform='rotate('+a+'deg)';var k=Math.floor(a/STEP);if(k!==o.k){o.k=k;var n=performance.now();if(n-o.tick>28){o.tick=n;if(window.__tick)window.__tick();}}}
  function where(o,x,y){var b=o.el.getBoundingClientRect(),dx=x-b.left-b.width/2,dy=y-b.top-b.height/2;return{r:Math.sqrt(dx*dx+dy*dy)/(b.width/2),t:Math.atan2(dy,dx)*180/Math.PI};}
  function start(t,x,y){var el=t&&t.closest&&t.closest('.mb-ring');if(!el)return false;var o={el:el,svg:el.querySelector('svg'),tick:0,v:0},w=where(o,x,y);
    if(!o.svg||w.r>.95||(w.r<.52&&!el.closest('.mb-full')))return false;
    cancelAnimationFrame(raf);cur=null;var a=deg(o.svg);o.svg.style.animation='none';o.k=Math.floor(a/STEP);put(o,a);o.t=w.t;o.at=performance.now();g=o;return true;}
  function move(x,y){var o=g,w=where(o,x,y);if(w.r<.12){o.t=null;return;}if(o.t===null){o.t=w.t;return;}var d=w.t-o.t;if(d>180)d-=360;else if(d<-180)d+=360;
    var n=performance.now(),dt=Math.max(n-o.at,1)/1000;o.t=w.t;o.at=n;o.v=o.v*.6+Math.max(-1080,Math.min(1080,d/dt))*.4;put(o,o.a+d);}
  function rest(o){if(cur===o)cur=null;var a=((o.a%360)+360)%360;o.svg.style.transform='rotate('+a+'deg)';o.svg.style.animation='';o.svg.style.animationDelay=(-a/360*(360/IDLE))+'s';} // 接回 CSS 的自轉（60 秒一圈），角度不跳
  function end(){var o=g;g=null;if(!o)return;if(performance.now()-o.at>90)o.v=0;
    if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){rest(o);return;}
    o.drag=1.7;spin(o);}
  function spin(o){var last=performance.now();cancelAnimationFrame(raf);cur=o;
    (function step(){raf=requestAnimationFrame(function(n){if(!o.svg.isConnected){cur=null;return;}var dt=Math.max(0,Math.min(n-last,50))/1000;last=n;o.v*=Math.exp(-o.drag*dt);if(Math.abs(o.v)<IDLE*1.5){rest(o);return;}put(o,o.a+o.v*dt);step();});})();}
  // 點大頭貼
  function face(t){var a=t&&t.closest&&t.closest('.mb-ring .av');return a||null;}
  function press(a,x,y){tp={a:a,x:x,y:y,at:performance.now()};a.classList.add('dn');}
  function lift(){var p=tp;tp=null;if(p)setTimeout(function(){p.a.classList.remove('dn');},Math.max(0,90-(performance.now()-p.at)));return p;}
  function kick(a){var el=a.closest('.mb-ring'),svg=el&&el.querySelector('svg');if(!svg)return;
    if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){if(window.__tick)window.__tick();return;}
    var o=cur&&cur.svg===svg?cur:null;if(!o){o={el:el,svg:svg,tick:0,v:0};var d=deg(svg);svg.style.animation='none';o.k=Math.floor(d/STEP);put(o,d);}
    o.v=Math.min(MAXV,Math.max(0,o.v)+KICK);o.drag=4.3;spin(o);}
  document.addEventListener('touchstart',function(e){if(e.touches.length!==1){lift();if(g)end();return;}var f=face(e.target);if(f){press(f,e.touches[0].clientX,e.touches[0].clientY);return;}start(e.target,e.touches[0].clientX,e.touches[0].clientY);},{passive:true});
  document.addEventListener('touchmove',function(e){if(tp&&Math.abs(e.touches[0].clientX-tp.x)+Math.abs(e.touches[0].clientY-tp.y)>12){var p=lift();start(p.a,p.x,p.y);} // 按著滑：導覽那一頁照舊帶著字圈轉，會員頁讓它捲動
    if(!g)return;if(!g.el.isConnected){g=null;return;}if(e.cancelable)e.preventDefault();move(e.touches[0].clientX,e.touches[0].clientY);},{passive:false});
  document.addEventListener('touchend',function(e){var p=lift();if(p){if(e.cancelable)e.preventDefault();if(p.a.isConnected)kick(p.a);return;}end();},{passive:false});document.addEventListener('touchcancel',function(){lift();end();});
  document.addEventListener('mousedown',function(e){var f=e.button===0&&face(e.target);if(f){press(f,e.clientX,e.clientY);e.preventDefault();return;}if(e.button===0&&start(e.target,e.clientX,e.clientY))e.preventDefault();});
  document.addEventListener('mousemove',function(e){if(tp&&Math.abs(e.clientX-tp.x)+Math.abs(e.clientY-tp.y)>12){var p=lift();start(p.a,p.x,p.y);}if(g)move(e.clientX,e.clientY);});
  document.addEventListener('mouseup',function(){var p=lift();if(p){if(p.a.isConnected)kick(p.a);return;}end();});
})();
// 往下拉重新整理（只有手機 App 和加到主畫面的：瀏覽器自己就有這個功能）。捲到最上面時往下拉，上面露出三格底片，
// 中間那格變主題色就是拉夠了；放手後這一頁留在原地更新（不重新載入網頁：選的分類、篩選、搜尋字都留著，使用者要的，2027-01-01）。
// 只有標了 data-ptr 的頁（呈現資料的頁，見 jsx.tsx 的 Page）能拉，而且手指要從內容開始（最上面那一條、底部頁籤、視窗都不算）
(function(){
  var sa=window.__shell||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
  if(!sa||!('ontouchstart' in window))return;
  var TH=64,MAX=110,HOLD=52,STEP=800,EASE=' .32s cubic-bezier(.2,.8,.2,1)',y0=-1,pull=0,el=null,busy=false; // STEP 跟 ui.ts 樣式裡底片走一格的時間一樣
  function topPage(){var pg=document.querySelectorAll('#root .page');return pg[pg.length-1]||null;}
  function root(t){var p=topPage(),c=p&&p.getAttribute('data-ptr')&&p.querySelector('.content');return !!(c&&t&&c.contains(t))&&!document.querySelector('[data-still],.mb-full')&&!document.querySelector('.sh-bg,.dlg-bg,.sheet,.cmp,.bx-un')&&!(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName));}
  function ind(){if(el)return el;el=document.createElement('div');el.className='ptr';el.setAttribute('aria-hidden','true');
    el.innerHTML='<i class="f3"></i><i class="f1"></i><i class="f2"></i><i class="f0"></i>';document.body.appendChild(el);return el;}
  function bar(){var b=document.querySelector('.bar');return b?Math.max(0,b.getBoundingClientRect().bottom):0;}
  function content(){return document.querySelector('#root .content');}
  function title(){var t=document.querySelector('.bar .bar-title .t');return t?t.textContent:'';}
  // 停在最上面才關掉手機自己的回彈（樣式的 html.pt）；捲到別的地方照舊
  function edge(){document.documentElement.classList.toggle('pt',window.scrollY<=0);}
  window.addEventListener('scroll',function(){edge();if(el)el.style.transform=window.scrollY>0?'translateY('+(-window.scrollY)+'px)':'';},{passive:true});edge(); // 更新到一半往下捲：底片跟著內容走，不蓋在內容上
  // 內容往下讓出 p，上面那一格剛好就是 p 高
  function show(p,ease){var e=ind(),c=content(),q=Math.min(1,p/TH);e.style.transition=ease?'height'+EASE:'';e.style.top=bar()+'px';e.style.height=p+'px';
    if(!e.classList.contains('go')){e.style.setProperty('--q',String(q));e.style.setProperty('--s',String(Math.max(0,(q-.35)/.65)));e.classList.toggle('on',p>=TH);}
    if(c){c.style.transition=ease?'transform'+EASE:'';c.style.transform=p?'translateY('+p+'px)':'';}}
  function reset(){var c=content(),e=el;el=null;if(c){c.style.transition='transform'+EASE;c.style.transform='';setTimeout(function(){if(!c.style.transform)c.style.transition='';},340);}
    if(e){e.style.transition='height'+EASE+',opacity .18s ease';e.style.height='0px';e.style.opacity='0';setTimeout(function(){e.remove();},340);}}
  // 可以左右滑的列（日期、排序、片單橫排…）上開始的不算下拉：之前手指只要往下偏 1px 就被當成下拉、把左右滑整個取消，那幾列很難滑
  var HS='.hwk-row,.chips.scroll,.tsel-row,.gw-langs,.gw-cs,.rl-strip,.gf-strip,.qd-strip,.fsug-row,.nq-days,.cmp-fmt',x0=0,dir=0; // dir：0 還沒決定、1 是下拉、-1 是橫滑（這次不再判斷）
  document.addEventListener('touchstart',function(e){var t=e.target;if(busy||e.touches.length!==1||window.scrollY>0||!root(t)||(t&&t.closest&&t.closest(HS))){y0=-1;return;}y0=e.touches[0].clientY;x0=e.touches[0].clientX;pull=0;dir=0;},{passive:true});
  document.addEventListener('touchmove',function(e){if(y0<0||busy)return;var dy=e.touches[0].clientY-y0,dx=Math.abs(e.touches[0].clientX-x0);
    if(dir<0)return;
    if(!dir){if(dx>10&&dx>dy){dir=-1;return;}if(dy<10||dy<dx*1.5)return;dir=1;y0+=10;dy-=10;} // 明顯往下（超過 10px、直的比橫的多）才開始算下拉
    if(dy<=0||window.scrollY>0){if(pull){pull=0;reset();}return;}
    pull=MAX*(1-Math.exp(-dy*.6/MAX));if(e.cancelable)e.preventDefault();show(pull);},{passive:false}); // 越拉越緊
  document.addEventListener('touchend',function(){if(y0<0)return;y0=-1;var p=pull;pull=0;
    if(p<TH){if(p)reset();return;}
    if(!window.__pending){reset();return;} // 正在換頁
    busy=true;ind().classList.add('go');show(HOLD,true);
    // 請 App 清掉手機上記著的資料再重畫這一頁（跟點了一個按鈕一樣）；新畫面出來、底片走完那一格就收起來。中途換到別頁、或 12 秒還沒好就直接收起來
    var t0=Date.now(),done=false,name=title();
    var end=function(){if(!busy)return;done=true;window.__ptrDone=window.__ptrHold=null;reset();busy=false;};
    window.__ptrHold=function(){if(title()!==name){end();return;}if(el)show(HOLD);}; // 重畫之後內容是新的，要再往下讓一次
    window.__ptrDone=function(){if(done)return;done=true;window.__ptrDone=null;var t=Date.now()-t0;setTimeout(end,Math.max(1,Math.ceil(t/STEP))*STEP-t);};
    setTimeout(function(){if(!done)end();},12000);
    var f=window.__pending;window.__pending=null;f(JSON.stringify({id:'__ptr',vals:{},y:0}));},{passive:true});
  document.addEventListener('touchcancel',function(){if(y0<0)return;y0=-1;if(pull){pull=0;reset();}},{passive:true});
})();
// 帶一顆按鈕的提示條（「已從待看移除・復原」）：停久一點，按了就當成點了一個 __undo 的按鈕
window.__toastAct=function(t,b){var o=document.querySelector('.toast.act');if(o)o.remove();var d=document.createElement('div'),ms=5000;d.className='toast act';d.style.animationDuration=ms+'ms';var s=document.createElement('span');s.textContent=t;var k=document.createElement('button');k.type='button';k.textContent=b;
  k.onclick=function(e){e.stopPropagation();d.remove();if(window.__pending){var f=window.__pending;window.__pending=null;f(JSON.stringify({id:'__undo',vals:{},y:window.scrollY}));}};d.appendChild(s);d.appendChild(k);document.body.appendChild(d);setTimeout(function(){d.remove()},ms+100);};
// 一次只留最新的一個：前一個還沒消失就先收掉，不然兩個放在同一個位置、字會疊在一起
window.__toast=function(t){document.querySelectorAll('.toast:not(.act)').forEach(function(o){o.remove()});var d=document.createElement('div'),ms=String(t).length>20?4500:1800;d.className='toast';d.textContent=t;d.style.animationDuration=ms+'ms';document.body.appendChild(d);setTimeout(function(){d.remove()},ms+100);};
document.addEventListener('click',function(e){
  if(lpFired){lpFired=false;e.preventDefault();return;}
  var el=e.target.closest('[data-act]');if(!el)return;
  var id=el.getAttribute('data-act');var vals={};
  document.querySelectorAll('input[name],select[name],textarea[name]').forEach(function(i){vals[i.name]=i.value;});
  if(window.__pending){var f=window.__pending;window.__pending=null;f(JSON.stringify({id:id,vals:vals,y:window.scrollY}));}
});
// 點標題列（按鈕以外的地方）：捲回最上面。iPhone 內建的「點狀態列」只捲得動整頁，主畫面版捲的是 #root、收不到，所以自己做
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#root .bar');if(!b||e.target.closest('button,a,input,select,textarea,label,[data-act]')||document.querySelector('.under'))return;
  var how=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',n=b.parentNode.querySelector('.nw-body'); // 新增紀錄那種頁捲的是裡面那一塊
  if(n)n.scrollTo({top:0,behavior:how});if(window.scrollY>0)window.scrollTo({top:0,behavior:how});});
// 捲到指定位置：畫完馬上捲一次，下一個畫面更新時再確認一次（手勢剛結束、或瀏覽器自己想還原位置時，第一次可能被蓋掉）
function scrollKeep(to){window.scrollTo(0,to);if(to>0){var again=function(){if(Math.abs(window.scrollY-to)>2)window.scrollTo(0,to);};
  (window.requestAnimationFrame||setTimeout)(again);setTimeout(again,120);}}
try{if('scrollRestoration' in history)history.scrollRestoration='manual';}catch(_){} // 位置由我們自己還原，瀏覽器不要插手
var leadIO=null;function leadSync(){if(leadIO){leadIO.disconnect();leadIO=null}var h=document.querySelector('.hero-title'),bt=document.querySelector('.bar-title');if(!h||!bt||!('IntersectionObserver' in window))return;bt.classList.add('lead');leadIO=new IntersectionObserver(function(es){bt.classList.toggle('lead',es[0].isIntersecting)},{root:window.__box,rootMargin:'-64px 0px 0px 0px'});leadIO.observe(h)}
// 可左右滑的選項列：第一次出現時把選中的那一顆捲到中間；之後記住使用者滑到哪裡（用這一列的內容當記號），
// 重畫時留在原本的位置——不然滑到右邊點了一個日期，中間經過「讀取中」再畫回來，整列又跳回最左邊。
// 只有選中的全都不在畫面上（例如按了「回到最新」）才捲過去
var HSTRIP='.hwk-row,.fsug-row,.gf-strip,.rl-strip,.ls-strip'; // 橫滑的卡片：首頁收藏、你可能想追蹤、個人頁的收藏和特典、相關電影。點進去再返回留在原本的位置；新增這種橫排加在這裡
var stripPos={},stripSel={};function stripKey(el){if(el.dataset.k)return el.dataset.k;return (el.textContent||'').replace(/s+/g,'').slice(0,300)}
document.addEventListener('scroll',function(e){var t=e.target;if(t&&t.classList&&t.classList.contains('chips')&&t.classList.contains('scroll'))stripPos[stripKey(t)]=t.scrollLeft;else if(t&&t.matches&&t.matches(HSTRIP))stripPos['hwk|'+stripKey(t)]=t.scrollLeft},true);
function stripSync(){var hs=document.querySelectorAll(HSTRIP);for(var h=0;h<hs.length;h++){var hw=hs[h],hk=stripKey(hw),hp=stripPos['hwk|'+hk]||0,chg=hw.__k!==hk;hw.__k=hk;if(chg&&Math.abs(hw.scrollLeft-hp)>1)hw.scrollLeft=hp;} /* 新畫的、或同一個元素換了內容（收藏從電影切到影人）才設位置；元素留著就不要動它：iPhone 上寫 scrollLeft 會把還在滑的慣性停掉 */var a=document.querySelectorAll('.chips.scroll');for(var i=0;i<a.length;i++){var el=a[i],ons=el.querySelectorAll('.chip:not(.muted)'),k=stripKey(el);
  var center=function(){if(ons[0])el.scrollLeft=Math.max(0,ons[0].offsetLeft-el.offsetLeft-(el.clientWidth-ons[0].offsetWidth)/2)};
  var sk=[].map.call(ons,function(x){return x.textContent}).join('|'),same=stripSel[k]===sk;stripSel[k]=sk;
  if(stripPos[k]!==undefined&&same){el.scrollLeft=stripPos[k];} // 選的沒換：留在使用者滑到的地方（之前選中的不在畫面上就會被拉回去，補畫海報時一直跳）
  else if(stripPos[k]!==undefined){el.scrollLeft=stripPos[k];var seen=false;for(var j=0;j<ons.length;j++){var l=ons[j].offsetLeft-el.offsetLeft-el.scrollLeft;if(l+ons[j].offsetWidth>0&&l<el.clientWidth){seen=true;break}}if(!seen)center()}
  else center();}}
// 用滑鼠的裝置（電腦）：可左右滑的那幾排（日期、年份、排序）沒辦法用手指滑——
// 滑鼠移上去時在左右兩邊浮出「‹ ›」可以點，也可以直接按住拖著滑。只在有滑鼠的裝置啟用，手機、平板的畫面完全不變
(function(){var fine=false;try{fine=window.matchMedia('(hover:hover) and (pointer:fine)').matches}catch(_){}if(!fine)return;
  var SEL='.hwk-row,.chips.scroll,.tsel-row,.gw-langs,.gw-cs,.rl-strip',cur=null,L=null,R=null;
  var mk=function(dir){var b=document.createElement('button');b.type='button';b.className='sx-arrow cv '+(dir<0?'l':'r');b.setAttribute('aria-label',dir<0?'往前':'往後');b.tabIndex=-1;
    b.addEventListener('click',function(e){e.stopPropagation();if(cur)cur.scrollBy({left:dir*Math.max(160,cur.clientWidth*0.7),behavior:'smooth'})});
    b.addEventListener('mouseleave',function(e){if(!cur||!e.relatedTarget||!(cur.contains(e.relatedTarget)||e.relatedTarget===L||e.relatedTarget===R))hide()});
    document.body.appendChild(b);return b};
  var hide=function(){cur=null;if(L)L.style.display='none';if(R)R.style.display='none'};
  var place=function(){if(!cur||!document.body.contains(cur)){hide();return}if(!L){L=mk(-1);R=mk(1)}
    var r=cur.getBoundingClientRect(),y=r.top+r.height/2-15;
    L.style.top=y+'px';R.style.top=y+'px';L.style.left=(r.left+2)+'px';R.style.left=(r.right-32)+'px';
    L.style.display=cur.scrollLeft>4?'flex':'none';R.style.display=cur.scrollWidth-cur.clientWidth-cur.scrollLeft>4?'flex':'none'};
  document.addEventListener('mouseover',function(e){var t=e.target;if(t===L||t===R)return;var el=t&&t.closest?t.closest(SEL):null;
    if(el&&el.scrollWidth-el.clientWidth>4){cur=el;place()}else if(cur)hide()});
  document.addEventListener('scroll',function(e){if(!cur)return;if(e.target===cur)place();else hide()},true);
  window.addEventListener('resize',hide);
  var drag=null,moved=false;
  document.addEventListener('mousedown',function(e){if(e.button!==0)return;var el=e.target&&e.target.closest?e.target.closest(SEL):null;moved=false;
    drag=el&&el.scrollWidth-el.clientWidth>4?{el:el,x:e.clientX,s:el.scrollLeft}:null});
  document.addEventListener('mousemove',function(e){if(!drag)return;var dx=e.clientX-drag.x;if(!moved&&Math.abs(dx)<6)return;moved=true;drag.el.scrollLeft=drag.s-dx;e.preventDefault()});
  document.addEventListener('mouseup',function(){drag=null;setTimeout(function(){moved=false},0)});
  document.addEventListener('click',function(e){if(moved){e.stopPropagation();e.preventDefault();moved=false}},true);
})();
// 片單的排序（.le-r）：按住三條線拖曳、鍵盤用上下鍵；往左滑露出「移除」，滑超過一半直接移除。做完把「從第幾>到第幾」或「x第幾」放進 lop，再按隱藏的那顆讓程式重排
var leDrop=null,leDg=null,leSw=null,leEat=false,leFocus=-1;
function leRows(){return Array.prototype.slice.call(document.querySelectorAll('.le-r'));}
function leSend(v){var i=document.querySelector('input[name="lop"]'),b=document.querySelector('.le-op');if(!i||!b)return;i.value=v;b.click();}
function leX(r,x){if(x)r.style.setProperty('--x',x+'px');else r.style.removeProperty('--x');r.classList.toggle('sw-o',x<0);}
function leShut(k){var a=document.querySelectorAll('.le-r.sw-o'),n=0;for(var i=0;i<a.length;i++)if(a[i]!==k){leX(a[i],0);n++;}return n;}
// 重畫之後：把拖曳、左滑留下的位置清掉，「⋯」的選單放到那一列按鈕的下面（靠近底部就往上開）
function leSync(){if(leDg)leEnd(false);leSw=null;var rs=leRows();if(!rs.length)return;
  rs.forEach(function(r){r.style.transition='none';r.style.transform='';r.classList.remove('sw-m','up');leX(r,0);});void rs[0].offsetHeight;rs.forEach(function(r){r.style.transition='';});
  if(leDrop){var dp=leDrop,dr=rs[dp.j];leDrop=null;if(dr&&window.__land)window.__land(dr,dp.y-dr.getBoundingClientRect().top-window.scrollY);} // 從手放開的地方滑進新的位置
  if(leFocus>=0){var g=rs[leFocus]&&rs[leFocus].querySelector('.le-g');leFocus=-1;if(g)g.focus();}
  var m=document.querySelector('.le-menu'),b=m&&rs[+m.getAttribute('data-at')]&&rs[+m.getAttribute('data-at')].querySelector('.le-m');if(!b)return;
  var q=b.getBoundingClientRect(),h=m.offsetHeight,w=m.offsetWidth,up=q.bottom+h+12>window.innerHeight;
  m.style.left=Math.max(12,Math.min(window.innerWidth-w-12,q.right-w))+'px';m.style.top=(up?Math.max(12,q.top+q.height/2-22-h):q.top+q.height/2+22)+'px';m.style.visibility='visible';}
function leMove(){var d=leDg,dy=Math.max(d.lo,Math.min(d.hi,d.y+window.scrollY-d.y0)),up=d.mid[d.i]+dy-d.h/2,dn=up+d.h,j=d.i;d.row.style.transform='translateY('+dy+'px)';
  d.mid.forEach(function(m,k){if(k<d.i&&up<m)j=Math.min(j,k);if(k>d.i&&dn>m)j=k;});d.j=j;
  d.rows.forEach(function(r,k){if(k!==d.i)r.style.transform=k>d.i&&k<=j?'translateY('+-d.h+'px)':k<d.i&&k>=j?'translateY('+d.h+'px)':'';});}
function leStep(){if(!leDg)return;var top=110,bot=window.innerHeight-80,v=leDg.y<top?(leDg.y-top)/6:leDg.y>bot?(leDg.y-bot)/6:0;
  if(v){window.scrollTo(0,window.scrollY+Math.max(-14,Math.min(14,v)));leMove();}requestAnimationFrame(leStep);}
function leEnd(ok){var d=leDg;if(!d)return;leDg=null;document.body.classList.remove('sorting');if(ok&&d.i!==d.j){leDrop={j:d.j,y:d.row.getBoundingClientRect().top+window.scrollY};leSend(d.i+'>'+d.j);}else d.rows.forEach(function(r){r.style.transform='';r.classList.remove('up');});}
document.addEventListener('pointerdown',function(e){var t=e.target;if(!t||!t.closest)return;leEat=false;var r=t.closest('.le-r'),g=t.closest('.le-g'),open=r&&r.classList.contains('sw-o');
  if(leShut(r)&&!r)leEat=true; // 有一列開著、點到清單外面：這一下只收回，不算點
  if(!r||e.button||leDg||leSw||t.closest('.le-x'))return;
  if(g&&!open){e.preventDefault();try{g.setPointerCapture(e.pointerId);}catch(_){}g.focus({preventScroll:true});var rows=leRows();if(window.__catch)rows.forEach(window.__catch);var i=rows.indexOf(r),b=rows.map(function(x){return x.getBoundingClientRect();}),n=b.length-1;
    leDg={id:e.pointerId,row:r,rows:rows,i:i,j:i,mid:b.map(function(x){return x.top+window.scrollY+x.height/2;}),h:b[i].height,lo:b[0].top-b[i].top,hi:b[n].bottom-b[i].bottom,y:e.clientY,y0:e.clientY+window.scrollY};
    r.classList.add('up');document.body.classList.add('sorting');requestAnimationFrame(leStep);return;}
  leSw={id:e.pointerId,r:r,x:e.clientX,y:e.clientY,b:open?-80:0,on:0,d:0};});
document.addEventListener('pointermove',function(e){
  if(leDg&&e.pointerId===leDg.id){leDg.y=e.clientY;leMove();return;}
  var s=leSw;if(!s||e.pointerId!==s.id)return;var dx=e.clientX-s.x,dy=e.clientY-s.y;
  if(!s.on){if(Math.abs(dy)>8&&Math.abs(dy)>=Math.abs(dx)){leSw=null;return;}if(Math.abs(dx)<8||(!s.b&&dx>0))return;s.on=1;try{s.r.setPointerCapture(e.pointerId);}catch(_){}s.r.classList.add('sw-m');}
  s.d=Math.min(0,s.b+dx);leX(s.r,s.d);});
function leUp(e){if(leDg&&e.pointerId===leDg.id){leEnd(e.type==='pointerup');return;}
  var s=leSw;if(!s||e.pointerId!==s.id)return;leSw=null;
  if(!s.on){if(s.b&&e.type==='pointerup'){leX(s.r,0);leEat=true;}return;}
  s.r.classList.remove('sw-m');leEat=true;if(e.type==='pointercancel'){leX(s.r,s.b);return;}
  var w=s.r.offsetWidth;if(-s.d>w*.55){leX(s.r,-w);var n=leRows().indexOf(s.r);setTimeout(function(){if(s.r.isConnected)leSend('x'+n);},180);}else leX(s.r,-s.d>40?-80:0);}
document.addEventListener('pointerup',leUp);document.addEventListener('pointercancel',leUp);
document.addEventListener('click',function(e){if(leEat&&e.isTrusted){leEat=false;if(!e.target.closest('.le-x')){e.stopPropagation();e.preventDefault();}}},true);
document.addEventListener('dragstart',function(e){if(e.target.closest&&e.target.closest('.le-r'))e.preventDefault();});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){if(leDg){leEnd(false);e.stopPropagation();return;}var b=document.querySelector('.le-mb');if(b){b.click();e.stopPropagation();return;}}
  var g=e.target.closest&&e.target.closest('.le-g');if(!g||!/^Arrow(Up|Down)$/.test(e.key))return;e.preventDefault();var i=+g.getAttribute('data-i'),j=i+(e.key==='ArrowUp'?-1:1);if(j<0||j>=leRows().length)return;leFocus=j;leSend(i+'>'+j);},true);
// 清單底下的「自動載入更多」：快滑到它（還差 900px）就自動觸發一次，不用使用者按
var moreSeen=null;function autoMore(){var el=document.querySelector('.auto-more');if(!el||!window.IntersectionObserver)return;if(moreSeen)moreSeen.disconnect();
  moreSeen=new IntersectionObserver(function(es){for(var i=0;i<es.length;i++)if(es[i].isIntersecting&&!es[i].target.dataset.fired){es[i].target.dataset.fired='1';es[i].target.click();}},{root:window.__box,rootMargin:'900px 0px'});moreSeen.observe(el);}
// 動態滑到的貼文記成「看過」（露出一半、停 0.6 秒以上才算；只記有沒有滑到，不記看多久）
var feedIO=null,feedT=new Map();function feedLook(){if(feedIO){feedIO.disconnect();feedIO=null}feedT.forEach(function(t){clearTimeout(t)});feedT.clear();
  var a=document.querySelectorAll('[data-seen]');if(!a.length||!window.IntersectionObserver||!window.__feedSeen)return;
  feedIO=new IntersectionObserver(function(es){es.forEach(function(e){var el=e.target,on=e.isIntersecting&&(e.intersectionRatio>=.5||e.intersectionRect.height>=innerHeight*.4);
    if(!on){clearTimeout(feedT.get(el));feedT.delete(el);return}
    if(!feedT.has(el))feedT.set(el,setTimeout(function(){if(document.hidden){feedT.delete(el);return}window.__feedSeen((el.dataset.seen||'').split(' '));if(feedIO)feedIO.unobserve(el)},600))})},{root:window.__box||null,threshold:[0,.25,.5]});
  for(var i=0;i<a.length;i++)feedIO.observe(a[i])}
// 資料列右邊的內容（發行公司、票房）一行放不下時：字體一點一點縮小到放得下為止（最小 10px；再放不下才換行）
// 清單的片名最多兩行：放不下時字體一點一點縮小到放得下（最小 12px）；還是放不下就放寬到三行
// 起點和下限都跟著文字大小的倍率（--fs）走
function fsNow(){return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs'))||1;}
function fitTitles(){var F=fsNow(),a=document.querySelectorAll('.item:not(.kv) .title');for(var i=0;i<a.length;i++){var el=a[i],size=16*F;el.style.fontSize='';el.style.webkitLineClamp='';
  if(el.scrollHeight<=el.clientHeight+1)continue;
  while(el.scrollHeight>el.clientHeight+1&&size>12*F){size-=0.5;el.style.fontSize=size+'px';}
  if(el.scrollHeight>el.clientHeight+1)el.style.webkitLineClamp='3';}}
// 橫向可以滑的那一排（年份、排序）：右邊還有選項時，右緣淡出並顯示一個小小的「›」
function barHints(){var a=document.querySelectorAll('.sortbar .chips');for(var i=0;i<a.length;i++){var el=a[i],p=el.parentNode;
  var more=el.scrollWidth-el.clientWidth-el.scrollLeft>6;if(p&&p.classList)p.classList.toggle('more',more);}}
document.addEventListener('scroll',function(e){var t=e.target;if(t&&t.classList&&t.classList.contains('chips'))barHints();},true);
// 切換列的數量：有一格放不下（窄的手機、字放大），整組都只寫名稱，不讓字擠到隔壁那一格
function segFit(){var a=document.querySelectorAll('.seg');for(var i=0;i<a.length;i++){var s=a[i];if(!s.querySelector('.seg-n'))continue;s.classList.remove('tight');
  var b=s.querySelectorAll('button'),g=document.createRange(),t=false;for(var j=0;j<b.length;j++){g.selectNodeContents(b[j]);if(g.getBoundingClientRect().width>b[j].clientWidth-4)t=true;}s.classList.toggle('tight',t);}}
function fitText(){fitTitles();segFit();barHints();var F=fsNow(),a=document.querySelectorAll('.item.kv .right');for(var i=0;i<a.length;i++){var el=a[i],size=14*F;el.style.fontSize='';el.style.whiteSpace='';
  while(el.scrollWidth>el.clientWidth+1&&size>10*F){size-=0.5;el.style.fontSize=size+'px';}
  if(el.scrollWidth>el.clientWidth+1){el.style.whiteSpace='normal';el.style.overflow='visible';}}}
setTimeout(autoMore,300);setTimeout(fitText,50);window.addEventListener('resize',fitText);
// 搜尋欄（data-live）：打字停 0.3 秒就送出，結果跟著變，不用按搜尋。輸入法還在選字（注音、拼音）時不送
var liveT=null,liveEl=null,composing=false,held=null;
function liveFire(el){if(composing||!document.contains(el))return;var id=el.getAttribute('data-live');if(!id)return;
  if(!window.__pending){setTimeout(function(){liveFire(el);},150);return;} // 上一次的結果還在畫：等一下再送
  send(id);}
// 打字停 0.3 秒才通知 App；還沒通知就換到另一格打字時，上一格打的先送出（不然那一格打的字會被下一次重畫蓋回去）
function liveGo(el){if(liveT&&liveEl&&liveEl!==el){clearTimeout(liveT);liveT=null;liveFire(liveEl);}
  clearTimeout(liveT);liveEl=el;liveT=setTimeout(function(){liveT=null;liveFire(el);},300);}
function isLive(el){return !!(el&&el.getAttribute&&el.getAttribute('data-live'));}
document.addEventListener('compositionstart',function(){composing=true;});
document.addEventListener('compositionend',function(e){composing=false;if(held){var x=held;held=null;window.__render(x[0],x[1]);}if(isLive(e.target))liveGo(e.target);});
// 多行輸入框（貼文、回覆、意見回饋…）：打字時自動長高到裝得下內容，最高到半個畫面，超過才內部捲動
function growArea(el){if(!el||el.tagName!=='TEXTAREA'||!el.classList.contains('fb-area'))return;el.style.height='auto';var max=Math.round((window.visualViewport?window.visualViewport.height:window.innerHeight)*0.5);var h=el.scrollHeight;if(h>max){el.style.height=max+'px';el.style.overflowY='auto';}else{el.style.height=h+'px';el.style.overflowY='hidden';}}
function growAreas(){var a=document.querySelectorAll('textarea.fb-area');for(var i=0;i<a.length;i++)growArea(a[i]);}
// 輸入框右邊的清除叉叉：有內容、點在最右邊 40px 內就清空，並照打字一樣通知 App。
// 沒在打字時點叉叉不可以跳進輸入框、叫出鍵盤（使用者要的，2026-12-25）；正在打字的照舊留在裡面，可以接著打。
// 手機在手指離開時就處理掉（不讓瀏覽器接著產生點擊、把游標放進去），滑鼠在按下時擋
(function(){
  var t0=null;
  function hit(el,x){return el&&el.tagName==='INPUT'&&el.classList.contains('field')&&el.hasAttribute('placeholder')&&!el.hasAttribute('inputmode')&&el.value&&!el.disabled&&!el.readOnly&&x>=el.getBoundingClientRect().right-40;}
  function wipe(el){el.value='';el.dispatchEvent(new Event('input',{bubbles:true}));}
  document.addEventListener('touchstart',function(e){var p=e.touches[0];t0=e.touches.length===1&&hit(e.target,p.clientX)?{el:e.target,x:p.clientX,y:p.clientY}:null;},{passive:true});
  document.addEventListener('touchmove',function(e){var p=e.touches[0];if(t0&&Math.abs(p.clientX-t0.x)+Math.abs(p.clientY-t0.y)>10)t0=null;},{passive:true});
  document.addEventListener('touchcancel',function(){t0=null;});
  document.addEventListener('touchend',function(e){var t=t0;t0=null;if(!t||!e.cancelable||!t.el.isConnected)return;e.preventDefault();wipe(t.el);},{passive:false});
  document.addEventListener('mousedown',function(e){if(e.button===0&&hit(e.target,e.clientX))e.preventDefault();});
  document.addEventListener('click',function(e){if(hit(e.target,e.clientX))wipe(e.target);});
})();
// 會自動儲存的日期欄（data-live 的 type=date）：iPhone 一打開日曆就先把欄位填成今天、也發出 input，照一般方式處理會馬上把「今天」存起來、日曆也被重畫關掉。
// 所以 iPhone 上日曆開著的時候先不送，等日曆收起來（欄位失去焦點）才看選了哪天；只有打開時自動填的那一次「今天」、使用者沒動過的，當作沒選（旁邊另有「今天」按鈕）
var IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
// 場次時間（type=time）也一樣：iPhone 每轉一格、電腦每打一個數字都會發 input，一律等離開欄位才算
function isTime(el){return !!(el&&el.tagName==='INPUT'&&el.type==='time');}
var FINE=!!(window.matchMedia&&matchMedia('(pointer:fine)').matches);
function isDate(el){return !!(el&&el.tagName==='INPUT'&&(el.type==='date'||el.type==='time'));}
function waits(el){return isDate(el)&&(IOS||(FINE&&isTime(el)));}
function ymd(){var d=new Date(),p=function(n){return(n<10?'0':'')+n;};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());}
document.addEventListener('focusin',function(e){var el=e.target;if(isDate(el)&&isLive(el)){el.__orig=el.value;el.__n=0;}});
document.addEventListener('focusout',function(e){var el=e.target;if(!waits(el)||!isLive(el)||el.__orig===undefined)return;
  var o=el.__orig,n=el.__n||0;el.__orig=undefined;if(el.value===o)return;
  if(IOS&&o===''&&n<=1&&(isTime(el)?Math.abs(new Date(ymd()+'T'+el.value)-Date.now())<12e4:el.value===ymd())){el.value='';return;}
  liveGo(el);});
document.addEventListener('input',function(e){if(waits(e.target)&&isLive(e.target)&&document.activeElement===e.target&&e.target.__orig!==undefined){e.target.__n=(e.target.__n||0)+1;return;}if(isLive(e.target)&&!composing)liveGo(e.target);if(e.target&&e.target.tagName==='TEXTAREA')growArea(e.target);});
// 選檔案（data-file）：把選的檔案讀進記憶體放在 window.__files，再通知 App（檔案只留在這一頁裡，不會上傳）
document.addEventListener('change',function(e){var el=e.target;if(!el||el.type!=='file'||!el.getAttribute||!el.getAttribute('data-file'))return;
  var id=el.getAttribute('data-file'),fs=[].slice.call(el.files||[],0,60);if(!fs.length)return;
  Promise.all(fs.map(function(f){return f.arrayBuffer().then(function(b){return{name:f.name,data:b};});})).then(function(list){window.__files=list;
    var n=0,t=setInterval(function(){if(window.__pending){clearInterval(t);send(id);}else if(++n>60)clearInterval(t);},100);});});
function copyAttrs(from,to){var i,a=to.attributes;for(i=a.length-1;i>=0;i--)to.removeAttribute(a[i].name);a=from.attributes;for(i=0;i<a.length;i++)to.setAttribute(a[i].name,a[i].value);}
// 正在搜尋欄裡打字時重畫：搜尋欄和它外面那幾層留在原地（整個換掉的話游標和鍵盤會不見），只換掉周圍的內容
function renderAround(root,cur,html){var box=document.createElement('div');box.innerHTML=html;
  var neu=box.querySelector('input[data-live][name="'+cur.name+'"]');if(!neu)return false;
  var o=cur,m=neu;while(o!==root&&m!==box){if(o.tagName!==m.tagName)return false;o=o.parentNode;m=m.parentNode;}
  if(o!==root||m!==box)return false; // 新舊畫面的層數不一樣：照一般方式整個重畫
  o=cur;m=neu;copyAttrs(m,o);
  while(o!==root){var po=o.parentNode,pm=m.parentNode;
    while(o.previousSibling)po.removeChild(o.previousSibling);while(o.nextSibling)po.removeChild(o.nextSibling);
    while(pm.firstChild!==m)po.insertBefore(pm.firstChild,o);while(m.nextSibling)po.appendChild(m.nextSibling);
    if(po!==root)copyAttrs(pm,po);o=po;m=pm;}
  return true;}
// 同一頁原地補畫（海報、評分、片長一項一項讀到）：只改有變的地方，沒變的元素留著。
// 整頁換掉的話每補一項畫面就閃一下（海報的圖會重新畫一次），第一次開的片要補三四項
function syncAttrs(n,o){var i,k,a=o.attributes,img=o.tagName==='IMG'&&o.getAttribute('src')===n.getAttribute('src'); // 同一張圖：載入失敗時自己藏起來的樣式留著
  for(i=a.length-1;i>=0;i--){k=a[i].name;if(!n.hasAttribute(k)&&!(img&&k==='style'))o.removeAttribute(k);}
  a=n.attributes;for(i=0;i<a.length;i++)if(o.getAttribute(a[i].name)!==a[i].value)o.setAttribute(a[i].name,a[i].value);}
function morph(o,n){var oc=o.firstChild,nc=n.firstChild,on,nn;
  while(nc){nn=nc.nextSibling;
    if(!oc)o.appendChild(nc);
    else{on=oc.nextSibling;
      // 有 data-own 的那一塊自己畫（快速紀錄，web/quick.ts）：裡面不比對
      if(oc.nodeType===1&&nc.nodeType===1&&oc.hasAttribute('data-own')&&nc.hasAttribute('data-own'))syncAttrs(nc,oc);
      else if(oc.nodeType===1&&nc.nodeType===1&&(oc.hasAttribute('data-own')||nc.hasAttribute('data-own')))o.replaceChild(nc,oc);
      else if(oc.nodeType===1&&nc.nodeType===1&&oc.tagName===nc.tagName){
        // 輸入框、文字框：新畫面要放的字跟上一次畫的不一樣（例如點了草稿放回表單）才換掉；一樣就留著使用者正在打的字
        var tg=oc.tagName,ov=tg==='INPUT'?oc.getAttribute('value'):tg==='TEXTAREA'?oc.defaultValue:null,nv=tg==='INPUT'?nc.getAttribute('value'):tg==='TEXTAREA'?nc.defaultValue:null;
        syncAttrs(nc,oc);morph(oc,nc);
        if((tg==='INPUT'&&oc.type!=='checkbox'&&oc.type!=='radio'&&oc.type!=='file'||tg==='TEXTAREA')&&ov!==nv)oc.value=nv||'';
        if(oc.tagName==='OPTION')oc.selected=nc.hasAttribute('selected'); // 選單選中的那一項、勾選框的勾：光改屬性不會動到畫面上的狀態，要另外設
        else if(oc.tagName==='INPUT'&&(oc.type==='checkbox'||oc.type==='radio'))oc.checked=nc.hasAttribute('checked');}
      else if(oc.nodeType===3&&nc.nodeType===3){if(oc.nodeValue!==nc.nodeValue)oc.nodeValue=nc.nodeValue;}
      else o.replaceChild(nc,oc);
      oc=on;}
    nc=nn;}
  while(oc){on=oc.nextSibling;o.removeChild(oc);oc=on;}}
window.__morph=morph;
// 畫面上有 data-jump 的元素＝「捲到這裡」：同一個目標只捲一次（之後重畫不會又被拉回去）
var jumped=null;
// 橫的特典圖：圖的寬高要載入後才知道，所以載入時記下來（照網址記），每次重畫再標回去（重畫會把 class 還原）
var landOf={};
function landMark(im){var b=im.closest&&im.closest('.gf,.gl,.gw-i,.gd,.lg-gi');if(!b||!im.naturalWidth)return;var l=im.naturalWidth>im.naturalHeight*1.1;landOf[im.currentSrc||im.src]=l;b.classList.toggle('land',l);}
function landSync(){var l=document.querySelectorAll('.gf img,.gl img,.gw-i img,.gd img,.lg-gi img');for(var i=0;i<l.length;i++){var im=l[i];if(im.complete&&im.naturalWidth)landMark(im);else if(landOf[im.src]){var b=im.closest('.gf,.gl,.gw-i,.gd,.lg-gi');if(b)b.classList.add('land');}}}
document.addEventListener('load',function(e){var t=e.target;if(t&&t.tagName==='IMG')landMark(t);},true);
function jumpTo(){var t=document.querySelector('[data-jump]');if(!t){jumped=null;return;}var k=t.getAttribute('data-jump');if(jumped===k)return;jumped=k;
  setTimeout(function(){var e=document.querySelector('[data-jump="'+k+'"]');if(e)e.scrollIntoView({block:'center',behavior:'smooth'});},120);}
// 同一頁重新讀資料：頁面留著，有標 data-busy 的那一塊（場次、清單）換成幾列骨架；沒有標的整頁稍微變淡。回傳 false = 這頁沒東西可留（照舊顯示整頁讀取中）
window.__busy=function(){var c=document.querySelector('.content');if(!c||document.querySelector('.loading'))return false;
  var a=document.querySelectorAll('[data-busy]');if(!a.length){c.classList.add('busy');return true;}
  for(var i=0;i<a.length;i++){a[i].style.minHeight=a[i].offsetHeight+'px';a[i].innerHTML='<div class="skel"><i></i><i></i><i></i></div><div class="skel"><i></i><i></i><i></i></div><div class="skel"><i></i><i></i></div>';}return true;}; // 先記住原本的高度：內容變短時頁面不會跳
// 背景補畫（soft：海報、狀態讀好了）碰到使用者正在滑：等停下來再畫，最多等 1.5 秒；一邊滑一邊重排整頁會卡。
// 等的時候使用者點了東西（__pending 沒了）或畫了別的，這一份就不要了（按鈕的代號已經作廢）
var softHeld=null,softT=0,softAt=0,fingers=0,movedAt=0;
document.addEventListener('scroll',function(){movedAt=Date.now();},{passive:true,capture:true});
['touchstart','touchend','touchcancel'].forEach(function(n){document.addEventListener(n,function(e){fingers=e.touches?e.touches.length:0;
  // 手指一碰到橫排，就把還沒載入的圖先載好，滑過去才不會一張一張冒出來
  if(n==='touchstart'&&e.target.closest){var w=e.target.closest('.hwk-row');if(w)w.querySelectorAll('img[loading=lazy]').forEach(function(i){i.loading='eager';});}},{passive:true,capture:true});});
function softWait(){return !!peel||(fingers>0||Date.now()-movedAt<160)&&Date.now()-softAt<1500;}
function softGo(){softT=0;if(softHeld===null)return;if(!window.__pending){softHeld=null;return;}if(softWait()){softT=setTimeout(softGo,80);return;}var h=softHeld;softHeld=null;window.__render(h,-1,2);}
// 標了 data-stay 的那一塊：點裡面的東西之後，上面多一列或少一列，畫面都停在手指按的地方（我的收藏的「現正上映」）。換到沒有這一塊的頁就作廢
// 從這一塊點進別頁、在那裡收藏再返回，也停在離開時的地方（stayAt：離開時的位置，捲動位置對得上才用）
var holdAt=null,stayAt=null;function holdEl(){return holdAt&&document.querySelector('[data-stay="'+holdAt.k+'"]')}
document.addEventListener('click',function(e){var h=e.target.closest&&e.target.closest('[data-stay]');holdAt=h?{k:h.getAttribute('data-stay'),top:h.getBoundingClientRect().top}:null;if(holdAt)stayAt={k:holdAt.k,top:holdAt.top,y:window.scrollY}},true);
function holdFix(root){var h=holdEl();if(!h){if(holdAt&&!root.querySelector('.loading'))holdAt=null;return false;}var d=h.getBoundingClientRect().top-holdAt.top;if(Math.abs(d)>1)scrollKeep(Math.max(0,window.scrollY+d));return true;}
window.__render=function(html,to,soft){
  if(soft===1){if(softHeld===null)softAt=Date.now();if(softWait()){softHeld=html;if(!softT)softT=setTimeout(softGo,80);return;}}
  softHeld=null;if(peel)peelEnd(); // 滑到一半畫面被換掉：手勢作廢
  var peeled=peeledY;peeledY=-1; // 剛用手勢回到這一頁：畫面上已經是留著的那一份，原地補成最新的，不整頁換掉（圖才不會閃）
  var y=window.scrollY,root=document.getElementById('root'),cur=document.activeElement,typing=isLive(cur)&&root.contains(cur);
  var was=!!root.querySelector('.loading,.skel');
  if(typing&&composing){held=[html,to];return;} // 還在選字：選完再畫
  var kept=typing&&renderAround(root,cur,html),still=false;
  gwHold();
  if(!holdAt&&stayAt&&to>0&&Math.abs(stayAt.y-to)<=2)holdAt={k:stayAt.k,top:stayAt.top};
  var hold=to<0&&holdEl();if(hold)holdAt.top=hold.getBoundingClientRect().top;
  if(!kept){if((to<0||peeled>=0)&&!was&&root.firstChild&&html.indexOf('class="loading')<0){var box=document.createElement('div');box.innerHTML=html;morph(root,box);still=!!soft||peeled>=0&&Math.abs(peeled-to)<=2;}else root.innerHTML=html;}
  if(was&&!root.querySelector('.loading')){var fc=root.querySelector('.content');if(fc)fc.classList.add('fade-in');} // 讀取中 → 結果：淡入
  gwBack();stripSync();leadSync();autoMore();feedLook();fitText();growAreas();landSync();shSync();sheetFit();menuFit();leSync();nwFit();recX();if(!holdFix(root)&&!still)scrollKeep(to<0?y:to);jumpTo();var f=document.querySelector(kept?'textarea[data-foc]':'input[autofocus],textarea[autofocus],textarea[data-foc]');if(f)setTimeout(function(){f.focus()},50);syncHist();if(window.__ptrHold)window.__ptrHold();if(window.__ptrDone&&!root.querySelector('.loading'))window.__ptrDone();};
// 留言面板（.sh）開著時叫出鍵盤：iPhone 不會把固定在底部的面板縮小，而是把整個畫面往上推，面板上半（那則貼文）就跑到螢幕外。
// 鍵盤開著時改成把面板擺進「實際看得到的範圍」（visualViewport）：高度縮成看得到的高度、上緣貼齊看得到的範圍；鍵盤收起來就還原
function menuFit(){var m=document.querySelector('.fp-m');if(!m)return;m.style.left='0px';var q=m.offsetParent||document.body,l=q.getBoundingClientRect().left+q.clientLeft,over=l+m.offsetWidth-(document.documentElement.clientWidth-16);if(over>0)m.style.left=(-Math.min(over,l-16))+'px';} // 量 offsetWidth：選單打開時從 0.94 倍放大，getBoundingClientRect 會量到縮小的
// 上緣一律讓開手機的狀態列（時間、電量），輸入框下面不再留 Home 橫條的空白（.kb）。Android App 是整個視窗縮小（不是 visualViewport），用「同一個寬度看過的最大高度」認出來
var shMax=0,shW=0;
function sheetFit(){var vv=window.visualViewport,s=document.querySelector('.sh');if(!vv)return;
  if(shW!==window.innerWidth){shW=window.innerWidth;shMax=0;}shMax=Math.max(shMax,window.innerHeight);if(!s)return;
  var a=document.activeElement,inp=!!(a&&s.contains(a)&&/^(TEXTAREA|INPUT)$/.test(a.tagName));
  var kb=window.innerHeight-vv.height>120||vv.offsetTop>1||(inp&&shMax-window.innerHeight>120),was=s.classList.contains('kb');s.classList.toggle('kb',kb);
  if(!kb){if(s.style.top){s.style.top='';s.style.bottom='';s.style.height='';}return;}
  var gap='env(safe-area-inset-top,0px) - 8px';
  s.style.height='max(180px,calc('+Math.round(vv.height)+'px - '+gap+'))';s.style.bottom='auto';s.style.top='calc('+Math.round(vv.offsetTop)+'px + env(safe-area-inset-top,0px) + 8px)';
  // 剛叫出鍵盤：正在回覆的那一則留言捲到看得到的地方
  var t=!was&&s.querySelector('.fc.to'),o=t&&s.querySelector('.sh-body');if(o){var r=t.getBoundingClientRect(),q=o.getBoundingClientRect();if(r.bottom>q.bottom-8)o.scrollTop+=Math.min(r.bottom-q.bottom+8,r.top-q.top-8);else if(r.top<q.top)o.scrollTop+=r.top-q.top-8;}}
(function(){var vv=window.visualViewport;if(!vv)return;vv.addEventListener('resize',sheetFit);vv.addEventListener('scroll',sheetFit);
  document.addEventListener('focusin',function(){setTimeout(sheetFit,60);setTimeout(sheetFit,350);});document.addEventListener('focusout',function(){setTimeout(sheetFit,120);setTimeout(sheetFit,450);});})();
// 底部面板（.sh）可以拉：往下拉收起來；標了 data-full 的（留言）往上拉變滿版，滿版再往下拉回原本的高度，拉得夠低才收。
// 拉上面的把手、標題列，或內容已經在最上面時直接拉內容都可以。收起來＝替使用者按一次把手（跟點把手同一條路，打到一半的字照樣留著）
var shBig=false;
function shSync(){var s=document.querySelector('.sh');if(!s){shBig=false;return;}s.classList.toggle('big',shBig&&s.hasAttribute('data-full'));}
(function(){
  var g=null,eat=false,calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  function clear(s){s.style.transition='';s.style.transform='';s.style.height='';var b=s.previousElementSibling;if(b&&b.classList.contains('sh-bg')){b.style.transition='';b.style.opacity='';}}
  function start(t,x,y,mouse){g=null;var s=t&&t.closest&&t.closest('.sh');if(!s||s.hasAttribute('data-shut'))return;
    var bar=!!t.closest('.sh-grab,.sh-hd');
    if(!bar){if(mouse||s.style.top||t.closest('.fc-bar,input,textarea,select'))return; // 鍵盤開著時只有把手和標題列有反應
      for(var n=t;n&&n!==s;n=n.parentElement)if(n.scrollTop>0)return;}
    g={s:s,bar:bar,x:x,y:y,on:false,ly:y,lt:Date.now(),v:0};}
  // 回傳 true = 這次的滑動歸面板管（不要捲動內容）
  function move(x,y){if(!g)return false;var s=g.s;if(!s.isConnected){g=null;return false;}
    var dy=y-g.y,dx=Math.abs(x-g.x),full=s.hasAttribute('data-full');
    if(!g.on){
      if(!g.bar&&(dx>Math.abs(dy)||(dy<0&&(!full||shBig)))){g=null;return false;}
      if(Math.abs(dy)<6)return g.bar||dy!==0;
      if(s.style.top){if(dy>0){var a=document.activeElement;if(a&&a.blur)a.blur();}g=null;return true;} // 鍵盤開著：往下拉先收鍵盤
      var at=window.__catch?Math.max(0,window.__catch(s)):0;g.on=true;g.y=y-at;dy=at;s.classList.remove('in');g.h=s.offsetHeight;
      s.classList.remove('big');g.base=shBig?s.offsetHeight:g.h;s.classList.add('big');g.max=full?s.offsetHeight:g.h;s.classList.toggle('big',shBig&&full);
      s.style.transition='none';}
    var now=Date.now();if(now>g.lt){g.v=g.v*.4+(y-g.ly)/(now-g.lt)*.6;g.ly=y;g.lt=now;}
    var h=Math.min(g.max,g.h-dy),low=Math.max(0,g.base-h);g.cur=h;
    if(full)s.style.height=Math.max(g.base,h)+'px';s.style.transform=low?'translateY('+low+'px)':'';
    var b=s.previousElementSibling;if(b&&b.classList.contains('sh-bg')){b.style.transition='none';b.style.opacity=String(1-low/g.base*.8);}
    return true;}
  function end(cancel){var d=g;g=null;if(!d||!d.on||!d.s.isConnected)return;
    var s=d.s,v=Date.now()-d.lt>120?0:d.v,full=s.hasAttribute('data-full'),low=d.base-d.cur,to;
    if(cancel)to=shBig?'big':'mid';
    else if(low>d.base*.28||(low>0&&v>.5))to='shut';
    else if(!full||low>0)to='mid';
    else if(v<-.4)to='big';else if(v>.4)to='mid';
    else to=shBig?(d.max-d.cur>60?'mid':'big'):(d.cur-d.base>60?'big':'mid');
    var b=s.previousElementSibling,ms=calm?0:220;if(!b||!b.classList.contains('sh-bg'))b=null;
    s.style.transition='transform '+ms+'ms ease-out,height '+ms+'ms ease-out';if(b)b.style.transition='opacity '+ms+'ms ease-out';
    // 網頁版：接著手指放開時的速度走（web/motion.ts 的 __glide）；沒有它就照上面固定的時間
    var gl=window.__glide&&low>0&&(to==='shut'||to==='mid')?window.__glide(s,low,to==='shut'?d.base:0,v,to==='shut'?.24:.3):0;if(gl){ms=gl;s.style.transition='none';if(b)b.style.transition='opacity '+ms+'ms ease-out';}
    if(to==='shut'){s.setAttribute('data-shut','1');s.style.transform='translateY(100%)';if(b)b.style.opacity='0';
      setTimeout(function(){var k=s.isConnected&&s.querySelector('.sh-grab');if(!k)return;k.click();
        setTimeout(function(){if(s.isConnected){s.removeAttribute('data-shut');clear(s);}},700);},ms); // 剛好在忙、沒收成：把面板放回來，不要停在畫面外
      return;}
    shBig=to==='big';if(full)s.style.height=(shBig?d.max:d.base)+'px';s.style.transform='';if(b)b.style.opacity='';
    setTimeout(function(){if(s.isConnected&&!(g&&g.s===s&&g.on)){s.classList.toggle('big',shBig&&full);clear(s);sheetFit();}},ms+20);}
  document.addEventListener('touchstart',function(e){if(e.touches.length!==1){end(true);return;}start(e.target,e.touches[0].clientX,e.touches[0].clientY);},{passive:true});
  document.addEventListener('touchmove',function(e){if(g&&move(e.touches[0].clientX,e.touches[0].clientY)&&e.cancelable)e.preventDefault();},{passive:false});
  document.addEventListener('touchend',function(){end();});document.addEventListener('touchcancel',function(){end(true);});
  // 電腦：用滑鼠拉把手、標題列。拉完放開那一下不算點
  document.addEventListener('mousedown',function(e){eat=false;if(e.button===0)start(e.target,e.clientX,e.clientY,true);});
  document.addEventListener('mousemove',function(e){if(g&&move(e.clientX,e.clientY)&&g&&g.on){eat=true;e.preventDefault();}});
  document.addEventListener('mouseup',function(){end();});
  document.addEventListener('click',function(e){if(eat&&e.isTrusted){eat=false;e.stopPropagation();e.preventDefault();}},true);
})();
// 發文頁（.page.nw）：整頁固定在「實際看得到的範圍」裡，鍵盤一開就縮成鍵盤上方那一塊，工具列才會貼在鍵盤上面
// 正在寫心得（typing）：底部工具列才出現、框裡的「加照片」收起來；鍵盤剛打開時把心得框捲到最上面，打的字才不會被工具列和鍵盤蓋住
function nwTyping(p){var a=document.activeElement;return !!(a&&a.tagName==='TEXTAREA'&&p.contains(a));}
var nwKb=false,nwOff=0;
function nwFit(){var p=document.querySelector('.page.nw');if(!p){nwKb=false;return;}
  if(nwTyping(p)){clearTimeout(nwOff);p.classList.add('typing');}
  var vv=window.visualViewport;if(!vv)return;
  var kb=window.innerHeight-vv.height>120||vv.offsetTop>1;p.classList.toggle('kb',kb);
  if(!kb){nwKb=false;if(p.style.top){p.style.top='';p.style.height='';}return;}
  p.style.top=Math.round(vv.offsetTop)+'px';p.style.height=Math.round(vv.height)+'px';
  if(!nwKb&&nwTyping(p)){nwKb=true;nwShow(p);}}
// 新增紀錄：打字時畫面不重畫，「儲存／發佈」、缺什麼兩種都先畫好，照貼文框裡有沒有字切換（.hx）；字數跟著變
function recX(){var p=document.querySelector('.page.rec');if(!p)return;var x=p.querySelector('textarea.lg-ta');if(!x)return;p.classList.toggle('hx',!!x.value.trim());
  var c=p.querySelector('.lg-tf .cnt b');if(c)c.textContent=String(Array.from(x.value).length);if(x.value!==x.defaultValue)p.setAttribute('data-hold','1');}
document.addEventListener('input',function(e){if(e.target&&e.target.classList&&e.target.classList.contains('lg-ta'))recX();});
// 寫公告：預覽、字數、右上角的「發送」和「還沒寫…」跟著打字換
window.__bc=function(){var ok=true;[['bct','標題'],['bcb','內文']].forEach(function(f){var i=document.querySelector('#root [name='+f[0]+']');if(!i)return;var v=i.value.trim(),p=document.querySelector('[data-bc='+f[0]+']'),n=document.getElementById(f[0]+'-n'),w=document.querySelector('.bc-why[data-for='+f[0]+']');
  if(!v)ok=false;if(p)p.textContent=v||f[1];if(n)n.textContent=String(i.value.length);if(w)w.hidden=!!v;});
  var b=document.querySelector('#root .bar-save');if(b)b.classList.toggle('off',!ok);};
// 打字不重畫整頁：右上角的「儲存」標了 data-live 的，一有輸入就變回可以按的顏色
document.addEventListener('input',function(){var b=document.querySelector('#root .bar-save[data-live]');if(b)b.classList.remove('off');});
function nwShow(p){var b=p.querySelector('.nw-body'),x=p.querySelector('.nw-box');if(!b||!x)return;
  var top=x.getBoundingClientRect().top-b.getBoundingClientRect().top;
  // 心得比看得到的範圍還高：改成讓框的底部（通常是游標的位置）露出來
  var over=x.offsetHeight-b.clientHeight+8;b.scrollTop+=top-8+(over>0?over:0);}
document.addEventListener('focusin',function(e){var p=document.querySelector('.page.nw');if(!p||!nwTyping(p))return;clearTimeout(nwOff);p.classList.add('typing');
  // 沒有鍵盤的裝置（電腦）也一樣捲到心得框
  setTimeout(function(){if(!p.classList.contains('kb')&&nwTyping(p))x0();},60);function x0(){var b=p.querySelector('.nw-body'),x=p.querySelector('.nw-box');if(b&&x){var r=x.getBoundingClientRect(),q=b.getBoundingClientRect();if(r.bottom>q.bottom-8||r.top<q.top)nwShow(p);}}});
// 離開心得框：等一下再收工具列（點工具列上的格式按鈕會先離開、再回到框裡）
document.addEventListener('focusout',function(){var p=document.querySelector('.page.nw');if(!p)return;clearTimeout(nwOff);nwOff=setTimeout(function(){var q=document.querySelector('.page.nw');if(q&&!nwTyping(q))q.classList.remove('typing');},400);});
(function(){var vv=window.visualViewport;if(!vv)return;vv.addEventListener('resize',nwFit);vv.addEventListener('scroll',nwFit);
  document.addEventListener('focusin',function(){setTimeout(nwFit,60);setTimeout(nwFit,350);});document.addEventListener('focusout',function(){setTimeout(nwFit,120);setTimeout(nwFit,450);});})();
// 一般頁面（意見回饋、編輯個人檔案…）打字：iPhone 有時會把整個畫面往上推，標題列跑到手機的時間後面。
// 標題列先跟著看得到的範圍走；停下來之後把推上去的距離改成捲 #root、整頁推回 0（推不回去就維持標題列跟著走）。新增紀錄（nwFit）、面板（sheetFit）、對話框自己處理
(function(){var vv=window.visualViewport,b=window.__box;if(!vv||!b)return;var css=document.documentElement.style,t=0,tries=0,touch=false;
  function plain(){var a=document.activeElement;return !!(a&&/^(TEXTAREA|INPUT)$/.test(a.tagName)&&b.contains(a)&&!a.closest('.page.nw,.sh,.dlg-wrap'));}
  function fit(){if(vv.scale>1.01)return;var o=Math.round(vv.offsetTop);
    if(window.innerHeight-vv.height<=120&&o<=1){tries=0;clearTimeout(t);css.removeProperty('--kb-top');b.style.height='';return;}
    css.setProperty('--kb-top',Math.max(0,o)+'px');
    if(o>1&&tries<3){clearTimeout(t);t=setTimeout(home,150);}}
  function home(){var o=vv.offsetTop;if(o<=1||vv.scale>1.01||!plain())return;if(touch){t=setTimeout(home,300);return;}
    tries++;b.style.height=Math.round(vv.height)+'px'; // 縮成鍵盤上面那一塊，短的頁面才有得捲
    var y=b.scrollTop;b.scrollTop=y+o;var d=b.scrollTop-y;window.__home();
    setTimeout(function(){if(vv.offsetTop>1){b.scrollTop-=d;tries=3;}fit();},300);}
  document.addEventListener('touchstart',function(){touch=true;},{passive:true});
  document.addEventListener('touchend',function(e){if(!e.touches.length)touch=false;},{passive:true});document.addEventListener('touchcancel',function(){touch=false;},{passive:true});
  vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);
  document.addEventListener('focusin',function(){setTimeout(fit,60);setTimeout(fit,350);});document.addEventListener('focusout',function(){setTimeout(fit,120);setTimeout(fit,450);});})();
// iPhone 的毛病：鍵盤收起來（或從別的 App 切回來）之後，畫面有時沒有歸位，整個版面比看得到的範圍高出一截，
// 結果上面的標題列跑到螢幕外、底部的頁籤列浮在畫面中間。發現有這個落差、又沒有在打字時，輕輕捲一下逼它重新對齊
(function(){var vv=window.visualViewport;if(!vv)return;
  // 只有「鍵盤可能開著」才先不動：文字輸入框、多行輸入框。下拉選單、日期欄、勾選框選完之後焦點還留在上面，但沒有鍵盤——
  // 以前把它們也算成「正在打字」，結果選完週次、日期之後就一直不修正，頁籤列卡在畫面中間
  function typing(){var a=document.activeElement;if(!a)return false;if(a.tagName==='TEXTAREA'||a.isContentEditable)return true;
    return a.tagName==='INPUT'&&!/^(checkbox|radio|file|button|submit|reset|date|time|month|week|datetime-local|range|color)$/.test(a.type||'');}
  function off(){return vv.offsetTop>1||Math.abs(vv.height-window.innerHeight)>1&&vv.scale===1;}
  // 手指還在螢幕上、或剛捲動過（含滑到底的回彈）：先不動。以前回彈時 Safari 的工具列收放讓 off() 短暫成立，
  // 這裡就硬捲一下、把頁籤列拿掉再放回來，滑到最底就會抖一下；等捲動停了還歪著再修
  function fix(){if(typing()||!off())return;
    if(touching||Date.now()-lastScroll<700){clearTimeout(later);later=setTimeout(fix,700);return;}
    if(window.__box){window.__home();return;}
    var y=window.scrollY;window.scrollTo(0,y+1);window.scrollTo(0,y);
    // 頁面短到捲不動時上面那一下沒有效果：把固定在底部的頁籤列重新排一次
    var tb=document.querySelector('.tabbar');if(tb){tb.style.display='none';void tb.offsetHeight;tb.style.display='';}}
  var touching=false,lastScroll=0,later=0;
  window.addEventListener('scroll',function(){lastScroll=Date.now();},{passive:true});
  document.addEventListener('touchstart',function(){touching=true;},{passive:true});
  document.addEventListener('touchcancel',function(){touching=false;},{passive:true});
  function soon(){setTimeout(fix,60);setTimeout(fix,400);setTimeout(fix,1000);}
  vv.addEventListener('resize',soon);
  vv.addEventListener('scroll',soon);
  document.addEventListener('focusout',soon);
  document.addEventListener('change',function(e){var t=e.target;if(t&&t.tagName==='SELECT')soon();},true);
  document.addEventListener('touchend',function(e){if(!e.touches||!e.touches.length)touching=false;if(off())soon();},{passive:true}); // 還是歪的話，手指一碰就再修一次
  window.addEventListener('orientationchange',soon);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)soon();});
  window.addEventListener('pageshow',soon);
})();
// 從螢幕左緣往右滑：回上一頁（等於點左上角的「返回」）。
// iPhone App：這一頁跟著手指走、下面露出上一頁（peel，照 iOS 內建的樣子）。填到一半、返回會先問的頁（data-ask、改過的欄位、__hold）和其他平台：內容稍微移動，放開時滑得夠遠才算。
// 上一頁用的是離開時留下的畫面（kepts[第幾層]，最多留最近 5 頁、只在手機記憶體；__peek = 現在這一頁底下是第幾層，0 = 沒有），滑動途中不執行程式、不發請求；平常不放在文件裡，免得被當成現在這一頁。
var kepts=[],peel=null,peeledY=-1,PEEL=!!window.__shell&&!window.__droid&&!!window.__box;
var COVER='.sh,.dlg-wrap,.bx-un,.tour,.mv'; // 蓋在上面的面板、視窗：開著時不返回（不然按到的是底下那一頁）
// App 要換到下一頁之前呼叫：把現在這一頁留下來。有表單、讀到一半、太大的頁不留，回傳 false
window.__keep=function(n){kepts.length=Math.min(kepts.length,n);if(!PEEL)return false;delete kepts[n-5];var root=document.getElementById('root'),pg=root.children.length===1&&root.firstElementChild;
  if(!pg||!pg.classList.contains('page')||window.__hold||pg.querySelector('textarea,[data-file],canvas,video,iframe,.loading,.skel,.content.busy,'+COVER)||pg.getElementsByTagName('*').length>8000)return false;
  kepts[n]={pg:pg,y:window.scrollY,f:fixedIn(pg,-window.scrollY)};return true;};
// 固定在畫面上的按鈕列：外層一移動，fixed 就會改成跟著外層排、跑掉位置。先記下原本在哪，移動時換成同一個位置的 absolute
function fixedIn(pg,top){return [].map.call(pg.querySelectorAll('.fixbar'),function(e){var r=e.getBoundingClientRect();return{e:e,s:e.getAttribute('style'),t:r.top-top,l:r.left,w:r.width};});}
function pin(f,on){f.forEach(function(x){if(on)x.e.style.cssText+=';position:absolute;box-sizing:border-box;margin:0;right:auto;bottom:auto;top:'+x.t+'px;left:'+x.l+'px;width:'+x.w+'px';else if(x.s===null)x.e.removeAttribute('style');else x.e.setAttribute('style',x.s);});}
function edited(){return [].some.call(document.querySelectorAll('#root .page input,#root .page textarea'),function(e){return e.type==='search'||e.type==='file'?false:e.type==='checkbox'||e.type==='radio'?e.checked!==e.defaultChecked:e.value!==e.defaultValue;});}
// 剛用手勢回來、畫面上放的是留著的那一份：App 就不用畫「讀取中」
window.__peeled=function(){return peeledY>=0;};
function stripBack(el){el.querySelectorAll(HSTRIP).forEach(function(x){x.__k=undefined;});stripSync();} // 離開過文件的橫排會回到最左邊：放回原本的位置
function peelable(){var k=PEEL&&window.__peek&&kepts[window.__peek];return !!k&&!!window.__pending&&!window.__hold&&!document.contains(k.pg)&&!!document.querySelector('#root .page:not([data-ask])>.bar .back .bk')&&!edited();}
function peelOn(){var kept=kepts[window.__peek],c=document.querySelector('#root .page>.content'),f=c?fixedIn(c,c.getBoundingClientRect().top):[],u=document.createElement('div'),d=document.createElement('div'),tb=kept.pg.querySelector('.tabbar'),mark=null;u.className='under';u.setAttribute('aria-hidden','true');d.className='under-dim';
  if(tb){mark=document.createComment('');tb.parentNode.replaceChild(mark,tb);} // 頁籤列只留畫面上那一條
  u.appendChild(kept.pg);u.appendChild(d);document.body.appendChild(u);document.documentElement.classList.add('peel');pin(kept.f,true);pin(f,true);stripBack(u);u.scrollTop=kept.y;d.style.top=u.scrollTop+'px';d.style.bottom=-u.scrollTop+'px'; // 墊著的那一層會捲，暗色要跟著對到看得到的範圍
 
  peel={u:u,d:d,tb:tb,mark:mark,k:kept,f:f,m:[].slice.call(document.querySelectorAll('#root .page>.bar,#root .page>.content')),w:window.innerWidth,x:0,v:0,px:0,pt:Date.now(),done:false,t:0};}
function peelTo(x,ms){var q=Math.max(0,Math.min(1,x/peel.w)),tr=ms?'transform '+ms+'ms cubic-bezier(.2,.8,.3,1)':'none';peel.x=x;
  peel.m.forEach(function(e){e.style.transition=tr;e.style.transform='translate3d('+x+'px,0,0)';});
  peel.u.style.transition=tr;peel.u.style.transform='translate3d('+(-30*(1-q))+'%,0,0)';peel.d.style.transition=ms?'opacity '+ms+'ms':'none';peel.d.style.opacity=String(.12*(1-q));}
// 收掉手勢：上一頁拿下來（頁籤列放回去）、這一頁歸位
function peelEnd(){var p=peel;if(!p)return;peel=null;clearTimeout(p.t);pin(p.k.f,false);pin(p.f,false);p.k.pg.remove();if(p.mark&&p.mark.parentNode)p.mark.parentNode.replaceChild(p.tb,p.mark);p.u.remove();
  p.m.forEach(function(e){e.style.transition='none';e.style.transform='';});document.documentElement.classList.remove('peel');}
function peelFree(go){var p=peel,w=p.w,ms=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches?1:Math.round(140+140*(go?1-p.x/w:p.x/w));p.done=true;peelTo(go?w:0,ms);
  p.t=setTimeout(function(){if(peel!==p)return;var b=document.querySelector('#root .bar .back'),root=document.getElementById('root');peelEnd();
    if(!go||!b||!window.__pending)return; // 還不能按（正在換頁）：留在這一頁
    b.click();if(window.__pending)return;
    // 按下去了：先把留著的上一頁放回來（這時按什麼都沒作用），App 畫好最新的再原地補上
    kepts.length=Math.min(kepts.length,window.__peek);root.replaceChildren(p.k.pg);stripBack(root);window.scrollTo(0,p.k.y);peeledY=p.k.y;},ms+20);}
var sw=null;
function swReset(now){sw=null;var c=document.querySelector('.content');if(c){c.style.transition=now?'none':'transform .15s';c.style.transform='';}}
document.addEventListener('touchstart',function(e){var t=e.touches[0];
  if(peel){if(!peel.done){sw=null;peelFree(false);}return;} // 滑到一半多放一根手指：彈回去
  var strip=e.target.closest&&e.target.closest('.hwk-row,.chips.scroll,.tsel-row,.gw-langs,.gw-cs,.rl-strip,.gf-strip,.qd-strip,.fsug-row,.nq-days,.cmp-fmt'); // 在可左右滑的那一排上、而且還能往回捲：那是捲那一排，不是返回
  sw=(e.touches.length===1&&t.clientX<32&&document.querySelector('.back')&&!document.querySelector(COVER)&&!(strip&&strip.scrollLeft>0))?{x:t.clientX,y:t.clientY,t:Date.now(),p:peelable()}:null;},{passive:true});
function swMove(e){if(!sw)return;var t=e.touches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y;
  if(sw.p){if(!peel){if(Math.abs(dy)>10&&Math.abs(dy)>=dx){sw=null;return;}if(dx<6||dx<=Math.abs(dy))return;if(!peelable()){sw.p=false;return;}peelOn();peel.px=t.clientX;sw.x=t.clientX;dx=0;}
    if(e.cancelable)e.preventDefault();var n=Date.now(),dt=n-peel.pt;if(dt>0){peel.v=peel.v*.3+(t.clientX-peel.px)/dt*.7;peel.px=t.clientX;peel.pt=n;}
    peelTo(Math.max(0,dx),0);return;}
  if(Math.abs(dy)>60&&Math.abs(dy)>dx){swReset();return;}
  var c=document.querySelector('.content');if(c&&dx>8){c.style.transition='none';c.style.transform='translateX('+Math.min(dx*0.4,70)+'px)';}}
document.addEventListener('touchmove',swMove,{passive:!PEEL}); // 跟著手指走的時候要擋住直的捲動
document.addEventListener('touchend',function(e){if(!sw)return;
  if(sw.p){sw=null;if(peel&&!peel.done){var v=Date.now()-peel.pt>90?0:peel.v;peelFree(v>.35||v>-.2&&peel.x>peel.w/2);}return;} // 甩得夠快、或過半而且沒有往回甩
  var t=e.changedTouches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y,quick=Date.now()-sw.t<900;
  var go=dx>70&&Math.abs(dy)<70&&quick;swReset(go); // 要返回就立刻歸位（不留動畫），跟直接按「返回」完全一樣
  if(go){var b=document.querySelector('.back');if(b)b.click();}});
document.addEventListener('touchcancel',function(){if(peel){sw=null;if(!peel.done)peelFree(false);return;}if(sw&&sw.p){sw=null;return;}swReset();});
// 網頁版：讓瀏覽器自己的「上一頁」（Safari 的邊緣右滑、Android 的返回鍵）也是回到 App 裡的上一頁，而不是離開網站。
// 做法：畫面上有「返回」時，在瀏覽紀錄裡墊一筆；瀏覽器往回走到這一筆之前，就替使用者按一次「返回」
var histOn=/^https?:/.test(location.protocol)&&!window.__shell,histGuard=false,histSkip=false;
function syncHist(){if(!histOn||document.querySelector('.loading'))return; // 「讀取中」只是過場，不動瀏覽紀錄
  var has=!!document.querySelector('.back');
  try{if(has&&!histGuard){history.pushState({ms:1},'');histGuard=true;}
      else if(!has&&histGuard){histGuard=false;histSkip=true;history.back();}}catch(_){histOn=false;}}
window.addEventListener('popstate',function(){if(histSkip){histSkip=false;return;}
  if(!histGuard)return;histGuard=false;var b=document.querySelector('.back');if(b)b.click();});
// 有 data-fold 的隱藏按鈕＝「滑動就收合」：畫面上出現之後，使用者滑超過 160px、而且沒有正在打字，就替他點一下（由那一頁決定要收什麼）
var foldY=null;
window.addEventListener('scroll',function(){var b=document.querySelector('[data-fold]');if(!b){foldY=null;return;}if(foldY===null){foldY=window.scrollY;return;}
  var a=document.activeElement;if(a&&/^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName))return;
  if(Math.abs(window.scrollY-foldY)>160){foldY=null;b.click();}},{passive:true});
// 週次的選單選完就放掉焦點（留著的話，之後補資料的重畫會以為還在輸入而不畫）
document.addEventListener('change',function(e){var t=e.target;if(t&&t.tagName==='SELECT')t.blur();}); // 下拉選單選完就放掉焦點（iPhone 的選單收起來之後版面才會歸位）
// 電腦版：週次那一列可以用鍵盤左右鍵換週（沒有在打字的時候）
document.addEventListener('keydown',function(e){if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;var t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;var b=document.querySelectorAll('.wk .wk-b');if(b.length!==2)return;var x=b[e.key==='ArrowLeft'?0:1];if(x.hasAttribute('data-act')){e.preventDefault();x.click();}});
document.addEventListener('keydown',function(e){if(e.key==='Enter'){if(isLive(e.target)){e.target.blur();return;}var b=document.querySelector('[data-enter]');if(b)b.click();}}); // 搜尋欄按 Enter：收起鍵盤（結果早就出來了）
<\/script></body></html>`;

// src/platform-scriptable.ts
function settingsFile() {
  let fm;
  try {
    fm = FileManager.iCloud();
    fm.documentsDirectory();
  } catch (_) {
    fm = FileManager.local();
  }
  const dir = fm.joinPath(fm.documentsDirectory(), "電影行程");
  if (!fm.fileExists(dir)) fm.createDirectory(dir, true);
  return { fm, path: fm.joinPath(dir, "設定.json") };
}
var web = null;
var IMG_PREFIX = "movie-thumb2-";
var OLD_PREFIX = "movie-img-";
var THUMB_W = 300;
var hash = (s) => {
  let h2 = 5381;
  for (let i = 0; i < s.length; i++) h2 = (h2 * 33 ^ s.charCodeAt(i)) >>> 0;
  return h2.toString(16);
};
var imgPath = (url) => {
  const fm = FileManager.local();
  return fm.joinPath(fm.cacheDirectory(), IMG_PREFIX + hash(url) + ".jpg");
};
var imgJobs = {};
var pruned = false;
function pruneImages() {
  if (pruned) return;
  pruned = true;
  try {
    const fm = FileManager.local();
    const dir = fm.cacheDirectory();
    for (const n of fm.listContents(dir)) {
      const p = fm.joinPath(dir, n);
      if (n.startsWith(OLD_PREFIX)) fm.remove(p);
      else if (n.startsWith(IMG_PREFIX) && Date.now() - fm.modificationDate(p).getTime() > 14 * 864e5) fm.remove(p);
    }
  } catch (_) {
  }
}
var isImageB64 = (b64) => /^(\/9j\/|iVBOR|R0lGOD|UklGR)/.test(b64);
var dataUrlMem = {};
function cachedImage(url) {
  if (dataUrlMem[url]) return dataUrlMem[url];
  try {
    const fm = FileManager.local();
    const p = imgPath(url);
    if (!fm.fileExists(p)) return null;
    const b64 = fm.read(p).toBase64String();
    if (!b64 || b64.length < 200 || !isImageB64(b64)) {
      fm.remove(p);
      return null;
    }
    return dataUrlMem[url] = (b64.startsWith("iVBOR") ? "data:image/png;base64," : "data:image/jpeg;base64,") + b64;
  } catch (_) {
    return null;
  }
}
function toThumb(d) {
  try {
    const img = Image.fromData(d);
    if (!img || !img.size.width) return d;
    if (img.size.width <= THUMB_W) return d;
    const w = THUMB_W;
    const h2 = Math.round(img.size.height * w / img.size.width);
    const ctx = new DrawContext();
    ctx.size = new Size(w, h2);
    ctx.respectScreenScale = false;
    ctx.opaque = true;
    ctx.drawImageInRect(img, new Rect(0, 0, w, h2));
    return Data.fromJPEG(ctx.getImage()) || d;
  } catch (_) {
    return d;
  }
}
var scriptablePlatform = {
  async fetchText(url, headers, opts) {
    const r = new Request(url);
    r.headers = headers;
    r.timeoutInterval = 20;
    if (opts?.method) r.method = opts.method;
    if (opts?.body !== void 0) r.body = opts.body;
    const body = await r.loadString();
    return { status: r.response && r.response.statusCode || 200, body };
  },
  async runInWebView(body) {
    if (!web) {
      web = new WebView();
      await web.loadHTML("<html><body></body></html>", "https://twshowtimes.com/");
    }
    return await web.evaluateJavaScript(`(function(){${body}
})()`, false);
  },
  async loadSettingsJSON() {
    try {
      const { fm, path } = settingsFile();
      if (!fm.fileExists(path)) return null;
      await fm.downloadFileFromiCloud(path);
      return fm.readString(path);
    } catch (_) {
      return null;
    }
  },
  saveSettingsJSON(json) {
    try {
      const { fm, path } = settingsFile();
      fm.writeString(path, json);
    } catch (_) {
    }
  },
  cacheGet(name) {
    try {
      const fm = FileManager.local();
      const p = fm.joinPath(fm.cacheDirectory(), "movie-" + name);
      return fm.fileExists(p) ? fm.readString(p) : null;
    } catch (_) {
      return null;
    }
  },
  cacheSet(name, value) {
    try {
      const fm = FileManager.local();
      fm.writeString(fm.joinPath(fm.cacheDirectory(), "movie-" + name), value);
    } catch (_) {
    }
  },
  cachedImage,
  cacheImage(url) {
    return imgJobs[url] ||= (async () => {
      pruneImages();
      const hit = cachedImage(url);
      if (hit) return hit;
      const r = new Request(url);
      r.timeoutInterval = 20;
      const d = await r.load();
      const status = r.response && r.response.statusCode || 200;
      if (status !== 200 || !d) return null;
      const b64 = d.toBase64String();
      if (b64.length < 200 || !isImageB64(b64)) return null;
      const fm = FileManager.local();
      const p = imgPath(url);
      const tmp = p + ".tmp";
      fm.write(tmp, toThumb(d));
      if (fm.fileExists(p)) fm.remove(p);
      fm.move(tmp, p);
      return cachedImage(url);
    })().catch(() => null);
  }
};

// src/tv.ts
var SHOW_KEEP = 10 * 6e4;

// src/nowlink.ts
var CITY = {
  基隆市: "kl",
  台北市: "tp",
  新北市: "ntp",
  桃園市: "ty",
  新竹市: "hc",
  新竹縣: "hcc",
  苗栗縣: "ml",
  台中市: "tc",
  彰化縣: "ch",
  南投縣: "nt",
  雲林縣: "yl",
  嘉義市: "cy",
  嘉義縣: "cyc",
  台南市: "tn",
  高雄市: "ks",
  屏東縣: "pt",
  宜蘭縣: "il",
  花蓮縣: "hl",
  台東縣: "tt",
  澎湖縣: "ph",
  金門縣: "km",
  連江縣: "lj"
};
var CHAIN = { 威秀: "vs", 秀泰: "st", 國賓: "ab", in89: "in", 新光: "sk", 喜樂時代: "ct", 百老匯: "bw", 美麗新: "mn", 光點: "sp", 獨立影城: "ind" };
var FMT = { IMAX: "imax", 杜比: "dolby", "4DX": "4dx", MX4D: "mx4d", ScreenX: "screenx", 巨幕: "giant", LED: "led", 頂級廳: "premium", "3D": "3d" };
var back = (m) => {
  const o = {};
  for (const k of Object.keys(m)) o[m[k]] = k;
  return o;
};
var CITY_OF = back(CITY);
var CHAIN_OF = back(CHAIN);
var FMT_OF = back(FMT);

// src/changelog.ts
var CHANGELOG = [
  {
    id: "2027-01-02",
    date: "2027/01/02",
    items: [
      { kind: "better", text: "「現正上映」上面的按鈕從五排變三排，一打開就看得到更多部片：類別、出品國別、發行商收進「篩選」，排序收成一顆。原本的「所有電影」改叫「放映影城」" },
      { kind: "new", text: "篩選時每個選項都寫剩下幾部，點「全部」可以搜尋；「歷年電影」的「更多篩選」也一樣" },
      { kind: "better", text: "首頁的「本週新片」：這星期的片都上映後，隔天起換成「下週新片」，一打開就看得到接下來要上映的。這星期剛上映的在「現正上映」找" },
      { kind: "new", text: "快速紀錄：一次滑 20 部熱門電影，看過、分數、收藏、待看、片單一路按下去就記好。從個人頁或「新增紀錄」的選片頁進去，可以整輪都只有自己看得到" },
      { kind: "new", text: "電影頁多了「加入片單」：打勾就放進去，也可以當場新增一份" },
      { kind: "new", text: "片單可以匯出給 Letterboxd：設定的「匯出我的資料」選「給 Letterboxd」，一份片單一個檔" },
      { kind: "new", text: "從 Letterboxd 匯入時，你做的片單也會一起帶進來：每一份自己選要公開，還是只有自己看得到" },
      { kind: "better", text: "從 Letterboxd 匯入時，片名對得更準，不會再配到別部片" },
      { kind: "better", text: "編輯片單：每部片前面多了移除的按鈕，不用再打開「⋯」找" },
      { kind: "better", text: "「新增紀錄」變簡單了：拿掉多餘的說明，看完的感覺收成一行，選了日期才問在哪裡看、跟誰看" },
      { kind: "better", text: "在「新增紀錄」記特典，領取日期會跟觀看日期同一天，也可以自己改；選好的海報照原本的形狀顯示，不再裁成方形" },
      { kind: "better", text: "記特典選海報圖時，「背景圖」改叫「橫式海報」" },
      { kind: "better", text: "貼文的文字不再另外匯出到公開的 GitHub，只留統計數字；隱私權政策同步更新" },
      { kind: "better", text: "社群：只評分的那一列，分數跟其他貼文對齊了；片名太長會換行，不再被截掉" },
      { kind: "better", text: "海報：有台灣版的，會自動換成台灣版，不再停在簡體或其他地區的版本" },
      { kind: "better", text: "貼文的大頭貼和海報對齊了，間隔也放寬；看片的日期、影城、跟誰看移到片名下面" }
    ]
  },
  {
    id: "2027-01-01b",
    date: "2027/01/01",
    items: [
      { kind: "new", text: "新增「影集」頁籤：熱門、最近首播、即將播出，也可以搜尋全部影集。影集頁看得到評分、預告、哪裡可以線上看、各季和演職員" },
      { kind: "new", text: "影集也可以評分、寫貼文、收藏、加入待看，記下看完哪一季；個人頁的「看過」分成電影和影集，片單也能加影集" },
      { kind: "better", text: "「影城」頁籤換成「影集」：找影城從首頁的「依影城找」進去，「電影」右上角的影城圖示也可以；收藏的影城一樣在首頁" },
      { kind: "better", text: "操作起來更順：面板收起來會滑下去、用手指甩會接著你的速度走，底部頁籤和開關會滑過去，推噓的數字會滾動。手機開了「減少動態」的照舊直接換" },
      { kind: "better", text: "首頁的「本週新片」：這星期的片都上映後，後面會接著放下週的新片" },
      { kind: "better", text: "分享個人頁的圖卡換成跟個人頁一樣的五個數字：看過、今年、貼文、片單、特典" },
      { kind: "better", text: "往下拉重新整理會留在原本的分類：在「即將上映」「歷年電影」「影展」往下拉，不會再跳回「現正上映」，篩選和搜尋字也都留著。動畫也換了新的" },
      { kind: "better", text: "網路慢的時候第一次打開，片單和評分會自己補齊，不用重新整理；打開 App 要下載的資料也變少了" },
      { kind: "better", text: "搜尋特別場的名稱也找得到電影：搜「黑球相遇」會列出《黑球》" },
      { kind: "better", text: "「幫我挑一部」不會再挑到影城的「休館」公告；《燕尾蝶》《神隱少女》的特別場和《復仇者聯盟:末日崛起》的「末日模式」場次併回原本那部電影，海報、評分都看得到" },
      { kind: "better", text: "「現正上映」每部片的小字變短，一次看得到更多部。票房切到票房排序再看" },
      { kind: "better", text: "電影頁的評分多寫了幾個人評的；點評分可以看平均幾分，原網站也從那裡開" },
      { kind: "better", text: "已經結束的影展先列出全部的片，不用一天一天點" }
    ]
  },
  {
    id: "2026-12-31q",
    date: "2026/12/31",
    items: [
      { kind: "new", text: "可以做自己的片單：挑幾部片、取個名字、寫一句介紹，分享給片友或朋友。從「我的個人頁」的「片單」進去；看到喜歡的片單可以按「喜歡」，對方會收到通知" },
      { kind: "new", text: "個人頁多了「今年」：今年看過幾部，點進去照月份排，以前的年份也找得到。別人看到的只算每部片最近一次觀影，不含只有自己看得到的" },
      { kind: "better", text: "個人頁最上面重新排過：頭像、暱稱、數字和按鈕更清楚" },
      { kind: "better", text: "片刻會員的大頭貼外圈改成金色" },
      { kind: "new", text: "匯出我的資料：完整備份多了片單" },
      { kind: "better", text: "影城頁的地址右邊多了複製圖示" },
      { kind: "better", text: "還沒有紀錄的頁面（看過、貼文、特典、待看清單、揪人看…）重新設計，看得出可以從哪裡開始" },
      { kind: "new", text: "1 月主題「阿嬤講的話」的片單，每部片多了海報、片長、線上哪裡看得到" },
      { kind: "new", text: "1 月限定徽章可以轉著看，背面刻著你的暱稱，還能做成影片分享" },
      { kind: "new", text: "評分和記錄改成一頁填完：電影頁直接點分數，哪一天看的、貼文、特典都在同一頁，全部選填，按一次「儲存」就好。存好後電影頁只留一行「我的紀錄」" },
      { kind: "better", text: "改分數、選看完的感覺、取消評分，都移到「我的紀錄」" },
      { kind: "better", text: "記特典的「選配圖」改叫「選海報圖」" },
      { kind: "better", text: "看完的電影也找得到紀念票了：「我的紀錄」的觀影紀錄下面可以直接下載。看過好幾次的可以選哪一次；還沒填日期或影城的，會告訴你補什麼" },
      { kind: "better", text: "分享圖卡的配色只列現在能用的，不再放還沒拿到的深藍" },
      { kind: "better", text: "讀取中的場記板動畫重新畫過" },
      { kind: "new", text: "連不上網路時，看過的電影清單、影城和場次照樣看得到，最上面會寫是什麼時候的資料；網路回來會自己更新" },
      { kind: "better", text: "修正：訊號很弱時一直停在「讀取電影清單…」" },
      { kind: "better", text: "iPhone App 寫意見回饋時，上面的「返回」不會再跟手機的時間擠在一起" },
      { kind: "better", text: "刪除帳號時，登入後送過的意見回饋也會一起刪除" },
      { kind: "better", text: "設成「只有自己看得到」的片，分享的特典照片也一起收起來，不列在別人的選圖清單；改回公開就恢復" },
      { kind: "better", text: "「記一筆」改叫「新增紀錄」，填好的到「我的紀錄」看；幾個說法不一樣的地方也統一了" },
      { kind: "new", text: "現正上映的「幫我挑一部」，在哪裡看可以選「全台」" },
      { kind: "better", text: "打開首頁時，「本週新片」會馬上顯示上次看到的海報，有新片再換上" }
    ]
  },
  {
    id: "2026-12-30n",
    date: "2026/12/30",
    items: [
      { kind: "better", text: "觀影紀念票的「海報票」改成限時動態的比例，整張海報完整露出；下面可以放你的貼文，或留白到 IG 自己寫" },
      { kind: "better", text: "同一個帳號在幾台裝置上用：一台看過的通知，其他台不會再算成新的" },
      { kind: "better", text: "「我的收藏 → 發行商」每一家的片數縮成一行，比較好比；首頁和收藏頁的說明文字改短，小螢幕不再多折一行" },
      { kind: "better", text: "修正：凌晨的特別場，通知會把同一場寫成兩天，現在跟場次表一樣列在前一晚" },
      { kind: "better", text: "光點華山標「特殊場」的場次，現在歸在同一部電影裡，也算特別場" },
      { kind: "better", text: "「幫我挑一部」換了樣子：不再佔一整排，現正上映放在清單標題的右邊，待看清單和「現在可以看」放在清單上面" },
      { kind: "new", text: "新通知「有特別場時」：收藏和待看的電影排了海報場、特典場、應援場、跨年場這類特別場，會告訴你哪一種、哪一天、哪一間，點了直接看到那幾場。預設看你收藏的影城，也可以改成全台或幾個縣市" },
      { kind: "better", text: "通知設定選影城的地方重新設計：縣市照北、中、南、東部排成格子，不用再一直滑" },
      { kind: "better", text: "修正：同一個帳號在兩台裝置上用，收藏或待看有時會不見。現在兩台各自加的都會留著，取消的不會跑回來；沒網路時改的，連上網路後會自動補存到帳號" },
      { kind: "better", text: "修正：沒網路時按送出（揪人看、評分、記一筆…）有時顯示英文，現在會寫「連不上網路」" },
      { kind: "better", text: "現正上映的「幫我挑一部」，在哪裡看可以複選，例如台北市和新北市一起找" },
      { kind: "new", text: "1 月的每月主題換成「阿嬤講的話」（2027/1/1 開始）：為片單上的 2 部台語、客語、原住民族語言或台灣手語片寫貼文，就拿到 1 月限定徽章，什麼時候看的都算" },
      { kind: "better", text: "修正：打開電影頁後畫面閃一下或連閃好幾下、往下滑時被拉回最上面。網路慢、有資料讀不到的時候也不會再閃" },
      { kind: "better", text: "修正：片刻評分讀不到時一直停在「讀取中…」，現在會寫讀不到，可以按「再試一次」" },
      { kind: "better", text: "首頁的海報排，片名改成最多兩行，看得到是系列的哪一集" },
      { kind: "better", text: "「我的收藏 → 電影」下面的「現正上映」不再重複列已經收藏的片，往下滑會全部列出來（以前只列前 40 部）" },
      { kind: "better", text: "修正：在「我的收藏」點 ♡ 收藏或點 ♥ 取消，清單會跳一列、容易點到別部片。現在停在原位，點錯可以馬上點回來" },
      { kind: "better", text: "首頁收藏的影人，名字不再斷在奇怪的地方；文字放大時，片名和影人名字也看得完整" },
      { kind: "better", text: "修正：影人的照片，首頁、「我的收藏」、搜尋結果跟影人頁不一樣。現在會跟著更新成同一張" },
      { kind: "better", text: "修正：同一部片用不同片名收藏過（例如《跑趴男孩》和《特別場-跑趴男孩》），同樣的通知會收到好幾則。現在只通知一次，片名也統一" }
    ]
  },
  {
    id: "2026-12-29f",
    date: "2026/12/29",
    items: [
      { kind: "new", text: "片刻有 Threads 帳號了（@movietimetw），新功能和每週票房會發在那裡。從「設定 → 關於片刻」點進去" },
      { kind: "better", text: "修正：五十多部歷年電影放成同名的另一部片（例如《BIG》《少女》《我想吃掉你的胰臟》），海報、評分、類別和簡介都換成正確的那一部；還找不到正確資料的先空著" },
      { kind: "better", text: "修正：《航海王：奪寶爭霸戰》列在 2018 年的票房排行、《G風暴》列在 2020 年（官方資料的年份寫錯），改回 2019 年和 2022 年" },
      { kind: "better", text: "修正：收藏、待看的舊片，遇到同名的新片上映時會變成新片。現在分得出來" },
      { kind: "better", text: "修正：收藏過同名的舊片，新片的愛心不會再跟著亮。兩部可以各自收藏、放待看，通知也分開（少數較早的收藏可能還分不出來）" },
      { kind: "better", text: "很窄的手機上，影城頁的片名自己一行，不再擠成好幾行" },
      { kind: "better", text: "貼文上的「首位片友」改成「本片第一則」：意思是這部片在片刻的第一則貼文，不是第一位使用片刻的人" }
    ]
  },
  {
    id: "2026-12-28o",
    date: "2026/12/28",
    items: [
      { kind: "better", text: "修正：編輯個人檔案、意見回饋、回報場次打到一半，點到下面的頁籤就全部不見。現在離開前會先問；留言寫到一半關掉再打開，字也還在" },
      { kind: "better", text: "修正：有些片在電影頁少了場次（例如《紅色情深》、TAEYEON 演唱會只列出一部分影城），現在全部列出來" },
      { kind: "better", text: "只在特定戲院排幾天的片（例如《夜王》），歷年電影、影人頁也改寫下一次放映的日期，不再寫「上映中」" },
      { kind: "better", text: "修正：《快樂腳》放成第二集的預告" },
      { kind: "better", text: "通知頁看得到片友的徽章和會員框" },
      { kind: "better", text: "修正：貼文或留言刪掉、改成只有自己看得到之後，晚一點的通知還是會寫出內容。現在不會再送，通知頁也會一起拿掉" },
      { kind: "better", text: "修正：標了有雷的貼文和留言，內容會直接出現在通知頁。現在只寫「有雷」，點進去才看得到" },
      { kind: "better", text: "修正：不公開帳號的徽章，沒追蹤的人在邀請頁看得到" },
      { kind: "better", text: "修正：刪除帳號時，在別人貼文底下寫的留言沒有一起刪掉。現在會全部刪除" },
      { kind: "better", text: "畫面整理：同一種按鈕、日期和面板在每一頁長得一樣，選到的日期看得更清楚；電影頁只有「查場次」是藍色大按鈕，貼文和標籤也更簡潔" },
      { kind: "new", text: "手機登入過，電腦不用再打密碼：在電腦打開登入頁，用手機相機掃 QR Code，在手機上按同意就登入同一個帳號。掃不了的話，到手機的「設定 → 同步與登出 → 登入電腦」輸入代碼" },
      { kind: "new", text: "「同步與登出」多了「登出其他裝置」：忘了在別人的電腦登出時，用手機就能讓它登出" },
      { kind: "better", text: "修正：同一部電影在電影清單列成兩筆（例如《讓子彈飛》的台詞應援場、《復仇者聯盟:末日崛起》的元旦場），同一場在影城頁出現兩次。現在合成一筆，場次種類標在場次上" },
      { kind: "better", text: "口述影像場在電影清單自己一筆，搜尋「口述影像」就找得到；海報、簡介、評分跟原片一樣，兩邊的電影頁可以互相切換" },
      { kind: "better", text: "修正：還沒上映的電影（例如《南榕》），TMDB 後來有了海報，片刻卻一直沒有。現在打開電影頁就會補上，最慢隔一天" },
      { kind: "new", text: "即將上映找得到更多片：開眼電影網還沒列、TMDB 已經登記台灣上映日的也會列出來（例如《南榕》），可以先收藏；還沒有台灣片名的片，電影頁也會寫上映日" },
      { kind: "better", text: "往下拉重新整理也會重抓即將上映的片單，不用等幾個小時" },
      { kind: "better", text: "修正：老片只在某間戲院排了幾天（例如《阿拉斯加之死》），卻寫成「即將上映」。現在寫出下一次放映的日期（「1/22 有場次」）和是哪一年的片" },
      { kind: "better", text: "修正：有幾部片的「觀看預告」放到別部電影、影集或電玩的影片（例如《阿拉斯加之死》《單身動物園》《遮蔽的天空》），現在優先放台灣版的預告" },
      { kind: "better", text: "補上三百多部電影的海報，大多是歷年電影（例如《不可能的任務：致命清算 第一章》《旅鼠1:阿卡迪亞》《馬屁王》），其中很多部也補上了評分；之後沒有海報的片會更快補上" },
      { kind: "better", text: "已經可以查場次、還沒上映的片，有些電影頁只寫「即將上映」，現在會寫出上映日期，跟首頁一樣" },
      { kind: "better", text: "影人的頭貼改成對準臉：以前很多人的臉偏低、下巴被切掉（例如春風、甄子丹）" },
      { kind: "better", text: "打開影人頁時，頭貼跟頁面一起出現，不會先閃出一個字才換成照片" },
      { kind: "better", text: "修正：螢幕窄的手機上，影人頁「上映中／即將上映／已下檔」的字擠在一起" }
    ]
  },
  {
    id: "2026-12-27k",
    date: "2026/12/27",
    items: [
      { kind: "new", text: "不知道看哪部？到「電影」的「現正上映」按「幫我挑一部」，就從收藏影城今天還沒開演的場次挑一部，不喜歡可以換一部，也可以換日期、影城和想看什麼樣的。「現在可以看」找到場次之後也可以按" },
      { kind: "new", text: "待看清單可以照串流平台篩選：按「幫我挑一部」右邊的篩選，選 Netflix、Disney+ 等平台，只列訂閱或免費就看得到的片" },
      { kind: "better", text: "待看清單的每一組都可以收合；片多的先列 5 部，按「顯示全部」再展開" },
      { kind: "new", text: "待看清單多了「幫我挑一部」：選在哪裡看（影城或 Netflix、Disney+ 等平台）、有多少時間、想看什麼樣的，就從待看清單挑一部今天看得到的，不喜歡可以換一部" },
      { kind: "new", text: "「哪裡可以線上看」直接列出台灣的平台，點了就能過去，手機裝了那家的 App 多半會直接開 App：訂閱就能看、免費看、租借或購買分開列，包含 Netflix、Disney+、CATCHPLAY+、Hami Video、friDay 影音、LiTV 等。friDay 影音和 LiTV 的片單會在兩天內陸續補齊" },
      { kind: "new", text: "還沒用過待看清單的人，打開電影頁會有一段示範：收藏放喜歡的片，待看放還沒看的片，還沒上映的片兩邊都會通知" },
      { kind: "better", text: "修正：美麗華大直影城沒有場次。官網和原本的來源都讀不到時，改用開眼電影網的場次" },
      { kind: "better", text: "修正：刪除帳號後，登入同一個帳號的其他裝置還連著那個帳號的推播。現在全部一起取消，收藏電影的通知照舊" },
      { kind: "better", text: "修正：iPhone App 的通知頁會漏掉沒點開的通知，時間也會變成打開 App 的時間。現在每一則都會列出來，時間是送出的時間" },
      { kind: "better", text: "修正：Android App 的通知頁有時會少列內容相同的通知；點了通知進來，時間也會變成點的時間" },
      { kind: "better", text: "修正：左右滑的卡片（你可能想追蹤、個人頁的收藏和特典、相關電影）點進去再返回，會留在原本滑到的位置，不再跳回最左邊" },
      { kind: "better", text: "首頁、設定、通知設定拿掉多餘的說明文字，一頁看得到更多項目" },
      { kind: "better", text: "檢舉照片會先問一次才送出，不怕誤按" }
    ]
  },
  {
    id: "2026-12-26c",
    date: "2026/12/26",
    items: [
      { kind: "better", text: "用電腦或平板看時，內容改成置中、不再拉到整個螢幕寬，片名和右邊的影城數、場次不會離太遠" },
      { kind: "better", text: "沒選到的分類、排序、類別字改深了，比較好讀；「哪裡可以線上看」、影城名稱、「查看全部留言」這些小字也比較好點到" },
      { kind: "better", text: "修正：誠品電影院的場次從 12/16 起沒有更新，現在恢復每小時更新" },
      { kind: "better", text: "觀影紀念票全部重新排版：每一款的重點更大更清楚，間距也整理過。美麗華、in89、新光、台鋁、樂聲和通用款改得最多" },
      { kind: "better", text: "修正：片名、影廳名稱很長時，紀念票上的字會疊在一起或被切掉。現在片名會完整印出來，沒填的影廳、座位、時間也不會留下空格" }
    ]
  },
  {
    id: "2026-12-25x",
    date: "2026/12/25",
    items: [
      { kind: "new", text: "手機 App 可以自己檢查有沒有新版：設定最下面按「檢查更新」，有的話下載好就能馬上換。App 要更新到新版" },
      { kind: "new", text: "手機 App 會自己換新版：有修正或小調整時，App 在背景下載，下次打開就換好，不用到商店更新。下載時頁籤列上方看得到進度，等不及可以按「現在換」。要先更新到這一版以後的 App 才會有" },
      { kind: "new", text: "文字可以放大了：會跟著 iPhone 的字級設定，也可以在設定的「文字大小」自己選標準、大、特大，按鈕和版面會跟著調整。Android 用瀏覽器開的請在設定裡選；兩種手機 App 要更新到新版" },
      { kind: "new", text: "意見回饋會自動帶入系統版本，站長比較好找出問題。可以改選別的版本或不附上，也可以關掉自動帶入" },
      { kind: "new", text: "意見回饋可以接著回覆站長：站長回覆後，那一則下面會有「回覆」，問題還在或想多說一點都能接著寫，不用另外送一則" },
      { kind: "better", text: "修正：iPhone App 和主畫面版寫貼文、編輯貼文時，鍵盤會蓋住正在打的字和格式工具列" },
      { kind: "better", text: "修正：在留言面板打字時，面板會蓋到手機最上面的時間和電量，輸入框下面也空了一塊。現在讓開狀態列，看得到的貼文和留言也變多" },
      { kind: "better", text: "從「寫貼文」進去不會馬上跳出鍵盤，點了輸入框才打開，可以先評分" },
      { kind: "better", text: "上映日、片長、說明這類小字都加大一點，比較好讀" },
      { kind: "better", text: "修正：iPhone App 底部頁籤列的大頭貼變成表情符號。App 要更新到新版" },
      { kind: "better", text: "記特典選配圖時，第一次會示範怎麼找圖：照海報上的字選語言，橫式海報在「背景圖（橫的）」，真的找不到再自己拍照上傳" },
      { kind: "better", text: "按搜尋框的叉叉只清掉文字，不會再跳出鍵盤；正在打字時按，可以接著打" },
      { kind: "new", text: "電影頁看得到這部片參加過哪些台灣的影展：片名旁邊會有桂冠和影展名稱，點了看完整的清單和日期，再點就到影展那一頁。目前有 2026 年的 12 個影展和 2025 年的酷兒影展" },
      { kind: "new", text: "電影頁也看得到這部片在哪些國外影展放映過：坎城、威尼斯、柏林、多倫多、釜山、東京等 26 個影展。點「國外影展」那一行，台灣和國外的影展紀錄列在同一頁，附上日期" },
      { kind: "better", text: "黑白版改成獨立的作品：《哥吉拉-0.0 黑白版》有自己的電影頁、場次、評分和貼文，不再跟原版混在一起，兩邊的頁面可以互相切換。以前的評分和貼文都留在原版" },
      { kind: "better", text: "iPhone App 底部的頁籤列改成 iOS 自己的玻璃樣式，按住可以左右滑著切換。要 iOS 26 以上，App 也要更新到新版" },
      { kind: "better", text: "票房資訊的上映日期改成正式上映日。上映前就有特映、搶先場的片，會另外列出「票房起算日」，還沒正式上映的標「即將上映」，不再寫成已下檔" },
      { kind: "better", text: "重映的片寫得更清楚：正在上映的老片會標「重映」或「2001 年的片」，寫的是這一次的上映日，不再寫好幾年前的日期。查得到以前在台灣上映過的才標「重映」，歷次上映也補上了片名寫法不同的那幾次" },
      { kind: "better", text: "修正：有幾部片的當週票房算得太高（把上映以來的累計都算進同一週），過去幾週的排行也一起更正" },
      { kind: "better", text: "修正：同一部片的「特別場」「搶先場」「海報場」在收藏和待看清單裡各列一筆，點開卻是同一頁。現在併成一部，各種場次都在那部片的電影頁裡" },
      { kind: "better", text: "收藏、待看清單裡參加過影展的片，影展結束後改開院線的電影頁，看得到上映日和票房；影展片的頁面也多了連到院線頁的一列" },
      { kind: "better", text: "電影和影人的簡介只有外文時，按「翻譯成繁體中文」直接在 App 裡翻譯，不用跳到網頁。iPhone 要 iOS 17.4 以上，Android 要裝 Google 翻譯，App 也要更新到新版；其他情況照舊開 Google 翻譯的網頁" },
      { kind: "better", text: "修正：打開有些電影頁會卡住好幾秒、按什麼都沒反應，剛上映、還查不到片長的片特別容易發生" },
      { kind: "better", text: "iPhone App 從螢幕左邊往右滑返回時，畫面會跟著手指移動，看得到上一頁，滑到一半也可以反悔。設定裡的頁面和其他頁現在也都有，可以連續滑回好幾頁" },
      { kind: "better", text: "清單滑到很下面時，點最上面的標題就會回到頂端" },
      { kind: "better", text: "首頁的收藏電影、影人和本週新片左右滑更順：滑到一半不會再頓住。我的收藏往下捲時，也不會被拉回去" },
      { kind: "better", text: "歷年電影剛更正過資料的，簡介、演職員、評分大約 10 分鐘就會補上，不用等到隔天" },
      { kind: "better", text: "修正：通知頁有好幾則新通知時，底色之間會露出白色缺角，現在連成一整片" },
      { kind: "new", text: "知道哪一場是海報場、特典場這類特別場，可以回報了：在場次右邊按「回報」，點那幾場、選「這是特別場」和種類，也可以自己填名稱。確認後，大家都會在那一場看到標籤" },
      { kind: "better", text: "電影頁的「特別場」篩選也找得到海報場、特典場了，場次後面會標出來。跨年場、耶誕場也算" },
      { kind: "better", text: "修正：過了午夜才開演的場次（例如跨年夜 1/1 00:30）有的列在前一晚、有的列在隔天，有時兩天都有。現在一律列在前一晚，寫明「1/1（五）凌晨」，加入行程、分享、揪人看也寫實際的日期" },
      { kind: "better", text: "過了午夜打開，昨晚還沒開演的凌晨場也看得到，不會因為換日就不見" },
      { kind: "better", text: "修正：《復仇者聯盟:末日崛起》的彩蛋版、INFINITY VISION、RealD 3D 在電影清單各列一筆，現在併成一部，各種場次都在同一個電影頁" },
      { kind: "better", text: "場次標籤上的「IV」改寫成全名「INFINITY VISION」，例如「INFINITY VISION TITAN」，各影城的寫法一致" },
      { kind: "better", text: "修正：「聖誕搶先場」被拆成「聖誕」和「搶先場」兩段，現在是一個完整的標籤" },
      { kind: "better", text: "修復版重新上映的片（例如《東京教父》），貼文和片單上的小海報有時是空白的，現在跟電影頁顯示同一張" },
      { kind: "better", text: "修正：電影頁「相關電影」的片名有一行、有兩行時，海報會高低不齊。現在上緣都對齊" }
    ]
  },
  {
    id: "2026-12-24w",
    date: "2026/12/24",
    items: [
      { kind: "better", text: "社群「為你推薦」重新調整排序：留言多的貼文、跟你看過同樣片的片友排前面，剛寫好還沒人回的貼文也有機會被看到；滑到過的才算看過" },
      { kind: "new", text: "貼文右上角的「⋯」可以選「少看」某位片友，「為你推薦」就會少出現他的貼文，對方不會知道。想取消到設定的「少看的片友」" },
      { kind: "better", text: "同一則貼文短時間內有好幾個人回覆，手機通知會合成一則，不再一直響；開了鈴鐺的片友連續發文也一樣" },
      { kind: "new", text: "Android App 換成獨立的 App：通知上不再有網址，電影、社群、公告可以在手機的通知設定裡分開關；分享的圖片可以直接存進相簿。更新後第一次打開，會問要不要把原本的收藏、設定和登入帶過來" },
      { kind: "new", text: "收藏的演員、導演、編劇有新片要在台灣上映時會通知你，上映時再通知一次。要先開啟通知，不想收到可以到「通知設定」關掉" },
      { kind: "new", text: "首頁的「我的收藏」直接看得到內容：影城、電影、影人、發行商上面切換，電影是一排海報、影人是一排照片，不用再一層一層點開" },
      { kind: "better", text: "四種收藏合成一頁「我的收藏」：找新的來收藏、取消收藏都在同一頁。從首頁的「看全部」、個人頁的捷徑、設定都進得去" },
      { kind: "new", text: "徽章收藏盒：徽章全部重新設計成立體的，拿到時有解鎖動畫，背面刻著拿到的日期。個人頁的徽章換成收藏盒，還沒拿到的先看得到外形，點了看怎麼拿、還差幾部" },
      { kind: "new", text: "徽章「第五場」：寫滿 5 部片拿到，換掉原本的午夜藍，深藍圖卡和海報票照舊可以用。已經拿到的會直接換成新的" },
      { kind: "new", text: "徽章「午夜藍」改給看午夜場的人：在影城看 23:00 到隔天 05:00 前開演的場次，記看過時填上場次時間就拿到，以前看過的也可以補" },
      { kind: "new", text: "記看過多了選填的「場次時間」，從片刻加入過行事曆的場次會先帶好；做紀念票也會直接用這個時間。只有自己看得到" },
      { kind: "new", text: "片刻 App 開放測試了，iPhone 和 Android 都有：到設定的「測試片刻 App」看怎麼安裝。Android 加入後可能要等幾小時才能裝，到時候首頁會提醒你" },
      { kind: "better", text: "往下拉重新整理只留在看資料的頁面：首頁、電影、影城、社群、個人頁，和電影頁、影城頁、影人頁。設定、填寫的頁面往下滑不會再重新整理；連點下方的頁籤也不會了" },
      { kind: "better", text: "通知頁沒有海報的通知也有顏色了：公告、本週新片、影展各用一種顏色，一眼分得出來" },
      { kind: "better", text: "修正：待看清單的片發來的通知，點了打不開那部片" },
      { kind: "better", text: "修正：電影頁加入待看後，書籤按鈕變成一顆實心圓、看不到圖示" },
      { kind: "better", text: "修正：更新之後，同一天看過的更新內容又全部標成「新」；現在只標真的新加的" },
      { kind: "better", text: "設定的小紅點不再因為更新亮起來，只在站長回覆你的意見回饋、或這台的通知失效時出現" },
      { kind: "better", text: "邀請朋友頁的按鈕重新排過：「邀請朋友」放最上面，下面是「複製連結」和「QR Code 圖卡」" },
      { kind: "better", text: "在 App 裡打開「關於與資料來源」「隱私權政策」「服務條款」，按「回到片刻」或「返回」會回到 App，不會再開成網頁版" },
      { kind: "better", text: "第一次打開時問要不要開通知的那一頁，改成一列一列寫清楚什麼時候會通知" },
      { kind: "better", text: "社群的「不看有雷的」收進右邊的篩選按鈕，不再單獨佔一排" },
      { kind: "better", text: "分享歷年電影、過去的影展片，和台灣還沒有上映消息的片，連結預覽也會出現那部片的海報和片名，不再是片刻的共用圖" },
      { kind: "better", text: "留言視窗可以拉了：往上拉變成滿版，往下拉收起來；其他從下面升起的視窗也可以往下拉收起來" },
      { kind: "better", text: "個人頁變快了：第一次打開少等一半，換頁籤或返回時先顯示剛才的內容，不再每次都跳「讀取中」" },
      { kind: "better", text: "個人頁和設定裡的各頁樣式統一：箭頭、分隔線、開頭的間距、標題用詞；導航地圖改成點進去選，匯出頁把 Letterboxd 沒有的項目另外列" },
      { kind: "better", text: "設定頁重新分類，從九區併成六區，要找的設定比較好找" },
      { kind: "better", text: "個人頁重新排列：待看清單、揪人看、年度回顧排成一排，看過的片不用滑那麼久；我的特典從上面的「特典」數字進去，每月主題在徽章收藏盒裡" },
      { kind: "better", text: "揪人看的連結在 LINE 裡點，會改用手機的瀏覽器或片刻 App 打開；登入了但還沒取暱稱的人，名字會先帶好，可以改" },
      { kind: "better", text: "片友的個人頁：「看過」改成一部片一列，貼文點上面的「貼文」數字看" },
      { kind: "better", text: "每月主題頁可以直接搜尋片名來寫貼文，在家看的、沒有在上映的片也找得到；上映中先列 10 部，按「看全部」看其餘的；規則改成三個重點" },
      { kind: "better", text: "修正：iPhone 上個人頁收藏盒裡拿到的徽章變得很小；點開徽章時一開始會糊、會卡一下" },
      { kind: "better", text: "個人頁收藏盒的徽章順序改成跟裡面一樣" },
      { kind: "better", text: "個人頁的徽章收藏盒變矮、少一層框，左右跟其他卡片對齊" },
      { kind: "better", text: "分享、下載的圖片和匯出檔，檔名開頭改成 movietimetw" }
    ]
  },
  {
    id: "2026-12-23m",
    date: "2026/12/23",
    items: [
      { kind: "new", text: "登入可以用 Apple 了：按「登入」會先選用 Apple 還是 Google。已經有帳號的，到「同步與登出」的「登入方式」把另一種連結起來，之後用哪一種登入都是同一個帳號" },
      { kind: "new", text: "邀請朋友：個人頁多了「邀請朋友」，把連結或圖卡傳給朋友，他第一次登入並取好暱稱，就會坐進你的放映廳；坐滿 10 位成為片刻會員" },
      { kind: "new", text: "片刻會員：頭像多一圈會員外框（可以關掉）、膠卷／拍立得／燈箱三款圖卡、把歷年看過的片合在一起的觀影總覽、典藏款紀念票，還能換整個 App 的主題色。主題色邀滿 3 位就先開放，會員不會到期、也不用付費" },
      { kind: "new", text: "電影頁的「片刻評分」換成四顆按鈕：評分、記看過、寫貼文、記特典，想記哪樣按哪樣；搬到查場次下面，不用再點開「詳情」找。第一次看到會有一段簡短的示範" },
      { kind: "better", text: "評分後下面會接著問：今天看的（按了就記好，可以復原）、選日期、寫貼文；「看完的感覺」先列常用的幾個，按「更多」看全部" },
      { kind: "new", text: "電影頁多了「我的紀錄」一列：看過幾次、貼文幾則、特典幾件，點了看這部片的全部。要改、要刪都從那裡進去" },
      { kind: "better", text: "「我的紀錄」整頁重排：每一次觀影、貼文、特典、誰看得到各一段；同一天領的特典排在那一次觀影下面" },
      { kind: "better", text: "記特典的表單重新排過：先選類型（會記得你上次選的），尺寸不知道可以選「不確定」；日期和影城先帶最近一次看的；配圖想選再打開，上傳照片的按鈕就在旁邊；一次選好幾張會先寫清楚會記成幾件。連線不穩時再按一次儲存，不會記成兩件" },
      { kind: "better", text: "特典：編輯和刪除都在右上角的「⋯」；別人個人頁上的特典點了會打開那一件，不會直接跳到電影頁；件數很多的清單往下滑再接著顯示" },
      { kind: "better", text: "個人頁：設成只有自己看得到的片改用一個小鎖頭標示" },
      { kind: "better", text: "電影頁「討論區」按鈕上的數字改成只算貼文，不再把留言也算進去，跟討論區裡面看到的一樣" },
      { kind: "new", text: "左上角「＋」換成「記一筆」：分數、這次看過、貼文、特典都在同一頁，四樣都選填，可以只記一樣，右上角一次存好。按「＋」直接到選片頁，剛看完的場次、草稿、最近看過的片都列在上面" },
      { kind: "better", text: "記一筆：日期不再必填，發貼文也不一定要動觀影紀錄；記過的片會寫清楚是「第幾次」還是「補在哪一次」，可以改。最下面隨時寫著「這次會存」哪些東西、誰看得到；有一樣沒存成功時會寫是哪一樣，再按一次從那裡接著存，不會重複" },
      { kind: "better", text: "首頁的「看完了嗎」：隔天沒空也沒關係，提醒會留 3 天；同一部片又去看一場也會問；連映場會先問要記哪一部。設定裡的名稱改成「看完後提醒記一筆」" },
      { kind: "better", text: "改某一次觀影：改好按右上角「儲存」才會存，沒存就離開會先問；刪除某一次也會先問、寫清楚會一起不見的東西。「我的紀錄」上半的日期、地點、片友三顆按鈕拿掉了，改到下面的觀影紀錄點那一次" },
      { kind: "new", text: "徽章：寫下第一則貼文拿到「第一個片刻」，寫滿 5 部片拿到「午夜藍」。以前寫的貼文也算。個人頁看得到還差幾部，暱稱旁邊可以放一枚，也可以選不放" },
      { kind: "new", text: "拿到「午夜藍」之後：分享圖卡可以換成深藍色的底；觀影紀念票多一款「海報票」，用整張海報，印上你給的星星和貼文的第一句" },
      { kind: "new", text: "留言看得出是誰：發文的人自己的留言標「發文者」，他推過的留言寫「發文者推了」，每則貼文最早的一則留言標「第一則留言」；一部片在片刻的第一則貼文標「首位片友」" },
      { kind: "new", text: "每月主題（2027/1/1 開始）：每個月一個主題，當月寫 2 部主題的片就拿到那個月限定的徽章，兩部片的海報合成一張「雙片票」。1 月是「新年頭兩部」：1 月看的任何兩部片都算。從個人頁的徽章那一區打開，看得到哪些片算、還差幾部" },
      { kind: "new", text: "揪人看：在「現在有什麼可以看」找到場次後按分享，選「揪人看」，挑 1 到 5 場傳給朋友；電影頁按分享也能直接揪這一部。朋友不用登入，勾能去的就好；你看誰能去哪一場，選一場決定，同一個連結就變成結果，可以加入行事曆。確認行程那一頁也有" },
      { kind: "better", text: "往下拉重新整理換了新動畫：像老電影開場的倒數，從 3 數到 1 就可以放手" },
      { kind: "better", text: "iPhone App：「匯出我的資料」可以存檔了，按「儲存或分享檔案」選「儲存到檔案」就好" },
      { kind: "better", text: "iPhone App：加入 Apple 行事曆不用再跳到 Safari，直接跳出填好的行程，看過沒問題按右上角加入，已附開演前 30 分鐘提醒" },
      { kind: "better", text: "會員外框那一圈字可以轉了：點一下大頭貼就會轉，連點轉得更快，也可以用手撥，轉一格輕輕震一下（iPhone 要用 App、Android 都可以）；iPhone 上那圈字右下角空一段也修好了" },
      { kind: "new", text: "iPhone 加入 Apple 行事曆後，完成頁多了「看電影時開勿擾」的步驟：進場前在勿擾模式選電影名稱的行程，散場會自動關。行程備註裡也有寫，當天點開就看得到" },
      { kind: "better", text: "iPhone App：深色模式下畫面最上面不再有一片灰色漸層；設定頁最下面的版本號會寫出 App 自己的版本，跟 Android 一樣" },
      { kind: "better", text: "修正 iPhone 主畫面版滑動時，底部的頁籤列有時跑到畫面中間、回不去" },
      { kind: "better", text: "修正 iPhone 上會員外框那一圈字有些只剩一半" },
      { kind: "better", text: "邀請朋友：頁面上直接看得到你的邀請連結，點一下就複製；按「邀請朋友」會打開手機的分享選單。QR Code 改放在圖卡裡" }
    ]
  },
  {
    id: "2026-12-22",
    date: "2026/12/22",
    items: [
      { kind: "better", text: "貼文在討論區、動態、個人頁、貼文清單、單則貼文頁、我的紀錄都長得一樣了：內文照格式顯示（粗體、防雷…），右上角都有「⋯」，自己的可以編輯、標成有雷、刪除，別人的可以檢舉、封鎖" },
      { kind: "better", text: "討論區：最上面一顆「寫貼文」；篩選換成一排膠囊（全部／追蹤中、不看有雷的、排序）；下面分開寫貼文幾則、留言幾則。動態也可以選「不看有雷的」" },
      { kind: "better", text: "評分：分數下面多了一顆「取消評分」，按了會先問、寫清楚哪些東西會一起不見；再點一次同一個分數不會再不小心取消。改分數時會提醒這部片的貼文也會顯示新分數" },
      { kind: "better", text: "編輯貼文換成一頁表單：右上角「儲存」，分數、內文、照片、有雷都在同一頁改；內文清空時會直接寫在下面，不用猜為什麼不能存" },
      { kind: "better", text: "留言面板：標題寫片名、多了關閉鍵；留言的「分享」也先問要傳文字還是圖卡；沒送成功時字會留在框裡、上面寫原因" },
      { kind: "better", text: "用詞統一：寫的東西都叫「貼文」、下面的叫「留言」；沒有觀影日期的都寫「沒有日期」；一起看的人寫「跟 某某」；刪除貼文、留言、草稿、特典前的確認都是「先不要｜刪除」。深色模式的藍色按鈕、灰底上的字加深，比較看得清楚" },
      { kind: "better", text: "還沒正式上映、只是先排了搶先場、口碑場、海報場的片，不再寫「上映中」：清單上標「搶先場」和真正的上映日，電影頁也寫上映日。這種片場次結束後會留在即將上映，到上映日為止" },
      { kind: "better", text: "影展片之後要在院線上映的，影展片那一頁會寫上映日，下面多一列可以直接到院線的頁面" },
      { kind: "better", text: "清單、搜尋結果、收藏上的上映日，不是今年的會寫出年份（例如「2027/2/26 上映」），不會被看成今年" },
      { kind: "better", text: "電影頁籤的搜尋：切到影展時搜尋的字會留著（以前只有現正上映、即將上映、歷年電影之間會留），找不到時會寫是哪一類找不到" },
      { kind: "better", text: "討論區刪除貼文、留言，和刪除草稿之前會先問一次（以前按了就刪，救不回來）" },
      { kind: "better", text: "從通知點進討論區，會開到被回覆、被推的那一則（以前貼文開頭有粗體、防雷或換行時會找不到）；討論區、電影頁的「草稿：…接著寫」點了直接開那篇草稿" },
      { kind: "better", text: "編輯貼文時「刪除這則貼文」移到最下面" },
      { kind: "better", text: "看過的片超過 100 部的人：較早記的片，電影頁、記一筆、我的紀錄也認得了（以前會被當成沒記過）" },
      { kind: "better", text: "分享出去的貼文頁：那位片友在同一部片發了不只一則時，多一列可以看全部" },
      { kind: "better", text: "一些小地方：記特典選片時找得到台灣資料以外的片；首頁「看完了嗎」的日期補上斜線；評分卡的貼文預覽、檢舉頁不再露出格式記號和防雷的內容；取消評分、分享特典照片的說明改成跟實際一樣；討論區按鈕上的則數不再凸出框外" },
      { kind: "better", text: "打開 App 時資料讀得比較快，沒有變動的資料不再重新下載，比較省流量" },
      { kind: "better", text: "分享貼文：同一部片發了不只一則時，連結會打開你分享的那一則（以前一律開最新的一則）；從通知點進來也會停在對的那一則" },
      { kind: "better", text: "記了特典的片，取消評分後會留在看過裡，「只有自己看得到」的設定也會留著" },
      { kind: "better", text: "有人推了你兩部片的貼文時，兩則通知都會留著（以前其中一則可能會不見）" }
    ]
  },
  {
    id: "2026-12-21",
    date: "2026/12/21",
    items: [
      { kind: "new", text: "電影頁的分享多了「分享圖卡」：整張海報配上片刻的連結，可以直接發限時動態或貼文。圖上的對話框可以帶你這部片的貼文、留白自己寫字，或選「只有海報」" },
      { kind: "better", text: "貼文圖卡換成同一種樣式：整張海報當底，貼文放在對話框裡；也多了貼文（4:5）的尺寸" },
      { kind: "better", text: "年度 16 格、年度前十、年度回顧的圖：海報跟清單、電影頁用同一張（之前有些片在圖上會換成別的版本，例如《無用之人》變成英文版海報）" },
      { kind: "better", text: "點進電影頁、影城頁比較快" },
      { kind: "better", text: "產生圖片的時候（年度回顧、年度前十、16 格、貼文圖卡、觀影紀念票）會跳出進度條，看得到做到哪裡，不用猜是不是當掉了" },
      { kind: "better", text: "影城把放映格式寫進片名的場次（例如「復仇者聯盟:末日崛起(INFINITY VISION)」）不再另外列成一部片：併回原本那部電影的頁面，場次上的版本標示（INFINITY VISION、MX4D…）照舊" },
      { kind: "better", text: "iPhone 上重開片刻比較快：電影、場次這些資料以前常常存不下、每次都要重新下載，現在換了存放的地方" },
      { kind: "new", text: "別人的個人頁：對方有追蹤你的話，暱稱旁邊會標「追蹤了你」，追蹤按鈕寫「回追」；不公開帳號改用鎖頭圖示" },
      { kind: "better", text: "首頁的「依電影找」一律開現正上映的全部電影，不會停在上次看的分類、搜尋或排序" },
      { kind: "better", text: "取消追蹤不公開帳號前會先問一次：之後要再追蹤得重新送出要求" },
      { kind: "better", text: "有些片的海報、簡介每隔兩個星期會變成同名的另一部片，過一陣子又好：修正了" }
    ]
  },
  {
    id: "2026-12-18",
    date: "2026/12/18",
    items: [
      { kind: "new", text: "首頁多了「本週新片」：這個星期上映的片排成一排海報，左右滑著看，海報上標上映日，點了直接看那部片" },
      { kind: "better", text: "首頁四個找場次的入口改成兩排兩格，比較不佔位置" },
      { kind: "new", text: "那一排海報可以自己選：本週新片、熱映中，或不顯示。第一次會在首頁問你一題、帶你去選；之後到設定的「首頁的電影海報」換，每個選項都畫了實際的樣子" }
    ]
  },
  {
    id: "2026-12-15",
    date: "2026/12/15",
    items: [
      { kind: "better", text: "年度回顧的限時動態圖，每個月看了幾部的長條圖又畫得出來了" },
      { kind: "better", text: "加到主畫面或從 Android App 打開時，按住文字不會再跳出複製選單（輸入框照常可以選字）" },
      { kind: "better", text: "拿不到位置、通知被關掉時，說明會照你的手機寫（Android 或 iPhone），也會分清楚是沒有權限還是定不到位" }
    ]
  },
  {
    id: "2026-12-14",
    date: "2026/12/14",
    items: [
      { kind: "better", text: "新光影城的官網暫時讀不到，先改用開眼電影網的場次（開眼通常只列今天、明天），官網恢復後自動換回來" }
    ]
  },
  {
    id: "2026-12-13",
    date: "2026/12/13",
    items: [
      { kind: "new", text: "電影頁可以只看特別場：這部片有特別場時，篩選列多一顆「特別場」，有特別場的日期右上角有橘點；另有連映場的片，結果最上面也會提醒" },
      { kind: "better", text: "同一部片不再拆成好幾列：分成 2D、3D 兩頁的、片名前面加了「特別場」的、戲院自己取了不同片名的（例如「復仇者聯盟5」），認得出是同一部就併在一起，場次也在同一頁；特別場的場次後面多一個橘色的「特別場」小標籤" },
      { kind: "better", text: "只演到昨天的特別場不會再留在現正上映的清單裡（點進去沒有場次）" },
      { kind: "new", text: "連映場看得出是哪幾部了：片名寫成「沙丘＋沙丘：第二部」、海報疊在一起，頁面列出每一部的片長和評分，點了看那部片；各片自己的頁面也會提醒另外有連映場" },
      { kind: "better", text: "電影頁籤的篩選改版：搜尋框下面一排按鈕，選了什麼直接寫在按鈕上；月份、影展改成從底部升起的選單，一眼看完，不用左右滑" },
      { kind: "better", text: "左右滑動的選項列（排序、日期）滑到一半不會再自己跳回去" },
      { kind: "better", text: "打開 App 少下載三分之一的資料；現正上映的清單先顯示前 40 部，往下滑自動接著顯示，切到電影頁籤比較順" },
      { kind: "better", text: "紀念票頁重新排過：票在最上面，場次時間和座位選了馬上更新" },
      { kind: "better", text: "高雄環球影城的「適用文化幣」場次併回原本那部片，不再另外列成一部，場次上標「適用文化幣」" },
      { kind: "better", text: "回報資料有誤時，片長會先帶入查到的分鐘數，不對再改；送出後的完成畫面不會再被標題列蓋住" }
    ]
  },
  {
    id: "2026-12-12",
    date: "2026/12/12",
    items: [
      { kind: "new", text: "從 Letterboxd 匯入時，也可以把 Letterboxd 的待看清單（Watchlist）搬進片刻的待看清單，一部一部勾選" },
      { kind: "better", text: "匯出給 Letterboxd 的檔案多帶 TMDB 編號，沒有 IMDb 編號的片 Letterboxd 也認得出來" },
      { kind: "better", text: "匯出給 Letterboxd 時，匯得過去的項目（含待看清單）排在一起，Letterboxd 沒有的放在後面" },
      { kind: "better", text: "更多電影有劇情簡介：場次通沒寫簡介、或只在部分影城官網上映的片，改用 TMDB 的簡介；即將上映的片 TMDB 沒有中文簡介時，改用開眼電影網的介紹" },
      { kind: "new", text: "簡介只有英文（或原文）的片，下面多了「翻譯成繁體中文」" },
      { kind: "better", text: "打開 App、切換到「電影」時卡住的時間縮短了大約一半" },
      { kind: "better", text: "老片、影展片的評分和海報不再配到片名相近的別部片：沒辦法確認是哪一部的，先顯示「-」，可以用「修正資料」指定" },
      { kind: "better", text: "從搜尋點開的片，TMDB 沒有中文簡介時改顯示英文（或原文）簡介" },
      { kind: "new", text: "加入行程後可以下載「觀影紀念票」：有些影城有專屬款式，其他用通用款；一個座位一張。這是模擬票根，僅供收藏，不能代替正式票券" },
      { kind: "new", text: "「看過」裡在影城看的那一次也能下載紀念票，場次時間和座位可以當場補填" },
      { kind: "better", text: "紀念票全部改版：每一款都有撕線和缺口、一塊主色，片名太長會換行" },
      { kind: "new", text: "紀念票的款式跟實體票差很多時，可以回報那間影城的票根樣式（可以附照片、點照片抓顏色），回報後會有人審核" },
      { kind: "better", text: "加入行程時的「影廳／座位」：寫「H排7-8號」會拆成 H排7號、H排8號兩個座位；點座位建議換影廳時，填好的座位會留著" }
    ]
  },
  {
    id: "2026-12-11",
    date: "2026/12/11",
    items: [
      { kind: "new", text: "「現在有什麼可以看」找到的場次可以勾幾場分享：朋友打開只會看到你挑的那幾場，改了時間或取消的也會標出來" },
      { kind: "new", text: "可以封鎖片友：在對方個人頁右上角的「⋯」或貼文的「⋯」封鎖，之後看不到對方的貼文、對方也不能追蹤你；在「設定 → 隱私 → 封鎖名單」可以解除" },
      { kind: "better", text: "別人個人頁的分享、複製連結、檢舉收進右上角的「⋯」；分享個人頁圖卡時會顯示進度" },
      { kind: "better", text: "大頭貼和片友上傳的照片載入更穩：照片服務暫時連不上時也看得到" },
      { kind: "new", text: "追蹤中的片友個人頁右上角多了鈴鐺：打開後，對方發新貼文時會通知你" },
      { kind: "better", text: "選「哪一天看的」更清楚：今天、昨天、其他日期、不記得日期四個選項一排，選中的會亮起來" },
      { kind: "better", text: "影城頁：那天每部片都是同一種場次（例如官方場次）時，只在日期那一行寫一次，不再每部片重複" },
      { kind: "better", text: "已下檔的電影頁，「已經下檔」的提醒移到海報下面，一進來就看得到" },
      { kind: "better", text: "首頁更精簡：「我的收藏」只列有收藏的種類，其他收成一行說明；最上面有「加到主畫面」提醒時，下面不再重複一次" },
      { kind: "new", text: "片刻有了好記的新網址：movietimetw.com，分享出去的連結也改用新網址。舊網址照常能用，已經加到主畫面的不用重裝" },
      { kind: "better", text: "還沒登入時，「我的個人頁」會列出登入後可以做什麼：記錄看過的片、年度回顧、追蹤片友、換手機也在" },
      { kind: "better", text: "中壢光影電影館的場次回來了：官網維護期間改照他們在活動通公告的片單" },
      { kind: "better", text: "網站換新版時會停在原本那一頁（捲到哪、打到一半的字都留著），正在打字或還沒送出時會等你離開那一頁才換；換新版後也不用整批重新下載資料" },
      { kind: "better", text: "分享找場次的文字會列出全部場次（最多 80 場），照日期分段、更好讀，連結也改成短短一串" },
      { kind: "better", text: "電影頁在較窄的手機上，「到討論區發文」不再壓到分享鈕" }
    ]
  },
  {
    id: "2026-12-10",
    date: "2026/12/10",
    items: [
      { kind: "new", text: "新增百老匯影城公館店的場次（台北市中正區羅斯福路四段）" },
      { kind: "new", text: "新增國家影視聽中心的場次（新北市新莊區文藝路，照官網的節目日曆）" },
      { kind: "better", text: "威秀、新光、秀泰、喜樂時代（南港、永和）、百老匯竹北、中影（真善美、屏東）的場次改以影城官網為準：新的一週開賣當天就看得到（最遠到一個月後），威秀多了 Gold Class、MUCROWN 廳的場次，版本都標出語言（數位 英語、IMAX 日語）；新光各分店不會再混到別間的片" },
      { kind: "better", text: "美麗華大直、喜樂時代高雄、哈拉、星橋、微風、總督、新莊鴻金寶麻吉、桃園光影、清水時代、埔里山明、台中日日新、台中親親、南台、台鋁、高雄市電影館、花蓮鐵道電影院、高雄環球、台中王牌、台中全球、三重天台也讀影城官網：已經開賣的日期都看得到（原本多半只有今天、明天）" },
      { kind: "better", text: "台中中山73 影視藝文空間的場次也看得到了：照基金會每月公布的節目表（原本沒有場次）" },
      { kind: "better", text: "國賓影城的場次改以官網為準，已經開賣的每一天都看得到" },
      { kind: "better", text: "美麗新台茂、美麗新大直皇家的場次改以官網為準，已經開賣的每一天都看得到" },
      { kind: "better", text: "喜樂時代影城今日店的場次改以官網為準，已經開賣的每一天都看得到" },
      { kind: "better", text: "喜樂時代、百老匯竹北、微風、總督、山明、哈拉的場次會標出是哪一廳，確認行程時也會帶入那一廳的座位建議" },
      { kind: "new", text: "「現在有什麼可以看」可以照連鎖（威秀、秀泰、國賓…或獨立影城）找，也可以一間一間指定影城；連鎖跟縣市一起選就是那個縣市的那家，例如台中的威秀。選的範圍會記住，下次打開還是一樣" },
      { kind: "new", text: "「現在有什麼可以看」找到的場次可以分享：分享連結，朋友打開會用最新的場次再查一次；或整理成場次文字，直接貼進 LINE" },
      { kind: "new", text: "「現在有什麼可以看」可以只找想看的電影（上映中、即將上映都能挑），分享時也只分享這幾部" },
      { kind: "better", text: "「現在有什麼可以看」改版：日期、時段、影城、電影、特殊廳都在同一頁，點一下就選好" },
      { kind: "better", text: "App 更新後，存在這台裝置的發文草稿不會再被清掉；影城清單上百老匯公館店不會再出現兩次" },
      { kind: "better", text: "場次版本的寫法統一：語言一律寫「華語」「英語」「日語」這種（原本各影城寫國語、中文版、英文版、英…），2D、2D數位、數位版一律寫「數位」" },
      { kind: "better", text: "通知裡收藏電影的小圖改成跟電影頁同一張海報（之前是收藏當時記下的那張，電影頁換了海報也不會跟著換）" }
    ]
  },
  {
    id: "2026-12-09",
    date: "2026/12/09",
    items: [
      { kind: "new", text: "下面最右邊的頁籤換成你的大頭貼「個人頁」：右上角齒輪進設定，左上角「＋」發文；首頁左上角也多了「＋」可以直接發文；設定頁最上面整理成「帳號」「隱私」兩區" },
      { kind: "better", text: "修改特典頁的「刪除這筆紀錄」改成跟其他刪除一樣的樣式，按了會跳出視窗確認，不用再按兩次；選配圖時「背景圖」移到「全部」旁邊；下面重複的「儲存」大按鈕拿掉，用右上角的「儲存」" },
      { kind: "better", text: "通知改成晚上 11 點到早上 8 點不發，留到早上 8 點以後再送（有人回覆、追蹤你照常即時通知）；每週新片改在星期四早上 9 點以後發。「通知」頁改名「通知設定」，「剩下幾間以下」改用 App 內的視窗填數字，「幾天前提醒」改成直接點 1／3／7 天" },
      { kind: "better", text: "16 格的海報再放大一點：題目改成壓在海報下緣（加深色底，白底海報也看得清楚），海報一樣整張不裁" },
      { kind: "better", text: "用詞統一：每個人的整頁叫「個人頁」，裡面看過的片叫「看過」，不再混用「片單」" },
      { kind: "better", text: "個人頁最上面就有待看清單、我的特典和年度回顧。設定頁的「收藏」只放影城、電影、影人、發行商；從 Letterboxd 匯入、匯出移到設定的「資料」；「特典收藏」改名「我的特典」" },
      { kind: "better", text: "從收藏挑待看：勾好按右上角的「加入」才會加進待看清單，沒按就離開會先問一聲" },
      { kind: "better", text: "16 格的海報改成完整的直式海報，不再被裁掉；換題目時看得到哪些題目已經用在別格，自己寫的輸入框和按鈕對齊" },
      { kind: "better", text: "淺色模式的綠、橘、紅色字（評分、推噓、提醒、名次）加深，比較好讀" },
      { kind: "new", text: "新增服務條款：在「設定」的隱私權政策下面" },
      { kind: "better", text: "手機上可以用兩指放大畫面了；淺色模式的藍色字加深一點，比較好讀" },
      { kind: "new", text: "個人頁可以顯示你的收藏：電影、影城、發行商、影人四種，在「編輯個人檔案」各自打開（預設都關著）。收藏有增減會自動跟著更新；不公開帳號只有你同意追蹤的人看得到" },
      { kind: "new", text: "新增「待看清單」：有興趣、還沒看的片，在電影頁海報旁按書籤就記下來，跟收藏（喜歡的片）分開。首頁和片單都有入口，分成影城在演、即將上映、影展片、其他，還可以「隨便挑一部」。評分、記觀影或發文之後會自動拿掉（可以復原）；不用登入也能用，登入後換裝置也在，只有你自己看得到" },
      { kind: "better", text: "待看清單的片也會收到開放場次、上映、快下檔的通知（通知設定可以關），收藏和待看都有的片只通知一次；匯出資料可以帶待看清單（Letterboxd 是另外一個檔）" },
      { kind: "new", text: "年度回顧多了「16 格」：年度最佳、哭最慘、最被低估…16 個題目各填一部這一年看過的片，做成一張海報圖分享。題目可以換，也可以自己寫；同一部片可以填好幾格" },
      { kind: "better", text: "發文頁的心得改成有底色的框，一眼就看得到要在哪裡寫；點進去打字時畫面會捲到心得框，不會被鍵盤和工具列蓋住。文字格式、照片的工具列只在打字時出現，平常加照片在框的右下角" },
      { kind: "better", text: "片刻開著、停在別的頁時點通知，只會回到剛才的畫面：現在會直接開那則通知。有人追蹤你開對方的個人頁、有人回覆或提到你開那則貼文，收藏影城本週新片開影城分頁" },
      { kind: "better", text: "記錄特典、再記一次觀影、意見回饋、回報場次有誤、調整年度前十這幾頁，填了東西沒存就按返回，也會先問要儲存（或送出）還是捨棄" },
      { kind: "better", text: "即將上映的片少了簡介、導演演員的，改用片名再找一次：《辛亥隧道》《我只剩下勇敢》等片補上了" },
      { kind: "new", text: "換大頭貼時可以選以前用過的照片（留最近 6 張），點一下就換回來，不用重新上傳；不想留的可以按 × 移除" },
      { kind: "better", text: "個人檔案的自我介紹可以換行了（最多 4 行），個人頁照你分的行顯示" },
      { kind: "better", text: "編輯個人檔案改了東西沒儲存就按返回，會先問要儲存、捨棄修改還是繼續編輯，不會一不小心就沒了" },
      { kind: "better", text: "分享貼文的連結會直接打開那位片友的那則貼文（不用登入也看得到公開帳號的貼文），不用在全部貼文裡找；圖卡上的 QR Code 也是" },
      { kind: "better", text: "電影頁選了某一天再分享，對方打開就停在那天的場次" },
      { kind: "better", text: "加入行事曆前的「分享這場給朋友」多一行片刻的連結，對方點開就是同一間影城、同一天的場次" },
      { kind: "better", text: "從影城點進一部片後分享，連結會帶著那間影城、那一天：對方打開就是同一頁的場次；那天已經過了會改開今天的，並說一聲" },
      { kind: "better", text: "貼文的分享鍵（紙飛機）可以選「傳文字和連結」或「分享圖卡」：用 LINE、Messenger 傳給片友時文字和連結不會被丟掉，連結也會帶出那部片的預覽" },
      { kind: "better", text: "分享電影、影人、影城、影展片的連結，貼到 LINE、Threads 等地方時，預覽會顯示那部片的海報、評分（影人的照片、影城今天放的片）；分享個人頁會顯示暱稱和自我介紹（不公開帳號只顯示暱稱）" },
      { kind: "better", text: "加到主畫面的片刻：電影頁、影城頁、影人頁捲到最上面時也能往下拉重新整理，只重讀那一頁，不會跳回分頁的第一頁" },
      { kind: "better", text: "整理全站的字級和用詞：字的大小統一成固定幾級，左上角的「返回」箭頭在各種手機上都對齊；分享出去的圖卡統一換上片刻的圖示、藍色、思源黑體和標語「影迷的每一個片刻」，每台手機畫出來都一樣，分數顏色跟 App 裡一樣" },
      { kind: "new", text: "加到主畫面的片刻：在首頁、電影、影城、社群、設定的第一頁捲到最上面時往下拉，會出現場記板，放手就重新整理" },
      { kind: "new", text: "社群頁分成「為你推薦」和「追蹤中」：為你推薦會把你常互動的片友、你看過或收藏的片、有心得和照片的貼文排前面，也會推薦公開帳號寫的心得（標「推薦」和原因）；看完新的會有一條「你已經看完新動態了」。追蹤中照時間排，跟以前一樣" },
      { kind: "better", text: "社群動態整理得更清爽：只評分、沒寫心得的紀錄縮成一列；同一個人一天評了好幾部、好幾個人看了同一部片，會合成一張卡片，點「分開看」再展開推噓" },
      { kind: "new", text: "為你推薦裡多一排「你可能想追蹤」，挑看過同樣片子的公開片友；不想看可以按 ×，設定頁的帳號裡可以再打開" },
      { kind: "better", text: "5 分鐘內再看同一間影城、同一部片的場次，直接用手機上剛讀過的，開得更快" },
      { kind: "better", text: "伺服器忙不過來時，會提醒一次「登入、社群等功能稍後再試」，不會每個畫面都卡著等；場次照常可以看" },
      { kind: "better", text: "設定頁的頭像和暱稱一打開就出現，不用等讀取；自己換了頭像或暱稱，會直接顯示新的" },
      { kind: "better", text: "讀取出問題時，畫面會提示可以連點兩下下方的分頁，整個重新整理" },
      { kind: "better", text: "「已複製」這類提示改浮在下方分頁列上方，不會跟分頁列疊在一起；比較長的提示會停久一點" }
    ]
  },
  {
    id: "2026-12-08",
    date: "2026/12/08",
    items: [
      { kind: "new", text: "府中15 的場次改從官網讀，今天起一個多月的場次都看得到，也會出現在各部片的影城清單裡；場次旁標售票、報名或索票，一組短片合輯算一場。國家電影及視聽文化中心的官網不開放其他網站讀取場次，影城頁改成說明並附官網連結" },
      { kind: "better", text: "加入行事曆：iPhone 的按鈕改叫「加入 Apple 行事曆」，按了直接打開這一場的行程、按「加入行事曆」就存進去，不會再只閃一下沒反應；另外多一顆「加入 Google 日曆」，打開已填好片名、時間、影城的新增畫面，可以先改再儲存" },
      { kind: "new", text: "影人頁、影城頁可以分享了：右上角多一顆分享鍵（跟電影頁同一個圖示）。朋友點連結直接開到那位影人，或那間影城你正在看的那一天的場次" },
      { kind: "better", text: "我的片單的「全部／未填日期」改成跟其他頁一樣的切換列，跟上下的卡片對齊、間距一致" },
      { kind: "better", text: "電影清單的篩選列改成一句「依出品國別、發行商、類別篩選」靠左寫，右邊只留箭頭" },
      { kind: "better", text: "iPhone 上把頁面滑到最底時，畫面不會再抖一下" },
      { kind: "better", text: "收藏一律改成愛心：影城、發行商也跟電影、影人一樣點 ♡ 變 ♥；影城頁的收藏改成右上角的愛心按鈕。設定頁「我的收藏」各列和底下的分頁列改用同一套圖示，影城、電影在哪裡看起來都一樣" },
      { kind: "better", text: "首頁的收藏整理成一張「我的收藏」：影城、電影、影人、發行商各一列，一次只展開一種，展開的清單放在下方的框裡、標題變色，不會跟其他幾列混在一起；超過 5 筆可以按「顯示全部」，會記得上次展開哪一種" },
      { kind: "better", text: "影城清單、附近的影城：收藏的影城排在最前面，改在名字後面標一顆實心小愛心（只有一間影城的縣市也標在影城名字後面），名字不再跟著往右縮、整排對齊" },
      { kind: "better", text: "簡介下方「簡介來自場次通／TMDB」可以點，直接開那部片在場次通或 TMDB 的頁面；「哪些串流可以看」改叫「哪裡可以線上看」" },
      { kind: "better", text: "「資料有誤」回報頁改版：上面看得到走到第幾步，選好電影清單就收起來；原本的類別、上映日、片長都先帶好，送出前列出「原本 → 改成」；送出鈕一直在最下面，還沒填好會直接寫還缺什麼；選了還沒送就按返回會先問要不要送出" },
      { kind: "better", text: "回報時從 IMDb 找到的片，如果 TMDB 也有同一部，可以選簡介、演員要照 TMDB 還是只用 IMDb；也可以順便回報正確的片長（例如互動式電影的長度範圍）" },
      { kind: "better", text: "填表時打完一格馬上點下一格，前一格打的字不會再不見" },
      { kind: "better", text: "剛打開片刻時的讀取畫面換成跟 App 裡一樣的場記板動畫" },
      { kind: "better", text: "發文時「哪一天看的」不再預設成今天，要自己選（有「今天」可以一鍵選，也可以選「不記得日期」），補寫以前看的片才不會被記成今天；觀影紀錄的「記一次」也一樣要自己選日期" },
      { kind: "better", text: "電影頁海報旁的資訊整理成固定的順序：原文片名、類別、片長和分級、上映資訊；每一種電影頁都一樣，分級改成清楚的小標籤，清單上的片長、分級寫法也統一了" },
      { kind: "new", text: "貼文草稿可以存很多篇：按「＋」選片的地方最上面有「草稿」，可以挑一篇接著寫或刪掉；從某部片發文時，那部片有草稿也會提醒你（草稿只存在這台裝置）" },
      { kind: "better", text: "發文選到記過的片，會先問這次是「又看了一次」「補充上次」還是「只發心得」，不會再直接改到上一次的觀影紀錄；也可以從這裡改之前的貼文。改了分數會提醒：一部片只有一個分數，之前的貼文也會顯示新的分數" },
      { kind: "better", text: "全部的選項圖示換成同一套線條圖示，在每支手機上看起來都一樣；按鈕和文字裡的箭頭、星號、愛心也改成畫的，跟文字對得更齊；首頁四種收藏收成一張卡片" },
      { kind: "better", text: "評分卡再點一次同一個分數（取消評分）時，如果這部片有你的貼文會先提醒：取消評分會連貼文一起刪掉，不會再手滑就全部不見" },
      { kind: "better", text: "發文時改了分數、貼文卻沒發成功（例如有連結），分數不會先被改掉；一部片發滿 5 則時，發文頁會先告訴你，不用寫完才發現；換一部片時不會帶到上一部片的觀影紀錄" }
    ]
  },
  {
    id: "2026-12-07",
    date: "2026/12/07",
    items: [
      { kind: "new", text: "年度回顧多了「年度前十」：把這一年看的片排成一張海報牆分享。一開始照你的分數自動排，也可以自己調名次、換片（沒評分的也能選），存起來之後換手機也在" },
      { kind: "new", text: "貼文和留言可以用文字格式：粗體、斜體、刪除線、引用、清單，還能只把一小段字防雷遮起來；輸入框下面點「Aa」就有按鈕" },
      { kind: "new", text: "留言也可以附一張自己拍的照片（要登入、要有文字）" },
      { kind: "new", text: "片單和貼文清單多了「篩選」：可以只看某個分數區間、某一年，片單還能篩有貼文、有特典、在電影院看、沒填日期的，貼文能篩有照片、有雷的。離開那一頁就會清掉" },
      { kind: "better", text: "發文頁換新版面：上面選電影和評分，中間直接寫，工具列貼在鍵盤上方；觀影紀錄（哪一天、在哪裡、跟誰看）和「有雷」改成電影下面的小按鈕" },
      { kind: "better", text: "「我的紀錄」（從片單、貼文點進去的那一頁）改成跟發文頁同一個版面；發文時也可以直接記錄特典、設成只有自己看得到" },
      { kind: "new", text: "現正上映多了「所有電影」，一進來預設就是它：今天有場次的片全部列出來。票房排行只有官方那一週有紀錄的片，新上映的還不在裡面；排行上面會提醒另有幾部" },
      { kind: "better", text: "電影的狀態只分「上映中」和「已下檔」：查不到場次的一律算已下檔，不再另外標「少數戲院」；票房排行裡已經下檔的片也會標出來" },
      { kind: "new", text: "電影類別多了「互動式電影」：有標的片會排在類別的第一個，也可以用類別篩選找；電影頁「回報」裡補類別、改類別時可以勾" },
      { kind: "better", text: "只有少數戲院（光點、內惟等）在演的片，電影頁補上劇情簡介、導演和演員；TMDB 評分之後也會有" },
      { kind: "better", text: "發文選電影可以找到所有電影了（沒有票房紀錄的舊片也行），選好後片名下面會帶出年份、類別、片長，跟電影頁同一份" },
      { kind: "better", text: "同一部片被不同戲院寫成不同片名的，確認是同一部之後清單會併成一列，場次也列在同一頁" },
      { kind: "better", text: "即將上映、影展的清單跟現正上映、歷年電影用同一種排法：片名下面的資訊一段一段分開，比較好讀" },
      { kind: "better", text: "貼文清單補回排序：發文時間、分數、片名；一部片發了好幾則的，會照每一則自己的發文時間排" },
      { kind: "new", text: "頭像可以換成自己上傳的照片：上傳後可以拖曳、縮放，選要留哪一塊；不放照片的話一樣是底色加表情符號。各處的小頭像也放大了一點" },
      { kind: "better", text: "「編輯個人檔案」重新排過：頭像在最上面，按「更換頭像」才展開選項；暱稱、自我介紹、社群帳號各自一區" },
      { kind: "new", text: "寫貼文或留言時打「@」會跳出片友選單：先列你追蹤的人，再打幾個字可以找其他公開的片友；點一下就帶入，對方會收到通知" },
      { kind: "better", text: "貼文和留言的字數上限從 140 拉到 280 個字，可以換行（最多 6 行）；分享成圖卡時字會自動縮小放完" },
      { kind: "better", text: "「帳號同步」頁重新排過；刪除資料前會先跳出確認視窗，寫清楚會刪掉什麼" },
      { kind: "better", text: "貼文右下角「…」的選單重新排過：一行一個選項、前面有圖示" }
    ]
  },
  {
    id: "2026-12-06",
    date: "2026/12/06",
    items: [
      { kind: "better", text: "「我的紀錄」重新整理：電影和分數、貼文、觀影紀錄、特典、只有自己看得到，依序排好；新增的按鈕都在每一段標題的右邊，發文頁也改成同一個順序" },
      { kind: "better", text: "片單改成一部片一列：海報、分數、哪天在哪裡跟誰看，加上看過幾次、幾則貼文、幾件特典的小標記；貼文內容改到「貼文」清單看" },
      { kind: "better", text: "「貼文」清單改成一則貼文一張卡，同一部片發了幾則都會列出來，看得到留言數和推數；個人頁下方的紀錄也改成同樣的卡片" },
      { kind: "better", text: "編輯貼文的頁面只改貼文本身（最下面可以刪除）；幫已經記過觀影的片發文時，可以選是更新最近那一次，還是另一次" },
      { kind: "new", text: "片單、個人頁、社群動態上的每一筆紀錄都可以分享成圖卡（只打了分數、沒寫貼文的也可以）" },
      { kind: "new", text: "貼文底下的留言也可以分享和檢舉：分享做成的圖卡會把原本那則貼文和留言串在一起" },
      { kind: "better", text: "首頁的年度回顧卡片只在登入而且片單裡有片時出現；用電腦第一次開啟不再先跳「加到主畫面」那一頁" },
      { kind: "better", text: "「分享片刻給朋友」的句子換成九種不同的重點（電影頁、評分、討論區、特典收藏、追蹤影人、票房、影展…），不再每句都在講影城數" },
      { kind: "better", text: "修正電影頁的片刻評分是 10.0 時數字超出框" },
      { kind: "better", text: "修正片單、個人頁的海報有時候整頁空白（網路慢或一時連不上時）" },
      { kind: "better", text: "自己的貼文也顯示完整的推噓圖示（灰色、不能按），跟別人的貼文排法一致" },
      { kind: "better", text: "首頁：還沒有任何收藏時，四列收藏收成一列「我的收藏」，點開有各自的入口" },
      { kind: "better", text: "電影分頁的「出品國別／發行商／類別」收成一列「篩選」，點了才展開，第一屏可以多看到幾部片" },
      { kind: "better", text: "現正上映、歷年電影的清單：片名下面的國別、上映日、戲院數、票房改成一段一段排，不會截字，行尾也不再留分隔線；今年上映的日期不寫年份" },
      { kind: "better", text: "「匯出我的資料」可以勾要帶哪些內容（分數、哪一天看的、在哪裡看、跟誰一起看、貼文、特典），每一項都寫明匯到 Letterboxd 後放在哪一欄；看了不只一次的片會一次一列。另外多了「完整備份」：每一次觀影、每一則貼文、特典都列出來，給自己留底" },
      { kind: "better", text: "從 Letterboxd 匯入時，重看過的片每一次都會記成一次觀影（原本只留最新的一次）" },
      { kind: "new", text: "同一部片看了不只一次，可以每一次各記一筆：在「我的紀錄」的觀影紀錄按「＋ 再記一次」，各自記日期、地點、跟誰一起看；片單上會標「看過幾次」。別人只看得到次數和最近的那一次。發文時填的日期跟之前不同天，會自動算成新的一次；年度回顧也會照每一次的年份算" },
      { kind: "new", text: "社群頁左上角多了「＋」可以發文：選一部片、給分數、寫影評，還能記在哪裡看（影城、串流平台或自己填）、哪一天看的、跟誰一起看（互相追蹤的片友，對方會收到通知、點通知直接看那則貼文，也可以自己拿掉）。發出去就是你的評分、短評和片單紀錄，追蹤你的人會在動態看到；自己發的也會出現在自己的動態上" },
      { kind: "new", text: "發文可以附自己拍的照片（一則最多 4 張，要有文字）：會出現在動態、片單和那部片的討論區，點了看大圖；不適當的照片可以檢舉，會有人審核。照片跟特典照片合計每天最多 20 張" },
      { kind: "new", text: "每部片的討論區換成跟動態一樣的貼文樣式（原本的「短評」現在都叫「貼文」）：一則一張卡片，有分數、照片、在哪裡看，可以推噓、分享；點留言從下面滑出留言面板。在討論區按「發文」會開同一個發文頁；沒登入也能發（只有分數和文字）" },
      { kind: "better", text: "首頁「看完了嗎」的提醒簡化成兩顆按鈕：「記下這一場」會打開發文頁，片名、日期和影城已經幫你填好，在裡面給分、寫字一次完成；「沒去看」就不再提醒" },
      { kind: "new", text: "貼文可以編輯了：自己的貼文按「⋯」→「編輯」，會打開發文頁帶出原本的文字和照片；改完之後留言和推噓都留著，貼文上會標「已編輯」" },
      { kind: "better", text: "我的片單點進去的「我的紀錄」改成跟發文頁同一組欄位：上面是你在這部片的貼文（可以編輯、刪除），下面是分數、在哪裡看、哪一天看的、跟誰一起看，改了就存。原本的「觀影方式」併進「在哪裡看」，不想指定哪一間也可以只選電影院、二輪電影院或串流；電影頁評分卡的「觀影紀錄」也是同一組" },
      { kind: "better", text: "同一部片再發一則貼文時，之前記的「跟誰一起看」不會被清掉了" },
      { kind: "better", text: "社群動態的貼文右下角也有紙飛機了：點一下分享圖卡和連結，長按複製連結，跟討論區的一樣" },
      { kind: "better", text: "發文頁寫到一半按返回，會問你要「儲存草稿」「捨棄貼文」還是「繼續編輯」；只有存成草稿的下次才會接著寫，其餘每次都從空白開始" },
      { kind: "better", text: "所有搜尋欄都加上放大鏡圖示" },
      { kind: "new", text: "首頁右上角多了鈴鐺：社群的通知（推、回覆、追蹤）和這台收過的推播（收藏的電影、影展、公告、回饋的回覆）合成同一頁，沒看過的有幾則，鈴鐺上就寫幾則；原本社群裡的「通知」和設定裡的「最近的通知」都搬到這裡" },
      { kind: "new", text: "社群的動態改成一則一則的貼文：有海報、分數和短評，可以推或噓（顯示推減噓的數字）；有短評的還能留言：點留言會從下面滑上來一個留言面板，最下面直接打字，留言的回覆收在那則留言底下、點了展開，每則留言也能推噓（推噓和留言跟討論區是同一份）" },
      { kind: "better", text: "可以勾選的清單（票房的年份、類別、國家等篩選，片前預留時間，短評的「可能有雷」等）統一換成圓形的勾選樣式，不再用表情符號的勾勾" },
      { kind: "better", text: "通知設定改成一種通知一個開關，重新分成社群、收藏的電影（上映／場次）、影展、每週新片、片刻；幾天前提醒、特殊廳、快下檔的條件直接接在各自的開關下面" },
      { kind: "better", text: "設定頁重新分類：通知、加入行事曆（行程名稱、片前預留時間、看完後提醒評分）、開啟方式（導航地圖、外部連結）" },
      { kind: "better", text: "社群頁直接就是動態，「搜尋片友」改成右上角的放大鏡" },
      { kind: "better", text: "通知點了會開對應的頁面（意見回饋的回覆、公告等），不再顯示「這部片已經不在收藏裡了」；回覆被收回的通知會自動從清單拿掉" },
      { kind: "new", text: "場次可以回報有誤：電影頁每一區（收藏的影城、各縣市）、影城頁、影城的單片頁，標題右邊都有「回報」，點選有問題的場次、選問題類型送出，處理進度在「意見回饋」" },
      { kind: "better", text: "場次時間排成等寬的格子，一列放得下幾個就放幾個，不會剩一截空白又換行" },
      { kind: "better", text: "票房排行的「週次」那一列跟其他篩選列一樣高，週次改成一行顯示" },
      { kind: "new", text: "片單和短評清單右上可以選排序：記錄時間、看過日期、分數、片名，各有正反兩個方向" },
      { kind: "better", text: "首頁的收藏影城、電影、影人、發行商各自一張卡片，展開後不會混在一起" },
      { kind: "new", text: "電影的演員改成收完整名單（原本只收前 10 位）：資料會在接下來幾天陸續補齊，超過 15 位的先列 10 位、點「顯示全部」展開" },
      { kind: "new", text: "影人頁多了簡介（生日、出生地、生平）：TMDB 上有什麼語言就顯示什麼，不是繁體中文的可以按「翻譯成繁體中文」" },
      { kind: "better", text: "影人頁的作品合成一份清單，直接標「上映中、即將上映、已下檔」，可以依狀態篩選；沒有標示的是沒有台灣資料的片" },
      { kind: "better", text: "電影簡介的演員名單直接全部列出來，不用再點「…等 10 位」" },
      { kind: "better", text: "切換個人頁公開／不公開時，確認改成跳出來的小視窗" },
      { kind: "better", text: "個人頁的特典收藏改成一排可以左右滑的海報，不再留一大塊空白；最後一格可以看全部" },
      { kind: "new", text: "特典收藏可以排序：右上角的排序鈕可以依收到日期、加入時間或片名排，新到舊、舊到新都可以" },
      { kind: "better", text: "「關於與資料來源」和「隱私權政策」上面多了返回鍵，看完可以直接回到片刻" },
      { kind: "new", text: "第一次打開有演職員的電影頁時，會在畫面上示範影人功能：依序把演職員、名字、首頁分頁打亮並說明（點名字看作品、收藏影人、首頁搜尋與管理）" },
      { kind: "better", text: "刪除帳號（或刪除片單和個人檔案）時，你上傳過的特典照片會一併從圖片代管服務移除，不用再另外請站長處理" },
      { kind: "better", text: "使用者資料的每日備份改成只保留最近 30 天；隱私權政策同步更新" },
      { kind: "better", text: "修正 iPhone 上底部的頁籤列有時浮在畫面中間：選完週次、日期這類選單之後版面沒有歸位" },
      { kind: "better", text: "「關於與資料來源」和「隱私權政策」更新到現在的功能：特典收藏與照片、影人、意見回饋的處理紀錄與通知、站長公告、每日備份、用量統計等" },
      { kind: "new", text: "記錄特典選圖：多了 TMDB 的背景圖（橫的），橫式海報、橫幅可以從這裡挑；語言那一排「全部」移到最前面" },
      { kind: "better", text: "特典支援橫的照片：收藏牆上佔兩格寬、詳情頁照原本的比例顯示，清單縮圖和選圖時也看得到整張" }
    ]
  },
  {
    id: "2026-12-05",
    date: "2026/12/05",
    items: [
      { kind: "better", text: "通知設定拿掉「勿擾時段」：以前開著的也不再生效，夜間不想被吵請用手機的專注模式／勿擾模式" },
      { kind: "new", text: "意見回饋有新進度會通知你：站長改了狀態或回覆時，有開通知的裝置會收到推播，點了直接開意見回饋頁" },
      { kind: "new", text: "意見回饋看得到處理進度：每一筆的時間、狀態（已收到、處理中、已處理）和站長的回覆一筆一筆列出來，站長可以回覆不只一次" },
      { kind: "better", text: "電腦版：能點的地方滑鼠游標會變手指、滑過去有底色；週次可以用鍵盤左右鍵換；用 Tab 鍵走到的按鈕有外框" },
      { kind: "better", text: "週票房的週次改成一列就能前後換（‹ 上一週、› 下一週），點中間那格可以直接選某一週（週次多也不用一週一週翻）；也修好選了過去的週次後，出品國別、發行商兩個篩選會不見的問題" },
      { kind: "better", text: "首頁的收藏順序改成跟設定頁一樣：影城、電影、影人、發行商" },
      { kind: "better", text: "第一次開某部片時畫面不會再閃三四下：海報、評分、片長陸續讀到時，只更新有變的地方，不再整頁重畫" },
      { kind: "better", text: "電影清單的篩選看得出有沒有在用：選的不是全部時，那一列會變成藍色、左邊多一條色帶，下面多一列「清除篩選」；評分來源、週次這類可以換的選項也框起來" },
      { kind: "better", text: "發行商：同一家公司的不同寫法併成一家（例如牽猴子、華納兄弟），篩選、搜尋、收藏都只會看到一筆；已經收藏的會自動換成合併後的名字" },
      { kind: "new", text: "電影頁「票房資訊」的出品國別、發行可以點，列出同一國、同一家發行商歷年的片；首頁搜尋也找得到發行商" },
      { kind: "better", text: "收藏影人的愛心改成跟電影頁的愛心同一種樣式（比較小）；影人頁裡今年上映、還在上映的片，會開有「查場次」的那一頁" },
      { kind: "better", text: "首頁的四種收藏（影城、發行商、影人、電影）併成一張卡片、各一列，首頁不用再往下捲才看得完；點哪一列就在下面展開" },
      { kind: "new", text: "電影頁的劇情簡介預設展開：導演、演員、監製、編劇直接看得到，點名字就能看他的作品；太長可以點「收合簡介」" },
      { kind: "new", text: "收藏影人也有「管理收藏影人」了：首頁卡片展開後最下面，或從設定頁進去。可以搜尋名字直接點愛心收藏（片刻沒有的人會一起列出 TMDB 找到的），已收藏的點愛心就取消" },
      { kind: "new", text: "可以收藏影人：影人頁名字右邊點愛心。首頁多一張「收藏影人」卡片，展開會列出每一位，有片上映中或即將上映會寫在名字下面；設定頁也有入口。登入的話會跟其他收藏一起同步" },
      { kind: "new", text: "可以搜尋影人：首頁搜尋打演員、導演、監製、編劇的名字（中文或原文都行），最上面會多一組「影人」；點進去看這個人在片刻有的片和其他作品，可以只看某一種身分。片刻的片裡沒有的人會直接列出 TMDB 找到的。作品資料和照片來自 TMDB" },
      { kind: "new", text: "電影頁的導演、演員名字可以點，直接看這個人的其他作品；演員列到 10 位（先顯示 5 位），多了監製和編劇。影展片的導演、主演也可以點（官網沒有人物編號，會列出同名的影人讓你確認）" },
      { kind: "new", text: "電影頁多了「相關電影」：同系列的前後集（照上映年，一排海報可以左右滑）和片名相近的片，點了直接開那部片；平常收成一行，沒有相關的片就不出現。系列資料來自 TMDB" },
      { kind: "better", text: "特典照片上傳變快：照片縮得更小一點（長邊 1280px），一次挑好幾張時同時傳 3 張" },
      { kind: "new", text: "別人分享的特典照片可以檢舉：記錄特典時照片左上角的⚑，或別人特典詳情照片下面的「檢舉」；管理員會來看" },
      { kind: "better", text: "片刻評分卡收起來時也看得到評分分布（1～10 分各幾人的長條），放在平均分右邊；「詳情」移到下面那一行的右邊，卡片高度不變" },
      { kind: "better", text: "修改特典也能一次選好幾張圖：第一張換成這筆的圖，其他各記一筆新的；一次挑好幾張照片上傳時會排隊一張一張傳，失敗的那張會寫原因" },
      { kind: "new", text: "記錄特典上傳的照片可以分享：別人記錄同一部片時，配圖裡會出現「某某 拍的」照片可以直接選用（不公開帳號寫「片友」）。上傳格下面有開關，預設分享，不想分享就取消勾選" },
      { kind: "new", text: "記錄特典可以上傳自己拍的照片：配圖的第一格是「上傳照片」，拍照或從相簿選都行，傳好會自動選起來；小卡、票卡在 TMDB 上沒有圖，也能自己拍一張。照片會先縮小、去掉拍攝地點等資訊，只當這筆特典的圖（不會變成電影海報），跟著特典一樣公開或不公開；每人每天最多 20 張" },
      { kind: "better", text: "評分詳情的「大家常選」改成「大家看完覺得」，標籤後面寫幾個人選（例如「緊張 3 人」），不再用百分比；亮點類的寫成完整的說法（「畫面好看」「配樂好聽」）" },
      { kind: "better", text: "記錄特典重新排版：類型、海報尺寸、影廳版本改成一排直接點的選項；名稱、領取影城、日期標題放左邊，整頁短很多" },
      { kind: "new", text: "記錄特典的海報尺寸多了 A4、A5、B2～B5；選「其他」可以自己填尺寸（例如 60×90 公分），會顯示成「60×90公分 海報」" },
      { kind: "better", text: "評分的 1～10 改成一行排完（電影頁評分卡、短評頁都是），不用再占兩行" },
      { kind: "better", text: "場次上面的海報特典縮成一行：先只放最新的那一版，舊版收在右邊的「舊版 ▸」，點了才展開" },
      { kind: "better", text: "電影頁按「查場次」：捲到日期那張卡片剛好貼在頂欄下面，不會露出上一段的邊" },
      { kind: "better", text: "還沒評分就點進短評：寫短評的地方直接可以選分數，選好就打開輸入框，不用再回電影頁評分" },
      { kind: "new", text: "電影頁分享鍵旁邊多了「短評」按鈕：看得到寫過的人和則數，點了直接到短評；還沒人寫就是「寫第一則短評」" },
      { kind: "better", text: "「回報資料」改成「資料有誤？」，移到串流那一行；點進去先選哪裡不對（海報、評分簡介、類別），再照步驟修正，送出前會列出會改成什麼" },
      { kind: "new", text: "短評可以做成限時動態圖卡分享：點短評旁邊的紙飛機會直接叫出分享選單（圖卡＋連結），長按複製連結；「⋯」裡可以先選淺色、深色卡片再分享，送出短評後也會問一次。圖卡把那一則畫成一張圖，背景是模糊的海報；圖上的 QR Code 掃了直接打開這部片的短評。有雷的短評不能分享，別人的短評要對方有公開個人頁" },
      { kind: "new", text: "我的片單和別人的個人頁：「分享」旁邊多一顆🔗按鈕，點一下只複製個人頁連結（不附圖片）；🔗和加好友的圖示也改成置中" },
      { kind: "better", text: "「把片刻分享給朋友」頁改得更清楚：直接列出每一句全文，點一句打勾選它，下面是「分享」和「只複製連結」" },
      { kind: "new", text: "確認行程的「影廳／座位」加上座位建議（試用）：有資料的影城會提示建議坐哪一排，IMAX、4DX 等特殊廳會直接對到那一廳；點進去先看這場那一廳，其他廳收在「顯示其他」裡。資料來自 Wei Lee〈電影院座位個人喜好〉，每天更新" },
      { kind: "better", text: "加入行事曆完成頁改得更緊湊：片名、時間、影城和「再下載」、「分享」放在同一張卡，不用往下滑就看得到訂票按鈕" },
      { kind: "better", text: "加入行事曆的行程名稱改成《片名》；不想要書名號可以到設定「行事曆與導航」關掉" },
      { kind: "better", text: "找影城頁重新排列：縣市照北部、中部、南部、東部、離島分組，每個縣市都標幾間影城（只有一間的直接寫影城名，點了就進去）；收藏影城改成一行、區名放右邊；影城名稱裡的底線改成空格" },
      { kind: "better", text: "設定頁重新整理：帳號（個人頁、公開個人頁、同步與登出）集中在最上面一張卡；「我的收藏」、「通知與提醒」、「行事曆與導航」、「支援與關於」各自分組；版本號和是否最新合成一行" },
      { kind: "better", text: "修正首頁「片刻有更新」一直顯示同一則（電影頁評分改成 IMDb 在最前面那一則）、看過的項目又被標成「新」的問題" },
      { kind: "new", text: "看完後提醒：加入行事曆的場次演完 30 分鐘後，首頁會問一次「看完了嗎？」，可以直接評分、記為那天看的，或按「沒去看」；電影頁的評分卡也會問。7 天內只問一次，可在設定的「行事曆與導航」關掉" },
      { kind: "new", text: "評分卡「詳情」裡可以直接看到最新一則短評（有雷、被摺疊的不會出現），下面有「寫一句感想…」入口；還沒評分的人點了會先打開評分" },
      { kind: "better", text: "寫短評時顯示字數（例如 12／140），輸入框空著時有開頭範例可以點；寫到一半離開會幫你留著，回來接著寫" },
      { kind: "better", text: "來源被截斷的片名（例如威秀的演唱會轉播只給前 44 個字）會補上「…」和收尾的括號，看得出後面還有字；讀不懂的英文片名（全形字變成問號）不再顯示" },
      { kind: "better", text: "頁面最上面的標題、清單裡的片名太長時改成換行顯示，不再被截掉" },
      { kind: "better", text: "片刻評分改版：平常只顯示平均分和你的分數，點「評分」直接選分、點「詳情」記觀影日期、心得標籤、特典、短評；分數改成兩排、點了當場顯示「儲存中… → 已儲存」，沒存到可以重試" },
      { kind: "better", text: "修正 iPhone 上點「選其他日期」或觀影日期時，日曆一打開就被記成今天的問題" },
      { kind: "better", text: "觀影紀錄還沒填日期時提醒「填了觀影日期才會算進年度回顧」" },
      { kind: "better", text: "年度回顧最上面會寫還有幾部沒填觀影日期，點「補日期」到我的片單，只列沒填日期的片；我的片單也多了「未填日期」篩選" },
      { kind: "new", text: "第一次評分後，分數下面會問「今天看的嗎？」：點「記為今天」或「選其他日期」就記下觀影日期（年度回顧靠它分年份）" },
      { kind: "better", text: "電影清單的排序順序調整：現正上映是本週票房、累計票房、評分、影城數、上映日期…；歷年電影是票房、評分、累計院數、上映日期…" },
      { kind: "better", text: "電影頁的評分改成 IMDb 在最前面、TMDB 第二；依評分排序時的評分來源也照這個順序（預設一樣是 IMDb）" }
    ]
  },
  {
    id: "2026-12-04",
    date: "2026/12/04",
    items: [
      { kind: "better", text: "片刻評分：點分數、心得標籤就會直接儲存（提示改成「已儲存 7 分」）；改評分時卡片最下面多了一顆「完成」（特典、短評標成選填），按了整張評分卡收到最小" },
      { kind: "better", text: "in89 豪華影城（桃園站前、豐原、嘉義、駁二、大立、澎湖）改以 in89 官網的場次為準：之前場次來源每間少了好幾部新片（例如《戴帽子的貓》《高寮大劫》《暴戾夜2》），現在都有了，時刻也跟官網一致" },
      { kind: "better", text: "新光影城：場次來源把各分店的片混在一起，片刻先對照開眼電影網，把不在那一間上映的片拿掉（例如天母不會再出現《袒裎相見》）" },
      { kind: "new", text: "電影頁多了 TMDB 評分（排在 IMDb 左邊；顏色照 TMDB 官網：7.0 以上綠、4.0 以上黃）；清單依評分排序時也可以選 TMDB。舊片的 TMDB 分數會分批補上，還沒補到的先顯示「-」" },
      { kind: "better", text: "新光影城的場次來源目前有誤（各分店的場次混在一起）：影城頁和場次旁邊加了提醒，請先以新光官網或 App 為準；來源恢復正常後會拿掉" },
      { kind: "new", text: "電影頁多了「看看哪些串流可以看到這部片」：點了會開 Streamap 上這部片的頁面" },
      { kind: "better", text: "輸入框有內容時，最右邊會出現一顆小叉叉，點一下就清空" },
      { kind: "better", text: "回報／設定類別那一頁，右上角多了「送出」，不用滑到最下面" },
      { kind: "better", text: "同名但不同年的兩部片（例如 2024 動畫《驀然回首》和 2026 真人版）：其中一部的類別不會再套到另一部上" },
      { kind: "new", text: "站長公告也會顯示在首頁：沒開通知的人打開片刻時，最上面會有一張卡片（可以按 ✕ 收掉）" },
      { kind: "better", text: "還沒開通知的人，首頁會提醒一次可以開通知（按 ✕ 之後 30 天內不再出現）" },
      { kind: "better", text: "動態、片單、個人頁的海報小圖跟點進電影頁看到的是同一張了；影展片的劇照在電影頁整張顯示，不再被裁切放大" },
      { kind: "better", text: "從動態、個人頁、片單點影展片，會開到跟搜尋一樣的影展片頁了（之前會落到「查不到場次」那一頁）" },
      { kind: "new", text: "年度回顧出來了：12 月到隔年 1 月，首頁會有一張卡片帶你去看（不想看可以按 ✕ 收掉；平常一樣在「我的片單」裡）" },
      { kind: "new", text: "通知多了「站長公告」：有新功能或重要消息時偶爾發一則，一天最多兩則，不想收可以在通知設定關掉" },
      { kind: "better", text: "影展片、即將上映的片也可以「回報資料」了：類別、海報、評分不對時，點分享鍵旁邊的按鈕選出正確的那一部" },
      { kind: "better", text: "電影頁的片長補齊：已下檔的舊片、即將上映的片也會顯示片長（查得到才有）" },
      { kind: "new", text: "設定多了「資料更新狀況」：場次、票房、評分各自多久更新一次、上次是幾點更新的" },
      { kind: "better", text: "場次資料改成每個整點更新；太久沒更新時，電影清單上方會提醒" },
      { kind: "better", text: "清單上的「幾間影城」和點進電影頁看到的間數現在一致了（連誠品、光點這些官網來源的戲院一起算）" },
      { kind: "new", text: "所有電影都找得到了：首頁搜尋會連沒在台灣上映、年代比較早的片一起找，列在「歷年電影」那一組（標「無票房紀錄」）。點進去有海報、簡介、IMDb・爛番茄評分，一樣可以評分、寫短評、記進片單。台灣上映或重映過的片會直接開有票房的那一頁。資料來自 TMDB" },
      { kind: "better", text: "片刻的標語換成「影迷的每一個片刻」：分頁標題、分享連結的預覽圖和說明一起更新（首頁那行「全台幾間影城場次一次查」保留）" },
      { kind: "new", text: "意見回饋跟著帳號走：登入之後，在別台裝置送過的回饋和站長的回覆也看得到（沒登入的維持只有那台看得到）" },
      { kind: "new", text: "從分享連結、QR Code 進來還沒登入的人：個人頁最下面多一區「你也可以用片刻」，可以登入建立片單、查場次、加到主畫面" },
      { kind: "better", text: "在瀏覽器登入之後，接著教一次怎麼加到主畫面（只出現一次，可以跳過），並說明 iPhone 從主畫面開啟要再登入一次、資料會自動帶回來" },
      { kind: "better", text: "修正「加到主畫面」圖示教學的步驟被擠成橫向一排的問題，恢復成一步一列" },
      { kind: "new", text: "年度回顧：多了一段可以改的貼文文字（看了幾部、我給的平均分、年度最愛、個人頁連結）。按「分享」會連圖片一起帶到 X、Threads、LINE 等 App，並自動複製；臉書、Instagram 進去貼上就好。也可以只「複製文字」" },
      { kind: "better", text: "電影清單：有累計票房的那幾列，「出品國｜上映日｜幾間戲院」放不下會換行，不再把戲院數截成「…」；頁面最上面的小字太長時只留放得下的部分" },
      { kind: "better", text: "設定頁「外部連結直接用 Safari 開」的說明縮短，細節移到卡片下方，不再被截掉；幾處過時的說明更新（登入後的評分說明、刪除帳號會一併刪掉特典）" }
    ]
  },
  {
    id: "2026-12-03",
    date: "2026/12/03",
    items: [
      { kind: "better", text: "畫面下方的提示訊息：寬度照文字長度，不再短短一句就被折成兩行" },
      { kind: "better", text: "個人檔案卡：Threads、Instagram、Twitter 帳號改成右上角的小圖示（圓角方形），點了一樣開那個帳號" },
      { kind: "better", text: "個人檔案卡：部片、短評、特典、粉絲、追蹤中五個數字移到頭像下面、佔整排等寬置中，數字變大也不會擠在一起；一萬以上顯示成「1.2萬」" },
      { kind: "better", text: "記錄特典的選片頁：搜尋框選取時的藍框完整顯示" },
      { kind: "better", text: "依電影找場次：搜尋不到時，「在全部電影和影城裡找」移到「找不到相符的電影」上面，不會再被底部分頁列蓋住" },
      { kind: "new", text: "記錄特典：選了海報語言還是找不到那一張，可以按「到 TMDB 上傳」直接開這部片在 TMDB 上那個語言的海報頁（要登入 TMDB 才能上傳）；傳完回來按「重新整理」就選得到，已經填的內容不會不見" },
      { kind: "better", text: "網頁版開外部連結時，原本那一頁不再跟著被換走" },
      { kind: "better", text: "記錄特典：海報全部列出來，不再只給一部分；「海報語言」改成一排可以直接按的選項（找不到那一張就換語言或選全部）；右上角多了「儲存」，不用滑到最下面" },
      { kind: "new", text: "年度回顧（設定 → 點自己的帳號 → 年度回顧）：這一年看了幾部、最愛的五部、平均評分、最常看的類型、特典等，畫成一張圖。有限時動態（9:16）和貼文（4:5）兩種尺寸，可以直接分享到 Instagram 或存成圖片；圖上的 QR Code 會連到你的個人頁" },
      { kind: "better", text: "全站版面對齊整理：區段標題、卡片下方說明對齊卡片裡的內容；卡片內距、區段之間的間距統一；社群頁和首頁的提醒條不再比其他區塊窄" },
      { kind: "better", text: "特典收藏頁改成一件一列：左邊縮圖，右邊片名、特典版本、領取影城和日期；「＋ 新增」移到右上角。點一列看詳情，自己的右上角可以「編輯」（刪除在編輯頁最下面），別人的也能點進去看；圖片下面標明是「電影配圖」" },
      { kind: "better", text: "電腦版：日期、年份、排序這些可以左右滑的選項列，滑鼠移上去會在兩邊出現「‹ ›」可以點，也可以按住拖著滑；手機、平板的畫面不變" },
      { kind: "better", text: "片刻評分卡整理過：評過分的片，卡片上方會標「✓ 你評了 N 分」，下面幾列預設收成一行摘要，點上方那塊或「展開」就打開、再點收回；還沒評分的片，「評分」改成醒目的按鈕" },
      { kind: "new", text: "加到主畫面的 iPhone／iPad：設定 → 行事曆與導航 多了「外部連結直接用 Safari 開」（試用中，預設關閉）。打開後訂票、特典文章會切到 Safari，預告直接開 YouTube App（沒裝就用 Safari），回片刻不用再按左上角的 ✕" },
      { kind: "better", text: "電影頁的「你追蹤的人」有自己的位置（全站評分和你的評分中間），一人一列；預設收成一列、點了展開；這部片還沒有人評分時也會顯示。點名字看個人頁，點「特典 N 件」只看他在這部片拿到的" },
      { kind: "better", text: "設定頁的「我的紀錄與收藏」多了「特典收藏」，直接進收藏牆" },
      { kind: "new", text: "特典可以秀出來：個人頁的數字多了「特典」，下面直接展示最新幾張，點進去看全部；電影頁的評分卡會列出你追蹤的人誰評了分、誰看過、誰拿到特典" },
      { kind: "better", text: "記錄特典挑圖更清楚：海報放大成一排兩張，可以選海報語言（預設先看臺灣版中文海報）" },
      { kind: "better", text: "特典更好記：電影頁的評分卡多了「特典」一列，不用先加進片單（存了會自動加）；一次可以選好幾張配圖；記過的可以修改；領取影城打字就列出分店；「特典收藏」頁可以直接搜尋片名來記" },
      { kind: "better", text: "記錄特典改版：類型（海報／小卡）和影廳版本（IMAX、4DX…）分開填，可以記成「A3 海報 · IMAX 版」；領取影城打幾個字就會跳出分店；配圖先顯示一排，要看再展開。日期欄整列都能點，電腦上也打得開日曆" },
      { kind: "new", text: "特典收藏：在「我的片單」點一部片，可以記下拿到的特典（類型、影城、日期），還能從那部片的海報裡挑一張配圖；記過的會集中在「特典收藏」，公開個人頁的話別人也看得到" },
      { kind: "new", text: "影城頁、場次頁、電影頁會出現「第 N 週海報特典」的連結（那一週有整理文章時才顯示），點了前往 Threads 上的特典整理文章，新的版本排前面" }
    ]
  },
  {
    id: "2026-12-02",
    date: "2026/12/02",
    items: [
      { kind: "new", text: "分享個人頁會附上一張名片圖：頭像、暱稱、看了幾部片、自介和社群帳號" },
      { kind: "better", text: "設定頁重新整理：個人檔案縮成一列（編輯、分享在點進去的個人頁）；「廣告預告」改叫「片前預留時間」；收藏只留名稱和數量；分享片刻移到最下面的「支援與關於」" },
      { kind: "better", text: "影城頁改版：點進影城直接看到今天的場次，日期在上面一排切換，每部片直接列出開演時間；搜尋影城可以打品牌（威秀、in89）或地區（西門、信義、大直）；最上面有收藏影城（沒有收藏時是最近查看）和北中南東分區" },
      { kind: "better", text: "讀取畫面換成場記板；換日期、換篩選、換分頁時頁面留著，只有會變的那一塊顯示骨架，不再整片變黑" },
      { kind: "better", text: "社群頁重新編排：動態每一則固定成「誰・多久前／片名＋分數／哪天怎麼看的」；通知把短評內容拆到第二行；上面的分頁變成一條可滑動的分段控制" },
      { kind: "better", text: "國賓、秀泰的場次不再重複列出：影城官網有的場次以官網為準（中文版、英文版分開，貴賓廳另外列），場次通只補官網沒有的時間" },
      { kind: "new", text: "只在誠品、光點、樂聲或少數戲院放映的片也會出現在電影清單，並標示「僅＿＿戲院」；今天沒場次的會寫哪一天有場次" },
      { kind: "better", text: "誠品、光點、真善美的場次跟其他影城互通：電影頁會列出這幾間的場次；從這幾間點進去的電影資料（海報、評分、類別、簡介）跟電影頁是同一份" },
      { kind: "better", text: "評分多一行影評平均分；已下檔的片也看得到影評平均、觀眾平均" },
      { kind: "better", text: "電影頁的場次改版：日期改成一排左右滑，縣市、特殊廳點了才展開；每間影城的場次時間變成按鈕，點時間直接到那一場；收藏的影城排最前面" },
      { kind: "better", text: "電影頁重新編排：片名放到海報旁邊、多一顆「查場次」直接跳到場次、評分標明是 IMDb／影評／觀眾、劇情簡介先顯示三行可以展開" },
      { kind: "better", text: "同一部電影的海報、類別、評分、簡介改成出自同一份資料：清單的小海報和電影頁會是同一張；回報時選了哪一部，整組資料就照那一部" }
    ]
  },
  {
    id: "2026-12-01",
    date: "2026/12/01",
    items: [
      { kind: "better", text: "三百多部原本對不到資料的片補上了類別、海報和評分（片名寫法跟資料庫只差一點點的，例如《雷神索爾：愛與雷霆》《TENET天能》《犯罪都市4》）" },
      { kind: "better", text: "修正片名相近的片被配到別部片的評分和海報（例如 2026 的《永恆》顯示成《永恆族》的）；沒有海報的片，點預設海報就能幫忙補" },
      { kind: "new", text: "回報類別時選的那一部，海報也可以一起補上：沒有海報的片電影頁會多一個「還沒有海報」的入口，管理員審核後全站換成那一張" },
      { kind: "new", text: "還沒有類別的片，電影頁會主動問「類別是不是＿＿？」：按「是」就幫忙回報，按「不是」可以自己搜尋或勾選" },
      { kind: "new", text: "回報類別改成用片名搜尋：列出 TMDB 上同名的片（海報、年份、類別），點選正確的那一部就帶入它的類別；找不到也可以自己勾選" },
      { kind: "new", text: "類別篩選多了「無類別」，可以挑出還沒有類別的片，點進電影頁幫忙回報" },
      { kind: "better", text: "歷年電影的電影頁也會顯示類別、可以回報" },
      { kind: "new", text: "新一週的票房排行出爐時，「電影」分頁最上面會提醒一次，點一下直接看最新排行" },
      { kind: "better", text: "週次改成一排可以左右滑的選單，週數再多也不會疊成好幾排；看過去的週次時多一顆「回到最新一週」" },
      { kind: "better", text: "修正「現正上映」看不到類別篩選的問題" }
    ]
  },
  {
    id: "2026-11-27",
    date: "2026/11/27",
    items: [
      { kind: "new", text: "可以回報電影類別：電影頁點「回報」勾選正確的類別，沒有類別的片也會邀請你幫忙補；管理員審核核可後就更新" },
      { kind: "new", text: "電影頁會顯示類別，「電影」清單也可以依類別篩選（劇情、恐怖、驚悚…，資料來自 TMDB）；上映中和近期的片先有，歷年老片會慢慢補上" },
      { kind: "better", text: "寫短評、回覆、意見回饋等輸入框會隨著內容自動變高，不用在小框框裡捲動" },
      { kind: "better", text: "修正同名電影（例如 2024 動畫版和 2026 真人版《驀然回首》）在電影頁互相顯示到另一部的評分、海報、預告的問題：改用「片名＋上映年」和 IMDb 編號分辨" }
    ]
  },
  {
    id: "2026-11-26",
    date: "2026/11/26",
    items: [
      { kind: "better", text: "依「片刻評分」排序時，評分人數還不夠的片（未滿 3 人）排在「有足夠評分」和「還沒有評分」中間，照自己的分數排；也可以在排序設定裡切成跟足夠評分的片一起排" }
    ]
  },
  {
    id: "2026-11-25",
    date: "2026/11/25",
    items: [
      { kind: "better", text: "通知更可靠：很多人同時要收到通知時不再排隊好幾個小時；這台的通知訂閱過期時會自動補上，補不了會提醒你重新開啟" },
      { kind: "better", text: "更新內容比較好找也比較好讀：有新的更新時首頁最上面會提醒；內容分成新功能和改進兩組，上次看過之後才多的會標「新」" },
      { kind: "better", text: "場次資料暫時讀不到時，首頁照常顯示，收藏、片單和社群都還能用；刪除帳號資料的說明完整顯示、標成紅字；開關改成一眼看得出開或關的樣式；底部頁籤列不再透出後面的字" },
      { kind: "better", text: "片單重新排版：每一筆左邊有海報，依月份分組，只留哪天看、怎麼看的和短評；自己片單上有雷的短評不用再點開" }
    ]
  },
  {
    id: "2026-11-24",
    date: "2026/11/24",
    items: [
      { kind: "new", text: "可以匯出自己的資料（設定 → 我的片單 → 匯出我的資料，網頁版）：片單、分數、觀影日期、短評下載成表格檔，格式可以直接匯進 Letterboxd" },
      { kind: "better", text: "第一次用瀏覽器打開會先說明怎麼加到主畫面；第一次從主畫面開啟會問要不要開通知" },
      { kind: "new", text: "不公開的帳號也有個人頁了：別人看得到暱稱、頭像和自我介紹，可以送出追蹤要求；你同意之後對方才看得到你的片單和短評，並會收到「接受了你的追蹤要求」" },
      { kind: "better", text: "切換公開／不公開、關閉通知前會先確認一次，避免誤按" },
      { kind: "better", text: "還沒開通知的人：寫短評、回覆或追蹤別人之後會問一次要不要開；社群頁籤上也會有一條提醒，可以直接按「開啟」" },
      { kind: "better", text: "通知的勿擾時段改成預設關閉：想要晚上不被打擾，到通知設定打開「晚上不要通知我」" },
      { kind: "better", text: "自己的短評發出後可以補標「有雷」或取消（短評右下的 ⋯ 選單）" },
      { kind: "new", text: "可以從 Letterboxd 匯入（設定 → 我的片單 → 從 Letterboxd 匯入，網頁版）：評分、觀影日期、影評一次搬過來，匯入前可以逐筆勾選" },
      { kind: "better", text: "心得標籤可以選更多：亮點、氛圍各最多 3 個，觀影提醒不限；氛圍多了熱血、浪漫、恐怖、溫馨、壓抑、爽快、困惑" },
      { kind: "new", text: "底部的「通知」變成「社群」：追蹤對象的動態、通知、搜尋片友都在這裡（從我的片單搬過來）" },
      { kind: "new", text: "有新通知時，主畫面的「片刻」圖示上會顯示數字（要先把片刻加到主畫面並開啟通知）；從背景切回來也會更新紅點" },
      { kind: "better", text: "設定的帳號卡下面可以直接編輯、分享個人檔案" },
      { kind: "new", text: "短評和回覆裡可以 @暱稱 提到別人，對方會收到通知；內文裡的 @暱稱 點了會開那個人的個人頁" },
      { kind: "new", text: "個人檔案可以填 Threads、Instagram、Twitter 帳號，公開個人頁上會多出對應的圖示按鈕" },
      { kind: "new", text: "多了「通知」頁籤（登入後出現）：有人推、回覆你的短評，或追蹤你、回追你，都會列在這裡；可以直接回追" },
      { kind: "new", text: "有開通知的話，有人回覆你的短評或追蹤你時會即時通知（可以在通知設定的「社群」各別關掉；推和噓不會跳通知）" },
      { kind: "new", text: "短評變成討論區：同一部片可以發好幾則，可以回覆別人、推或噓，預設依熱門排序" },
      { kind: "better", text: "個人檔案的頭像可以選表情符號，底色可以自訂任何顏色" },
      { kind: "new", text: "我的片單（設定 → 我的片單，網頁版）：用 Google 登入後，評過分、寫過短評、標記看過的片會集中在一起，換裝置也在" },
      { kind: "new", text: "可以取暱稱、公開個人頁，追蹤別人、看追蹤對象的動態；登入後短評可以寫到 140 字，公開的話旁邊會顯示暱稱" },
      { kind: "new", text: "國賓影城的預售場次也查得到了；只在秀泰或國賓預售、還沒正式上片的電影也會出現在即將上映" },
      { kind: "new", text: "設定裡多了「意見回饋」：選分類、寫內容就能回報問題或建議功能，站長的回覆和處理狀態會顯示在同一頁" },
      { kind: "new", text: "評完分可以寫一句短評（最多 60 字），也能看大家寫的；有雷的會摺疊起來，看到劇透或不當內容可以檢舉" },
      { kind: "new", text: "片刻評分多了心得標籤：評完分可以點選看完的感覺（催淚、配樂、有片尾彩蛋…），不用打字、不會暴雷" },
      { kind: "new", text: "秀泰影城的預售日期和特別場也查得到了（直接讀秀泰官網的完整場次，補上場次通還沒列出的）" },
      { kind: "new", text: "首頁可以直接搜尋：影城、現正上映、即將上映、歷年電影、影展片一起找；可以用空白隔開好幾個字（例如「威秀 台中」），最符合的排最前面" },
      { kind: "new", text: "電影頁多了分享按鈕，朋友點連結會直接開到那部片" },
      { kind: "new", text: "可以用 Google 帳號同步收藏和設定（設定 → 同步）" },
      { kind: "new", text: "通知多一種「收藏影城每週新片」：每週四告訴你收藏的影城這週新上哪些片（預設關閉）" },
      { kind: "better", text: "收藏發行商會標出近 30 天上映的新片" },
      { kind: "new", text: "收藏影城有專門的頁面（設定 → 收藏影城）：可以搜尋，或依縣市展開來收藏" },
      { kind: "new", text: "收藏電影有專門的頁面（設定 → 收藏電影）：上映中、已下檔、影展的片都可以搜尋來收藏" },
      { kind: "new", text: "收藏發行商：有專門的頁面可以搜尋、收藏（設定 → 收藏發行商），首頁就能直接看那一家的片" },
      { kind: "new", text: "通知多了幾種：特殊廳有場次、上映前提醒、收藏影城開始放映、評分出爐、每週新片、影展片單公布，也可以自訂勿擾時段" },
      { kind: "better", text: "番茄和爆米花指數改成三級顯示（認證／及格／不及格），圖示也換新" },
      { kind: "better", text: "「觀眾評分」改名「片刻評分」，評分方式改成一排 1 到 10 分" },
      { kind: "new", text: "已下檔的片、即將上映的片也有劇情簡介和導演、演員了" },
      { kind: "better", text: "重映的片會標「重映」；票房資訊多了「歷次上映」，首映和每次重映的票房分開列、也有合計" },
      { kind: "better", text: "「現在有什麼可以看」的選項重新整理，一頁就看得完" },
      { kind: "better", text: "狀態分成三種：上映中（查得到場次）、少數戲院（查不到場次但還有票房）、已下檔" },
      { kind: "better", text: "歷年電影可以篩選狀態；年份、國別、發行商改成清單選擇" }
    ]
  }
];
var CHANGELOG_LATEST = CHANGELOG.length ? CHANGELOG[0].id + "#" + CHANGELOG[0].items.length : "";

// src/pick.ts
var PICK_MOODS = [
  { id: "laugh", label: "想大笑", has: [35], no: [27, 53, 80, 10752, 99, 18, 9648] },
  { id: "thrill", label: "想緊張刺激", has: [28, 53], no: [27, 35, 10751, 99, 16] },
  { id: "scare", label: "想被嚇", has: [27], no: [35, 10751, 99] },
  { id: "solve", label: "想動腦推理", has: [9648], no: [27, 35, 10751, 99, 10749] },
  { id: "story", label: "想好好看個故事", has: [18], no: [27, 53, 28, 9648, 99] },
  { id: "love", label: "想看愛情片", has: [10749], no: [27, 53, 80, 10752, 99] },
  { id: "anime", label: "想看動畫", has: [16], no: [] },
  { id: "doc", label: "想看紀錄片", has: [99], no: [] },
  { id: "family", label: "適合全家看", has: [10751], also: [16, 35, 14, 12], no: [27, 53, 80, 10752, 99] }
];

// src/pick-now.ts
var NOW_MOODS = [{ id: "big", label: "想看大場面", has: [28, 878, 12], no: [18, 35, 16, 99, 10749, 10751] }, ...PICK_MOODS];

// src/badge.ts
var O = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
var THEMES = [
  { id: "ama", name: "阿嬤講的話", how: "片單上的片", c: "#0f766e", d: "#12837a", p: "", say: "小時候阿嬤講的話，你還聽得懂幾句？台語、客語、原住民族族語、台灣手語，你知道在法律上都是「國家語言」嗎？一起來認識這些被時代埋沒的語言吧。" },
  { id: "hist", name: "歷史不忘", how: "片單上的片", need: 3, list: "推薦片單", c: "#0b6f86", d: "#148aa5", p: "", say: "今年 2 月 28 日，二二八事件滿八十年。而台灣人第一次直接選總統，是 1996 年 3 月的事，到現在還不滿 31 年。台灣的民主還很年輕，能投票的我們很幸運，但這份幸運不是憑空來的。在那之前的故事，你聽過多少？台灣之外的世界，又是怎麼從威權時代一路走來的？" },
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
  { id: "joy", name: "賀歲團圓", how: "喜劇、家庭片", c: "#6a3f9c", d: "#8455bd", p: "M12 4v2M7 9c0-2 2-3 5-3s5 1 5 3v5c0 2-2 3-5 3s-5-1-5-3zM10 6.5v10M14 6.5v10M12 17v4" },
  { id: "start", name: "新年頭兩部", how: "這個月看的片", c: "#1f4fd8", d: "#3568ee", p: "M4 17h16M7 17a5 5 0 0 1 10 0M12 5v3M5 9l2 2M19 9l-2 2M8 20h8" }
];

// src/main.tsx
var SEEN_MAX = 400;
var SEEN_DAYS = 15;
var seenRead = () => {
  try {
    const o = JSON.parse(platform().cacheGet("feed-seen.json") || "{}");
    return o && typeof o === "object" && !Array.isArray(o) ? o : {};
  } catch (_) {
    return {};
  }
};
globalThis.__feedSeen = (marks) => {
  const o = seenRead(), now = Date.now();
  let add = false;
  for (const m of marks) if (m && !o[m]) {
    o[m] = now;
    add = true;
  }
  if (!add) return;
  const keep = Object.keys(o).filter((k) => now - o[k] < SEEN_DAYS * 864e5).sort((a, b) => o[b] - o[a]).slice(0, SEEN_MAX);
  try {
    platform().cacheSet("feed-seen.json", JSON.stringify(Object.fromEntries(keep.map((k) => [k, o[k]]))));
  } catch (_) {
  }
};
setPlatform(globalThis.__webPlatform || scriptablePlatform);
if (true) {
  const a = new Alert();
  a.title = "片刻目前只開放網頁版";
  a.message = "因為開發資源有限，Scriptable 版已停止服務，目前只開放網頁版，造成不便敬請見諒。\n\n網頁版用 Safari 打開後，可以「加入主畫面」當成 App 使用。原本存在這裡的設定與收藏不會帶過去。";
  a.addAction("用 Safari 開啟網頁版");
  a.addCancelAction("關閉");
  if (await a.presentAlert() === 0) Safari.open(SITE_URL);
} else await new App().run();
Script.complete();
