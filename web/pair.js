// 用手機登入電腦（QR Code）：電腦拿一組代碼，已經登入的手機同意後，伺服器另外發一張登入憑證給電腦。
// 等待中的代碼只放在記憶體，2 分鐘就失效，不寫進資料庫；伺服器剛好重開的話電腦會顯示過期，重新產生就好。
// QR Code 裡只有代碼；secret 只有電腦知道，沒有它拿不到憑證。怎麼跟帳號接起來見 web/push.js 的 sync（qr-…）；測試 test/qr-login.mjs。
export const PAIR_KEEP = 120e3;
const PAIR_MAX = 1000, PAIR_IP = 8, MISS_MAX = 10, MISS_WINDOW = 600e3;
const rand = (n) => { const lim = Math.floor(4294967296 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
export const hex32 = () => Array.from(crypto.getRandomValues(new Uint8Array(32))).map((x) => x.toString(16).padStart(2, "0")).join("");

/** 電腦是哪一種（給手機的確認頁看）：只從瀏覽器自己報的名稱認出系統和瀏覽器，不留原文 */
export function pairDev(ua) {
  const s = String(ua || "");
  const os = /Windows/.test(s) ? "Windows" : /CrOS/.test(s) ? "ChromeOS" : /Macintosh|Mac OS X/.test(s) ? "Mac" : /Linux/.test(s) ? "Linux" : "";
  const br = /Edg\//.test(s) ? "Edge" : /OPR\//.test(s) ? "Opera" : /Firefox\//.test(s) ? "Firefox" : /Chrome\//.test(s) ? "Chrome" : /Safari\//.test(s) ? "Safari" : "";
  return [os, br].filter(Boolean).join("・") || "電腦";
}

export class Pairs {
  constructor() { this.map = new Map(); this.miss = new Map(); }
  sweep(now) {
    for (const [c, p] of this.map) if (p.until <= now) this.map.delete(c);
    for (const [u, m] of this.miss) if (now - m.at > MISS_WINDOW) this.miss.delete(u);
  }
  /** 電腦：要一組新的代碼。同一個來源同時最多 8 組 */
  make(ip, ua, now = Date.now()) {
    this.sweep(now);
    if (this.map.size >= PAIR_MAX || (ip && [...this.map.values()].filter((p) => p.ip === ip).length >= PAIR_IP)) return null;
    let code; do code = String(rand(1e8)).padStart(8, "0"); while (this.map.has(code));
    const nums = new Set(); while (nums.size < 3) nums.add(10 + rand(90));
    const opts = [...nums], p = { code, secret: hex32(), num: opts[rand(3)], opts, dev: pairDev(ua), ip, until: now + PAIR_KEEP, st: "wait", uid: "", token: "" };
    this.map.set(code, p);
    return { code, secret: p.secret, keep: PAIR_KEEP };
  }
  /** 電腦：手機掃了沒、同意了沒。要選的數字等手機掃了才給 */
  poll(code, secret, now = Date.now()) {
    const p = this.map.get(String(code));
    if (!p || p.until <= now || p.secret !== String(secret)) return { st: "gone" };
    return p.st === "seen" ? { st: "seen", num: p.num } : p.st === "ok" ? { st: "ok", token: p.token } : { st: p.st };
  }
  /** 手機：掃到（或輸入）的代碼是哪一台電腦。第一個打開的帳號才能同意；一直猜代碼的先擋 */
  peek(code, uid, now = Date.now()) {
    this.sweep(now);
    const m = this.miss.get(uid);
    if (m && m.n >= MISS_MAX) return { error: "試太多次了，請過 10 分鐘再試", status: 429 };
    const p = this.map.get(String(code));
    if (!p || !(p.st === "wait" || (p.st === "seen" && p.uid === uid))) {
      if (!p) this.miss.set(uid, { n: (m ? m.n : 0) + 1, at: m ? m.at : now });
      return { error: "這個 QR Code 過期或用過了，請在電腦上重新產生", status: 404 };
    }
    p.st = "seen"; p.uid = uid;
    return { ok: true, dev: p.dev, opts: p.opts };
  }
  /** 手機：同意（pick = 選的數字）。選錯就作廢。回傳要存的憑證，由呼叫的人寫進資料庫後再叫 done */
  approve(code, uid, pick, now = Date.now()) {
    const p = this.map.get(String(code));
    if (!p || p.until <= now || p.st !== "seen" || p.uid !== uid) return { error: "這個 QR Code 過期或用過了，請在電腦上重新產生", status: 404 };
    if (Number(pick) !== p.num) { p.st = "no"; return { error: "數字不對，這次登入已經取消。請在電腦上重新產生 QR Code", status: 409 }; }
    p.st = "busy"; p.token = hex32(); // 先佔住：同時送來兩次也只發一張
    return { ok: true, token: p.token, done: () => { p.st = "ok"; p.until = Math.max(p.until, Date.now() + 30e3); } }; // 剛好壓線也留時間給電腦來拿
  }
  cancel(code, uid) { const p = this.map.get(String(code)); if (p && p.uid === uid && p.st === "seen") p.st = "no"; }
  /** 刪除帳號、登出其他裝置：這個帳號還沒被電腦拿走的也作廢 */
  drop(uid) { for (const [c, p] of this.map) if (p.uid === uid) this.map.delete(c); }
}
