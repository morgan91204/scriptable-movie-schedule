// Android App 的模擬器測試（.github/workflows/android.yml 的 test）：裝起來、真的操作一次。
// 不碰正式伺服器：模擬器先擋掉網站的位址，免得測試的用量、登入寫進去；場次資料從公開的 data 分支讀，照常拿得到。
import { execFileSync } from "node:child_process";
import dns from "node:dns/promises";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
const APK = process.argv[2], PKG = "com.movietimetw.app", OUT = path.join(import.meta.dirname, "out");
fs.mkdirSync(OUT, { recursive: true });
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 64e6, timeout: 120e3 });
const sh = (c) => adb("shell", c).trim();
const trySh = (c) => { try { return sh(c); } catch (e) { return String(e.stdout || "") + String(e.stderr || ""); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n) => fs.writeFileSync(path.join(OUT, n + ".png"), execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 64e6 }));
let bad = 0;
// 中途斷線：把系統紀錄裡跟 App、記憶體、畫面程序有關的印出來
process.on("uncaughtException", (e) => {
  console.log("✗ 停在上面那一項之後：" + String(e).slice(0, 300));
  try { shot("99-stopped"); } catch (_) {}
  const l = trySh("logcat -d -b main,system,crash,events -t 6000");
  fs.writeFileSync(path.join(OUT, "logcat.txt"), l);
  console.log(l.split("\n").filter((x) => /movietimetw|lowmemorykiller|am_kill|am_proc_died|webview.*(sandbox|died|gone)|RenderProcess|AndroidRuntime|FATAL/i.test(x)).slice(-60).map((x) => "  │ " + x.slice(0, 260)).join("\n"));
  process.exit(1);
});
setTimeout(() => { console.log("✗ 超過 10 分鐘還沒跑完，停在上面那一項之後"); try { shot("99-stuck"); fs.writeFileSync(path.join(OUT, "logcat.txt"), trySh("logcat -d -t 3000")); } catch (_) {} process.exit(1); }, 10 * 60e3);
const ok = (name, v, more = "") => { if (!v) bad++; console.log((v ? "✓ " : "✗ ") + name + (v || more === "" ? "" : "\n    " + (typeof more === "string" ? more : JSON.stringify(more)))); };
const until = async (f, ms = 20000) => { const t = Date.now(); let v; do { v = await Promise.resolve().then(f).catch(() => null); if (v) return v; await sleep(400); } while (Date.now() - t < ms); return v; };
const top = () => trySh("dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' | head -1");

// 模擬器剛開機時連線可能還沒好（device offline）：多試幾次
for (let i = 0; ; i++) { try { adb("wait-for-device"); adb("root"); await sleep(3000); adb("wait-for-device"); sh("id -u"); break; } catch (e) { if (i >= 5) throw e; await sleep(5000); } }
for (const h of ["movietimetw.com", "www.movietimetw.com", "app.twmovietime.workers.dev"]) {
  for (const ip of await dns.resolve4(h).catch(() => [])) sh(`iptables -I OUTPUT -d ${ip} -j REJECT`);
  for (const ip of await dns.resolve6(h).catch(() => [])) sh(`ip6tables -I OUTPUT -d ${ip} -j REJECT`);
}
const blocked = trySh("echo | nc -w 4 movietimetw.com 443; echo rc=$?");
if (!/rc=1/.test(blocked)) { console.log("擋不掉正式網站，不測了：" + blocked); process.exit(1); }
const sdk = Number(sh("getprop ro.build.version.sdk"));

