// 片名上「特別場」這類場次種類的字：只有這一份。App（src/core.ts）和伺服器的待看、收藏排行（web/push.js）都讀這裡。
// 伺服器和測試直接用 Node 讀這個檔：不要 import 別的檔
/** 片名前後「特別場」這類場次種類的字（「特別場-燕尾蝶」「神隱少女25週年-第三週特別場」）：不是片名的一部分。只用在清單併列和找片，不改片名鍵 */
const EVENT_WORD = "(?:台詞應援場|海報特別場|粉絲特典場|海報場|特典場|特別場|特殊場|特映場|特別放映|粉絲場|應援場|加映場|限定場|優先場|搶先場|口碑場)";
const EVENT_FEAST = "(?:聖誕|耶誕|跨年|元旦|新年)";
export const EVENT_NAME = "(?:" + EVENT_FEAST + "*" + EVENT_WORD + ")"; // 片名上的寫法比場次標籤多幾種：「聖誕搶先場」「跨年元旦特別場」
export const EVENT_EVE = "(?:" + EVENT_FEAST + "+(?:倒數|跑趴|派對)?場)"; // 片名上只寫節日的：「復仇者聯盟:末日崛起 元旦場」。跟片名之間要有空格、標點或括號隔開才算，免得切到真的片名
export const EVENT_DAY = EVENT_FEAST + "[\\u4e00-\\u9fff]{0,4}?場"; // 場次標籤上的節日場次：「跨年場」「聖誕跑趴場」「跨年倒數場」（只看標籤，片名不套，免得切到真的片名）
const EVENT_HEAD = new RegExp("^\\s*[【\\[(（]?" + EVENT_NAME + "[】\\])）]?\\s*[-－–—:：_＿｜|]?\\s*");
// 後面多了「最終回」（神隱少女25週年-特別場 最終回）、前面另外寫了哪一年的節日（燕尾蝶 2027新年 特別場；跟片名要隔開才算）也是場次種類的一部分
const EVENT_TAIL = new RegExp("(?:[\\s\\-－–—:：_＿｜|]+(?:20\\d\\d\\s*年?\\s*)?" + EVENT_FEAST + "+(?=[\\s\\-－–—:：_＿｜|【\\[(（]))?[\\s\\-－–—:：_＿｜|]*[【\\[(（]?(?:20\\d\\d\\s*年?\\s*(?=" + EVENT_FEAST + "))?(?:第\\s*[一二三四五六七八九十\\d]+\\s*[週周])?" + EVENT_NAME + "[】\\])）]?(?:\\s*最終[回場])?\\s*$");
const EVE_HEAD = new RegExp("^\\s*(?:[【\\[(（]" + EVENT_EVE + "[】\\])）]\\s*[-－–—:：_＿｜|]?|" + EVENT_EVE + "(?:\\s*[-－–—:：_＿｜|]|\\s))\\s*");
const EVE_TAIL = new RegExp("(?:[\\s\\-－–—:：_＿｜|]*[【\\[(（]" + EVENT_EVE + "[】\\])）]|[\\s\\-－–—:：_＿｜|]+" + EVENT_EVE + ")\\s*$");
export const stripEventWords = (title: string): string => {
  const t = String(title || "").replace(EVENT_HEAD, "").replace(EVENT_TAIL, "").replace(EVE_HEAD, "").replace(EVE_TAIL, "").trim();
  return Array.from(t).length >= 2 ? t : String(title || "");
};
