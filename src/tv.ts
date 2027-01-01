// 影集：清單、影集頁的資料、評分、收藏和待看。規則在 docs/rules/tv.md；伺服器那一半在 web/tv.js、tools/tv-core.mjs
import { dataJson, dataJsonDrop, FavShow, isTv, Ratings, Settings, SHOWS_MAX, social, StreamAt, STREAM_NAME, todayTPE, TvBrief, tvId, tvKey, tvKnown, tvNeed, tvNote } from "./core";

/** TMDB 的影集類別 → 繁體（跟 tools/tv-core.mjs 的 TV_GENRES 同一份；test/tv-app.mjs 會比對） */
export const TV_GENRES: Record<number, string> = { 18: "劇情", 35: "喜劇", 9648: "懸疑", 80: "犯罪", 10765: "科幻奇幻", 10759: "動作冒險", 10751: "家庭", 10768: "戰爭政治", 37: "西部", 16: "動畫", 99: "紀錄片", 10764: "實境", 10767: "脫口秀" };
export const tvGenres = (g?: number[]): string[] => (g || []).map((x) => TV_GENRES[x]).filter(Boolean);

/** 影集頁籤清單上的一部（tv.json 的 f）：t 片名、d 首播日、c 國家、p 海報、g 類別、w 台灣的平台、o 原文片名 */
export interface TvRow { id: number; t: string; d: string; c?: string; p: string; g: number[]; w?: string; o?: string }
/** tv.json：hot 熱門（照名次）、new 最近首播九組、up 即將播出 [日期, 編號, 第幾季] */
export interface TvList { day: string; hot: number[]; new: [string, number[]][]; up: [string, number, number][]; f: Record<string, Omit<TvRow, "id">> }
const TV_FILE = "tv.json", TV_RATE_FILE = "tv-ratings.json";
const okList = (d: any): boolean => !!d && Array.isArray(d.hot) && Array.isArray(d.new) && Array.isArray(d.up) && !!d.f && typeof d.f === "object";
/** 影集頁籤的清單（資料流程每天做一次）；讀不到回 null，手機上有七天內的就先用 */
export async function loadTvList(): Promise<TvList | null> {
  const d = await dataJson<TvList>(TV_FILE, 6 * 3600e3, okList);
  if (d) for (const id of Object.keys(d.f)) { const x = d.f[id]; tvNote({ id: Number(id), t: x.t, y: Number(String(x.d || "").slice(0, 4)) || 0, c: x.c, p: x.p, a: (x.g || []).includes(16) ? 1 : 0, o: x.o }); }
  return d;
}
export const tvListDrop = (): void => { dataJsonDrop(TV_FILE); dataJsonDrop(TV_RATE_FILE); };
export const tvRow = (d: TvList, id: number): TvRow | null => { const x = d.f[String(id)]; return x ? { id, ...x } : null; };

/** 影集頁的資料（web/tv.js 的 tv-show）：s 各季 [第幾季, 集數, 年, 名字?]、st 2 已完結 1 播出中、x 簡介（xl 不是中文時的語言）、cb 創作者、dr 導演、ca 演員、v／n TMDB 評分和人數、tr 預告、pv 台灣的平台 */
export interface TvShow {
  id: number; t: string; o?: string; e?: string; d?: string; st?: number; g?: number[]; c?: string; s?: [number, number, number, string?][]; x?: string; xl?: string;
  cb?: [number, string][]; dr?: [number, string][]; ca?: [number, string][]; v?: number; n?: number; p?: string; im?: string; tr?: { k: string; t: string; l: string } | null; pv?: [string, string, ...string[]][];
}
const showMem: Record<number, { at: number; job: Promise<TvShow> }> = {};
const SHOW_KEEP = 10 * 60e3;
/** 一部影集的資料（10 分鐘內不重問）；讀不到就丟出錯誤 */
export function tvShow(id: number, fresh = false): Promise<TvShow> {
  const hit = showMem[id];
  if (hit && !fresh && Date.now() - hit.at < SHOW_KEEP) return hit.job;
  const job = social<{ show: TvShow }>("tv-show", { id }).then((r) => {
    if (!r.show || !r.show.t) throw new Error("這部影集的資料讀不到，請稍後再試。");
    const s = r.show;
    tvNote({ id: s.id, t: s.t, y: Number(String(s.d || "").slice(0, 4)) || 0, c: s.c, p: s.p, a: (s.g || []).includes(16) ? 1 : 0, o: s.o });
    return s;
  });
  showMem[id] = { at: Date.now(), job };
  job.catch(() => { if (showMem[id] && showMem[id].job === job) delete showMem[id]; });
  return job;
}
/** 已經讀過的那一份（不等網路） */
const showDone: Record<number, { at: number; s: TvShow }> = {};
export const tvShowNow = (id: number): TvShow | null => (showDone[id] ? showDone[id].s : null);
export const tvShowKeep = (s: TvShow): void => { showDone[s.id] = { at: Date.now(), s }; };
/** 手上那一份過了 10 分鐘：先照它畫，背景重讀（回傳那個工作；還新的回 null）。讀不到就留著原本的，10 分鐘後再試 */
export function tvShowAgain(id: number): Promise<unknown> | null {
  const d = showDone[id];
  if (!d || Date.now() - d.at < SHOW_KEEP) return null;
  d.at = Date.now();
  return tvShow(id, true).then(tvShowKeep).catch(() => undefined);
}
/** 往下拉重新整理：讀過的影集都當作舊的 */
export const tvShowsOld = (): void => { for (const k of Object.keys(showDone)) showDone[Number(k)].at = 0; };

