// 特別場回報的審核頁（管理員）的判斷：哪幾場算一組、要標成什麼、按鈕寫什麼。只算不連網；畫面在 main.tsx 的 adminShowsView，測試 test/show-review.mjs
import { showKindName, type ShowId } from "./core";

export type ShowPend = ShowId & { n: number; e: Record<string, number>; x: string[] };
export interface ShowGroup<T extends ShowId = ShowPend> { id: string; list: T[] }
export const showKey = (x: ShowId): string => [x.c, x.d, x.t, x.k, x.l].join("|");
const top = (e: Record<string, number>): string => Object.keys(e).sort((a, b) => e[b] - e[a])[0] || "";
/** 同一間影城、同一天、同一部片、標成同一種的放一組 */
export function showGroups<T extends ShowId>(list: T[], kind: (x: T) => string): ShowGroup<T>[] {
  const out: ShowGroup<T>[] = [];
  for (const x of list.slice().sort((a, b) => a.d.localeCompare(b.d) || a.t.localeCompare(b.t))) { const id = [x.c, x.d, x.k, kind(x)].join("|"), g = out.find((y) => y.id === id); if (g) g.list.push(x); else out.push({ id, list: [x] }); }
  return out;
}
export const pendGroups = (list: ShowPend[]): ShowGroup[] => showGroups(list, (x) => top(x.e));
/** 每一種有幾個人說：同一個人常一次報好幾場，所以取最多人說的那一場，不把各場加起來 */
export function kindVotes(list: ShowPend[]): { id: string; n: number }[] {
  const by: Record<string, number> = {};
  for (const x of list) for (const k of Object.keys(x.e)) by[k] = Math.max(by[k] || 0, x.e[k]);
  return Object.keys(by).map((id) => ({ id, n: by[id] })).sort((a, b) => b.n - a.n);
}
/** 預設選哪一種：每一場最多人說的都一樣才選。只要有一場是一樣多人說，就不選，讓管理員自己決定 */
export function kindPick(list: ShowPend[]): string {
  const best = list.map((x) => { const n = Math.max(...Object.values(x.e)), k = Object.keys(x.e).filter((y) => x.e[y] === n); return k.length === 1 ? k[0] : ""; });
  return best.length && best.every((k) => k === best[0]) ? best[0] : "";
}
/** 標上去之後畫面會寫的字 */
export const kindWord = (e: string): string => (e === "no" ? "一般場" : showKindName(e));
/** now = 這幾場現在寫的字（空字串 = 不知道：讀不到、場次表沒有、或分不出是哪一場）。ok = 可不可以按 */
export function showAction(e: string, now: string[], all: number): { label: string; ok: boolean } {
  if (!now.length) return { label: "至少留一場", ok: false };
  if (!e) return { label: "先選要標成什麼", ok: false };
  if (now.every((w) => w === kindWord(e))) return { label: "沒有要改的", ok: false };
  return { label: (e === "no" ? "改回一般場" : `標成${kindWord(e)}`) + (all > 1 ? `（${now.length} 場）` : ""), ok: true };
}