// 裝兩次＝從舊版更新上來
adb("install", APK); adb("install", "-r", APK);
adb("logcat", "-c");
const launch = () => sh(`am start -W -n ${PKG}/com.google.androidbrowserhelper.trusted.LauncherActivity`);
ok("以前放在桌面的圖示打得開", /Status: ok/.test(launch()));
// 問 App 裡的網頁：每次都從除錯連線（CDP）找現在的畫面，畫面重建、App 重開過也問得到（不用 playwright：它會一直抓著舊畫面）
let last = "";
const cdp = async (js) => {
  const pid = trySh(`pidof ${PKG}`); if (!pid) throw new Error("App 沒開著");
  if (pid !== last) { if (last) console.log(`  App 換了一個程序 ${last} → ${pid}`); last = pid; }
  adb("forward", "tcp:9555", `localabstract:webview_devtools_remote_${pid}`);
  const list = await (await fetch("http://127.0.0.1:9555/json", { signal: AbortSignal.timeout(5000) })).json();
  const at = list.find((x) => x.type === "page" && /^https:\/\/localhost/.test(x.url)); if (!at) throw new Error("畫面還沒好");
  const ws = new WebSocket(at.webSocketDebuggerUrl);
  try {
    return await new Promise((yes, no) => {
      const t = setTimeout(() => no(new Error("畫面沒有回答")), 60e3), end = (f) => (v) => { clearTimeout(t); f(v); };
      ws.onerror = ws.onclose = end(() => no(new Error("畫面斷線")));
      ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: js, returnByValue: true, awaitPromise: true, userGesture: true } }));
      ws.onmessage = end((e) => { const m = JSON.parse(e.data); if (m.id !== 1) return; const x = m.error || m.result.exceptionDetails; if (x) no(new Error("網頁裡出錯：" + JSON.stringify(x).slice(0, 400))); else yes(m.result.result.value); });
    });
  } finally { ws.onclose = null; ws.close(); }
};
const page = { evaluate: async (f) => {
  for (let i = 0; ; i++) {
    try { return await cdp(`(${f})()`); } catch (e) { if (i >= 8 || /網頁裡出錯|沒有回答|畫面斷線/.test(String(e))) throw e;
      await sleep(1500); // 還沒開好：等一下再問
      if (trySh(`pidof ${PKG}`)) continue;
      const why = trySh("logcat -d -b events | grep am_kill | grep movietimetw | tail -1");
      if (sdk >= 36) ok("App 沒有中途被關掉", false, why); else console.log("  App 中途被系統關掉，重新打開：" + why.slice(0, 260)); // Android 13 的舊 WebView 會被 Google Play 服務牽連，見最後面
      launch();
    }
  }
} };

