// 片刻・觀影紀念票：哪一間影城用哪一款（紀錄在 docs/stub-styles.md）。
// 每一款都是片刻自己畫的版型：不放影城的標誌、條碼、QR Code、票號、票價，票面上一定印 STUB_NOTE。

/** 每張紀念票都要印的那一行（使用者定的） */
export const STUB_NOTE = "模擬票根｜僅供紀念，不能用於入場、兌換或作為購票證明";
export const STUB_NOTE_2 = ["模擬票根｜僅供紀念", "不能用於入場、兌換或作為購票證明"];

export type StubKind = "plain" | "eslite" | "amb" | "wide" | "card" | "rixin" | "qin" | "hualien" | "vieshow" | "lux" | "skm" | "mld" | "in89" | "miramar" | "halar" | "poster" | "five" | "duo" | "gold";
export interface StubStyle { kind: StubKind; /** 主色（國賓各分店、高雄環球） */ color?: string; /** card 的變化：cut 秀泰、wm 百老匯、film 光點華山、joy 喜樂時代、kh 高雄環球 */ opt?: string }
/** 畫一張紀念票要的資料（一個座位一張） */
export interface StubSpec extends StubStyle {
  title: string; en: string; ver: string; rating: string;
  /** 2026/12/12 */ date: string; /** 六 */ wd: string; /** 22:50 */ time: string;
  place: string; /** 7廳（沒填是空的） */ hall: string; row: string; no: string;
  /** 海報票（kind: poster，徽章「午夜藍」）：海報、分數（滿分 10，0 = 不畫）、貼文的第一句、「〇〇寫過的第 N 部片」 */
  /** 只要票本身：不留底色和陰影（會員導覽用） */ bare?: boolean;
  poster?: string; s?: number; say?: string; nth?: string;
  /** 前五部連票（kind: five）：五部片的海報、日期；who = 暱稱 */
  /** 雙片票（kind: duo，每月限定）：主題名稱、幾年幾月、底色、圖案（src/badge.ts 的 THEMES）；兩部片放 five */
  mon?: { name: string; y: string; m: number; c: string; p: string };
  five?: { title: string; poster: string; day: string }[]; who?: string;
}
/** 貼文的第一句（印在海報票上）：有防雷段落的整則不印；太長的由畫圖那邊收 */
export const firstLine = (raw: string, plain: (x: string) => string): string => {
  if (/>!.+?!</s.test(raw)) return "";
  const one = plain(String(raw || "").split("\n").find((l) => l.trim()) || "");
  const m = /^.{4,}?[。！？!?]/.exec(one);
  return (m ? m[0] : one).replace(/。$/, "").trim();
}

/** 國賓各分店的票色（使用者從票根照片整理的近似值） */
const AMB: [RegExp, string][] = [
  [/長春/, "#71BBE5"], [/新莊|晶冠/, "#D7B678"], [/林口/, "#998EB4"], [/淡水/, "#CE7C8F"], [/八德|廣豐/, "#AEC463"],
  [/義大/, "#D58EA1"], [/草衙/, "#B77899"], [/屏東/, "#A3C9A4"], [/大戲院|西門/, "#91C3E2"],
];
export const STUB_PLAIN: StubStyle = { kind: "plain" };
/** 這間影城的專屬款；沒有就是通用款（熱感紙） */
export function stubStyleOf(cinema: string): StubStyle {
  const n = String(cinema || "").replace(/臺/g, "台");
  if (/誠品/.test(n)) return { kind: "eslite" };
  if (/國賓/.test(n)) return { kind: "amb", color: (AMB.find((x) => x[0].test(n)) || [0, "#71BBE5"])[1] as string };
  if (/微風/.test(n)) return { kind: "amb", color: "#C95577" };
  if (/真善美/.test(n)) return { kind: "wide" };
  if (/百老匯/.test(n)) return { kind: "card", opt: "wm" };
  if (/光點華山/.test(n)) return { kind: "card", opt: "film" };
  if (/秀泰/.test(n)) return { kind: "card", opt: "cut" };
  if (/喜樂時代/.test(n)) return { kind: "card", opt: "joy" };
  if (/高雄環球/.test(n)) return { kind: "card", opt: "kh", color: "#9CCBE6" };
  if (/威秀|MUVIE/i.test(n)) return { kind: "vieshow" };
  if (/樂聲/.test(n)) return { kind: "lux" };
  if (/新光影城/.test(n)) return { kind: "skm" };
  if (/in89/i.test(n)) return { kind: "in89" };
  if (/美麗華/.test(n)) return { kind: "miramar" };
  if (/日日新/.test(n)) return { kind: "rixin" };
  if (/親親/.test(n)) return { kind: "qin" };
  if (/花蓮鐵道/.test(n)) return { kind: "hualien" };
  if (/台鋁/.test(n)) return { kind: "mld" };
  if (/哈拉/.test(n)) return { kind: "halar" };
  return STUB_PLAIN;
}
export const stubHasOwn = (cinema: string): boolean => stubStyleOf(cinema).kind !== "plain";

/** 回報票根樣式的選項（伺服器驗證用同一份） */
export const STUB_PAPER: [string, string][] = [["card", "紙卡"], ["thermal", "熱感紙"], ["other", "其他"]];
export const STUB_DIR: [string, string][] = [["v", "直式"], ["h", "橫式"]];
export const STUB_COLORS: [string, string][] = [
  ["#FAFAF7", "白"], ["#F3DE8A", "黃"], ["#E7B479", "橘"], ["#D58EA1", "粉紅"], ["#C8372D", "紅"], ["#998EB4", "紫"],
  ["#71BBE5", "藍"], ["#2F2F7A", "深藍"], ["#A3C9A4", "綠"], ["#B9A3B8", "灰紫"], ["#9A9A9A", "灰"], ["#1C1C1E", "黑"],
];
export const STUB_NOTE_MAX = 60;
