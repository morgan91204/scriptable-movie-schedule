// 「現在有什麼可以看」結果頁的「幫我挑一部」：從剛找到的場次裡挑一部。畫面在 src/main.tsx 的 luckOpen／luckSheet／luckView。
// 日期、時段、影城都是使用者在查詢頁選好的，這裡只多問想看什麼樣的；心情規則跟待看清單的「幫我挑一部」共用（src/pick.ts）。
import { comboIs, movieGenreCodes, ratingShort, runtimeOver, showDay, tpeDate, type Hit, type TwMovie } from "./core";
import { AGES, moodFits, PICK_MOODS, type Mood } from "./pick";

/** 大片多半是動作、科幻、冒險：待看清單那 9 個照使用者定的不動，這裡多一個，不然《沙丘》這種科幻冒險片選哪一種都挑不到 */
export const NOW_MOODS: Mood[] = [{ id: "big", label: "想看大場面", has: [28, 878, 12], no: [18, 35, 16, 99, 10749, 10751] }, ...PICK_MOODS];
export interface NowGroup { title: string; runtime: number; rating?: string; hits: Hit[]; movie?: TwMovie }
export interface NowFilm { title: string; m?: TwMovie; hits: Hit[]; g: number[]; rt: number; rating: string; age: number }

/** 不抽的：連映場是好幾部片的組合；現場直播、轉播、LIVE VIEWING 是一次性的活動，票價和看法都不一樣。
 *  演唱會電影照抽；片名剛好有「直播」的一般電影（《犯罪直播》）不可以誤認。場次標籤整段就是「LIVE」「LIVE 日語」的也是那種活動 */
export const nowSkip = (title: string): boolean => comboIs(title) || /(現場|賽事|特別|同步)直播|轉播|LIVE\s*VIEWING/i.test(title);
/** 還沒開演、挑得出來的場次 */
export const nowHits = (hits: Hit[], now = Date.now()): Hit[] => hits.filter((h) => !/^\s*LIVE(\s+\S{1,2}語)?\s*$/i.test(h.version.label) && tpeDate(showDay(h.cinema.source, h.date, h.time), h.time).getTime() > now);
export async function nowFilms(groups: NowGroup[], seen: (title: string, release?: string) => boolean = () => false): Promise<NowFilm[]> {
  const list = groups.map((x) => ({ x, hits: nowHits(x.hits) })).filter(({ x, hits }) => hits.length && !nowSkip(x.title) && !(x.movie && nowSkip(x.movie.title)) && !seen(x.movie ? x.movie.title : x.title, (x.movie && x.movie.release) || undefined));
  return Promise.all(list.map(async ({ x, hits }): Promise<NowFilm> => {
    const title = x.movie ? x.movie.title : x.title, rel = (x.movie && x.movie.release) || undefined, over = runtimeOver(title, rel), rating = ratingShort((x.movie && x.movie.rating) || x.rating);
    return { title: x.title, m: x.movie, hits, g: await movieGenreCodes(title, rel).catch(() => [] as number[]), rt: over ? over.rt2 || over.rt : (x.movie && x.movie.runtime) || x.runtime || 0, rating, age: rating in AGES ? AGES[rating] : -1 };
  }));
}
/** 符合這種心情的；空字串 = 都可以 */
export const nowOf = (films: NowFilm[], mood: string): NowFilm[] => films.filter((f) => !mood || moodFits(mood, f.g, f.age, NOW_MOODS));
/** 選單上的每一種和部數：一部都沒有的不列 */
export const nowMoods = (films: NowFilm[]): { id: string; label: string; n: number }[] => [{ id: "", label: "都可以" }, ...NOW_MOODS].map((m) => ({ id: m.id, label: m.label, n: nowOf(films, m.id).length })).filter((m) => m.n);
