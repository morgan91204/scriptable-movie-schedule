// 快速紀錄（一部一部滑，點看過、收藏、待看、片單）：選哪 20 部、記了什麼、還沒送出的清單。規則在 docs/rules/record.md
// 這裡不碰畫面（畫面在 web/quick.ts、src/main.tsx 的 quickView），test/quick-run.mjs 直接測
export interface QuickFilm { t: string; y: number; i: string; p: string; s?: string /* 系列代號：同一輪不放兩部同系列 */ }
export interface QuickDeck { updated: number; films: QuickFilm[] }
/** 這一輪在這部片上記了什麼。lock = 別的裝置已經有紀錄（日期、地點、貼文…），這裡不改 */
export interface QuickRec { seen: boolean; s: number; lock?: boolean }
/** 還沒送出的一筆。was = 這一頁送過的分數（伺服器上是這幾個才准改）、v = 第幾次改（送的途中又改過就不算送好） */
export interface QuickPend { m: string; title: string; fid: string; seen: boolean; s: number; was: number[]; priv: boolean; v: number }
export interface QuickAns { r: "ok" | "have" | "fail" | "full" | "bad"; seen?: number; s?: number }

export const QUICK_ROUND = 20, QUICK_BATCH = 15;
/** 下一輪放哪幾部：記過的（skip）拿掉；滑過沒記的排最後，先滑過的先出；同一輪避開同系列（不夠才放） */
export function quickNext(films: QuickFilm[], skip: (f: QuickFilm) => boolean, shown: string[], n = QUICK_ROUND): QuickFilm[] {
  const at: Record<string, number> = {};
  shown.forEach((id, i) => { at[id] = i + 1; });
  const pool = films.filter((f) => !skip(f)).map((f, i) => ({ f, i })).sort((a, b) => (at[a.f.i] || 0) - (at[b.f.i] || 0) || a.i - b.i).map((x) => x.f);
  const out: QuickFilm[] = [], rest: QuickFilm[] = [], used: Record<string, 1> = {};
  for (const f of pool) {
    if (out.length >= n) break;
    if (f.s && used[f.s]) { rest.push(f); continue; }
    if (f.s) used[f.s] = 1;
    out.push(f);
  }
  return out.concat(rest.slice(0, n - out.length));
}

/** 還沒送出的紀錄：存在裝置上、綁帳號（who），換帳號不送。一次只送一批，送的途中又改的會再送一次 */
export class QuickQueue {
  items: QuickPend[] = [];
  who = "";
  err: "" | "net" | "busy" = ""; // 上一次為什麼沒送成
  private tried: Record<string, number[]> = {};
  private job: Promise<boolean> | null = null;
  private tick = 0;
  constructor(private o: {
    read: () => string; write: (s: string) => void;
    send: (items: QuickPend[], priv: boolean) => Promise<{ status: number; list?: QuickAns[] }>;
    /** 這一筆有結果了：have／full 要照伺服器的改回畫面 */
    done: (p: QuickPend, a: QuickAns) => void;
  }) {}
  /** 換成這個帳號的那一份；不是同一個人留下的就丟掉 */
  open(who: string): void {
    if (this.who === who) return;
    this.who = who; this.items = []; this.tried = {}; this.err = "";
    try {
      const d = JSON.parse(this.o.read() || "null");
      if (who && d && d.who === who && Array.isArray(d.items)) { this.items = d.items.filter((x: any) => x && x.m && x.title && Array.isArray(x.was)); for (const x of this.items) this.tried[x.fid] = x.was; }
      else if (who && d) this.o.write("");
    } catch (_) {}
  }
  clear(): void { this.items = []; this.tried = {}; this.err = ""; this.o.write(""); }
  private keep(): void { this.o.write(this.items.length ? JSON.stringify({ who: this.who, items: this.items }) : ""); }
  put(f: { m: string; title: string; fid: string }, seen: boolean, s: number, priv: boolean): void {
    const old = this.items.find((x) => x.fid === f.fid), was = this.tried[f.fid];
    if (!seen && !was) this.items = this.items.filter((x) => x !== old); // 還沒送過就取消：不用送
    else if (old) Object.assign(old, { seen, s, v: ++this.tick });
    else this.items.push({ ...f, seen, s, was: was || [], priv, v: ++this.tick });
    this.keep();
  }
  flush(): Promise<boolean> {
    if (!this.job) this.job = this.run().catch(() => false).then((r) => { this.job = null; return r; });
    return this.job;
  }
  private async run(): Promise<boolean> {
    const who = this.who;
    if (!who) return false;
    for (let round = 0; this.items.length && round < 60; round++) {
      const priv = this.items[0].priv, batch = this.items.filter((x) => x.priv === priv).slice(0, QUICK_BATCH);
      for (const x of batch) { if (x.was.indexOf(x.s) < 0) x.was = [...x.was, x.s]; this.tried[x.fid] = x.was; }
      this.keep(); // 先記下「送過這個分數」：送到一半關掉，下次才改得動
      const sent = batch.map((x) => ({ ...x }));
      const r = await this.o.send(sent, priv).catch(() => null);
      if (this.who !== who) return false; // 送的途中登出、換帳號
      if (!r || r.status !== 200 || !r.list) { this.err = r && r.status ? "busy" : "net"; return false; }
      let stuck = false;
      sent.forEach((p, n) => {
        const a: QuickAns = r.list![n] || { r: "fail" }, x = this.items.find((y) => y.fid === p.fid);
        if (a.r === "fail") { stuck = true; return; }
        if (x && (x.v === p.v || a.r !== "ok")) this.items = this.items.filter((y) => y !== x);
        this.o.done(p, a);
      });
      this.keep();
      if (stuck) { this.err = "busy"; return false; }
    }
    this.err = "";
    return !this.items.length;
  }
}

/** 打開一次快速紀錄的狀態（離開就丟掉；記了什麼另外存） */
export interface QuickState {
  from: "me" | "pick"; phase: "start" | "deck"; priv: boolean; first: boolean /* 第一次：開始頁的圖示輪流亮、第一張輕輕晃 */;
  deck: QuickFilm[]; had: Record<string, 1> /* 打開時就記過、收藏、待看的編號 */; films: QuickFilm[]; round: number; more: boolean; i: number;
  rating: boolean; full: "" | "fav" | "watch" | "day"; ask: "" | "watch" | "rate"; out: boolean /* 正在離開 */;
  rec: Record<string, QuickRec>; lists: Record<string, number> /* 這部片放進幾份片單 */; all: Record<string, QuickFilm> /* 這次滑過的 */;
}
/** 畫面那邊（web/quick.ts）看得到的東西。op 有值＝要請 App 開面板、確認框或換頁 */
export interface QuickApi {
  st: () => QuickState | null;
  of: (f: QuickFilm) => { seen: boolean; s: number; lock: boolean; fav: boolean; watch: boolean; lists: number };
  tap: (k: "seen" | "fav" | "watch" | "list") => string;
  score: (n: number) => void; unseen: () => void; go: (i: number) => void; retry: () => void; next: () => void;
  msg: () => { text: string; bad?: boolean; act?: "retry" | "mine"; label?: string } | null;
}

/** 滑片時標題列寫什麼：[片名, 年份]。App 和 web/quick.ts 同一份 */
export const quickHead = (s: QuickState): [string, string] => { const f = s.films[s.i]; return f ? [f.t, `${f.y}${s.priv ? "・只有自己看得到" : ""}`] : ["快速紀錄", ""]; };
