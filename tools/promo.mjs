// 宣傳圖：手機畫面從正式網站當天拍（tools/promo-shots.mjs；個人頁、社群這些用虛構的示範帳號），iPhone、Android 兩種手機各畫一套。
//   npm ci && NODE_USE_ENV_PROXY=1 node tools/promo.mjs [網站網址] [只要重做的幾張，例如 home,film]
// 產生：
//   docs/promo/blue/ios/、docs/promo/blue/android/  社群貼文用（1500×2000）
//   docs/app-store/screens/                          App Store 6.9 吋截圖（1320×2868，10 張）
//   docs/play-store/screens/                         Google Play 手機截圖（1080×1920，8 張）、docs/play-store/feature-1024x500.png 主題圖片
//   docs/promo/blue/og.png                           網站預覽圖的底圖（接著跑 tools/site-og.mjs 換上手機畫面）
//   docs/promo/story/                                限時動態（1080×1920，邀請測試 App），指定 story 才做：
//     node tools/promo.mjs story --film=沙丘 --name=沙丘三 --day=2026-12-26 --slug=dune3 [--tone=blue]
//     film 片名裡的字（沒給就自動挑）、name 圖上怎麼叫這部片、day 場次選哪一天（沒給是下一個週六）、slug 檔名用的英文（沒給用 IMDb 編號）、tone 底色 sand／blue
//     最下面 1600～1720 那一段留給 IG 的連結貼紙（連到 /test/），不要放東西
// 商店用的不寫價格（免費）、不提另一個系統（兩家商店的規定）。字一律用思源黑體，沒載到就停。
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { demo, launch, shoot, W, HGT } from "./promo-shots.mjs";
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const args = process.argv.slice(2).filter((a) => !a.startsWith("--")), opt = Object.fromEntries(process.argv.slice(2).flatMap((a) => { const m = a.match(/^--(\w+)=(.+)$/); return m ? [[m[1], m[2]]] : []; }));
const site = (/^https?:/.test(args[0] || "") ? args.shift() : "https://movietimetw.com").replace(/\/$/, ""), only = (args[0] || "").split(",").filter(Boolean);
const ICONS = Object.fromEntries([...fs.readFileSync(ROOT + "src/icons.ts", "utf8").matchAll(/^\s*"([\w-]+)": ("(?:[^"\\]|\\.)*")/gm)].map((m) => [m[1], JSON.parse(m[2])]));
const ic = (n) => { if (!ICONS[n]) throw new Error("沒有這個圖示：" + n); return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`; };

// 每一張：畫面、圖示、兩行大標、下面的特色（圖示、標題、說明）。N = 影城間數；promo／store = 只有那一種用的
const N = "{N}", SLOGAN = "查場次、看影展、寫影評、記錄特典"; // 對外的一句話（docs/rules/promo.md）
const PAGES = [
  { id: "home", icon: "clapperboard", t: ["影迷的", "每一個片刻"], promo: [["map-pin", `全台 ${N} 間影城`, SLOGAN], ["smartphone", "免費、沒有廣告", "iPhone、Android 都能用"]], store: [["map-pin", `全台 ${N} 間影城`, SLOGAN], ["user", "不用登入就能查場次", "登入後，換手機紀錄也還在"]] },
  { id: "movies", icon: "film", t: ["上映中的電影", "一次看完"], f: [["arrow-up-down", "照影城數、票房、上映日排", "也能照國別、發行商、類別篩選"], ["calendar", "即將上映、歷年電影、影展", "想找哪一部都找得到"]] },
  { id: "film", icon: "star", t: ["一部片的大小事", "一頁看完"], f: [["star", "四種評分放在一起比", "IMDb、TMDB、爛番茄、爆米花"], ["play", "預告、簡介、演職員", "還有哪裡可以線上看"]] },
  { id: "times", icon: "clock", t: ["哪裡有場次", "一眼看完"], f: [["map-pin", "照縣市、特殊廳篩選", "收藏的影城排最前面"], ["calendar-plus", "選好場次加進行事曆", "地址、時間都幫你帶好"]] },
  { id: "cinema", icon: "building-2", t: ["收藏的影城", "今天放什麼一頁看"], f: [["navigation", "附近的影城", "照距離排，點地址就能導航"], ["calendar-days", "接下來幾天的場次", "數位、IMAX、4DX 分開列"]] },
  { id: "boxoffice", icon: "chart-column", t: ["每週票房", "誰最賣座"], f: [["trophy", "週次票房、累計票房", "上映幾天、賣了多少一起看"], ["calendar-days", "往前翻任何一週", "以前的排行也查得到"]] },
  { id: "soon", icon: "calendar-days", t: ["即將上映", "一部都不錯過"], f: [["bell", "開放場次就通知你", "收藏的電影一有場次就知道"], ["film", "影展片單、時刻表", "金馬影展、台北電影節都找得到"]] },
  { id: "watch", icon: "bookmark", t: ["想看的片", "先放進待看"], f: [["bookmark", "幾間影城在演直接寫著", "點進去就能看場次"], ["repeat", "不知道看哪一部", "隨便挑一部在演的"]] },
  { id: "meet", icon: "users", t: ["揪人看電影", "挑幾場傳給朋友"], f: [["check", "朋友勾能去的場次", "不用登入，填名字就能回覆"], ["ticket", "誰能去一眼看完", "最多人能去的排最前面"]] },
  { id: "diary", icon: "notebook-pen", t: ["看過的每一部", "都記得"], f: [["calendar-check", "哪天看、在哪看、跟誰看", "二刷三刷也分開記"], ["download", "從 Letterboxd 匯入", "以前的紀錄一起帶過來"]] },
  { id: "social", icon: "users", t: ["追蹤片友", "看大家最近看了什麼"], f: [["message-circle", "寫貼文、推、留言", "有雷的段落可以先遮起來"], ["shield", "帳號可以設成不公開", "同意追蹤的人才看得到"]] },
  { id: "badges", icon: "award", t: ["寫貼文", "收集徽章"], f: [["pencil", "寫第一則就有第一枚", "長什麼樣子，拿到才知道"], ["calendar", "2027 年起每月限定", "一個月一個主題"]] },
  { id: "stub", icon: "ticket", t: ["看完那一場", "留一張紀念票"], f: [["ticket", "很多影城有自己的款式", "片名、日期、座位都印上去"], ["download", "存成圖片或直接分享", "僅供收藏，不能代替正式票券"]] },
  { id: "year", icon: "sparkles", t: ["你的年度回顧", "做成一張圖分享"], f: [["star", "看了幾部、平均幾分", "最愛哪部、最常看哪一種"], ["image", "限時動態、貼文兩種尺寸", "還有年度前十、16 格"]] },
];
const APP_STORE = ["home", "movies", "film", "times", "meet", "diary", "social", "badges", "cinema", "year"]; // 最多 10 張
const PLAY = ["home", "movies", "film", "times", "meet", "diary", "social", "badges"]; // 最多 8 張

const nst = path.join(ROOT, "node_modules/@fontsource/noto-sans-tc");
const FONT = ["400", "500", "700", "900"].map((w) => fs.readFileSync(path.join(nst, w + ".css"), "utf8").replace(/url\(\.\/files\//g, `url(file://${nst}/files/`)).join("\n");
const b64 = (b) => "data:image/png;base64," + b.toString("base64");
const APPICON = b64(fs.readFileSync(ROOT + "web/public/icon-512.png"));

/** 手機：w = 螢幕寬。狀態列以下是實拍畫面；Android 的框比較細、圓角小、鏡頭是中間一個孔 */
const BAR = { ios: 54, android: 40 };
const wifi = `<svg viewBox="0 0 24 18" fill="currentColor"><path d="M12 14.2a2.2 2.2 0 0 0-1.6.7L12 17l1.6-2.1a2.2 2.2 0 0 0-1.6-.7Z"/><path d="M12 9.3c-2 0-3.8.8-5.100 2.100l1.700 2.100A4.800 4.800 0 0 1 12 12c1.300 0 2.500.5 3.400 1.500l1.700-2.100A7.200 7.200 0 0 0 12 9.300Z"/><path d="M12 4.500c-3.200 0-6.100 1.300-8.200 3.300l1.700 2.100A9.500 9.500 0 0 1 12 7.300c2.500 0 4.800 1 6.500 2.600l1.700-2.100A11.800 11.800 0 0 0 12 4.500Z"/></svg>`;
function phone(sys, w, shot, tall) {
  const u = w / W, p = (n) => (n * u).toFixed(2) + "px", ios = sys === "ios", r = ios ? 55 : 34, bz = ios ? 9.5 : 6.5, ring = ios ? 6 : 4;
  const batt = ios
    ? `<i style="width:${p(25)};height:${p(12.5)};border:${p(1.2)} solid rgba(255,255,255,.45);border-radius:${p(4)};padding:${p(1.4)};display:block;position:relative"><i style="display:block;width:100%;height:100%;background:#fff;border-radius:${p(2)}"></i><i style="position:absolute;right:${p(-3.6)};top:${p(3)};width:${p(1.7)};height:${p(4)};background:rgba(255,255,255,.45);border-radius:0 ${p(2)} ${p(2)} 0"></i></i>`
    : `<i style="width:${p(9)};height:${p(15)};background:#fff;border-radius:${p(2.2)};display:block;position:relative"><i style="position:absolute;left:${p(2.7)};top:${p(-1.8)};width:${p(3.6)};height:${p(2)};background:#fff;border-radius:${p(1)} ${p(1)} 0 0"></i></i>`;
  const sig = ios
    ? `<i style="display:flex;align-items:flex-end;gap:${p(2)};height:${p(12.5)}">${[4.5, 7, 9.7, 12.5].map((h) => `<i style="width:${p(3.2)};height:${p(h)};background:#fff;border-radius:${p(1)}"></i>`).join("")}</i>`
    : `<svg viewBox="0 0 16 16" style="width:${p(14)};height:${p(14)}"><path d="M15 1v14H1Z" fill="#fff"/></svg>`;
  const wf = `<i style="width:${p(ios ? 18 : 17)};display:flex">${wifi}</i>`;
  const cam = ios
    ? `<i style="position:absolute;left:50%;top:${p(11)};width:${p(121)};height:${p(35)};margin-left:${p(-60.5)};border-radius:${p(20)};background:#000;box-shadow:0 0 0 ${p(0.6)} #161618"><i style="position:absolute;right:${p(11)};top:${p(11.5)};width:${p(12)};height:${p(12)};border-radius:50%;background:radial-gradient(circle at 40% 40%,#2b3158,#0c0e1c 70%)"></i></i>`
    : `<i style="position:absolute;left:50%;top:${p(11.5)};width:${p(17)};height:${p(17)};margin-left:${p(-8.5)};border-radius:50%;background:radial-gradient(circle at 42% 40%,#2b3158,#0b0c16 60%);box-shadow:0 0 0 ${p(1.6)} #1b1b1f"></i>`;
  const btn = (side, top, h) => `<i style="position:absolute;${side}:${p(-(bz + ring + 2.6))};top:${p(top)};width:${p(4)};height:${p(h)};border-radius:${p(2)};background:linear-gradient(90deg,#8d9099,#c9ccd4 50%,#8d9099)"></i>`;
  const total = BAR[sys] + HGT;
  return `<div class="ph" style="position:relative;width:${w}px;height:${p(total)};margin:${p(bz + ring)};">
    ${ios ? btn("left", 128, 30) + btn("left", 190, 56) + btn("left", 260, 56) + btn("right", 212, 88) : btn("right", 150, 86) + btn("right", 258, 44)}
    <i style="position:absolute;inset:${p(-(bz + ring))};border-radius:${p(r + bz + ring)};background:${ios ? "linear-gradient(135deg,#d5d8df,#9b9ea8 30%,#e6e8ee 55%,#a4a7b0)" : "linear-gradient(135deg,#4a4d57,#23252b 35%,#5d606b 60%,#2a2c33)"};box-shadow:0 ${p(18)} ${p(50)} rgba(24,36,92,.22)"></i>
    <i style="position:absolute;inset:${p(-bz)};border-radius:${p(r + bz)};background:#050506"></i>
    <div style="position:absolute;inset:0;border-radius:${p(r)};overflow:hidden;background:#000;color:#fff">
      <div style="height:${p(BAR[sys])};position:relative;display:flex;align-items:center;justify-content:space-between;padding:${ios ? `${p(4)} ${p(30)} 0 ${p(42)}` : `0 ${p(20)} 0 ${p(24)}`};font:${ios ? 700 : 500} ${p(ios ? 17 : 14.5)}/1 'Noto Sans TC'">
        <span>9:41</span>${cam}<span style="display:flex;align-items:center;gap:${p(ios ? 6 : 5)}">${ios ? sig + wf + batt : wf + sig + batt}</span></div>
      <img src="${shot}" style="display:block;width:100%" alt="">
      ${tall ? `<i style="position:absolute;left:50%;bottom:${p(7)};width:${p(ios ? 134 : 108)};height:${p(ios ? 5 : 4)};margin-left:${p(ios ? -67 : -54)};background:#fff;border-radius:9px"></i>` : ""}
    </div></div>`;
}
const BASE = `*{box-sizing:border-box;margin:0}i{font-style:normal}body{font-family:'Noto Sans TC';overflow:hidden;position:relative;background:linear-gradient(180deg,#f6f7fb,#e9ecf6)}svg{display:block;width:100%;height:100%}`;
/** 一張直的：圖示 → 兩行大標 → 手機（往下出血）→ 疊在上面的特色卡片。k = 大小的單位（1500 寬 = 1） */
function sheet({ sys, w, h, pg, feats, shot }) {
  const tall = h / w > 1.6, k = w / 1500, x = (n) => (n * k).toFixed(1) + "px";
  const longest = Math.max(...pg.t.map((t) => [...t].length)), fs1 = Math.min(144, 1300 / longest);
  const pw = tall ? (h / w > 2 ? 1110 : 1000) : 888, top = tall ? (h / w > 2 ? 680 : 570) : 600;
  return `<style>${FONT}${BASE}
    body{width:${w}px;height:${h}px;text-align:center;padding-top:${x(h / w > 2 ? 110 : tall ? 70 : 84)}}
    .ic{width:${x(116)};height:${x(116)};margin:0 auto;border-radius:50%;background:#e0e9ff;color:#1f4fd8;display:flex;align-items:center;justify-content:center}.ic svg{width:${x(62)};height:${x(62)}}
    h1{margin-top:${x(tall && h / w < 2 ? 22 : 36)};font-weight:900;font-size:${x(fs1)};line-height:1.14;letter-spacing:.02em;color:#1f4fd8;height:${x(144 * 2.3)};display:flex;flex-direction:column;justify-content:center;white-space:nowrap}
    .pw{position:absolute;left:0;right:0;top:${x(top)};display:flex;justify-content:center}
    .c{position:absolute;left:${x(125)};right:${x(125)};bottom:${x(tall ? 80 : 60)};background:#fff;border-radius:${x(60)};box-shadow:0 ${x(20)} ${x(60)} rgba(24,36,92,.16);padding:${x(18)} ${x(56)};text-align:left}
    .r{display:flex;align-items:center;gap:${x(36)};padding:${x(26)} 0}.r+.r{border-top:${x(2)} solid #ececf1}
    .r>i{flex:none;width:${x(100)};height:${x(100)};border-radius:50%;background:#e0e9ff;color:#1f4fd8;display:flex;align-items:center;justify-content:center}.r>i svg{width:${x(48)};height:${x(48)}}
    b{display:block;font-weight:700;font-size:${x(46)};line-height:1.3;color:#1c1c1e;white-space:nowrap}span.s{display:block;margin-top:${x(4)};font-weight:500;font-size:${x(34)};line-height:1.4;color:#5f5f68;white-space:nowrap}
  </style><div class="ic">${ic(pg.icon)}</div><h1>${pg.t.map((t) => `<div>${t}</div>`).join("")}</h1>
  <div class="pw">${phone(sys, pw * k, shot, false)}</div>
  <div class="c">${feats.map(([i, t, s]) => `<div class="r"><i>${ic(i)}</i><div><b>${t}</b><span class="s">${s}</span></div></div>`).join("")}</div>`;
}
const ogBase = () => `<style>${FONT}${BASE}body{width:1200px;height:630px}
  .l{position:absolute;left:72px;top:65px;color:#1f4fd8}.n{display:flex;align-items:center;gap:34px;font:900 88px/1 'Noto Sans TC'}.n img{width:104px;height:104px;border-radius:24px;box-shadow:0 8px 24px rgba(31,79,216,.14)}
  h1{margin-top:32px;font:900 78px/90px 'Noto Sans TC';letter-spacing:2px}p{margin-top:20px;font:500 29px/44px 'Noto Sans TC';color:#3a3a42;letter-spacing:2px}.k{display:flex;gap:12px;margin-top:22px}.k b{height:50px;padding:0 22px;border-radius:25px;background:#1f4fd8;color:#fff;font:700 24px/1 'Noto Sans TC';display:flex;align-items:center}
</style><div class="l"><div class="n"><img src="${APPICON}" alt="">片刻</div><h1>影迷的<br>每一個片刻</h1><p>${SLOGAN}</p><div class="k"><b>全台 100 多間影城</b><b>各大評分</b><b>每週票房</b></div></div>
<div style="position:absolute;left:${717 - 15.5 * 396 / W}px;top:${102 - (BAR.ios + 15.5) * 396 / W}px">${phone("ios", 396, "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==", false)}</div>`;
const feature = (shot) => `<style>${FONT}${BASE}body{width:1024px;height:500px;background:linear-gradient(120deg,#f5f7ff,#e6ecff)}
  .l{position:absolute;left:72px;top:112px}.n{display:flex;align-items:center;gap:28px;font:900 104px/1.1 'Noto Sans TC';color:#1f4fd8;letter-spacing:6px}.n img{width:104px;height:104px;border-radius:24px;box-shadow:0 8px 24px rgba(31,79,216,.18)}
  h2{margin-top:30px;font:700 40px/1.3 'Noto Sans TC';color:#1c1c1e}p{margin-top:12px;font:500 25px/1.4 'Noto Sans TC';color:#3a3a3c}
</style><div class="l"><div class="n"><img src="${APPICON}" alt="">片刻</div><h2>全台影城場次一次查</h2><p>看影展・寫影評・記錄特典</p></div><div style="position:absolute;left:606px;top:44px">${phone("android", 330, shot, false)}</div>`;

/** 限時動態：上面大標、兩支手機並排（電影頁、場次），下半截埋進沙丘，下面留給連結貼紙。上下避開 IG 介面會蓋住的地方 */
const STORY_TONES = {
  sand: { bg: "radial-gradient(90% 42% at 50% 24%,#f8d593 0,#dd9a4c 45%,transparent 100%),linear-gradient(180deg,#b86f31,#8a4a20 50%,#2c150b)", hill: ["#9a5526", "#6d3717", "#3a1c0d"], ink: "#3a1c0d", foot: "#fbe3bd" },
  blue: { bg: "linear-gradient(180deg,#f6f7fb,#dfe7fb)", hill: ["#cbd8fa", "#6f93ec", "#1f4fd8"], ink: "#1f4fd8", foot: "#fff" },
};
function story({ name, os, film, times, tone }) {
  const c = STORY_TONES[tone], at = (x, shot) => `<div style="position:absolute;left:${x}px;top:650px">${phone("ios", 472, shot, false)}</div>`;
  const hill = (top, h, paths) => `<svg viewBox="0 0 1080 ${h}" preserveAspectRatio="none" style="position:absolute;left:0;top:${top}px;height:${h}px">${paths.map(([p, f]) => `<path d="${p}V${h}H0Z" fill="${f}"/>`).join("")}</svg>`;
  return `<style>${FONT}${BASE}body{width:1080px;height:1920px;text-align:center;color:${c.ink};background:${c.bg}}
    h1{position:absolute;left:0;right:0;top:215px;font-weight:900;font-size:138px;line-height:1.16;letter-spacing:.02em;white-space:nowrap}h1 div{display:flex;align-items:center;justify-content:center;gap:28px}
    h1 img{width:122px;height:122px;border-radius:28px;box-shadow:0 8px 26px rgba(0,0,0,.2)}p{position:absolute;left:0;right:0;font-weight:700;line-height:1.3;white-space:nowrap}
  </style>${hill(0, 1920, [["M0 900C260 760 420 800 640 900S960 960 1080 860", c.hill[0]], ["M0 1240C300 1060 560 1220 760 1240S1000 1160 1080 1120", c.hill[1]]])}
  <h1><div><img src="${APPICON}" alt="">片刻 App</div><div>開放測試中</div></h1><p style="top:556px;font-size:${Math.min(46, Math.floor(980 / ([...name].length + 10)))}px">${name}去哪看？打開就知道</p>
  ${at(28, film)}${at(542, times)}${hill(1360, 560, [["M0 70C220 0 430 20 640 70S940 110 1080 40", c.hill[1]], ["M0 150C260 60 520 90 720 130S980 150 1080 100", c.hill[2]]])}
  <p style="top:1526px;font-size:44px;color:${c.foot}">${os.join("、")}${os.length > 1 ? " 都能" : " 可以"}加入測試</p>`;
}

const wantStory = only.includes("story"), storyOs = [];
if (wantStory) { // 測試結束的系統不能再寫「開放測試中」
  const src = fs.readFileSync(ROOT + "src/stores.ts", "utf8");
  if (/TESTING = \{[^}]*ios: true/.test(src) && /STORES = \{ ios: ""/.test(src)) storyOs.push("iPhone");
  if (/TESTING = \{[^}]*android: true/.test(src) && /STORES = \{[^}]*play: false/.test(src)) storyOs.push("Android");
  if (!storyOs.length) throw new Error("App 已經沒有在開放測試（src/stores.ts），這張圖不能用");
  if (opt.day && !/^\d{4}-\d\d-\d\d$/.test(opt.day)) throw new Error("--day 要寫成 2026-12-26");
  if (opt.slug && !/^[a-z0-9-]+$/.test(opt.slug)) throw new Error("--slug 只能用小寫英數字和 -");
  if (opt.tone && !STORY_TONES[opt.tone]) throw new Error("--tone 只有 " + Object.keys(STORY_TONES).join("、"));
}
const tpeDay = (n) => new Date(Date.now() + 8 * 36e5 + n * 864e5).toISOString().slice(0, 10);
const browser = await launch(), d = await demo(opt.film);
d.day = opt.day || [1, 2, 3, 4, 5, 6, 7].map(tpeDay).find((x) => new Date(x).getUTCDay() === 6);
const list = PAGES.filter((p) => !only.length || only.includes(p.id)), shots = {};
// 拍畫面：一次開 4 頁，沒拍到的再試一次
const q = [...new Set([...list.map((p) => p.id), ...(wantStory ? ["film", "storyTimes"] : [])])]; let count = "", failed = [];
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let id; (id = q.shift());) for (let i = 0; i < 2; i++) {
    try { const r = await shoot(browser, d, site, id); shots[id] = b64(r.png); count = r.n || count; break; } catch (e) { if (i) failed.push(`${id}：${String(e.message).split("\n")[0]}`); }
  }
}));
if (failed.length) { await browser.close(); throw new Error("這幾張沒拍到，什麼都沒寫：\n" + failed.join("\n")); }
if (list.some((p) => p.id === "home") && !count) throw new Error("首頁上找不到影城間數");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "promo-"));
let seq = 0;
async function draw(html, w, h, out) {
  const f = path.join(tmp, ++seq + ".html"); // 存成檔案用 file:// 開才讀得到字型
  fs.writeFileSync(f, `<!doctype html><meta charset="utf-8">${html}`);
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto("file://" + f);
  const bad = await page.evaluate(async () => {
    await Promise.all([...document.images].map((i) => i.decode())); await document.fonts.ready;
    const out = [];
    for (const c of new Set(document.body.innerText.replace(/\s/g, ""))) if (/\p{Script=Han}/u.test(c)) for (const wt of [500, 700, 900]) if (!(await document.fonts.load(`${wt} 20px "Noto Sans TC"`, c).catch(() => [])).length) out.push(c);
    for (const e of document.querySelectorAll("h1 div,b,span.s,p,h2")) { const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(), lim = e.closest(".c") ? e.closest(".c").getBoundingClientRect().right - 20 : innerWidth - 20; if (q.right > lim || q.left < 20) out.push("字超出去：" + e.textContent); }
    return out;
  });
  if (bad.length) throw new Error(out + " " + bad.join("、"));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot(out.endsWith(".png") ? { path: out } : { path: out, type: "jpeg", quality: 88 });
  await page.close();
}
const jobs = [];
const fill = (fe) => fe.map((r) => r.map((s) => s.replace(N, count)));
const no = (i) => String(i + 1).padStart(2, "0");
for (const pg of list) {
  const shot = shots[pg.id], i = PAGES.indexOf(pg), promo = fill(pg.promo || pg.f), store = fill(pg.store || pg.f), a = APP_STORE.indexOf(pg.id), g = PLAY.indexOf(pg.id);
  for (const sys of ["ios", "android"]) jobs.push(() => draw(sheet({ sys, w: 1500, h: 2000, pg, feats: promo, shot }), 1500, 2000, `${ROOT}docs/promo/blue/${sys}/${no(i)}-${pg.id}.jpg`));
  if (a >= 0) jobs.push(() => draw(sheet({ sys: "ios", w: 1320, h: 2868, pg, feats: store, shot }), 1320, 2868, `${ROOT}docs/app-store/screens/${no(a)}-${pg.id}.jpg`));
  if (g >= 0) jobs.push(() => draw(sheet({ sys: "android", w: 1080, h: 1920, pg, feats: store, shot }), 1080, 1920, `${ROOT}docs/play-store/screens/${no(g)}-${pg.id}.jpg`));
}
if (wantStory) jobs.push(() => draw(story({ name: opt.name || d.films[0], os: storyOs, film: shots.film, times: shots.storyTimes, tone: opt.tone || "sand" }), 1080, 1920, `${ROOT}docs/promo/story/${tpeDay(0)}-${opt.slug || d.id(d.films[0])}-apptest.jpg`));
if (shots.movies) jobs.push(() => draw(feature(shots.movies), 1024, 500, ROOT + "docs/play-store/feature-1024x500.png"));
if (!only.length || only.includes("og")) jobs.push(() => draw(ogBase(), 1200, 630, ROOT + "docs/promo/blue/og.png"));
const total = jobs.length;
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) await j(); }));
await browser.close(); fs.rmSync(tmp, { recursive: true, force: true });
console.log(`畫好 ${total} 張；全台 ${count || "?"} 間影城；主角《${d.films[0]}》`);
