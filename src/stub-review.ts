// 票根樣式回報的審核頁（管理員）：一則回報怎麼寫、照片還留幾天。只算不連網；畫面在 main.tsx 的 adminStubView，測試 test/stub-review.mjs
import { STUB_COLORS, STUB_DIR, STUB_PAPER } from "./stub";

/** done：0 還沒審、1 處理完（照片已刪）、2 等著畫（照片留著） */
export interface StubRep { id: number; cinema: string; paper: string; dir: string; color: string; year: number; note: string; url: string; at: number; done: number; name: string }
const nameOf = (list: [string, string][], id: string): string => (list.find((x) => x[0] === id) || ["", ""])[1];
/** 「粉紅・紙卡・橫式・2024 年」；從照片抓的主色沒有名字，寫色碼（照著畫的時候用得到） */
export const stubFacts = (x: StubRep): string => [nameOf(STUB_COLORS, x.color) || stubHex(x), nameOf(STUB_PAPER, x.paper), nameOf(STUB_DIR, x.dir), x.year ? `${x.year} 年` : ""].filter(Boolean).join("・");
export const stubHex = (x: StubRep): string => (/^#[0-9A-Fa-f]{6}$/.test(x.color) ? x.color : "");
/** 附的照片還會留幾天（滿 30 天伺服器會刪，STUB_KEEP 在 web/social.js）；沒有照片是 -1 */
export const stubLeft = (x: StubRep, now: number): number => (x.url ? Math.max(0, Math.ceil((x.at + 30 * 864e5 - now) / 864e5)) : -1);
