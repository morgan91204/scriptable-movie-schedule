// 回報審核頁（管理員）的判斷：回報的是不是同一部、哪幾項要改、按下去要送什麼。只算不連網；畫面在 main.tsx 的 adminGenreView，測試 test/report-review.mjs
import type { IdentOver, ReportMore } from "./core";

export interface Report { g: number[]; n: number; src?: string; tid?: number; tp?: string; more?: ReportMore }
export interface ReportFilm { m: string; n: number; title?: string; override: number[]; reports: Report[] }
/** 回報選的那一部。im = 從 IMDb 找的；via = 照 TMDB（t）或只用 IMDb（i）；沒選片（只勾類別）是 null */
export interface ReportPick { im: string; name: string; year: number; tid: number; via: "t" | "i"; tp: string }
export function reportPick(r: Report): ReportPick | null {
  const im = String(r.src || "").match(/^IMDb (tt\d{6,10})｜(.*)$/), tid = Number(r.tid) || 0;
  if (!im && !tid) return null;
  const ny = (im ? im[2] : String(r.src || "")).match(/^(.*)（(\d{4})）$/);
  return { im: im ? im[1] : "", name: ny ? ny[1] : im ? im[2] : String(r.src || ""), year: ny ? Number(ny[2]) : 0, tid, via: im && !((r.more || {}).via === "t" && tid) ? "i" : "t", tp: im && (r.more || {}).via !== "t" ? "" : r.tp || "" };
}
/** 片刻現在的資料。poster：null = 沒查到結果（不當成沒有海報） */
export interface ReportNow { kind: "" | "combo" | "mono" /* 連映場／黑白版：不是「還沒認出來」 */; fail: boolean /* 資料沒讀到：空的不代表片刻沒有 */; id: string; tid: number; over: IdentOver | null; poster: string | null; rd: string; rt: string }
/** same 同一部／diff 不同部／none 片刻還沒認出是哪一部／unsure 比不出來／combo 連映場／mono 黑白版（沒有認定過）／"" 回報沒有選片 */
export type ReportState = "same" | "diff" | "none" | "unsure" | "combo" | "mono" | "";
/** ident = 回報那一部的 IMDb 資料（從 TMDB 選的要先查；查不到是 null） */
export function reportState(pick: ReportPick | null, ident: IdentOver | null, now: ReportNow): ReportState {
  if (!pick) return "";
  if (now.kind === "combo") return "combo";
  const id = pick.im || (ident ? ident.id : "");
  if (id && now.id) return id === now.id ? "same" : "diff";
  if (pick.tid && now.tid) return pick.tid === now.tid ? "same" : id ? "diff" : "unsure";
  if (now.kind === "mono") return "mono";
  return !now.fail && id && !now.id && !now.tid ? "none" : "unsure";
}
export type RowKey = "film" | "mode" | "poster" | "rd" | "rt";
export interface ReviewRow { k: RowKey; t: string; sub: string; on: boolean /* 預設開不開 */; act: string /* 只改這一項時按鈕寫什麼 */; img?: string }
const day = (d: string): string => d.replace(/-/g, "/"), base = (u: string): string => u.split("/").pop() || "";
/** 可以開關的項目（類別另外用勾的）。會讓資料變少、或蓋掉現有海報的預設關著 */
export function reviewRows(r: Report, pick: ReportPick | null, st: ReportState, ident: IdentOver | null, now: ReportNow): ReviewRow[] {
  const out: ReviewRow[] = [], mo = r.more || {};
  if (!pick || st === "combo") return out; // 連映場是幾部片的組合，不可以認定成某一部
  const id = pick.im || (ident ? ident.id : ""), nt = !!now.over && now.over.nt === 1;
  if (st !== "same" && id) out.push({ k: "film", t: st === "diff" ? "換成回報的這一部" : "認定是這一部", sub: pick.via === "i" ? "海報、評分照 IMDb，不顯示簡介、演員" : "海報、評分、簡介、演員一起換", on: st === "diff" || st === "none", act: "換成這一部" });
  if (st === "same" && pick.via === "i" && !nt) out.push({ k: "mode", t: "只用 IMDb 的資料", sub: "簡介、演員會拿掉", on: false, act: "只用 IMDb" });
  if (st === "same" && pick.via === "t" && nt && id) out.push({ k: "mode", t: "簡介、演員照 TMDB", sub: "現在只用 IMDb，沒有簡介、演員", on: true, act: "照 TMDB" });
  if (pick.tp && (st === "same" || !id) && !(now.poster && base(now.poster) === base(pick.tp))) out.push({ k: "poster", t: "海報換成這一張", sub: id ? (now.poster === "" ? "現在沒有海報" : "") : "查不到 IMDb 編號，評分、簡介不會換", on: !!id && now.poster === "", act: "換海報", img: pick.tp });
  if (!id) return out; // 沒有 IMDb 編號就存不了上映日、片長
  if (mo.rd && mo.rd !== now.rd) out.push({ k: "rd", t: `上映日 ${day(mo.rd)}`, sub: now.rd ? `原本 ${day(now.rd)}` : "", on: true, act: "改上映日" });
  const o = now.over && now.over.id === id ? now.over : null;
  if ((mo.rt || mo.rn) && !(o && (o.rt || 0) === (mo.rt || 0) && (o.rt2 || 0) === (mo.rt2 || 0) && (o.rn || "") === (mo.rn || "")))
    out.push({ k: "rt", t: mo.rt ? `片長 ${mo.rt}${mo.rt2 ? "–" + mo.rt2 : ""} 分鐘` : "片長補充", sub: [mo.rn || "", mo.rt ? (now.rt ? `原本 ${now.rt}` : "") : ""].filter(Boolean).join("・"), on: true, act: "改片長" });
  return out;
}
/** 現在看得到的項目：上映日、片長是跟著回報那一部的，不換成那一部就不列 */
export const rowsNow = (rows: ReviewRow[], on: Partial<Record<RowKey, boolean>>): ReviewRow[] => {
  const f = rows.find((x) => x.k === "film");
  return f && !(on.film ?? f.on) ? rows.filter((x) => x.k !== "rd" && x.k !== "rt") : rows;
};
export const sameGenres = (a: number[], b: number[]): boolean => a.length === b.length && a.every((c) => b.indexOf(c) >= 0);
/** 按鈕上的字；空字串 = 沒有要改的 */
export function reviewLabel(on: ReviewRow[], genre: boolean): string {
  const n = on.length + (genre ? 1 : 0);
  return !n ? "" : on.some((x) => x.k === "film") ? "換成這一部" : n > 1 ? `改 ${n} 項` : genre ? "改類別" : on[0].act;
}
/** 要存的認定；沒有動到認定是 null。同一部的沿用原本認定上的其他欄位（不會因為改片長就把更正過的上映日弄丟） */
export function reviewIdent(r: Report, pick: ReportPick | null, ident: IdentOver | null, now: ReportNow, on: RowKey[]): IdentOver | null {
  const has = (k: RowKey): boolean => on.indexOf(k) >= 0, mo = r.more || {};
  if (!pick || !(has("film") || has("mode") || has("rd") || has("rt"))) return null;
  const id = pick.im || (ident ? ident.id : "");
  if (!id) return null;
  const ry = Number((has("rd") && mo.rd ? mo.rd : now.rd).slice(0, 4)) || 0;
  const fresh: IdentOver = { id, name: pick.im ? pick.name : ident!.name, year: pick.im ? pick.year : ident!.year };
  const im: IdentOver = !has("film") && now.over && now.over.id === id ? { ...now.over } : fresh;
  if (ry) im.ry = ry;
  if (has("mode") || (has("film") && pick.im)) { delete im.nt; delete im.tr; if (pick.via === "i") im.nt = 1; else im.tr = 1; }
  if (has("rd") && mo.rd) { im.rd = mo.rd; if (mo.rd0) im.rd0 = mo.rd0; }
  if (has("rt")) { delete im.rt; delete im.rt2; delete im.rn; if (mo.rt) im.rt = mo.rt; if (mo.rt && mo.rt2) im.rt2 = mo.rt2; if (mo.rn) im.rn = mo.rn; }
  return im;
}
