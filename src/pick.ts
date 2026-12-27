// 待看清單「幫我挑一部」：照「在哪裡看、片長、想看什麼樣的」從待看清單挑。畫面在 src/main.tsx 的 pickView／pickOneView／pickMissView，
// 片長、類別、平台不夠的由網頁伺服器查（web/social.js 的 filmPicks）。選了哪些條件只在手機上比對，不送出去。
import {
  addDays, catalogHit, catalogKnow, cinemasLeft, comboIs, filmIdIn, identOverOf, isMono, loadFilmIndex, loadStreamsTw, movieGenreCodes, ratingShort, runtimeOver, siteApi, streamsLocal, todayTPE, tpeDate,
  type FavRow, type FilmIndex,
} from "./core";
import { platform } from "./platform";

/** 在哪裡看：代號（伺服器的 PICK_AT 用同一套）、名稱。順序就是畫面上的順序；"tw" = 影城 */
export const PICK_PLACES: [string, string][] = [["tw", "影城"], ["nf", "Netflix"], ["dp", "Disney+"], ["hm", "Hami Video"], ["fr", "friDay 影音"], ["lt", "LiTV"], ["cp", "CATCHPLAY+"], ["hb", "HBO Max"], ["pv", "Prime Video"], ["ap", "Apple TV+"], ["pt", "公視+"]];
export const PICK_FIRST = 3; // 第一次先列幾個，其餘按「其他平台」展開
export const PICK_TIMES: [number, string][] = [[90, "90 分鐘內"], [120, "2 小時內"], [150, "2 小時半內"]];
/** 想看什麼樣的（使用者定的 9 個）。類別是 TMDB 的代號：has 有其中一個、also 還要有其中一個、no 不能有 */
export type Mood = { id: string; label: string; has: number[]; also?: number[]; no: number[] };
export const PICK_MOODS: Mood[] = [
  { id: "laugh", label: "想大笑", has: [35], no: [27, 53, 80, 10752, 99, 18, 9648] },
  { id: "thrill", label: "想緊張刺激", has: [28, 53], no: [27, 35, 10751, 99, 16] },
  { id: "scare", label: "想被嚇", has: [27], no: [35, 10751, 99] },
  { id: "solve", label: "想動腦推理", has: [9648], no: [27, 35, 10751, 99, 10749] },
  { id: "story", label: "想好好看個故事", has: [18], no: [27, 53, 28, 9648, 99] },
  { id: "love", label: "想看愛情片", has: [10749], no: [27, 53, 80, 10752, 99] },
  { id: "anime", label: "想看動畫", has: [16], no: [] },
  { id: "doc", label: "想看紀錄片", has: [99], no: [] },
  { id: "family", label: "適合全家看", has: [10751], also: [16, 35, 14, 12], no: [27, 53, 80, 10752, 99] },
];
/** 這部片符不符合：g 完整的類別代號、age 分級的最低年齡（-1 = 不知道）。輔12 以上不算「適合全家看」 */
export function moodFits(id: string, g: number[], age = -1, list: Mood[] = PICK_MOODS): boolean {
  const m = list.find((x) => x.id === id), any = (l: number[]) => l.some((x) => g.indexOf(x) >= 0);
  return !!m && any(m.has) && (!m.also || any(m.also)) && !any(m.no) && !(id === "family" && age >= 12);
}
export const AGES: Record<string, number> = { 普: 0, 護: 6, 輔12: 12, 輔15: 15, 限: 18 };

/** 待看的一部片，加上挑片要用的資料 */
export interface PickFilm {
  row: FavRow;
  title: string; // 現在的片名（有院線、票房資料的照那邊）
  id: string; // 電影編號（tt…／tm…）；認不出來是空的
  cinemas: number; // 今天還有場次沒開演的影城
  fest: string; // 影展片今天還有放映：影展名稱
  sub: string[]; free: string[]; // 訂閱就能看、免費看的平台代號
  other: boolean; // 沒列在 PICK_PLACES 的平台有（LINE TV…）
  rt: number; // 片長（有範圍的用上限）；0 = 不知道
  rating: string; age: number;
  g: number[]; y: number; intro: string;
  soon: boolean; // 還沒上映
  ask: "" | "fail" /* 這次讀不到平台 */;
}
export interface PickSet { films: PickFilm[]; showsFail: boolean /* 影城場次讀不到 */; twFail: boolean /* Hami、friDay、LiTV 的片單讀不到 */ }
export interface PickWant { at: string[]; max: number; mood: string[] }