const findMem: Record<string, { at: number; job: Promise<TvBrief[]> }> = {};
/** 搜尋影集（範圍是 TMDB 全部影集；伺服器存 7 天） */
export function tvFind(q: string): Promise<TvBrief[]> {
  const k = q.trim().toLowerCase();
  if (!k) return Promise.resolve([]);
  const hit = findMem[k];
  if (hit && Date.now() - hit.at < 600e3) return hit.job;
  const job = social<{ list: TvBrief[] }>("tv-find", { q: q.trim().slice(0, 60) }).then((r) => { const l = (r.list || []).filter((x) => x && x.id > 0 && x.t); for (const b of l) tvNote(b); return l; });
  findMem[k] = { at: Date.now(), job };
  job.catch(() => { delete findMem[k]; });
  return job;
}
export const tvFound = (q: string): Promise<TvBrief[]> | null => { const h = findMem[q.trim().toLowerCase()]; return h ? h.job : null; };

/** 電影頁的「同名影集」：問伺服器有沒有片名完全相同的影集（伺服器有自己一份額度，用完就回沒有；查過的它會存著）。這次開著的期間同一部片只問一次 */
const twinMem: Record<string, Promise<TvBrief | null> | undefined> = {};
export function tvTwin(title: string): Promise<TvBrief | null> {
  const t = title.trim().slice(0, 60), k = t.toLowerCase();
  if (!t) return Promise.resolve(null);
  const hit = twinMem[k];
  if (hit) return hit;
  const job = social<{ show: TvBrief | null }>("tv-twin", { t }).then((r) => { const v = r.show && r.show.id > 0 && r.show.t ? r.show : null; if (v) tvNote(v); return v; });
  twinMem[k] = job;
  job.catch(() => { delete twinMem[k]; });
  return job;
}
/** tv-ratings.json 的一筆：u 爛番茄的網址代號、t 影評分數、c 新鮮認證、ta 影評平均、tn 幾則影評、p 爆米花、h 認證熱門、pn 幾人評、i IMDb 分數、v IMDb 人數 */
interface TvRate { u?: string; t?: number; c?: number; ta?: number; tn?: number; p?: number; h?: number; pn?: string; i?: number; v?: number }
const loadTvRates = (): Promise<{ r: Record<string, TvRate> } | null> => dataJson<{ r: Record<string, TvRate> }>(TV_RATE_FILE, 3600e3, (d) => !!d && !!d.r && typeof d.r === "object", 30 * 864e5);
/** 影集頁的四格評分：TMDB 用影集頁資料上的，IMDb、爛番茄、爆米花用評分流程查到的（沒有的那一格是「-」） */
export async function tvRatings(s: TvShow): Promise<Ratings> {
  const all = await loadTvRates().catch(() => null), x = (all && all.r[String(s.id)]) || {}, out: Ratings = {};
  if (s.v && s.n) out.tmdb = { score: s.v, votes: s.n, url: `https://www.themoviedb.org/tv/${s.id}?language=zh-TW` };
  if (x.i && s.im) out.imdb = { score: x.i, votes: x.v || 0, url: `https://www.imdb.com/title/${s.im}/` };
  const rt = x.u && /^[\w-]+$/.test(x.u) ? `https://www.rottentomatoes.com/tv/${x.u}` : "";
  if (rt && typeof x.t === "number") out.tomato = { score: x.t, certified: !!x.c, url: rt, avg: x.ta, count: x.tn };
  if (rt && typeof x.p === "number") out.popcorn = { score: x.p, certified: !!x.h, url: rt, count: x.pn ? x.pn.replace(/^</, "不到 ") : undefined };
  return out;
}