// ── 開啟、搬資料 ──
ok("從舊版更新上來：先問要不要搬", await until(() => page.evaluate(() => !!document.querySelector(".mv .mv-go"))));
await sleep(1500); shot("01-move");
const base = await page.evaluate(() => ({ shell: window.__shell, droid: window.__droid, ver: window.__twaVer, boxed: document.documentElement.classList.contains("boxed"), plugins: Object.keys(window.Capacitor.Plugins), top: getComputedStyle(document.documentElement).getPropertyValue("--safe-area-inset-top"), env: (() => { const d = document.createElement("div"); d.style.cssText = "position:fixed;top:0;height:env(safe-area-inset-top)"; document.body.appendChild(d); const h = d.offsetHeight; d.remove(); return h; })(), w: innerWidth, h: innerHeight, sh: screen.height }));
console.log("  " + JSON.stringify(base));
ok("認得是 Android App、版本讀得到", base.shell && base.droid && /^1\.1\.\d+$/.test(base.ver) && !base.boxed, base);
ok("外掛都在", ["App", "Geolocation", "SignIn", "PushNotifications", "ShareOut", "CalendarLink", "Haptic", "Move", "Translate", "Live"].every((n) => base.plugins.includes(n)), base.plugins);
// 按「帶過來」：開瀏覽器分頁、記下一次性的代號
await page.evaluate(() => document.querySelector(".mv .mv-go").click());
await sleep(4000);
console.log("  瀏覽器分頁：" + top());
const nonce = (/name="nonce">([0-9a-f]{32})</.exec(trySh(`cat /data/data/${PKG}/shared_prefs/move.xml`)) || [])[1] || "";
const browser = trySh("cmd package query-services --brief -a android.support.customtabs.action.CustomTabsService");
if (nonce) {
  const pack = (o) => zlib.gzipSync(JSON.stringify(o)).toString("base64url");
  const give = (n, d) => sh(`am start -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d '${PKG}:/move?n=${n}&d=${d}' -p ${PKG}`);
  give("0".repeat(32), pack({ "ms:theme": "red" })); await sleep(2500);
  ok("代號不對的不收", await page.evaluate(() => localStorage.getItem("ms:theme") === null && !!document.querySelector(".mv")));
  give(nonce, pack({ "movie-schedule:settings": JSON.stringify({ favorites: [], favMovies: [{ key: "測試片", title: "測試片" }], theme: "red", firstRunAsked: true, notifyAsked: Date.now() }), "ms:theme": "red", "evil": "x" }));
  const got = await until(async () => { return page.evaluate(() => localStorage.getItem("ms:theme") === "red" && !document.querySelector(".mv") && { fav: /測試片/.test(localStorage.getItem("movie-schedule:settings") || ""), evil: localStorage.getItem("evil") }); });
  ok("舊版的收藏、設定搬過來了；清單以外的不收", got && got.fav && got.evil === null, got);
} else ok("模擬器沒有瀏覽器時，說明打不開（有的話要記下代號）", !/\//.test(browser), browser);
await page.evaluate(() => { document.querySelector(".mv .mv-no")?.click(); });
await sleep(6000); shot("02-home");
for (let i = 0; i < 3; i++) await page.evaluate(() => { const b = [...document.querySelectorAll(".tour .tour-skip,.sh .sh-grab")].pop(); if (b) b.click(); }).catch(() => null);
ok("首頁的底部頁籤浮在畫面最下面", await until(() => page.evaluate(() => { const t = document.querySelector(".tabs,.tabbar,nav"); return t && Math.abs(t.getBoundingClientRect().bottom - innerHeight) <= 24; }), 8000), await page.evaluate(() => [...document.querySelectorAll("nav,[class*=tab]")].slice(0, 6).map((e) => e.className + " " + JSON.stringify(e.getBoundingClientRect()))));

// ── 連結、返回鍵 ──
const link = (u) => sh(`am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d '${u}' -p ${PKG}`);
ok("片刻的電影連結開在 App 裡", /Status: ok/.test(link("https://movietimetw.com/movie/tt0111161")));
ok("開的是那一頁（有返回）", await until(() => page.evaluate(() => !!document.querySelector(".back")), 30000));
await sleep(2500); shot("03-film");
sh("input keyevent 4");
ok("返回鍵：回上一頁", await until(() => page.evaluate(() => !document.querySelector(".back"))));
ok("說明頁的連結不開在 App", !/Status: ok/.test(trySh(`am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'https://movietimetw.com/privacy/' -p ${PKG}`)));
sh("input keyevent 4"); // 模擬器忙的時候不只 2 秒才退出去：最多等 8 秒，一樣要真的離開 App
ok("第一頁再按返回：回到手機桌面", await until(async () => !top().includes(PKG), 8000), top());
launch(); await sleep(1500);
ok("再打開還在原來那裡", await until(() => page.evaluate(() => !document.querySelector(".back"))), await page.evaluate(() => document.querySelector(".bar")?.textContent || document.body.innerText.slice(0, 80)));
// 換字體粗細會讓系統重建畫面：先用連結開一頁、返回，重建後不可以又跳回那一頁
trySh(`am force-stop ${PKG}`); await sleep(1500);
link("https://movietimetw.com/movie/tt0111161"); await sleep(4000);
await until(() => page.evaluate(() => !!document.querySelector(".back")), 30000);
sh("input keyevent 4"); await until(() => page.evaluate(() => !document.querySelector(".back")));
await page.evaluate(() => { window.__old = 1; });
trySh("settings put secure font_weight_adjustment 300"); await sleep(7000);
const fresh = await until(() => page.evaluate(() => !window.__old && !!document.querySelector(".tabbar")), 20000);
await sleep(4000);
ok("畫面重建後不會又開一次當初點的連結", await page.evaluate(() => !document.querySelector(".back")), await page.evaluate(() => document.body.innerText.slice(0, 80)));
if (!fresh) console.log("  （這台換字體粗細沒有重建畫面，上面這項等於沒測到）");
trySh("settings put secure font_weight_adjustment 0"); await sleep(6000);

// ── 通知 ──
if (sdk >= 33) {
  await page.evaluate(() => { window.__p = window.Capacitor.Plugins.PushNotifications.requestPermissions(); });
  const asked = await until(() => /permissioncontroller/i.test(top()), 20000); // 模擬器慢的時候要等好幾秒
  await sleep(800); shot("04-ask");
  ok("系統的通知詢問跳出來了", asked, top());
  sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`); sh("input keyevent 4"); await sleep(1000);
  launch(); await sleep(1000);
}
ok("通知權限讀得到", (await page.evaluate(() => window.Capacitor.Plugins.PushNotifications.checkPermissions())).receive === "granted");
const note = (o) => trySh(`am broadcast -a com.google.android.c2dm.intent.RECEIVE -n ${PKG}/com.google.firebase.iid.FirebaseInstanceIdReceiver ${Object.entries({ "google.message_id": "t" + Date.now() + Math.random(), from: "1", ...o }).map(([k, v]) => `--es '${k}' '${v}'`).join(" ")}`);
note({ title: "《測試片》開放場次了", body: "12/31 起台北信義威秀影城等 5 間影城有場次，點開看時刻。", url: "/?i=tt0111161", tag: "open:測試片", ch: "films" });
// 一則一則來：Android 16 會把同一個 App 的兩則收成一疊，收著時點下去只會打開 App，不會指到其中一則（系統的行為）
const dump = () => trySh("dumpsys notification --noredact");
const seen = await until(() => { const d = dump(); return d.includes("《測試片》開放場次了") && d; }, 15000);
ok("App 自己顯示通知", !!seen);
if (seen) ok("分成電影、社群、公告三類", ["電影通知", "社群通知", "片刻公告"].every((x) => seen.includes(x)));
sh("cmd statusbar expand-notifications"); await sleep(2500); shot("05-notes");
const ui = async () => { trySh("uiautomator dump /sdcard/u.xml"); return trySh("cat /sdcard/u.xml"); };
const tap = async (text) => { const m = new RegExp(`text="${text}"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`).exec(await ui()); if (!m) return false; sh(`input tap ${(+m[1] + +m[3]) >> 1} ${(+m[2] + +m[4]) >> 1}`); return true; };
const x = await ui();
ok("通知上沒有網址", !/movietimetw\.com/.test(x));
ok("點得到通知", await tap("《測試片》開放場次了"));
ok("點了開 App 裡的那一頁", await until(() => page.evaluate(() => !!document.querySelector(".back")), 30000), top());
await sleep(1500); shot("06-open");
// App 開著的時候收到的也要留在紀錄裡
note({ title: "小美回覆了你", body: "我也很喜歡這一段", url: "/?tab=activity", tag: "reply:測試片", ch: "social" });
ok("App 開著時也顯示通知", await until(() => dump().includes("小美回覆了你"), 15000));
const log = await page.evaluate(() => window.__push.log());
ok("通知紀錄兩則都有", log.length === 2 && log.some((n) => n.tag === "reply:測試片"), log);
await page.evaluate(() => document.querySelector(".back")?.click());

// ── 分享、存圖、行事曆 ──
await page.evaluate(() => { navigator.share({ text: "測試分享" }); });
await sleep(3000); shot("07-share");
ok("文字開得出分享選單", /ChooserActivity|ResolverActivity|intentresolver/i.test(top()), top());
sh("input keyevent 4"); await sleep(1500);
await page.evaluate(async () => { const c = document.createElement("canvas"); c.width = c.height = 200; c.getContext("2d").fillRect(0, 0, 200, 200); const b = await new Promise((r) => c.toBlob(r)); await navigator.share({ files: [new File([b], "movietimetw-測試.png", { type: "image/png" })] }); });
await sleep(3000); shot("08-share-img");
const saveSeen = /儲存到手機/.test(await ui());
ok("分享圖片：選單有「儲存到手機」", saveSeen);
if (saveSeen) {
  await tap("儲存到手機"); await sleep(2500);
  ok("按了存進相簿的「片刻」", /movietimetw/.test(trySh("ls /sdcard/Pictures/片刻")), trySh("ls -R /sdcard/Pictures"));
}
launch(); await sleep(1000);
const save = await page.evaluate(() => window.Capacitor.Plugins.ShareOut.save({ files: [{ name: "a.png", type: "image/png", data: btoa("x") }] }).then(() => "ok", (e) => String(e.code || e)));
ok("直接存圖", save === "ok", save);
await page.evaluate(() => { const a = document.createElement("a"); a.href = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("《測試片》") + "&dates=20270101T100000Z/20270101T120000Z&location=" + encodeURIComponent("台北信義威秀影城") + "&details=x"; a.target = "_blank"; document.body.appendChild(a); a.click(); });
await sleep(4000); shot("09-calendar");
ok("加入行事曆：開手機的行事曆（沒有行事曆就開瀏覽器）", !top().includes(PKG), top()); console.log("  " + top());
launch(); await sleep(1500);
// 翻譯簡介：有裝 Google 翻譯開它的小視窗，沒裝要回 none（網頁那端才會改開網頁）
const hasTr = /package:/.test(trySh("pm path com.google.android.apps.translate"));
const tr = await page.evaluate(() => window.Capacitor.Plugins.Translate.open({ text: "Thirteen years ago" }).then(() => "ok", (e) => String(e.code || e)));
await sleep(3000); shot("09b-translate");
ok(`翻譯：${hasTr ? "有" : "沒"}裝 Google 翻譯`, hasTr ? tr === "ok" && top().includes("apps.translate") : tr === "none", tr + " " + top());
launch(); await sleep(1500);
await page.evaluate(() => { window.__translate("Thirteen years ago"); });
await sleep(4000); shot("09c-translate");
ok("翻譯：按下去一定有東西打開（小視窗或網頁）", !top().includes(PKG), top()); console.log("  " + top());
launch(); await sleep(1500);

// ── 深色 ──
trySh("cmd uimode night yes"); await sleep(4000);
ok("手機切深色，App 跟著變", await page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches));
shot("10-dark"); trySh("cmd uimode night no");

// 真的從 Google 送一則（兩個 Firebase 的 secret 都設定了才測）：App 要代號 → 用伺服器正式用的那一段送 → 手機顯示
if (process.env.SA && process.env.J) {
  const token = await page.evaluate(() => new Promise((r) => { const P = window.Capacitor.Plugins.PushNotifications; P.addListener("registration", (t) => r(t.value)); P.addListener("registrationError", () => r("")); P.register(); setTimeout(() => r(""), 40e3); }));
  ok("向 Google 要得到裝置代號，格式伺服器收得下", /^[A-Za-z0-9_:-]{100,400}$/.test(token), "長度 " + token.length);
  if (token) {
    const { fcmSend } = await import("../../web/push.js");
    const t0 = Date.now(); let st = 0;
    for (const wait of [0, 3, 6, 10, 15, 25]) { // 剛要到的代號，Google 可能要過幾秒才認得
      await sleep(wait * 1000);
      st = await fcmSend({ endpoint: "https://fcm.googleapis.com/app/" + token }, { title: "從 Google 送來的", body: "真的走一趟", url: "/", tag: "week:x" }, { FCM_SA: process.env.SA });
      console.log(`  要到代號後 ${Math.round((Date.now() - t0) / 1000)} 秒：Google 回 ${st}`);
      if (st !== 410) break;
    }
    if (st !== 200) console.log(trySh("logcat -d -t 4000").split("\n").filter((x) => /fcm|firebase|gcm|FIS|registration/i.test(x)).slice(-40).map((x) => "  │ " + x.slice(0, 260)).join("\n"));
    ok("Google 收下了", st === 200, "狀態 " + st);
    ok("真的送到手機", await until(() => dump().includes("從 Google 送來的"), 45000));
  }
} else console.log("  還沒設定 Firebase：真的從 Google 送一則這項跳過");

// App 沒開著時點通知（先清掉別的，免得 Android 16 收成一疊）
await page.evaluate(() => window.Capacitor.Plugins.PushNotifications.removeAllDeliveredNotifications());
note({ title: "重開測試", body: "點了要開那一頁", url: "/?i=tt0111161", tag: "rel:重開測試", ch: "films" });
await until(() => dump().includes("重開測試"), 10000);
sh("input keyevent 3"); await sleep(1500);
const pid = trySh(`pidof ${PKG}`); trySh(`am kill ${PKG}`); await sleep(2000);
console.log(`  App 收掉前 ${pid}、後 ${trySh(`pidof ${PKG}`)}`);
sh("cmd statusbar expand-notifications"); await sleep(2500);
ok("App 沒開著：點得到通知", await tap("重開測試"));
await sleep(4000);
ok("App 沒開著：點了開那一頁", await until(() => page.evaluate(() => !!document.querySelector(".back")), 40000));
await sleep(1500); shot("11-cold");

// Google Play 服務自動更新時會整個重啟：正連著它的字型功能的 App 會被系統一起關掉，片刻不可以連著
const gms = trySh("pidof com.google.android.gms.persistent"), mine = trySh(`pidof ${PKG}`);
const tied = trySh("dumpsys activity providers").split(/\n(?=\s*\* ContentProviderRecord)/).filter((x) => /google\.android\.gms/.test(x.split("\n")[0]) && x.includes(PKG));
console.log("  連著 Google Play 服務的：" + (tied.map((x) => x.split("\n").filter((l, i) => !i || l.includes(PKG)).map((l) => l.trim()).join(" ")).join("；") || "沒有"));
console.log("  WebView：" + (/Current WebView package[^\n]*/.exec(trySh("dumpsys webviewupdate")) || [""])[0] + "；Google Play 服務：" + (/versionName=\S+/.exec(trySh("dumpsys package com.google.android.gms")) || [""])[0]);
if (gms) {
  trySh(`kill -9 ${gms}`); await sleep(5000);
  // 舊版的瀏覽器元件（WebView）會自己去借 Google 的字型，App 管不到：Android 13 模擬器內建的就是，只印出來不算沒過
  const alive = !!mine && trySh(`pidof ${PKG}`) === mine;
  if (sdk >= 36 || alive) ok("Google Play 服務重啟：App 還在", alive, `${mine} → ${trySh(`pidof ${PKG}`)}`);
  else console.log("  Google Play 服務重啟：App 跟著關掉了（這台的 WebView 連著它的字型功能）");
  launch(); await sleep(alive ? 2000 : 6000); // 重啟時 Google 自己的視窗可能會蓋上來
}

// 記憶體不夠時系統會收掉負責畫面的程序：App 要自己重開畫面，不可以整個關掉
const before = trySh(`pidof ${PKG}`), draw = trySh(`ps -A -o PID,NAME | grep -E 'webview.*sandboxed|chrome.*sandboxed'`).split("\n").map((x) => x.trim().split(/\s+/)[0]).filter(Boolean);
ok("找得到負責畫面的程序", draw.length > 0);
for (const p of draw) trySh(`kill -9 ${p}`);
await sleep(6000);
ok("畫面程序被收掉：App 還在", !!before && trySh(`pidof ${PKG}`) === before, `${before} → ${trySh(`pidof ${PKG}`)}`);
launch(); await sleep(1500); // Google 自己的「新增帳號」視窗可能蓋在上面：回到片刻再看畫面
ok("畫面自己重開、設定還在", await until(() => page.evaluate(() => !!document.querySelector(".tabbar") && !document.querySelector(".mv") && localStorage.getItem("ms:theme") === "red"), 40000));
shot("12-again");

// App 自己換新版（LivePlugin）：放一份「下載好的新版」進去，下次打開要換上；再放一份壞的，要自己退回來
{
  const www = path.join(import.meta.dirname, "../app/src/main/assets/public"), dir = `/data/data/${PKG}/files/live`, v = JSON.parse(fs.readFileSync(path.join(www, "live.json"), "utf8")).v;
  const state = () => JSON.parse(trySh(`cat ${dir}/state.json`));
  const give = (ver, js, keep = {}) => {
    const name = crypto.createHash("sha256").update(js).digest("hex") + ".js", tmp = path.join(OUT, "live.tmp");
    sh(`am force-stop ${PKG}`); sh(`mkdir -p ${dir}`);
    fs.writeFileSync(tmp, js); adb("push", tmp, `${dir}/${name}`);
    fs.writeFileSync(tmp, JSON.stringify({ base: v, ok: true, at: Date.now(), ...keep, next: { v: ver, files: { "/app.js": name } } })); adb("push", tmp, `${dir}/state.json`); fs.rmSync(tmp);
    sh(`chown -R $(stat -c %u:%g /data/data/${PKG}/files) ${dir}; restorecon -R ${dir}`);
    launch();
  };
  // 從乾淨的狀態開始，並記成「剛剛才檢查過」：前面開過好幾次，站長放出過比較新的版本時，App 會真的從正式網站下載、換上那一版
  const calm = { base: v, ok: true, told: true, tries: 0, at: Date.now(), bad: [], seen: "" };
  { const tmp = path.join(OUT, "live.tmp"); sh(`am force-stop ${PKG}`); sh(`mkdir -p ${dir}`); fs.writeFileSync(tmp, JSON.stringify(calm)); adb("push", tmp, `${dir}/state.json`); fs.rmSync(tmp); sh(`chown -R $(stat -c %u:%g /data/data/${PKG}/files) ${dir}; restorecon -R ${dir}`); launch(); }
  ok("換新版：平常用內建的", await until(() => state().base === v && state().seen === v, 30000), state());
  give("2099.01.01-0000", fs.readFileSync(path.join(www, "app.js"), "utf8").replaceAll(v, "2099.01.01-0000"));
  ok("換新版：下載好的，下次打開換上、回報能用", await until(() => state().seen === "2099.01.01-0000" && state().ok === true, 30000), state());
  ok("換新版：畫面正常", await until(() => page.evaluate(() => !!document.querySelector(".tabbar")))); shot("13-live");
  const said = await page.evaluate(() => window.__liveCheck && window.__liveCheck()); // 正式網站在最前面擋掉了：要照實說沒成功（busy = App 剛好自己在檢查）
  // 測試版（wip/ 分支建的，live.json 有 hold）不問網站：一律回「已經是最新」
  if (JSON.parse(fs.readFileSync(path.join(www, "live.json"), "utf8")).hold) ok("換新版：測試版不問網站，「檢查更新」說已經是最新", said === "latest", said);
  else ok("換新版：連不到網站時，「檢查更新」說沒成功", ["fail", "busy"].includes(said), said);
  const was = state().cur;
  give("2099.01.02-0000", "throw new Error('壞的')", { cur: was });
  ok("換新版：打不開的 20 秒後自己退回上一版", await until(() => { const s = state(); return (s.bad || []).includes("2099.01.02-0000") && s.cur && s.cur.v === was.v && s.ok === true; }, 60000), state());
  ok("換新版：退回後畫面正常", await until(() => page.evaluate(() => !!document.querySelector(".tabbar")), 30000)); shot("14-live-back");
}

const crash = trySh("logcat -d -b crash");
ok("沒有當掉", !crash.includes(PKG), crash.slice(0, 2500));
fs.writeFileSync(path.join(OUT, "logcat.txt"), trySh(`logcat -d -t 3000`));
console.log(bad ? `\n${bad} 項沒過` : "\n全部通過");
process.exit(bad ? 1 : 0);