const inCinema = (f: PickFilm) => f.cinemas > 0 || !!f.fest;
/** 看得到的地方裡，符合選的那幾個（沒選 = 全部）。空的 = 看不到 */
export function placesOf(f: PickFilm, at: string[] = []): string[] {
  const all = [...(inCinema(f) ? ["tw"] : []), ...PICK_PLACES.map((p) => p[0]).filter((c) => f.sub.indexOf(c) >= 0 || f.free.indexOf(c) >= 0)];
  return at.length ? all.filter((c) => at.indexOf(c) >= 0) : all;
}
const timeOk = (f: PickFilm, max: number) => !max || (f.rt > 0 && f.rt <= max);
const moodOk = (f: PickFilm, mood: string[]) => !mood.length || (!comboIs(f.title) && mood.some((m) => moodFits(m, f.g, f.age)));
/** 照條件挑：hits 符合的；noTime 只差沒有片長資料；noMood 只差類別對不到任何一種；miss 查不到在哪裡看的（跟選了哪個平台無關） */
export function pickFilter(films: PickFilm[], w: PickWant): { hits: PickFilm[]; noTime: PickFilm[]; noMood: PickFilm[]; miss: PickFilm[] } {
  const here = films.filter((f) => placesOf(f, w.at).length), none = (f: PickFilm) => !comboIs(f.title) && !PICK_MOODS.some((m) => moodFits(m.id, f.g, f.age));
  return {
    hits: here.filter((f) => timeOk(f, w.max) && moodOk(f, w.mood)),
    noTime: w.max ? here.filter((f) => !f.rt && moodOk(f, w.mood)) : [],
    noMood: w.mood.length ? here.filter((f) => timeOk(f, w.max) && none(f)) : [],
    miss: w.at.length === 1 && w.at[0] === "tw" ? [] : films.filter((f) => !f.soon && !f.ask && !placesOf(f).length),
  };
}
/** 沒有符合的片時，各放寬一項會有幾部（放寬了還是沒有的不列） */
export function pickRelax(films: PickFilm[], w: PickWant): { key: "at" | "max" | "mood"; label: string; n: number }[] {
  const n = (x: Partial<PickWant>) => pickFilter(films, { ...w, ...x }).hits.length;
  return [
    ...(w.max ? [{ key: "max" as const, label: "不限片長", n: n({ max: 0 }) }] : []),
    ...(w.mood.length ? [{ key: "mood" as const, label: "不限類型", n: n({ mood: [] }) }] : []),
    ...(w.at.length ? [{ key: "at" as const, label: "不限在哪裡看", n: n({ at: [] }) }] : []),
  ].filter((x) => x.n);
}
/** 選的條件寫成一行 */
export function pickSay(w: PickWant): string {
  const l = [
    PICK_PLACES.filter(([c]) => w.at.indexOf(c) >= 0).map((p) => p[1]).join("、"),
    (PICK_TIMES.find(([n]) => n === w.max) || [0, ""])[1],
    PICK_MOODS.filter((m) => w.mood.indexOf(m.id) >= 0).map((m) => m.label).join("、"),
  ].filter(Boolean);
  return l.length ? l.join("・") : "不限條件";
}
/** 去哪裡看，一行一種 */
export function pickWhere(f: PickFilm): string[] {
  const names = (l: string[]) => PICK_PLACES.filter(([c]) => l.indexOf(c) >= 0).map((p) => p[1]).join("、");
  return [
    f.cinemas ? `今天 ${f.cinemas} 間影城有場次` : f.fest ? `今天在${f.fest}放映` : "",
    f.sub.length ? `${names(f.sub)} 訂閱就能看` : "",
    f.free.length ? `${names(f.free)} 免費看` : "",
  ].filter(Boolean);
}
/** 待看清單的「串流平台」篩選：選的平台裡，為什麼符合（「Netflix 訂閱就能看」）。空的 = 不符合 */
export function streamWhy(f: PickFilm, at: string[]): string {
  const on = f.sub.filter((c) => at.indexOf(c) >= 0), free = f.free.filter((c) => at.indexOf(c) >= 0);
  return pickWhere({ ...f, cinemas: 0, fest: "", sub: on, free }).join("、");
}
/** 清單裡有片的平台各幾部（影城不算）；已經選的就算變成 0 部也列著，才取消得掉 */
export const streamCount = (films: PickFilm[], at: string[]): { id: string; label: string; n: number }[] =>
  PICK_PLACES.filter(([c]) => c !== "tw").map(([id, label]) => ({ id, label, n: films.filter((f) => streamWhy(f, [id])).length })).filter((x) => x.n || at.indexOf(x.id) >= 0);