/** 平台的名字照片刻的寫法（Disney Plus → Disney+） */
export const streamName = (n: string): string => STREAM_NAME[n] || n;
/** 影集頁的平台清單：Netflix、Prime Video 開搜尋頁（帶得了片名），其他開 TMDB 的播放頁（那裡有各平台那部影集的連結） */
export function tvStreams(s: TvShow): StreamAt[] {
  const q = encodeURIComponent(s.t);
  return (s.pv || []).map(([n, logo, ...how]): StreamAt => {
    const name = streamName(n);
    return { name, logo: logo || "", how, url: name === "Netflix" ? `https://www.netflix.com/search?q=${q}` : name === "Prime Video" ? `https://www.primevideo.com/search?phrase=${q}` : `https://www.themoviedb.org/tv/${s.id}/watch?locale=TW` };
  });
}

// ── 收藏、待看 ──
const rowOf = (b: { id: number; t: string; p?: string; y?: number; a?: number }): FavShow => ({ id: b.id, t: b.t, ...(b.p ? { p: b.p } : {}), ...(b.y ? { y: b.y } : {}), ...(b.a ? { a: 1 } : {}), at: Date.now() });
export const isFavShow = (s: Settings, id: number): boolean => (s.favShows || []).some((x) => x.id === id);
export const isWatchShow = (s: Settings, id: number): boolean => (s.watchShows || []).some((x) => x.id === id);
/** 收藏／取消（直接改 s，呼叫的人負責存檔）；回傳現在是不是收藏中 */
export function toggleFavShow(s: Settings, b: { id: number; t: string; p?: string; y?: number; a?: number }): boolean {
  const l = s.favShows || [];
  if (l.some((x) => x.id === b.id)) { s.favShows = l.filter((x) => x.id !== b.id); return false; }
  s.favShows = [rowOf(b), ...l].slice(0, SHOWS_MAX); return true;
}
export function toggleWatchShow(s: Settings, b: { id: number; t: string; p?: string; y?: number; a?: number }): boolean {
  const l = s.watchShows || [];
  if (l.some((x) => x.id === b.id)) { s.watchShows = l.filter((x) => x.id !== b.id); return false; }
  s.watchShows = [rowOf(b), ...l].slice(0, SHOWS_MAX); return true;
}
/** 收藏、待看那一筆現在的樣子：片名、海報用最新知道的 */
export const showNow = (f: FavShow): FavShow => { const b = tvKnown(f.id); return b ? { ...f, t: b.t || f.t, p: b.p || f.p, y: b.y || f.y, a: b.a ?? f.a } : f; };

// ── 寫法 ──
export const TMDB_IMG = "https://image.tmdb.org/t/p/";
export const tvPoster = (p?: string, w = 342): string => (p && /^\/[\w.-]+$/.test(p) ? `${TMDB_IMG}w${w}${p}` : "");
/** 首播日的寫法：「2026/4/2 首播」；還沒播的寫「2027/1/3 播出」 */
export const airLabel = (d?: string): string => { if (!d) return ""; const [y, m, dd] = d.split("-").map(Number); return `${y}/${m}/${dd} ${d > todayTPE() ? "播出" : "首播"}`; };
/** 清單副標：「2019 年首播｜台灣」 */
export const tvLine = (b: { y?: number; c?: string }, sep = "｜"): string => [b.y ? `${b.y} 年首播` : "", b.c || ""].filter(Boolean).join(sep);
/** 集數：單季「共 13 集」、多季「3 季 22 集」 */
export const epLabel = (s?: TvShow["s"]): string => { const l = s || [], n = l.reduce((a, x) => a + x[1], 0); return !l.length ? "" : l.length === 1 ? `共 ${n} 集` : `${l.length} 季 ${n} 集`; };
export const seasonName = (x: [number, number, number, string?]): string => x[3] || `第 ${x[0]} 季`;
export { isTv, tvKey, tvId, tvNeed };