/** 平台資料讀不到的說明；all = 一部都沒讀到。影城場次讀不到跟這個篩選無關，不寫 */
export function streamFail(d: PickSet): { all: boolean; text: string } {
  const n = d.films.filter((f) => f.ask).length, all = n > 0 && !d.films.some((f) => f.id && !f.ask);
  const say = [n ? `${n} 部片的平台上架資料` : "", d.twFail ? "Hami Video、friDay 影音、LiTV 的片單" : ""].filter(Boolean).join("、");
  return { all, text: all ? "資料暫時讀不到，請稍後再試。" : say ? `讀不到 ${say}，先列讀到的。` : "" };
}
/** 影展片今天還有沒有沒開演的場次（影展記的是實際日期；半夜也算今天的） */
export const festToday = (sessions: { film: string; date: string; time: string }[], film: string, day = todayTPE()): boolean =>
  sessions.some((s) => s.film === film && (s.date === day || (s.date === addDays(day, 1) && s.time < "05:00")) && tpeDate(s.date, s.time).getTime() > Date.now());

const releaseIn = (r: FavRow): string | undefined => { const t = r.target; return (t.kind === "movie" ? t.m.release : t.kind === "soon" ? t.u.release : t.kind === "box" ? t.x.release : "") || undefined; };
const titleIn = (r: FavRow): string => { const t = r.target; return t.kind === "movie" ? t.m.title : t.kind === "soon" ? t.u.title : t.kind === "box" ? t.x.name : r.fav.title; };
/** 這一筆是哪部電影：順序跟「哪裡可以線上看」一樣。同名對到好幾部、連映場、黑白版（平台上的是原版）、影展片都不猜 */
export function pickId(r: FavRow, ix: FilmIndex | null): string {
  const t = titleIn(r), rel = releaseIn(r);
  if (isMono(t) || comboIs(t)) return "";
  const cf = r.target.kind === "none" ? catalogHit(t, rel) : null;
  if (cf) return /^tt\d+$/.test(cf.id) ? cf.id : "tm" + cf.tmdb;
  if (/^(tt|tm)\d+$/.test(r.fav.fid || "")) return r.fav.fid!;
  if (r.target.kind === "fest" || !ix) return "";
  const got = filmIdIn(ix, t, rel);
  return got.src && !got.multi && /^(tt|tm)\d+$/.test(got.fid) ? got.fid : "";
}
type Info = { tm?: number; y?: number; rt?: number; g?: number[]; c?: number; s?: string[]; f?: string[]; o?: number; i?: string };
const infoMem: Record<string, { at: number; v: Info }> = {};
/** 向伺服器要這幾部的資料：一次 40 部。只送電影編號，不帶帳號和裝置代號。回的裡面沒有的＝這次讀不到 */
async function askInfo(ids: string[]): Promise<Record<string, Info>> {
  const need = ids.filter((x) => !(infoMem[x] && Date.now() - infoMem[x].at < 6 * 3600e3)), parts: string[][] = [];
  for (let i = 0; i < need.length; i += 40) parts.push(need.slice(i, i + 40));
  const one = async (part: string[]) => {
    const r = await platform().fetchText(`${siteApi()}/api/social/film-picks`, { accept: "application/json", "content-type": "application/json" }, { method: "POST", body: JSON.stringify({ ids: part }) }).catch(() => null);
    let d: any = null;
    try { d = r && r.status === 200 ? JSON.parse(r.body) : null; } catch (_) {}
    for (const [k, v] of Object.entries((d && d.films) || {})) infoMem[k] = { at: Date.now(), v: v as Info };
  };
  while (parts.length) await Promise.all(parts.splice(0, 3).map(one));
  const out: Record<string, Info> = {};
  for (const x of ids) if (infoMem[x]) out[x] = infoMem[x].v;
  return out;
}
/** 把待看清單的每一部補齊挑片要用的資料 */
export async function pickLoad(rows: FavRow[]): Promise<PickSet> {
  const names = rows.filter((r) => r.target.kind === "none").map((r) => r.fav.title);
  const [left, ixr, tw] = await Promise.all([cinemasLeft().catch(() => null), loadFilmIndex().catch(() => null), loadStreamsTw(), (async () => { for (let i = 0; i < names.length; i += 60) await catalogKnow(names.slice(i, i + 60)).catch(() => undefined); })()]);
  const ids = rows.map((r) => pickId(r, ixr ? ixr.ix : null)), info = await askInfo(Array.from(new Set(ids.filter(Boolean))));
  const films = await Promise.all(rows.map(async (r, i): Promise<PickFilm> => {
    const t = r.target, title = titleIn(r), rel = releaseIn(r), id = ids[i], got = info[id], v = got || {};
    const only = (identOverOf(title, rel) || { nt: 0 }).nt === 1; // 管理員認定「只用 IMDb」：類別、片長不套 TMDB 的
    const g = await movieGenreCodes(title, rel).catch(() => [] as number[]), over = runtimeOver(title, rel), cf = t.kind === "none" ? catalogHit(title, rel) : null;
    const mins = (t.kind === "movie" ? t.m.runtime : t.kind === "soon" ? t.u.runtime : t.kind === "fest" ? t.film.mins : cf ? cf.rt : 0) || 0;
    const rate = ratingShort(t.kind === "movie" ? t.m.rating : t.kind === "soon" ? t.u.rating : t.kind === "fest" ? t.film.rating : ""), local = tw && v.tm ? streamsLocal(tw, v.tm) : [];
    const has = (how: string) => local.filter((x) => x.how.indexOf(how) >= 0).map((x) => (PICK_PLACES.find((p) => p[1] === x.name) || [""])[0]).filter(Boolean);
    const sub = (v.s || []).concat(has("sub")), age = rate in AGES ? AGES[rate] : v.c === undefined ? -1 : v.c;
    return {
      row: r, title, id, sub, free: (v.f || []).concat(has("free")).filter((c) => sub.indexOf(c) < 0),
      other: !!v.o, cinemas: t.kind === "movie" && left ? left[t.m.slug] || 0 : 0, fest: t.kind === "fest" && festToday(t.f.sessions || [], t.film.id) ? t.f.name : "",
      rt: over ? over.rt2 || over.rt : mins || (only ? 0 : v.rt || 0), rating: rate || Object.keys(AGES).find((k) => AGES[k] === age) || "", age,
      g: g.length || only ? g : v.g || [], y: v.y || Number(String(rel || "").slice(0, 4)) || 0, intro: v.i || (cf ? cf.intro : "") || "",
      soon: t.kind === "soon" || (t.kind === "movie" && !!t.m.comingSoon), ask: id && !got ? "fail" : "",
    };
  }));
  return { films, showsFail: !left, twFail: !tw };
}
/** 打散順序：「換一部」照這個順序走，輪完之前不重複 */
export function shuffled<T>(list: T[], rnd: () => number = Math.random): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
