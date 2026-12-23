// 🎬 片刻：選影城 → 日期 → 電影 → 場次 → 加入 iOS 行事曆
// 執行環境：Scriptable（iOS）。原始碼用 TSX 撰寫，編譯後的 .js 放進 Scriptable 執行。
// 畫面：WebView（HTML/CSS），事件迴圈在 run()。資料層在 core.ts，網頁解析在 parsers.ts。

import { SOCIALS, socialIcon } from "./brand";
import { readLetterboxd, lbxNote, LBX_NOTE_MAX, letterboxdCsv, letterboxdWatchCsv, type ExportWatch, backupCsv, ExportEntry, ExportPick, ExportPost } from "./lbx";
import type { LbxItem, LbxWant } from "./lbx";
import { loadYearRatings, normTitle as lbxNorm } from "./core";
import { h, Fragment, GenPoster, Page, Section, Item, Chips, Chip, Button, Search, Seg, PickRow, Note, Para, Loading, Empty, Hero, Steps } from "./jsx";
import { lucide, emojiIcon, toggleIcon } from "./icons";
import type { RatingBadge, HeroLine, HeroSeg, Link } from "./jsx";
import { UI } from "./ui";
import { setPlatform, platform } from "./platform";
import { scriptablePlatform } from "./platform-scriptable";
import {
  Cinema, Settings, Movie, Version, EXTRA, CITY_ORDER, AD_STEPS,
  todayTPE, nowHM, addDays, isLate, dateLabel, tpeDate, fmt, byShowtime, loadWeekFilms, loadUpcoming, hotFilms, type WeekFilm,
  runtimeOver, runtimeLabel, identOverOf, comboOf, comboIs, comboRow, comboTitle, comboTodo, combosAdmin, noteCombo, type ComboPart, tmdbOfImdb, tmdbRuntimeOf, type ReportMore, ratingShort, twMovieUrl, tmdbMovieUrl, loadSettings, saveSettings, settingsStored, setSettingsSavedHook, syncPick, syncApply, syncMerge, loadCinemas, datesOf, moviesOf, loadMovies, movieDay, communityKey, globalSearch, issuerRecent, favSnapGet, favSnapSet, boxIsRerun, boxHasLaterRun, boxRunRows, boxRunsName, loadIntro, rerunDataReady, SITE_URL, fidKnown, dataKey, dataReady, expireShowtimes, pullRefresh, noteCinemaCount, TW,
  FORMATS, formatsOf, filterVersions, filterVersionsAny, movieRows, movieDays, nearest, kmLabel, WINDOWS, findShowtimes, findShowtimesMulti, multiLabel, multiDetail, groupByMovie, fillMovieDay, movieDayFilled, movieCinemaVersions, showDay, lateIsTonight, shareText,
  socialCall, nowTag, hallOf, seatTidy, seatList, seatParse, seatWithHall, tidyLabel, labelEvent, dayHasEvent, searchCinemas, placeLabel, locOf, locBody, locText, viewingsOf, notePlain, noteHasContact, noteTidy, NOTE_LINES, Viewing, editNote, withLabel, imdbSearch, ImdbHit, metaPatchIdent, sourceRelease, STREAMS, STREAM_MARK, STREAM_ICON, POST_IMGS, dropNotesCache, forgetNotes, GIFT_KINDS, GIFT_SIZES, GIFT_SIZE_CUSTOM, giftSizeLabel, GIFT_HALLS, giftKind, giftLabel, giftImg, giftMine, fidsFor, filmRelated, type Related, type RelFilm, rateShown, searchPeople, useFavPing, useOpenPing, useFullPing, feedbackLog, feedbackTime, boxMainCountry, boxMainIssuer, boxIssuers, loadFilmIndex, peopleRest, peopleAllLoaded, peopleNowSoon, type FavPerson, peopleSearched, personNameKey, festCreditLines, type CreditPerson, personPage, personPoster, personFind, personImg, roleText, ROLE_NAMES, moviePeople, aboutWith, introNow, introLangName, type AboutIn, type PersonHit, type PersonFilm, type AboutOut, giftWall, giftWallInfo, cardImgOk, tmdbPosterPage, WALL_LANGS, wallLang, filmImdbId, bonusFor, bonusPosts, isoWeek, REGIONS, tmdbTest, movieExtras, moviePoster, movieRuntime, posterSrc, cachePoster, prefetchPosters, movieLines, releaseLabel, releaseOf, boxOfficeLines, boxOfficeNote, boxOfficeBy, boxOfficeTitle, boxOfficeFooter, boxCountries, boxByCountry, boxInfo, boxInfoRows, boxCountryText, BOX_COUNTRY_NOTE, boxCountryTag, boxCountriesPicked, loadMovieBoard, loadSoonBoard, notifyPrefs, notifyPayload, notifyEndScope, notifyEndPick, notifyQuiet, NOTIFY_PRE_STEPS, NOTIFY_KINDS, boxStatus, STATUS_LABEL, boxInfoBy, isFavMovie, toggleFavMovie, isWatch, toggleWatch, onEntryWrite, WATCH_MAX, favMovieRows, favMovieBox, soonGroups, boxSorts, boxYears, boxYearsPicked, boxMatcher, posterLight, BOX_PAGE, foregroundTask, communityStats, communityCached, communityVote, communityTags, agoLabel, social, signedIn, profileInk, PROFILE_EMOJI, WATCH_HOW, howLabel, profileSkipped, setProfileSkipped, setAccount, setSiteBase, setNotesViaSite, adoptRatings, forgetMyVotes, noteMax, profileColor, seenLabel, PROFILE_COLORS, sendFeedback, loadMyFeedback, feedbackSent, feedbackUnread, feedbackMarkSeen, feedbackCat, FEEDBACK_CATS, FEEDBACK_STATUS, FEEDBACK_MAX, loadNotes, notesCached, addNote, deleteNote, spoilNote, voteNote, noteHot, NOTE_FOLD_AT, reportNote, noteLooksSpoiler, noteDate, NOTE_MAX, NOTE_PLACEHOLDER, NOTE_RULES, REPORT_REASONS, reviewTagsToggle, REVIEW_TAGS, reviewTagsFull, REVIEW_TAGS_NOTE, reviewTagLabel, topReviewTags, loadBoxOffice, loadBoxOfficeFull, loadBoxOfficeWeeks, boxWeekOptions, boxWeekPicked, money, matchBoxOffice, boxOfficeLabel, mapsUrl, MAPS_LABEL, TMDB_LINKS, extractTmdbKey, cinemaApp, bookingUrl, checkLatest, ABOUT_URL, PRIVACY_URL, TERMS_URL, ADS_NOTE, loadFestivals, festivalsPeek, loadTheme, themeHas, festivalsReady, festivalNote, festivalDates, festivalDay, festivalLines, festivalFilmSessions, festivalPlace, festivalCinema, festivalDefaultDate, festivalStateLabel, festivalState, festivalFooter, linkMovies, nowGroupLine, nowFilter, festivalPick, movieAbout, festivalSearch, festivalSearchLines, festivalTrailer, festivalYears, festivalsAny, festivalFilmOf, festPoster, isFestStill, overApplies, overWriteKey, useEvent, tmdbTier, tmdbFew, streamUrl, cinemaSourceWarn, loadNotice, type SiteNotice, festivalGroups, festivalChipNote, festivalStatusLine, festivalPeriod, movieRatings, movieGenres, genreNames, GENRES, GENRE_INTERACTIVE, genreFirst, GENRE_LIST, auditIdents, auditRatedKeys, auditMoves, noteMove, showtimesStaleNote, filmRuntime, yearCardYear, DATA_FLOWS, loadDataStatus, clockLabel, dataFlowHealth, showtimesUpdated, agoLabel as agoOf, filmHint, catalogFind, catalogOpen, catalogPeek, twFilmOfImdb, catalogKnow, catalogHit, type CatalogFilm, type CatalogCandidate, reportGenres, GENRE_NONE, posterOver, posterGiven, movieAboutOver, officialAbout, officialAboutFor, officialCinemasFor, looseSameFilm, type IdentOver, findGenreCandidates, findGenreCandidatesFor, noteGenreOver, baseTitle, type GenreCandidate, ratingTier, tomatoTier, popcornTier, popcornCount, addWatchPlan, duePlans, openPlans, planWhen, type WatchPlan, calEventTitle, enOf, loadSeats, seatTips, seatRowLabel, type SeatData, loadMacStatus, MAC_STATE, type MacStatus, type MacRow,
} from "./core";
import { inviteHeld, inviteHold, INVITE_CODE, mdY } from "./core";
import type { InviteInfo, InviteWho } from "./core";
import type { FeedRef, FeedSug, WallPoster, Gift, Activity, Profile, DiaryEntry, SocialCounts, Feedback, ReviewNote, MovieExtras, Ratings, Community, BoxOfficeItem, BoxSort, MovieEntry, SoonEntry, UpcomingFilm, FavMovie, FavRow, NotifyPrefs, NotifyKind, SyncData, GlobalHits, Festival, FestivalFilm, FestivalSession } from "./core";
import { setTabBar, setBackGuard, esc, GUIDE_ICONS, SHARE_ICON, onPullRefresh } from "./jsx";
import { cinemaNowId, CHAINS, INDIE, chainOf } from "./core";
import { nowLinkQuery, nowLinkRead, nowLinkTitle, NOW_SHOWS_MAX, type NowLink, type NowShow } from "./nowlink";
import { CHANGELOG, CHANGELOG_LATEST } from "./changelog";
// 日期欄：真正的日期輸入框透明地蓋在整列上。手機點下去就會開日曆；電腦版的瀏覽器只有點到小圖示才會開，所以點擊、按 Enter／空白鍵時自己叫它打開
const DATE_OPEN = "try{this.showPicker()}catch(e){}";
const DATE_KEY = "if(event.key==='Enter'||event.key===' '){event.preventDefault();try{this.showPicker()}catch(e){}}";
import type { TwMovie, TwMovieCinema, Format, LatLng, Hit } from "./core";

import { firstLine, stubStyleOf, stubHasOwn, STUB_PLAIN, STUB_PAPER, STUB_DIR, STUB_COLORS, STUB_NOTE_MAX, type StubSpec } from "./stub";
import { BADGES, BADGE_RULE, MONTH_RULE, THEMES, badgeOf, badgeSvg, monthBadge, themeOf } from "./badge";
interface Pick {
  cinema: Cinema;
  address: string;
  booking: string;
  sourceUrl: string;
  date: string; // 片單日期（營業日）
  movie: Movie;
  version: Version;
  time: string;
}

declare const APP_VERSION: string;
/** 網頁版（web/）編譯時為 true：行事曆改成下載 .ics 檔 */
declare const IS_WEB: boolean;
declare const RETIRED: boolean; // 這一份是不是已停止服務的 Scriptable 版（只顯示說明、帶到網頁版）

type View = () => string | Promise<string>;
const NOW_PAGE = 40; // 現正上映的清單先畫幾部（其餘快滑到底才接著畫）
/** 篩選列上的一顆膠囊：有 menu 的在下面彈出小選單，有 onTap 的自己處理（開一頁清單），都沒有的開同一個 id 的底部面板 */
type FiltPill = { id: string; text: string; on?: boolean; note?: string; onTap?: () => void; toggle?: boolean /* 開關（沒有選單、沒有箭頭） */; act?: { label: string; onTap: () => void } /* 選單最下面的一顆按鈕 */; menu?: { label: string; sub?: string; on: boolean; off?: boolean /* 灰的、不能選 */; onTap: () => void }[] };

/** 電影頁頂端要用的資料：預告／海報（x）、三大評分（r）、海報網址（p）、片刻評分（c：undefined 讀取中、false 讀不到） */
type Extras = { x: MovieExtras | null; r: Ratings | null; p: string; px: Promise<MovieExtras | null>; loading: boolean; c: Community | false | undefined; genres: string[] };
const POST_DRAFTS = 20;
const VIEWS_MAX = 20; // 一部片最多記幾次觀影（跟 web/social.js 一樣）
const NOTES_PER_FILM = 5; // 一部片一個人最多發幾則貼文（評分伺服器 worker/index.js 的 NOTES_PER_FILM） // 貼文草稿最多存幾篇（只存在這台裝置）
/** 個人頁顯示收藏：哪四種（編輯個人檔案的開關、個人頁的「收藏」區塊照這個順序） */
type FavPubKind = "m" | "c" | "i" | "p";
type FavPubOn = Partial<Record<FavPubKind, boolean>>;
/** 伺服器回的別人（或自己）開放的收藏 */
type FavPubData = { m?: { k: string; t: string; p?: string }[]; c?: { id: string; n: string }[]; i?: string[]; p?: { id: number; n: string; img?: string }[] };
/** 沒登入的個人頁：登入後能做的事（圖示、標題、一句說明） */
const ME_PERKS: [string, string, string][] = [
  ["notebook-pen", "記錄看過的片", "分數、貼文、哪天在哪看、跟誰一起看"],
  ["chart-column", "年度回顧", "一年看了幾部、最喜歡哪幾部，做成圖卡分享"],
  ["users", "追蹤片友", "看看大家最近在看什麼、給幾分"],
  ["smartphone", "換手機也在", "收藏、待看清單和設定跟著帳號走"],
];
/** 沒登入的個人頁上面的小插圖：三張散開的海報＋一顆星（顏色跟著主題色，深淺色都看得清楚） */
const ME_ART = '<svg viewBox="0 0 160 100" width="160" height="100"><g stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"><rect x="22" y="22" width="44" height="62" rx="6" transform="rotate(-12 44 53)" fill="var(--card)"/><rect x="94" y="22" width="44" height="62" rx="6" transform="rotate(12 116 53)" fill="var(--card)"/><rect x="56" y="12" width="48" height="68" rx="6" fill="var(--accent)" fill-opacity=".14"/></g><path d="M80 30l5.3 10.8 11.9 1.7-8.6 8.4 2 11.8L80 57.1l-10.6 5.6 2-11.8-8.6-8.4 11.9-1.7z" fill="#ffcc00" stroke="#e0a800" stroke-width="1.5" stroke-linejoin="round"/></svg>';
const FAV_PUB_KINDS: { id: FavPubKind; label: string; unit: string; icon: string }[] = [
  { id: "m", label: "電影", unit: "部", icon: "🎞" }, { id: "c", label: "影城", unit: "間", icon: "🎦" }, { id: "i", label: "發行商", unit: "家", icon: "🏢" }, { id: "p", label: "影人", unit: "位", icon: "👤" },
];
const RAIL_LABEL = { week: "本週新片", hot: "熱映中", off: "不顯示" } as const;
const RAIL_DESC = { week: "這星期上映的片，海報上標上映日", hot: "今天有場次、放映影城最多的片", off: "不放海報，搜尋框下面直接是找場次的入口" } as const;
const WEEK_MAX = 20; // 首頁「本週新片」最多列幾部（多的到「即將上映」看）
const FAV_HOME = 5; // 首頁「我的收藏」一種先列幾筆，其餘按「顯示全部」在原地展開
const sleep = (ms: number) => new Promise<void>((r) => Timer.schedule(ms, false, () => r()));
/** 影城名稱顯示用：來源名字裡的底線換成空格（澎湖昇恆昌_in89豪華影城）；資料比對照舊用原本的名字 */
const cinemaLabel = (n: string): string => String(n || "").replace(/_+/g, " ").replace(/\s+/g, " ").trim();
/** 更新內容一項的指紋（記哪些看過用；短字串就好，不用很嚴謹） */
const logHash = (t: string): string => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
/** 貼文輸入框空著時給的開頭範例（點了放進輸入框接著寫） */
const NOTE_STARTERS = ["最喜歡的是", "看完以後一直想到", "會推薦給喜歡"];

/** Google 日曆「新增活動」的編輯頁（網頁版）：內容先填好，使用者可以先改再儲存 */
function googleCalUrl(ev: CalendarEvent): string {
  const at = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const q = [["action", "TEMPLATE"], ["text", ev.title], ["dates", `${at(ev.startDate)}/${at(ev.endDate)}`], ["location", ev.location], ["details", ev.notes.slice(0, 1500)]];
  return "https://calendar.google.com/calendar/render?" + q.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
}

/** 網頁版在 iPhone／iPad 上（iPadOS 會自稱 Mac）：加入行事曆會跳出 Apple 行事曆的加入畫面 */
function webIOS(): boolean {
  const n = (globalThis as any).navigator, ua = String(n?.userAgent || "");
  return IS_WEB && (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (n?.maxTouchPoints || 0) > 1));
}

/** 網頁版是不是從主畫面開的（加到主畫面的 App） */
function webApp(): boolean {
  const w = globalThis as any;
  try { return IS_WEB && !!(w.__twa || w.navigator?.standalone || w.matchMedia?.("(display-mode: standalone)").matches); } catch (_) { return false; }
}
/** 網頁版加入行事曆的連結（要是真正的連結，iPhone 才不會把它當成不是使用者點的而擋掉）：
 *  主畫面 App（iPhone）：這台裝置上產生的行事曆檔＋下載，系統會跳出行事曆檔的預覽，按「加入行事曆」就存進去（另開瀏覽器畫面只會一片白）；
 *  iPhone 的 Safari：伺服器把這一場轉成行事曆檔，Safari 直接跳出加入畫面；其他裝置下載檔案 */
function icsLink(ev: CalendarEvent, server = false): Link {
  const ios = webIOS(), name = `${ev.title || "電影"}.ics`;
  const local = (globalThis as any).__icsUrl as ((e: CalendarEvent) => string) | undefined;
  if (!server && ios && webApp() && local) return { href: local(ev), download: name };
  const q = [["t", ev.title], ["s", String(ev.startDate.getTime())], ["e", String(ev.endDate.getTime())], ["l", ev.location], ["n", ev.notes.slice(0, 2000)]];
  return { href: String((globalThis as any).__api || "") + "/api/ics?" + q.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&"), download: ios ? undefined : name };
}
/** 主畫面 App（iPhone）的備案：切到 Safari 打開伺服器產生的行事曆檔（Safari 一定會跳出加入畫面）；x-safari-https:// 是 iOS 17 起切到 Safari 的寫法 */
function icsSafariLink(ev: CalendarEvent): Link | null {
  if (!webIOS() || !webApp()) return null;
  const loc = (globalThis as any).location;
  return { href: "x-safari-" + String(loc?.origin || "https://app.twmovietime.workers.dev") + icsLink(ev, true).href };
}
const googleLink = (ev: CalendarEvent): Link => ({ href: googleCalUrl(ev), blank: true });

async function currentCalendar(s: Settings): Promise<Calendar> {
  if (s.calendar) {
    try {
      return await Calendar.forEventsByTitle(s.calendar);
    } catch (_) {}
  }
  return await Calendar.defaultForEvents();
}

const LINK_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/></svg>';
const BELL = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/></svg>';
// 年度 16 格：預設的 16 個題目（順序就是圖上的順序）、可以換的其他題目、題目最多幾個字
type GridCell = { t: string; k: string };
const GRID_N = 16, GRID_TOPIC_MAX = 8, GRID_LAST = "年度最後一部";
const GRID_TOPICS = ["年度最佳", "最失望", "哭最慘", "笑最多", "看到睡著", "最被高估", "最被低估", "最想推坑", "戲院體驗最好", "最想重看", "配樂最好", "畫面最美", "看完最想討論", "最意外的驚喜", "最可怕", GRID_LAST];
const GRID_MORE = ["年度第一部", "最感動", "最燒腦", "最療癒", "演技最好", "最佳反派", "最佳動畫", "最佳國片", "最佳紀錄片", "最佳續集", "最好的影展片", "最想帶爸媽看", "適合一個人看", "最想進去住", "結局最好", "最想看續集"];
const SOCIAL_TAG = /^(reply|mention|follow|request|accepted|invite|social):/; // 社群那幾種推播（登入後由伺服器的通知清單負責，不重複列）
const ARROW_UP = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 4.5 12.5H9V20h6v-7.5h4.5z"/></svg>';
const ARROW_DOWN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20 4.5 11.5H9V4h6v7.5h4.5z"/></svg>';
const PLANE = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.5 3 3 10.2l7.4 3.1L21.5 3z"/><path d="m21.5 3-6.4 18-4.7-7.7"/></svg>';
const UP_ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5"/></svg>';
/** 貼文清單上的一則（伺服器的 list posts）：哪部片、那一則的內容、留言數 c、推噓合計 p */
type PostRow = { k: string; fid?: string; title: string; id: number; x: string; sp: number; s: number; at: number; p: number; c: number; ed?: number; hidden?: number; priv?: number; ph?: string[] };
const BUBBLE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20l1.2-4.2A8.5 8.5 0 1 1 20.5 11.5z"/></svg>';
const MAG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20.5 20.5"/></svg>';
const PERSON_ADD = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="8" r="3.6"/><path d="M3 20a7 7 0 0 1 14 0"/><path d="M19 7v6M16 10h6"/></svg>';
/** 頁面最上面那一行小字放不下太多：排行的說明（「上映中 118 部｜最新上映在前｜車庫娛樂發行」）只留放得下的前幾段，
 *  完整的那一句清單上方的區段標題還會再寫一次 */
function barSub(title: string): string {
  const parts = title.split("｜"), out: string[] = [];
  const w = (t: string) => Array.from(t).reduce((n, ch) => n + (ch.charCodeAt(0) > 0x2e7f ? 2 : 1), 0);
  for (const x of parts) { if (out.length && w([...out, x].join("｜")) > 34) break; out.push(x); }
  return out.join("｜");
}
/** 修正資料頁「片刻目前顯示的是」的評分摘要：IMDb 7.8・番茄 92%・爆米花 88% */
function rateLine(r: Ratings | null | undefined): string {
  if (!r) return "";
  return [r.imdb && rateShown("imdb") ? `IMDb ${r.imdb.score.toFixed(1)}` : "", r.tomato && rateShown("tomato") ? `番茄 ${r.tomato.score}%` : "", r.popcorn && rateShown("popcorn") ? `爆米花 ${r.popcorn.score}%` : ""].filter(Boolean).join("・") || "沒有評分";
}
/** 用量頁的收藏統計：順序跟首頁、設定頁的收藏一樣（影城、電影、影人、發行商） */
const FAV_STATS: ["cinemas" | "movies" | "people" | "issuers", string, string][] = [["cinemas", "影城", "間"], ["movies", "電影", "部"], ["people", "影人", "位"], ["issuers", "發行商", "家"]];
/** 影人功能的示範：每一步打亮畫面上的一個地方（sel：目前這一頁裡的選擇器；fixed = 不跟著頁面捲動的元件），tap = 加一個「點這裡」的動畫 */
/** 放映廳圖上十個座位的位置（圖寬、圖高的百分比）：先坐後面一排、再坐前面一排，由左到右。換了 invite-hall.jpg 要一起改 */
const HALL_SEATS: [number, number][] = [[20.5, 52.6], [34.9, 53.4], [50, 53.7], [65.2, 53.4], [79.5, 52.6], [16.7, 65.2], [32.9, 66.3], [50, 66.7], [67.1, 66.3], [83.3, 65.2]];
/** 會員功能（圖示、名稱、一句說明） */
const INVITE_PERKS: [string, string, string][] = [
  ["circle-user", "會員外框", "一圈光繞著頭像，寫上你加入的年份"],
  ["image", "會員圖卡", "分享圖卡多三款：膠卷、拍立得、燈箱"],
  ["chart-column", "觀影總覽", "歷年看過的片合在一起看，不只看一年"],
  ["palette", "主題色", "換一張椅子，整個 App 跟著換顏色"],
  ["ticket", "典藏紀念票", "觀影紀念票多一款黑底燙金"],
];
/** 主題色：滿 3 位（或會員）可以換；顏色在 src/ui.ts 的 [data-theme]，椅子圖 /member-seats.webp 五張排一排 */
const APP_COLORS: [string, string][] = [["blue", "片刻藍"], ["red", "絨布紅"], ["corn", "爆米花"], ["plum", "午夜紫"], ["green", "墨綠"]];
/** 套用主題色（空的 = 片刻藍）：另外存一份在 localStorage，開機時馬上套（web/shim.ts），不會先閃一下藍色 */
const themeApply = (t?: string): void => {
  const G = globalThis as any, el = G.document && G.document.documentElement; if (!el || !IS_WEB) return;
  if (t && t !== "blue") el.dataset.theme = t; else delete el.dataset.theme;
  try { if (t && t !== "blue") G.localStorage.setItem("ms:theme", t); else G.localStorage.removeItem("ms:theme"); } catch (_) {}
};
/** 疊在圖片上的字用的思源黑體（跟分享圖卡同一套字型檔）：打開這些頁面才下載，而且只下載用到的那幾塊 */
const imgFont = (): void => {
  const D = (globalThis as any).document; if (!IS_WEB || !D) return;
  for (const f of ["nst", "nst9"]) if (!D.getElementById("f-" + f)) { const l = D.createElement("link"); l.id = "f-" + f; l.rel = "stylesheet"; l.href = `/fonts/${f}.css`; D.head.appendChild(l); }
};
const MEMBER_TONES: ["film" | "polaroid" | "light", string][] = [["film", "膠卷"], ["polaroid", "拍立得"], ["light", "燈箱"]];
/** 解鎖導覽的五頁（跟 INVITE_PERKS 同一個順序） */
const UNLOCK: [string, string][] = [
  ["會員外框", "有一圈光繞著你，不想放可以關掉。"], ["會員圖卡", "膠卷、拍立得、燈箱，分享時多三款能選。"], ["觀影總覽", "看了幾年電影，一次全部攤開。"],
  ["主題色", "挑一張椅子，按鈕、連結、標籤一起換。"], ["典藏紀念票", "在影城看過的每一場，都能換成這一款。"],
];
interface Overview { films: number; years: [string, number][]; places: [string, number][]; people: [string, number][]; days: number[]; undated: number; avg: string }
/** 觀影總覽要的數字：部數算不同的片（同一年看兩次算一部），影城、片友、星期算每一次 */
function overviewOf(list: DiaryEntry[]): Overview {
  const ys: Record<string, number> = {}, ps: Record<string, number> = {}, ws: Record<string, number> = {}, days = [0, 0, 0, 0, 0, 0, 0]; let undated = 0;
  for (const e of list) {
    const vs = viewingsOf(e), years = new Set<string>();
    for (const v of vs) {
      if (/^\d{4}-\d{2}/.test(v.seen)) years.add(v.seen.slice(0, 4));
      if (/^\d{4}-\d{2}-\d{2}$/.test(v.seen)) days[new Date(v.seen + "T00:00:00Z").getUTCDay()]++;
      if (/^c\|/.test(v.loc || "")) { const c = cinemaLabel(locText(v.loc!)); ps[c] = (ps[c] || 0) + 1; }
      for (const w of v.w || []) ws[w.name] = (ws[w.name] || 0) + 1;
    }
    if (!years.size) undated++;
    years.forEach((y) => { ys[y] = (ys[y] || 0) + 1; });
  }
  const top = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const first = Object.keys(ys).sort()[0], last = Object.keys(ys).sort().pop(), years: [string, number][] = [];
  if (first && last) for (let y = Number(first); y <= Number(last); y++) years.push([String(y), ys[y] || 0]); // 中間沒看的年份也留一格
  const rated = list.filter((e) => e.s > 0);
  return { films: list.length, years, places: top(ps), people: top(ws), days, undated, avg: rated.length ? (rated.reduce((a, e) => a + e.s, 0) / rated.length).toFixed(1) : "" };
}
/** 還不是會員時，導覽裡的示範數字 */
const OV_SAMPLE: Overview = { films: 128, years: [["2022", 14], ["2023", 21], ["2024", 26], ["2025", 31], ["2026", 36]], places: [["台北信義威秀影城", 41]], people: [["小美", 17]], days: [3, 1, 1, 2, 3, 9, 6], undated: 0, avg: "" };
/** 朋友打開邀請連結時看到的三個重點 */
const INVITE_WHY: [string, string, string][] = [
  ["search", "查全台影城的場次", "選好直接加到行事曆"],
  ["notebook-pen", "記下看過的電影", "分數、心得、特典、跟誰看"],
  ["message-circle", "看片友怎麼說", "有雷的會先蓋住"],
];
const INVITE_TOUR = [
  { sel: ".me-inv", tap: 1, title: "邀請朋友一起用片刻", text: "把連結傳給朋友，他登入、取好暱稱，就會坐進你的放映廳。" },
  { sel: ".me-inv", title: "坐滿 10 位成為會員", text: "會員多了頭像外框、圖卡款式、主題色這些功能，不用付費。" },
];
/** 現在是不是在別的 App 的內建瀏覽器裡（Google 不讓人在裡面登入）：回傳那個 App 的名字，不是就空字串 */
const inAppName = (): string => {
  const ua = String((globalThis as any).navigator?.userAgent || "");
  return /\bLine\//i.test(ua) ? "LINE" : /Barcelona/.test(ua) ? "Threads" : /Instagram/.test(ua) ? "Instagram" : /FBAN|FBAV/.test(ua) ? "Facebook" : "";
};
type ProfileDraft = { name: string; color: string; emoji: string; ph: string; bio: string; th: string; ig: string; tw: string; pub: boolean; fp?: FavPubOn; iv?: string /* 自己填的邀請代號 */ };
const PEOPLE_TOUR = [
  { sel: ".cr", title: "簡介多了演職員", text: "導演、監製、編劇和演員現在都列在簡介下面。" },
  { sel: ".cr-n", tap: 1, title: "點名字看作品", text: "點任何一位的名字，看他參與過的其他電影；在他的頁面按 ♥ 就能收藏。" },
  { sel: ".tabbar button", fixed: 1, title: "在首頁找影人", text: "首頁的搜尋框可以直接搜尋影人；「收藏影人」會列出他們的新片，也能在那裡管理收藏。" },
];
/** 徽章的示範 */
const BADGE_TOUR = [
  { sel: ".bdg-row", title: "寫貼文可以拿徽章", text: "寫下第一則貼文就有一枚，寫滿 5 部片再一枚，還會多一種圖卡配色和海報票。" },
  { sel: ".bdg-row", tap: 1, title: "點開看怎麼拿", text: "裡面寫每一枚還差幾部，也可以選暱稱旁邊要放哪一枚。" },
];
/** 伺服器回的自己的徽章（web/social.js 的 badges） */
interface BadgeData { n: number; got: string[]; nu: string[]; show: string; five: DiaryEntry[]; nth: Record<string, number>; gat: Record<string, number>; mon?: MonthNow; mgot?: { id: string; at: number; f: MonthFilm[] }[] }
interface MonthFilm { k: string; title: string; seen: string; at: number }
/** 這個月的主題（web/month.js 的 monthNow）：soon = 還沒開始；left = 還有幾天；f = 這個月已經算進去的片 */
interface MonthNow { m: string; th: string; need: number; n: number; soon?: number; left?: number; f: { k: string; title: string }[] }
const MONTH_TOUR = [
  { sel: ".mon-row", title: "每個月有一個主題", text: "這個月寫 2 部主題的片，就拿到當月限定的徽章和一張雙片票。" },
  { sel: ".mon-row", tap: 1, title: "點開看哪些片算", text: "上映中的可以直接看場次，看過還沒寫的可以直接寫。" },
];
const CARD_TOUR = [
  { sel: ".fav.share", tap: 1, title: "分享可以做成圖卡", text: "點分享、選「分享圖卡」：整張海報配上片刻的連結，可以直接發限時動態。" },
  { sel: ".fav.share", title: "對話框可以自己寫", text: "圖上的對話框可以帶你這部片的貼文，也可以留白，到限時動態再寫字上去。" },
];
/** 記一筆的示範 */
const RECORD_TOUR = [
  { sel: ".lg-score", title: "四樣都選填", text: "分數、這次看過、貼文、特典，可以只記一樣。" },
  { sel: ".lg-seen", title: "這次看過", text: "哪一天、在哪裡、跟誰看。同一部片可以記很多次。" },
  { sel: ".bar-save", title: "填好按這裡，一次存好", text: "有寫貼文會變成「發佈」，貼文會出現在討論區。" },
];
/** 評分卡四顆按鈕的示範（第三步要這部片已經有紀錄才有） */
const LOG_TOUR = [
  { sel: ".cm-card .act4", title: "看完一部片可以留四樣東西", text: "評分、記看過、寫貼文、記特典，想記哪樣按哪樣。" },
  { sel: ".cm-card .act4-b", tap: 1, title: "分數點了就存", text: "第一顆是分數，點了就存。其他三顆會開一頁，填好按右上角。" },
  { sel: ".cm-card .cm-mine", title: "記過的都在這裡", text: "點這一列看這部片的全部紀錄，要改、要刪也從這裡進去。" },
];
/** 第二顆按鈕要不要寫「再記一次」：只標過看過、什麼都沒填的還是寫「記看過」（按了是補在那一次） */
const viewAgain = (vs: Viewing[]): boolean => vs.length > 1 || (vs.length === 1 && (/^\d{4}-/.test(vs[0].seen) || !!vs[0].loc || vs[0].w.length > 0));
/** 特典類型的線條圖示 */
const giftIcon = (kind: string): string => (kind === "poster" ? "image" : kind === "card" ? "ticket" : "gift");
/** 「看完的感覺」先列的 7 個，其他按「更多」 */
const TAGS_FIRST = ["funny", "tears", "brainy", "tense", "healing", "credits", "bigscreen"];
const GIFT_PAGE = 60; // 特典清單一次畫幾件
/** 特典收藏的排法：結尾的 - 是反過來排。第一個是預設 */
const GIFT_SORTS: { id: string; label: string }[] = [
  { id: "got-", label: "領取日期：新到舊" }, { id: "got+", label: "領取日期：舊到新" },
  { id: "add-", label: "加入時間：新到舊" }, { id: "add+", label: "加入時間：舊到新" },
  { id: "title+", label: "片名：順序" }, { id: "title-", label: "片名：倒序" },
];
/** 回報場次有誤：是什麼問題。need = 這一種一定要寫補充說明（沒寫時的提示）；hint = 補充說明那一格的提示字 */
const SHOW_REP_WHY: { id: string; label: string; hint: string; need?: string }[] = [
  { id: "gone", label: "場次不存在／已取消", hint: "例如：官網今天沒有這一場" },
  { id: "time", label: "時間不對", hint: "正確的時間是？", need: "請在補充說明寫正確的時間" },
  { id: "ver", label: "廳別或版本不對", hint: "正確的廳別或版本是？（例如 IMAX、日文版）" },
  { id: "miss", label: "少了場次", hint: "少了哪一場？（廳別和時間）", need: "請在補充說明寫少了哪一場" },
  { id: "none", label: "這間影城沒有上映", hint: "例如：官網沒有這部片" },
  { id: "other", label: "其他", hint: "請描述問題", need: "請在補充說明描述問題" },
];
/** 片單、貼文清單的排法：結尾的 - 是反過來排。第一個是預設（伺服器給的順序：最近記錄的在前） */
const DIARY_SORTS: { id: string; label: string }[] = [
  { id: "add-", label: "記錄時間：新到舊" }, { id: "add+", label: "記錄時間：舊到新" },
  { id: "seen-", label: "看過日期：新到舊" }, { id: "seen+", label: "看過日期：舊到新" },
  { id: "score-", label: "分數：高到低" }, { id: "score+", label: "分數：低到高" },
  { id: "title+", label: "片名：順序" }, { id: "title-", label: "片名：倒序" },
];
/** 貼文清單的排法（跟片單共用同一個設定；片單才有的那幾種在貼文這邊當成發文時間） */
const POST_SORTS: { id: string; label: string }[] = [
  { id: "add-", label: "發文時間：新到舊" }, { id: "add+", label: "發文時間：舊到新" },
  { id: "score-", label: "分數：高到低" }, { id: "score+", label: "分數：低到高" },
  { id: "title+", label: "片名：順序" },
];
/** 版本標籤：特別場這類場次種類畫成有底色的小標籤，其餘照原本的字（tidyLabel） */
function verLabel(label: string): string {
  const [ev, rest] = labelEvent(tidyLabel(label));
  return ev ? <span class="ev-wrap">{rest ? <span>{esc(rest)}</span> : null}<span class="ev-tag">{esc(ev)}</span></span> : esc(tidyLabel(label));
}

/** 在 iPhone App（Capacitor 殼）裡嗎 */
const inShell = (): boolean => !!(globalThis as any).__shell;
/** 登入有 Apple、Google 兩種，按下去才選（loginView），所以按鈕只寫「登入」 */
const LOGIN = (): string => "登入";
interface LoginWays { main: "apple" | "google"; google: boolean; apple: boolean }

/** 記一筆裡還沒送出的一件特典：b 送給伺服器的內容、label／sub 清單上的字、src 小圖。ids／ok 見 PostDraft */
/** 改某一次觀影：from 原本的樣子、to 改後的樣子（刪除時沒有），nf／nt = 送出前各有幾筆一樣的。
 *  伺服器改完會重新排序，回應沒收到時不能照「第幾次」重送（會改到別次），要靠這個認 */
type SeenOne = { seen: string; loc: string; w: string[] };
type SeenFix = { from: SeenOne; to?: SeenOne; nf: number; nt: number; label: string; tv?: string };
type JoinGift = { b: Record<string, unknown>; label: string; sub: string; src: string; ids?: Gift["id"][]; ok?: 1 };
/** 記一筆（和編輯貼文）正在寫的內容；存成草稿的也是這個格式（前面那幾個欄位跟舊草稿一樣） */
interface PostDraft {
  title: string; release?: string;
  s: number; had: number; // 現在選的分數、原本的分數
  x: string; sp: boolean; ph: string[]; // 貼文：內文、有沒有雷、照片
  sent: string; sentId: number; // 已經發出去的那段字和那一則的編號（後面的照片沒附成功時，不會再發一次）
  loc: string; seen: string; w: string[]; // 這次看過
  priv?: boolean; // 只有自己看得到：有動過才有值
  mode?: "new" | "last" | "note"; // 舊草稿才有：又看了一次／補充上次／只發心得
  tv?: "new" | "last" | { seen: string; loc: string }; // 使用者選的：記成新的一次、補在最近那一次、補在這一次；沒選照 recAim 的規則
  hold?: { seen: string; loc: string; w: string[] }; // 舊的「只發心得」草稿裡填過的觀影資料：先收著
  gifts: JoinGift[];
  editId?: number; x0?: string; sp0?: boolean; ph0?: string[]; // 編輯既有的一則
  did?: string; at?: number; // 從草稿接著寫：那一篇的編號、存的時間
  // 送出時逐步記下來的：ok 哪幾塊存好了（畫面上寫的字）；tryV／tryX／gifts[].ids 是送出前的樣子，回應沒收到時拿來認那一筆其實存進去了沒有
  ok?: { v?: string; s?: string; priv?: 1; p?: 1 };
  tryV?: { seen: string; loc: string; w: string[]; n: number };
  tryE?: SeenFix; // 補在舊的那一次：原本的樣子和改後的樣子
  tried?: boolean; // 失敗過：再送之前一定重讀，不用手上那份舊的
  tryX?: { x: string; ids: number[] };
  // 以下不存進草稿
  base?: string; foc?: boolean; pops?: number; plan?: WatchPlan;
  from?: "plus" | "card" | "watch" | "again" | "post" | "draft";
  op?: { v?: boolean; p?: boolean; g?: boolean };
  fail?: { at: "v" | "s" | "priv" | "g" | "p"; msg: string; pre?: boolean /* 送出前就檢查到的 */ };
}
/** 這部片原本的紀錄（記一筆用） */
interface RecMine { e: DiaryEntry | null; had: number; gifts: number; posts: number; full: boolean; tags: number; pub: boolean; named: boolean }
const BLANK_DRAFT = (): PostDraft => ({ title: "", s: 0, had: 0, x: "", sent: "", sentId: 0, sp: false, loc: "", seen: "", w: [], ph: [], gifts: [] });
/** 送給伺服器的一件（或好幾件）特典 */
type GiftBody = { m: string; title: string; kind: string; size: string; hall: string; name: string; cinema: string; d: string; imgs: string[]; imdb: string; share?: boolean };
/** 特典表單正在填的內容：keep 是重畫前欄位的樣子，load 海報牆讀了沒，ids／sent 是送出前有哪幾件、上一次送了什麼（沒收到回應時才不會存成兩件） */
interface GiftDraft { key: string; imdb: string; wall: WallPoster[]; err: string; tmdb: number; keep: Record<string, string> | null; shared: { url: string; name: string }[]; own: Record<string, boolean>; load: "" | "ing" | "ok"; fail: string; why: number; open: boolean; more: boolean; ids?: Gift["id"][]; sent?: GiftBody }
/** 畫面上所有欄位現在的值（背景重畫前先記下來，打到一半的字才不會不見） */
const formVals = (): Record<string, string> | null => {
  try { const out: Record<string, string> = {}; (globalThis as any).document.querySelectorAll("#root input[name],#root select[name],#root textarea[name]").forEach((x: any) => { out[x.name] = x.value; }); return out; } catch (_) { return null; }
};
/** 特典表單怎麼開：join = 從記一筆進來（右上角是「加入」，只帶回去、按那一頁的按鈕才一起存），cinema／seen 帶好領取影城、日期，noSeen = 看過由記一筆決定，不寫「也會記成看過」 */
interface GiftOpts { seen?: string; release?: string; edit?: Gift; detail?: boolean; cinema?: string; noSeen?: boolean; join?: (g: JoinGift) => void }
/** 觀影表單正在改的那一次：b 是原本的內容 */
interface ViewDraft { i: number; seen: string; loc: string; w: string[]; b?: { seen: string; loc: string; w: string[]; only: boolean; label: string }; sure?: boolean; err?: string; tried?: SeenFix }
class App {
  ui = new UI();
  stack: View[] = [];
  settings: Settings = { favorites: [], ads: 10 };
  cinemas: Cinema[] = [];
  calendarName = "";
  // 確認頁可調整的欄位
  runtime = 0;
  seat = "";
  seatAll = false; // 影廳／座位頁：各廳的座位建議展開了沒（預設只顯示這場那一廳）
  seatData: SeatData | null = null; // 影廳座位建議（確認行程頁讀，最多等 1.5 秒）
  loadingText = "讀取中…";

  go(view: View, loading = "讀取中…") {
    if (this.rateDepth && this.stack.length < this.rateDepth) this.rateClose(); // 展開十格的那一頁已經離開了
    this.loadingText = loading; this.leaveAsk = ""; this.noteDelAsk = null; this.draftDelAsk = ""; this.cardMenu = "";
    this.stack.push(view);
  }
  // ── 底部分頁：首頁／電影／影城／設定，各自是一個根畫面；點目前的分頁會回到該分頁的根
  tab = "home";
  pageRoute = ""; // 最上面那一頁怎麼開回來（跟分享連結一樣的參數；空的 = 開不回來）
  restoring = false; // 換新版後正在開回原本那一頁（分享連結的計次、提示都不算）
  /** 網頁版多一個「社群」（追蹤對象的動態、通知、找人）；其他版本沒有帳號，不顯示 */
  get TABS(): { id: string; label: string; icon: string }[] {
    return [
      { id: "home", label: "首頁", icon: "house" },
      { id: "movies", label: "電影", icon: "film" },
      { id: "cinemas", label: "影城", icon: "building" },
      ...(this.sync() ? [{ id: "activity", label: "社群", icon: "people" }] : []),
      // 網頁版：最右邊是自己的大頭貼＝我的個人頁（設定從個人頁右上角的齒輪進去，使用者定的）
      this.sync() ? { id: "me", label: "個人頁", icon: "avatar" } : { id: "settings", label: "設定", icon: "gear" },
    ];
  }
  unread = 0; // 還沒看過的社群通知有幾筆
  devUnread = 0; // 這台收到、還沒看過的推播有幾則（社群的不算，免得跟上面重複）
  lastTabTap = { id: "", at: 0 }; // 上一次點的是哪個頁籤、什麼時候（用來認「連點兩下」）
  /** 點下面的頁籤。連點同一個兩下（0.6 秒內）＝重新整理：整頁重新載入，資料重抓，有新版也會順便換上，並回到同一個頁籤 */
  tapTab(id: string) {
    const now = Date.now();
    const twice = IS_WEB && this.lastTabTap.id === id && now - this.lastTabTap.at < 600;
    this.lastTabTap = { id, at: now };
    if (twice) {
      const G = globalThis as any;
      try { G.sessionStorage.setItem("ms:reload-tab", id); } catch (_) {}
      this.ui.toast("重新整理中…").catch(() => undefined);
      G.setTimeout(() => (G.__reloadKeep ? G.__reloadKeep() : G.location.reload()), 150);
      return;
    }
    this.switchTab(id);
  }
  switchTab(id: string) {
    // 網頁版沒有「設定」頁籤：設定在「我的個人頁」右上角，要開設定就疊在個人頁上面（按返回回到個人頁）
    if (id === "settings" && this.sync()) { this.tab = "me"; this.leaveAsk = ""; this.diaryTab = "mine"; this.diaryMem = null; this.diaryUndated = false; this.loadingText = "讀取中…"; this.stack = [() => this.diaryView(false, true), () => this.settingsView()]; return; }
    if (id === "me") { this.diaryTab = "mine"; this.diaryMem = null; this.diaryUndated = false; }
    this.tab = id; this.leaveAsk = ""; this.noteDelAsk = null; this.draftDelAsk = ""; this.cardMenu = ""; this.comboAsk = null;
    if (id === "activity") { this.feedMem = this.postsMem = null; this.fcEntry = null; } // 點進社群頁籤：動態重讀
    const root: Record<string, [View, string]> = {
      home: [() => this.homeView(), "讀取中…"],
      movies: [() => this.movieListView(), "讀取電影清單…"],
      cinemas: [() => this.citiesView(), "讀取中…"],
      settings: [() => this.settingsView(), "讀取中…"],
      activity: [() => this.activityView(), "讀取中…"],
      me: [() => this.diaryView(false, true), "讀取個人頁…"],
    };
    const [view, loading] = root[id] || root.home;
    this.loadingText = loading;
    this.stack = [view];
  }
  back() {
    this.leaveAsk = ""; this.noteDelAsk = null; this.draftDelAsk = ""; this.cardMenu = ""; // 確認框開著就離開：不留到下次進這一頁
    if (this.stack.length > 1) this.stack.pop();
  }
  home() {
    this.stack = [this.stack[0]];
  }

  // ── 事件迴圈 ──
  // 背景查 GitHub 上的最新版本（首頁顯示是否為最新版）
  latest: Promise<{ latest: string; isLatest: boolean } | null> = this.checkVersion();
  latestAt = Date.now();
  /** 最新版本是多少。網頁版問的是自己網站現在上線的版本（重新整理就會拿到的那一版），不是 GitHub 上的 */
  checkVersion(): Promise<{ latest: string; isLatest: boolean } | null> {
    if (!IS_WEB) return checkLatest(APP_VERSION);
    if ((globalThis as any).__shell) return Promise.resolve({ latest: APP_VERSION, isLatest: true }); // App 版跟著 App 更新，不提醒重新整理
    return (async () => {
    try {
        // version.json 是靜態檔（不經過 Worker、不算請求額度）；沒有這個檔時退回 /api/version
        let r = await (globalThis as any).fetch("/version.json?t=" + Date.now(), { cache: "no-store" });
        if (!r.ok) r = await (globalThis as any).fetch("/api/version?t=" + Date.now(), { cache: "no-store" });
        const latest = String((await r.json()).version || "");
        if (!latest) return null;
        const num = (v: string) => Number(v.replace(/\D/g, "")) || 0;
        return { latest, isLatest: num(APP_VERSION) >= num(latest) };
      } catch (_) {
        return null;
      }
    })();
  }

  async run() {
    this.settings = await loadSettings();
    themeApply(this.settings.theme);
    await this.syncStart().catch(() => undefined);
    // 更新內容：第一次使用的人沒有「舊版」可以比，直接當成看過，不亮紅點
    if (!settingsStored && this.settings.seenLog === undefined) { this.settings.seenLog = CHANGELOG_LATEST; this.settings.seenLogItems = CHANGELOG.length ? CHANGELOG[0].items.map((it) => logHash(it.text)) : []; }
    setTabBar(() => ({ active: this.tab, items: this.TABS.map((t) => (t.id === "me" ? { ...t, html: this.tabAvatar() } : t)).map((t) => (((t.id === "settings" || t.id === "me") && this.logUnread()) || (t.id === "home" && this.unread + this.devUnread > 0) ? { ...t, dot: true } : t)), onTap: (id) => this.tapTab(id) }));
    setBackGuard(() => this.stack.length > 1);
    onEntryWrite((k, title) => this.watchDone(k, title));
    this.go(() => this.homeView(), "讀取影城清單…");
    // 換新版自動重新整理之前記下的「在哪一頁」（web/shim.ts 的 __reloadKeep）：開回那個頁籤、那一頁，網址上的參數不再處理
    const back = IS_WEB ? ((globalThis as any).__restoreJob as { route: string } | null) || null : null;
    // 從通知點進來（?tab=soon／?tab=fest）：直接開電影分頁的那一類
    const startTab = IS_WEB && !back ? (/[?&]tab=(soon|fest|activity|social|adminfb|admin|year|log|now|past|diary|notify|feedback)\b/.exec(String((globalThis as any).location?.search || "")) || [])[1] : "";
    // 點推播打開的（背景程式在網址後面加了 &nt=通知的種類）：跟在通知頁點那一則一樣，下面的 startTab／分享連結就不再處理
    const pushTag = IS_WEB && !back ? (() => { const m = /[?&]nt=([^&]*)/.exec(String((globalThis as any).location?.search || "")); try { return m ? decodeURIComponent(m[1]) : ""; } catch (_) { return ""; } })() : "";
    if (startTab && !pushTag) this.openLink(startTab);
    // 管理金鑰登入入口：不放在畫面上（一般使用者不會看到），用網址 ?admin-key 開啟輸入框。
    // 只是「開輸入框」，真正的認證還是靠伺服器的密鑰 ADMIN_KEY，沒設一樣進不去；開完就把參數從網址拿掉
    if (IS_WEB && /[?&]admin-key\b/.test(String((globalThis as any).location?.search || ""))) {
      try { const L = (globalThis as any).location, H = (globalThis as any).history; H.replaceState(null, "", L.pathname); } catch (_) {}
      this.switchTab("settings");
      if (!signedIn()) (globalThis as any).setTimeout(() => this.adminKeyLogin().catch(() => undefined), 300);
    }
    // 連點頁籤重新整理之後：回到剛才那個頁籤
    if (IS_WEB) { try { const G = globalThis as any; const t = G.sessionStorage.getItem("ms:reload-tab"); if (t) { G.sessionStorage.removeItem("ms:reload-tab"); if (/^(movies|cinemas|settings|activity|me)$/.test(t)) this.switchTab(t); } } catch (_) {} }
    // 登入的人：開機時看一下有沒有新通知（頁籤上的紅點），不等它
    this.pushSync(); // 有開通知的話：讓通知伺服器知道這台登入的是誰、設定是不是最新的
    if (IS_WEB) useFavPing(this.settings); // 用量統計：這台有收藏哪幾種（只有「有沒有」）
    if (IS_WEB) { // 用量統計：今天從主畫面還是瀏覽器打開、哪一種裝置（iPad 新版會說自己是 Mac，用觸控點數認；g = Google Play 的 Android App）
      const nv = (globalThis as any).navigator || {}, ua = String(nv.userAgent || "");
      const plat = (globalThis as any).__twa ? "g" : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && Number(nv.maxTouchPoints) > 1) ? "i" : /Android/.test(ua) ? "a" : "p";
      useOpenPing(webApp(), plat);
      // 上次用的時候暫存存不下過（瀏覽器空間滿了、整批清掉重存）：回報一次，看哪種手機常發生
      try { const ls = (globalThis as any).localStorage; if (ls.getItem("ms:lsfull")) { ls.removeItem("ms:lsfull"); useFullPing(plat); } } catch (_) {}
    }
    if (this.settings.noticeSeen === undefined) { this.settings.noticeSeen = Date.now(); saveSettings(this.settings); } // 第一次有鈴鐺：之前收過的都當看過
    const peek = () => { if (signedIn()) social<{ user: Profile | null; counts: SocialCounts; admin?: boolean; unread?: number }>("me").then((d) => { this.meMem = { at: Date.now(), data: d }; this.meKeep(d.user, d.admin); this.setUnread(d.unread || 0); }, () => undefined); else this.setUnread(0); this.peekLog().catch(() => undefined); };
    peek();
    if (IS_WEB) this.homeExtras().catch(() => undefined);
    // 從背景切回來：再看一次有沒有新通知（頁籤紅點、主畫面圖示上的數字），最多半分鐘一次
    onPullRefresh(pullRefresh); // 電影頁、影城頁、影人頁往下拉：清掉手機上記的場次、影人資料，重畫時重讀
    if (IS_WEB) { try { let last = Date.now(); const D = (globalThis as any).document; D.addEventListener("visibilitychange", () => { if (D.visibilityState !== "visible") return; if (expireShowtimes()) this.ui.refresh().catch(() => false); /* 放了一陣子再切回來：場次資料重讀，這一頁重畫 */ if (Date.now() - last > 30e3) { last = Date.now(); peek(); } }); } catch (_) {} }
    if (back) await this.openBack(back.route).catch(() => undefined);
    else if (pushTag) await this.openPush(String((globalThis as any).location?.search || ""), pushTag).catch(() => undefined);
    else await this.openShared().catch(() => undefined);
    // App 開著的時候點推播：背景程式把通知轉過來（不重新載入整頁），這裡換到那一頁。回一聲「收到」，背景程式就不用再叫整頁重新載入
    if (IS_WEB) {
      // iOS App：點通知由原生那一端轉過來（web/shim.ts 的 pushNotificationActionPerformed）
      (globalThis as any).__openPush = (url: string, tag: string) => {
        this.openPush(String(url || "/"), String(tag || "")).catch(() => undefined).then(async () => {
          for (let i = 0; i < 20; i++) { if (await this.ui.refresh(true).catch(() => false)) return; await sleep(250); }
        });
      };
      { const pend = (globalThis as any).__pushPending; if (pend) { (globalThis as any).__pushPending = null; (globalThis as any).__openPush(pend.url, pend.tag); } }
      try {
        const sw = (globalThis as any).navigator?.serviceWorker;
        if (sw) sw.addEventListener("message", (ev: any) => {
          const d = ev && ev.data;
          if (!d || d.type !== "open-push") return;
          try { if (ev.ports && ev.ports[0]) ev.ports[0].postMessage("ok"); } catch (_) {}
          this.openPush(String(d.url || "/"), String(d.tag || "")).catch(() => undefined).then(async () => {
            for (let i = 0; i < 20; i++) { if (await this.ui.refresh(true).catch(() => false)) return; await sleep(250); } // 正在讀上一頁：等它畫完再換
          });
        });
      } catch (_) {}
    }
    if (this.inviteBack) {
      // 從邀請連結登入回來：還沒取暱稱就接著取（取好才算入座）；這個帳號早就有暱稱的不算邀請，直接看邀請人的個人頁
      this.inviteBack = false;
      const code = inviteHeld(), who = await social<InviteWho>("invite-who", { code }).catch(() => null);
      this.switchTab("me");
      if (who && who.had) { inviteHold(""); this.go(() => this.profileView(who.user.name), "讀取個人頁…"); this.ui.toast("已登入").catch(() => undefined); }
      else { this.profileDraft = null; this.pfHist = null; this.go(() => this.profileEditView(null, true, true)); }
    } else if (this.followedAfterLogin) {
      // 為了追蹤某個人才登入的：回到他的個人頁，再帶去取暱稱（設過或按過稍後再說就不問）
      const who = this.followedAfterLogin;
      this.switchTab("settings"); this.go(() => this.profileView(who), "讀取個人頁…");
      this.ui.toast(`已登入，並追蹤了 ${who}`).catch(() => undefined);
      this.installAfterLogin();
      await this.askNickname().catch(() => undefined);
    } else if (this.linkBackTo) { this.linkBackTo = false; this.switchTab("settings"); this.go(() => this.syncView()); // 剛連結另一種登入回來
    } else if (this.syncNote) { this.switchTab("settings"); this.go(() => this.syncView()); if (signedIn()) this.installAfterLogin(); } // 剛從 Google 登入回來：直接到同步那一頁看結果
    // 網頁版的新手引導（從分享連結、通知點進來的不打擾，只在停在首頁時才出現）
    if (IS_WEB && this.tab === "home" && this.stack.length === 1 && !/[?&](u|p|tab|fav|c|m)=/.test(String((globalThis as any).location?.search || ""))) {
      if (this.isStandalone()) {
        // 第一次從主畫面的圖示開啟：問要不要開通知（只問這一次；之後發文、追蹤別人時還會再問）
        // 問完通知（不管開不開）接著問要不要用 Google 登入；這台已經開了通知或不支援通知的，直接問登入
        if (!this.settings.firstRunAsked) { this.settings.firstRunAsked = true; saveSettings(this.settings); if (!(await this.askNotify(true).catch(() => false))) this.askLogin(); }
      } else if (!this.settings.installSeen && this.isPhone()) {
        // 第一次用瀏覽器打開：先告訴他可以加到主畫面（可以跳過，之後首頁最上面還有一條提醒）
        this.settings.installSeen = Date.now(); saveSettings(this.settings);
        this.go(() => this.installView(true));
      }
    }
    festivalsPeek().catch(() => {}); // 背景先看有沒有影展（有才會在電影分頁多出「影展」）：只讀幾 KB 的摘要，完整的影展檔用到才讀
    const input = String(args.shortcutParameter || (args.urls && args.urls[0]) || (args.plainTexts && args.plainTexts[0]) || "");
    let pendingUrl = input;

    let lastView: View | null = null;
    let lastDepth = 0;
    const savedY = new Map<View, number>(); // 每一頁離開時的捲動位置，返回時還原
    while (!this.ui.closed) {
      const view = this.stack[this.stack.length - 1];
      const depth = this.stack.length;
      const same = view === lastView; // 同一頁重繪（例如切換廣告時間）：不顯示讀取中、不捲回頂端
      const back = !same && depth < lastDepth;
      this.ui.begin();
      this.pageRoute = ""; // 這一頁畫的時候自己填（能開回來的頁：跟分享連結一樣的參數）
      const job = foregroundTask(Promise.resolve().then(() => view())); // 使用者在等：背景預抓暫停
      job.catch(() => {});
      // 超過 0.2 秒還沒好才顯示「讀取中」，避免快速操作時畫面閃一下
      const quick = await Promise.race([job.then(() => true, () => true), sleep(200).then(() => false)]);
      // 同一頁重新讀（換日期、換篩選、換分頁）：頁面留著，只把會變的那一塊換成骨架；換到別頁才顯示整頁的場記板
      if (!quick && !(same && (await this.ui.busy().catch(() => false)))) { this.ui.route = "~"; await this.ui.render(<Page title="片刻"><Loading text={this.loadingText} /></Page>); }
      this.loadingText = "讀取中…";
      let html: string;
    try {
        html = await job;
        if (pendingUrl) {
          const u = pendingUrl;
          pendingUrl = "";
          if (this.startFrom(u)) continue; // 從分享進來：直接跳到那間影城
        }
      } catch (e) {
        html = this.errorView(e);
      }
      // 同一頁、很快就畫好：停在原位；同一頁但重新讀取過、或按返回回到上一頁：還原離開時的位置；其他：頂端
      const scrollTo = this.toTop ? 0 : same && quick ? -1 : same || back ? savedY.get(view) ?? 0 : 0;
      this.toTop = false;
      lastView = view;
      lastDepth = depth;
      // 海報、評分、預告等慢慢讀的資料：每一項讀好就在原位補畫一次（使用者還沒點別的才畫），不用等全部都好
      const late = this.late;
      this.late = [];
      let clicked = false;
      let painting: Promise<void> | null = null, rounds = 0;
      const repaint = async (): Promise<void> => {
        if (clicked || this.ui.closed || this.stack[this.stack.length - 1] !== view) return;
        if (painting) return painting.then(repaint); // 一次畫一張，連續兩項讀好就排隊
        painting = (async () => {
          this.rerendering = true;
          const again = await Promise.resolve(view()).catch(() => "");
          this.rerendering = false;
          // 補畫時又多了要等的（例如清單等資料讀好才畫得出來、畫出來之後才開始查海報）：讀好再補畫一次。
          // 以前這些直接丟掉，第一次打開的清單海報要重新進來才看得到；最多再補 30 輪，免得哪一頁一直有新的要等、停不下來
          const more = this.late;
          this.late = [];
          if (more.length && rounds++ < 30) for (const p of more) p.then(repaint, repaint);
          if (again && !clicked && this.stack[this.stack.length - 1] === view) await this.ui.render(again + this.badgeSheet(), -1).catch(() => {});
        })();
        await painting;
        painting = null;
      };
      for (const p of late) p.then(repaint, repaint);
      this.ui.route = `${this.tab}|${depth > 1 ? this.pageRoute || "?" + depth : ""}`; // "?n" = 開不回來的頁（換新版後退回這個頁籤的第一頁）
      this.ui.hold = this.holds.some((h) => this.stack.indexOf(h.page) >= 0 && h.on());
      const hit = await this.ui.show(html + this.badgeSheet(), scrollTo);
      clicked = true;
      if (!hit) break;
      savedY.set(view, hit.y);
    try {
        await hit.handler.call(null, hit.vals);
      } catch (e) {
        this.go(() => this.errorView(e));
      }
    }
    await this.ui.whenClosed();
  }

  errorView(e: unknown): string {
    // 網址對使用者沒有意義：拿掉，只留說明
    const msg = String((e as Error)?.message || e).replace(/[:：]?\s*https?:\/\/\S+/g, "").trim() || "暫時讀不到";
    const root = this.stack.length <= 1; // 已經在這個頁籤的第一頁：「回上一頁」沒有地方可回，不顯示
    return (
      <Page title="出了點問題" onBack={root ? undefined : () => this.back()}>
        <Empty icon="⚠️" text={msg + "，請稍後再試。" + (IS_WEB ? `\n還是不行的話，連點兩下下方的「${(this.TABS.find((t) => t.id === this.tab) || { label: "首頁" }).label}」，整個重新整理。` : "")} />
        <Button label="重試" onTap={() => {}} />
        {root ? null : <Button label="回上一頁" kind="secondary" onTap={() => this.back()} />}
      </Page>
    );
  }

  showAll: string[] = []; // 搜尋結果裡，哪幾組已經展開成「全部列出」
  shutGroups: string[] = []; // 搜尋結果裡，哪幾組被收合起來（只留標題那一列）
  showAllFor = ""; // 上面兩份是哪一頁、哪個搜尋字的（換了就重來）
  /** 搜尋結果的每一組：
   *  - head：標題那一列（名稱＋筆數），點一下收合／展開這一組
   *  - lim：這一組先列前幾筆；more：超過的給一列「顯示全部 N 部」，點了在原地全部列出，再點收回去
   *  換了搜尋字就全部恢復原狀 */
  showAllOf(scope: string, max: number): { lim: (id: string) => number; more: (id: string, n: number, unit: string) => string | null; head: (id: string, title: string) => string; shut: (id: string) => boolean } {
    if (this.showAllFor !== scope) { this.showAllFor = scope; this.showAll = []; this.shutGroups = []; }
    const open = (id: string) => this.showAll.indexOf(id) >= 0;
    const shut = (id: string) => this.shutGroups.indexOf(id) >= 0;
    return {
      shut,
      lim: (id) => (shut(id) ? 0 : open(id) ? Infinity : max),
      more: (id, n, unit) => (!shut(id) && n > max ? <Item title={open(id) ? `只顯示前 ${max} ${unit}` : `顯示全部 ${n} ${unit}`} right={open(id) ? "▴" : "▾"} accent chevron={false} onTap={() => { this.showAll = open(id) ? this.showAll.filter((x) => x !== id) : [...this.showAll, id]; }} /> : null),
      head: (id, title) => <Item kv title={title} right={shut(id) ? "展開 ▸" : "收合 ▾"} chevron={false} onTap={() => { this.shutGroups = shut(id) ? this.shutGroups.filter((x) => x !== id) : [...this.shutGroups, id]; }} />,
    };
  }
  /** 「最符合」那一塊：名稱跟搜尋字完全一樣的，不分類別放在最上面；每一列標出它是哪一類。heart = 收藏電影頁用的愛心 */
  bestRows(hits: GlobalHits, heart?: (title: string, extra?: { en?: string; poster?: string; fest?: FavMovie["fest"] }) => { label: string; hint?: string; onTap: () => void }): string[] {
    return hits.best.map((b) => {
      if (b.kind === "cinema") return heart ? "" : <Item icon="🎦" title={b.c.name} subtitle={`影城｜${b.c.city} ${b.c.district}`} onTap={() => this.go(() => this.cinemaView(b.c), `讀取 ${b.c.name} 的場次…`)} />;
      if (b.kind === "now") return <Item title={b.m.title} subtitle={["現正上映", movieLines(b.m)[0]].filter(Boolean).join("｜")} tag={nowTag(b.m)} onTap={() => this.go(() => this.movieView(b.m, ""), `讀取《${b.m.title}》的放映影城…`)} action={heart ? heart(b.m.title, { en: b.m.en }) : undefined} />;
      if (b.kind === "soon") { const e = b.e; return <Item title={e.title} subtitle={["即將上映", e.lines[0]].filter(Boolean).join("｜")} onTap={e.m ? () => this.go(() => this.movieView(e.m!, ""), `讀取《${e.title}》的放映影城…`) : e.u ? () => this.go(() => this.soonMovieView(e.u!), `讀取《${e.title}》…`) : undefined} action={heart ? heart(e.title, { en: e.m ? e.m.en : e.u ? e.u.en : "", poster: e.u ? e.u.poster : undefined }) : undefined} />; }
      if (b.kind === "year") { const x = b.x; return <Item title={x.name} subtitle={[boxIsRerun(x) ? "重映" : boxHasLaterRun(x) ? "首映" : "", String(x.release || "").slice(0, 10).replace(/-/g, "/") + " 上映", `票房 ${money(x.total)}`].filter(Boolean).join("｜")} tag={{ text: STATUS_LABEL[boxStatus(x)], tone: boxStatus(x) }} onTap={() => this.go(() => this.boxMovieView(x), `讀取《${x.name}》…`)} action={heart ? heart(x.name) : undefined} />; }
      return <Item title={b.film.title} subtitle={`影展｜${b.f.start.slice(0, 4)} ${b.f.name}`} onTap={() => this.go(() => this.festivalFilmView(b.f, b.film))} action={heart ? heart(b.film.title, { poster: b.film.poster, fest: { id: b.f.id, film: b.film.id, name: b.f.name } }) : undefined} />;
    }).filter(Boolean);
  }
  /** 搜尋結果最上面的兩塊：「最符合」（可以收合），以及照原本的字找不到時的說明 */
  searchTop(hits: GlobalHits, q: string, tools: { head: (id: string, title: string) => string; shut: (id: string) => boolean }, heart?: Parameters<App["bestRows"]>[1]): string {
    const rows = this.bestRows(hits, heart);
    return (
      <>
        {hits.loose ? <Note text={`找不到完全符合「${q}」的結果，你是不是要找下面這些？`} /> : null}
        {rows.length ? (
          <Section>
            {tools.head("best", `最符合（${rows.length}）`)}
            {tools.shut("best") ? null : rows}
          </Section>
        ) : null}
      </>
    );
  }
  /** 清單的小海報：跟「依電影找場次」的清單同一套做法、同一份海報快取。
   *  手機上記過的立刻有；沒記過的最多等一下（wait 毫秒），其餘讀好後每 8 張在原位補畫一次。
   *  傳進來每一列的鍵和「怎麼找這張海報」，回傳一個用鍵取縮圖的函式 */
  thumbMemo: { view: unknown; map: Map<string, { gen: number; val?: string }> } = { view: null, map: new Map() }; // 這一頁已經讀到的海報（補畫時直接用，不再重新等一次）
  thumbGen = 0;
  async listThumbs(items: { key: string; job: () => Promise<string> }[], wait = 600): Promise<(key: string) => { src: string; url?: string; pending?: boolean } | undefined> {
    // 補畫（rerendering）時不等：以前是每張海報再跟「0 秒」比一次快，查海報前還要先問別的資料（片庫）的頁面每次都輸，結果整頁海報一直是空的。
    // 現在把這一頁讀到的海報記下來，補畫時直接拿；換了一頁就清掉。gen：畫面內容換過（重新篩選、換頁）之後，舊那一輪才讀好的不寫進來
    const view = this.stack[this.stack.length - 1];
    if (this.thumbMemo.view !== view) this.thumbMemo = { view, map: new Map() };
    const memo = this.thumbMemo.map, re = this.rerendering, gen = re ? 0 : ++this.thumbGen;
    const jobs = items.map((x) => {
      const had = memo.get(x.key);
      if (re && had && had.val !== undefined) return Promise.resolve(had.val);
      const mine = re && had ? had.gen : gen;
      // 補畫時才第一次要這張（例如清單本身要等資料、第一次畫只有「讀取中…」）：也要記下來，不然讀好了沒地方放，之後每次補畫都重查、永遠是空的
      if (!re || !had) memo.set(x.key, { gen: mine });
      let j: Promise<string>;
      try { j = x.job().catch(() => ""); } catch (_) { j = Promise.resolve(""); }
      return j.then((u) => { const cur = memo.get(x.key); if (cur && cur.gen === mine && this.thumbMemo.map === memo) cur.val = u; return u; });
    });
    const got = await Promise.all(jobs.map((j, i) => { const had = re ? memo.get(items[i].key) : undefined; return had && had.val !== undefined ? had.val : Promise.race([j, sleep(re ? 0 : wait).then(() => undefined)]); }));
    const pending = jobs.filter((_, i) => got[i] === undefined);
    const batches: Promise<unknown>[] = [];
    for (let i = 0; i < pending.length; i += 8) batches.push(Promise.all(pending.slice(i, i + 8)));
    if (batches.length) this.late = [...(this.late || []), ...batches];
    const map = new Map<string, string | undefined>();
    items.forEach((x, i) => map.set(x.key, got[i]));
    return (key: string) => {
      if (!map.has(key)) return undefined;
      const u = map.get(key);
      if (u === undefined) return { src: "", pending: true };
      const src = posterSrc(u);
      if (src && src === u) cachePoster(u); // 這次用網址顯示，順便抓進快取
      return { src, url: u };
    };
  }
  /** 各種片怎麼找海報：有場次的片、即將上映、已下檔（票房資料）、影展片、收藏的片 */
  posterJobOf = {
    movie: (m: TwMovie) => () => moviePoster(m.title, m.slug, m.en, m.release || undefined, true),
    soon: (e: SoonEntry) => () => (e.m ? moviePoster(e.m.title, e.m.slug, e.m.en, e.m.release || undefined, true) : e.u && e.u.poster ? posterGiven(e.title, e.u.poster) : moviePoster(e.title, undefined, undefined, undefined, true)),
    box: (x: BoxOfficeItem) => () => posterLight(x.name, x.release),
    fest: (film: FestivalFilm) => () => festPoster(film.title, film.poster),
    fav: (r: FavRow) => () => {
      const t = r.target;
      if (t.kind === "movie") return moviePoster(t.m.title, t.m.slug, t.m.en, t.m.release || undefined);
      if (t.kind === "soon") return t.u.poster ? posterGiven(t.u.title, t.u.poster) : moviePoster(t.u.title);
      if (t.kind === "fest") return festPoster(r.fav.title, t.film.poster || r.fav.poster || "");
      if (t.kind === "box") return posterLight(t.x.name, t.x.release).then((u) => u || r.fav.poster || "");
      return moviePoster(r.fav.title).then((u) => u || r.fav.poster || ""); // 查得到現在的海報就用現在的（跟電影頁同一張）；查不到才用收藏時記下的
    },
  };
  /** 只有收藏那一筆、沒有整理成 FavRow 的地方（通知、從收藏挑）：一樣先用電影頁現在那一張，查不到才用收藏時記下的 */
  favPosterJob = (f: FavMovie) => () => (f.fest ? festPoster(f.title, f.poster || "") : moviePoster(f.title).then((u) => u || f.poster || ""));
  favRowsMemo: { sig: string; at: number; job: Promise<FavRow[]> } | null = null;
  /** 收藏了哪些片（片名鍵＋影展）：清單有增減，這串字就不一樣 */
  favSig(): string { return (this.settings.favMovies || []).map((f) => f.key + (f.fest ? "@" + f.fest.id : "")).join(","); }
  /** 收藏的每部片現在的狀態：同一份收藏清單 5 分鐘內只查一次（首頁展開、返回、收藏電影頁都共用） */
  favRowsJob(): Promise<FavRow[]> {
    const sig = this.favSig();
    const m = this.favRowsMemo;
    if (m && m.sig === sig && Date.now() - m.at < 5 * 60e3) return m.job;
    const job = favMovieRows(this.settings).catch(() => [] as FavRow[]);
    this.favRowsMemo = { sig, at: Date.now(), job };
    return job;
  }
  watchRowsMemo: { sig: string; at: number; job: Promise<FavRow[]> } | null = null;
  /** 待看的每部片現在的狀態（跟收藏電影同一套判斷），同一份清單 5 分鐘內只查一次 */
  watchRowsJob(): Promise<FavRow[]> {
    const list = this.settings.watch || [];
    const sig = list.map((f) => f.key + (f.fest ? "@" + f.fest.id : "")).join(",");
    const m = this.watchRowsMemo;
    if (m && m.sig === sig && Date.now() - m.at < 5 * 60e3) return m.job;
    const job = list.length ? favMovieRows({ ...this.settings, favMovies: list.slice() }).catch(() => [] as FavRow[]) : Promise.resolve([] as FavRow[]);
    this.watchRowsMemo = { sig, at: Date.now(), job };
    return job;
  }
  /** 待看的片分成四組：影城有在演、即將上映、影展片、其他（每組新加的在上面） */
  watchGroups(rows: FavRow[]): { id: "now" | "soon" | "fest" | "other"; title: string; rows: FavRow[] }[] {
    const gid = (r: FavRow): "now" | "soon" | "fest" | "other" => (r.target.kind === "movie" ? (r.target.m.comingSoon ? "soon" : "now") : r.kind === "soon" ? "soon" : r.kind === "fest" ? "fest" : "other");
    const T = { now: "現在影城有在演", soon: "即將上映", fest: "影展片", other: "其他" };
    return (["now", "soon", "fest", "other"] as const).map((id) => ({ id, title: T[id], rows: rows.filter((r) => gid(r) === id).sort((a, b) => b.fav.at - a.fav.at) })).filter((g) => g.rows.length);
  }
  /** 待看清單頁（沒搜尋時）的內容 */
  async watchBody(): Promise<string> {
    const list = this.settings.watch || [];
    const favN = (this.settings.favMovies || []).filter((f) => !isWatch(this.settings, f.title)).length;
    // 原本的收藏不搬過來：有收藏的人第一次來，提醒可以從收藏挑（關掉或挑過就不再出現）
    const fromFav = favN && !this.settings.watchFromFav ? (
      <div class="nb">
        <span class="nb-i" aria-hidden="true">{emojiIcon("♥", 20) || "♥"}</span>
        <span class="nb-t">{`收藏的 ${favN} 部裡，有想看還沒看的，可以挑進待看。`}</span>
        <button class="nb-go" onTap={() => { this.watchPick = null; this.go(() => this.watchFromFavView()); }}>挑選</button>
        <button class="nb-x" aria-label="不用了" onTap={() => { this.settings.watchFromFav = true; saveSettings(this.settings); }}><i class="xi" aria-hidden="true" /></button>
      </div>
    ) : "";
    if (!list.length) return (
      <>
        {fromFav}
        <Section hint="在電影頁海報旁按「待看」就會加進來；評分、記觀影或發貼文之後會自動拿掉。收藏是喜歡的片，待看是有興趣、還沒看的片，兩邊分開記。">
          <Item icon="🔖" title="待看清單還是空的" subtitle="用上面的搜尋找電影，點右邊的書籤" full />
        </Section>
      </>
    );
    const job = this.watchRowsJob();
    const got = await Promise.race([job, sleep(this.rerendering ? 0 : 150).then(() => null)]);
    if (!got) { this.late = [...(this.late || []), job]; return <>{fromFav}<Note text="讀取中…" /></>; }
    const groups = this.watchGroups(got);
    const thumb = await this.listThumbs(got.map((r) => ({ key: "watch|" + r.fav.key, job: this.posterJobOf.fav(r) })), 200);
    const drop = (r: FavRow) => ({ label: "🔖", hint: "從待看拿掉", onTap: () => { const i = (this.settings.watch || []).findIndex((f) => f.key === r.fav.key); toggleWatch(this.settings, r.fav); saveSettings(this.settings); this.pushSync();
      this.ui.toastAct(`「${r.fav.title}」已從待看拿掉`, "復原", () => { const now = this.settings.watch || []; if (!now.some((f) => f.key === r.fav.key)) { const at = Math.max(0, Math.min(i, now.length)); this.settings.watch = [...now.slice(0, at), r.fav, ...now.slice(at)]; saveSettings(this.settings); this.pushSync(); } }); } });
    // 隨便挑一部：影城有在演的優先（今天就能去看），沒有才從全部裡挑
    const pool = (groups.find((g) => g.id === "now") || { rows: got }).rows;
    const lucky = () => { const r = pool[Math.floor(Math.random() * pool.length)]; if (!r) return; this.ui.toast(`挑到《${r.fav.title}》`); this.openFavRow(r); };
    return (
      <>
        {fromFav}
        <div class="watch-lucky"><button class="pf-btn" onTap={lucky}>{pool === got ? "隨便挑一部" : "隨便挑一部在演的"}</button></div>
        {groups.map((g) => (
          <Section title={`${g.title}（${g.rows.length}）`} hint={g.id === "other" ? "目前沒有場次的片：點右邊的電視查哪裡可以線上看；不想看了到電影頁按書籤拿掉。" : ""}>
            {g.rows.map((r) => <Item thumb={thumb("watch|" + r.fav.key)} title={r.fav.title} subtitle={r.line} onTap={() => this.openFavRow(r)} action={g.id === "other" ? { label: "📺", hint: "查哪裡可以線上看", onTap: () => this.openStream(r.fav.title) } : drop(r)} />)}
          </Section>
        ))}
        <p class="hint">點書籤可以拿掉；評分、記觀影或發貼文之後也會自動拿掉。待看清單只有你自己看得到。</p>
      </>
    );
  }
  /** 從收藏電影挑進待看：勾了就加、再點一下拿掉 */
  async watchFromFavView(): Promise<string> {
    this.settings.watchFromFav = true; saveSettings(this.settings);
    const favs = this.settings.favMovies || [];
    const thumb = await this.listThumbs(favs.map((f) => ({ key: "ff|" + f.key, job: this.favPosterJob(f) })), 200);
    // 先勾、按右上角「加入」才寫進待看清單（勾的是草稿，返回時有改過先問）
    if (!this.watchPick) this.watchPick = new Set(favs.filter((f) => isWatch(this.settings, f.title)).map((f) => f.title));
    const pick = this.watchPick;
    const add = favs.filter((f) => pick.has(f.title) && !isWatch(this.settings, f.title)), drop = favs.filter((f) => !pick.has(f.title) && isWatch(this.settings, f.title));
    const dirty = add.length + drop.length > 0;
    const done = () => { this.watchPick = null; this.back(); };
    const save = async () => {
      if (!dirty) { done(); return; }
      for (const f of [...add, ...drop]) toggleWatch(this.settings, f);
      saveSettings(this.settings); this.pushSync(); done();
      await this.ui.toast("待看清單：" + [add.length ? `加入 ${add.length} 部` : "", drop.length ? `拿掉 ${drop.length} 部` : ""].filter(Boolean).join("・"));
    };
    const leave = () => { if (dirty) { this.leaveAsk = "watchfav"; return; } done(); };
    const label = add.length && !drop.length ? `加入${add.length > 1 ? ` ${add.length} 部` : ""}` : "完成";
    return (
      <Page title="從收藏挑" subtitle={`收藏電影 ${favs.length} 部${dirty ? `・加入 ${add.length}・拿掉 ${drop.length}` : ""}`} onBack={leave} right={<button class={"bar-save" + (dirty ? "" : " off")} onTap={save}>{label}</button>}>
        {this.leaveDlg("watchfav", { title: "要更新待看清單嗎？", text: "現在離開的話，這次勾的片不會加進待看清單。", ok: "更新", onOk: save, no: "不用了", onNo: done, stay: "繼續挑" })}
        <Section hint="勾好按右上角的按鈕，勾起來的片會加進待看清單；收藏不會動。">
          {favs.map((f) => <Item check={pick.has(f.title)} chevron={false} thumb={thumb("ff|" + f.key)} title={f.title} subtitle={isWatch(this.settings, f.title) ? "已經在待看清單" : undefined} onTap={() => { if (pick.has(f.title)) pick.delete(f.title); else pick.add(f.title); }} />)}
        </Section>
      </Page>
    );
  }
  watchPick: Set<string> | null = null; // 「從收藏挑」正在勾的（按「加入」才寫入）
  openWatch(): void { this.favQuery = ""; this.go(() => this.favManageView("watch"), "讀取待看清單…"); }
  favQuery = ""; // 收藏電影頁的搜尋字
  favJob: { q: string; job: Promise<GlobalHits> } | null = null;
  /** 收藏電影頁：管理收藏電影的地方。上面是已經收藏的（含現在的狀態）；
   *  搜尋會把全部的電影一起找：上映中、即將上映、已下檔（2016 年至今）、影展片（含往年）。
   *  點片名進那部片的頁面；點右邊的愛心收藏或取消 */
  async favManageView(mode: "fav" | "watch" = "fav"): Promise<string> {
    const favs = this.settings.favMovies || [];
    const q = this.favQuery.trim();
    // 待看清單頁共用這一頁的搜尋：右邊那顆換成「＋ 待看／✓ 待看」
    const heart = mode === "watch" ? (title: string, extra?: { en?: string; poster?: string; fest?: FavMovie["fest"] }) => {
      const on = isWatch(this.settings, title);
      return { label: on ? "🔖" : "📑", hint: on ? "從待看拿掉" : "加入待看", onTap: () => { toggleWatch(this.settings, { title, ...(extra || {}) }); saveSettings(this.settings); this.pushSync(); } };
    } : (title: string, extra?: { en?: string; poster?: string; fest?: FavMovie["fest"] }) => {
      const on = isFavMovie(this.settings, title);
      return { label: on ? "♥" : "♡", hint: on ? "取消收藏" : "收藏這部電影", onTap: () => { toggleFavMovie(this.settings, { title, ...(extra || {}) }); saveSettings(this.settings); this.pushSync(); } };
    };
    const MAX = 20; // 每一組先列 20 部，其餘點「顯示全部」展開
    const tools = this.showAllOf(mode + "|" + q, MAX);
    const { lim, more, head } = tools;
    let body: string;
    if (q) {
      // 歷年電影和影展片單第一次要下載：先畫已經有的，讀好再補上（不能讓整頁換成「讀取中」，搜尋欄會不見）
      if (!this.favJob || this.favJob.q !== q) this.favJob = { q, job: globalSearch(q, []) };
      const job = this.favJob.job;
      const hits = await Promise.race([job, sleep(this.rerendering ? 0 : 150).then(() => null)]);
      if (!hits) this.late = [job];
      const total = hits ? hits.now.length + hits.soon.length + hits.year.length + hits.fest.length : 0;
      // 畫面上這幾組實際列出來的片，才去找海報
      const thumb = hits ? await this.listThumbs([
        ...hits.now.slice(0, lim("now")).map((m) => ({ key: "now|" + m.slug, job: this.posterJobOf.movie(m) })),
        ...hits.soon.slice(0, lim("soon")).map((e) => ({ key: "soon|" + e.key, job: this.posterJobOf.soon(e) })),
        ...hits.year.slice(0, lim("year")).map((x) => ({ key: "year|" + x.name + "|" + x.release, job: this.posterJobOf.box(x) })),
        ...hits.fest.slice(0, lim("fest")).map(({ f, film }) => ({ key: "fest|" + f.id + "|" + film.id, job: this.posterJobOf.fest(film) })),
      ], 300) : () => undefined;
      body = !hits ? <Note text="正在找電影…" /> : (
        <>
          {this.searchTop(hits, q, tools, heart)}
          {hits.now.length ? (
            <Section>
              {head("now", `現正上映（${hits.now.length}）`)}
              {hits.now.slice(0, lim("now")).map((m) => <Item thumb={thumb("now|" + m.slug)} title={m.title} subtitle={movieLines(m).filter(Boolean).join("\n")} tag={nowTag(m)} onTap={() => this.go(() => this.movieView(m, ""), `讀取《${m.title}》的放映影城…`)} action={heart(m.title, { en: m.en })} />)}
              {more("now", hits.now.length, "部")}
            </Section>
          ) : null}
          {hits.soon.length ? (
            <Section>
              {head("soon", `即將上映（${hits.soon.length}）`)}
              {hits.soon.slice(0, lim("soon")).map((e) => <Item thumb={thumb("soon|" + e.key)} title={e.title} subtitle={e.lines.filter(Boolean).join("\n")} onTap={e.m ? () => this.go(() => this.movieView(e.m!, ""), `讀取《${e.title}》的放映影城…`) : e.u ? () => this.go(() => this.soonMovieView(e.u!), `讀取《${e.title}》…`) : undefined} action={heart(e.title, { en: e.m ? e.m.en : e.u ? e.u.en : "", poster: e.u ? e.u.poster : undefined })} />)}
              {more("soon", hits.soon.length, "部")}
            </Section>
          ) : null}
          {hits.year.length ? (
            <Section>
              {head("year", `已下檔（${hits.year.length}）`)}
              {hits.year.slice(0, lim("year")).map((x) => <Item thumb={thumb("year|" + x.name + "|" + x.release)} title={x.name} subtitle={[boxIsRerun(x) ? "重映" : boxHasLaterRun(x) ? "首映" : "", String(x.release || "").slice(0, 10).replace(/-/g, "/") + " 上映", `票房 ${money(x.total)}`].filter(Boolean).join("｜")} tag={{ text: STATUS_LABEL[boxStatus(x)], tone: boxStatus(x) }} onTap={() => this.go(() => this.boxMovieView(x), `讀取《${x.name}》…`)} action={heart(x.name)} />)}
              {more("year", hits.year.length, "部")}
            </Section>
          ) : null}
          {hits.fest.length ? (
            <Section>
              {head("fest", `影展（${hits.fest.length}）`)}
              {hits.fest.slice(0, lim("fest")).map(({ f, film }) => <Item thumb={thumb("fest|" + f.id + "|" + film.id)} title={film.title} subtitle={`${f.start.slice(0, 4)} ${f.name}`} onTap={() => this.go(() => this.festivalFilmView(f, film))} action={heart(film.title, { poster: film.poster, fest: { id: f.id, film: film.id, name: f.name } })} />)}
              {more("fest", hits.fest.length, "部")}
            </Section>
          ) : null}
          {total ? null : <Empty icon="🔎" text="找不到相符的電影，換個關鍵字試試。" />}
        </>
      );
    } else if (mode === "watch") {
      body = await this.watchBody();
    } else {
      // 沒搜尋：已經收藏的（含現在的狀態），加上現正上映的片可以直接點愛心
      const rows = favs.length ? await this.favRowsJob() : []; // 這次執行查過（5 分鐘內）就直接用
      const movies = (await loadMovies().catch(() => [] as TwMovie[])).filter((m) => !m.comingSoon);
      const thumb = await this.listThumbs([
        ...rows.map((r) => ({ key: "fav|" + r.fav.key, job: this.posterJobOf.fav(r) })),
        ...movies.slice(0, 40).map((m) => ({ key: "now|" + m.slug, job: this.posterJobOf.movie(m) })),
      ]);
      body = (
        <>
          <Section title={`已收藏（${favs.length}）`} hint={favs.length ? "點片名進那部片的頁面；點 ♥ 取消收藏。下檔的片也會留在這裡。" : "還沒有收藏。用上面的搜尋找電影，或在下面的清單點 ♡。"}>
            {rows.map((r) => <Item thumb={thumb("fav|" + r.fav.key)} title={r.fav.title} subtitle={r.line} onTap={() => this.openFavRow(r)} action={heart(r.fav.title)} />)}
          </Section>
          <Section title={`現正上映（${movies.length}）`} hint="已下檔的片、即將上映的片、影展片，用上面的搜尋找。">
            {movies.slice(0, 40).map((m) => <Item thumb={thumb("now|" + m.slug)} title={m.title} subtitle={movieLines(m)[0]} onTap={() => this.go(() => this.movieView(m, ""), `讀取《${m.title}》的放映影城…`)} action={heart(m.title, { en: m.en })} />)}
          </Section>
        </>
      );
    }
    const wn = (this.settings.watch || []).length;
    if (mode === "watch") return (
      <Page title="待看清單" subtitle={wn ? `${wn} 部・只有你看得到` : "只有你看得到"} onBack={() => this.back()}>
        <Search mag value={this.favQuery} placeholder="找想看的電影加進來（含已下檔、影展片）" onInput={(t) => { this.favQuery = t; }} />
        {body}
      </Page>
    );
    return (
      <Page title="收藏電影" subtitle={favs.length ? `已收藏 ${favs.length} 部` : "還沒有收藏的電影"} onBack={() => this.back()}>
        <Search mag value={this.favQuery} placeholder="搜尋全部的電影（含已下檔、影展片）" onInput={(t) => { this.favQuery = t; }} />
        {body}
      </Page>
    );
  }
  cinemaFavQuery = ""; // 收藏影城頁的搜尋字
  cinemaFavOpen: string[] = []; // 收藏影城頁裡展開的縣市（預設全部收合，點了才展開）
  /** 收藏影城頁：管理收藏影城的地方。上面是已經收藏的；下面是全台的影城，依縣市分組（點縣市展開），可以搜尋。
   *  點名稱進那間影城；點右邊的愛心收藏或取消 */
  async cinemaManageView(): Promise<string> {
    if (!this.cinemas.length) this.cinemas = await loadCinemas();
    const ids = this.settings.favorites;
    const isFav = (c: Cinema) => ids.indexOf(c.id) >= 0;
    const row = (c: Cinema) => <Item icon="🎦" title={c.name} subtitle={`${c.city} ${c.district}`} onTap={() => this.go(() => this.cinemaView(c), `讀取 ${c.name} 的場次…`)} action={{ label: isFav(c) ? "♥" : "♡", hint: isFav(c) ? "取消收藏這間影城" : "收藏這間影城", onTap: () => this.toggleFav(c) }} />;
    const favs = ids.map((id) => this.cinemas.find((c) => c.id === id)).filter(Boolean) as Cinema[];
    // 收藏裡有、但影城清單上已經沒有的（歇業、改名後代碼換了）：列出來讓人自己決定要不要拿掉，不會默默留著
    const gone = ids.filter((id) => !this.cinemas.some((c) => c.id === id));
    const k = this.cinemaFavQuery.trim().toLowerCase().replace(/臺/g, "台");
    const hits = k ? this.cinemas.filter((c) => `${c.name} ${c.city} ${c.district} ${c.id} ${c.aliases || ""}`.toLowerCase().replace(/臺/g, "台").includes(k)) : [];
    const cities = Array.from(new Set(this.cinemas.map((c) => c.city))).sort((a, b) => (CITY_ORDER.indexOf(a) + 1 || 99) - (CITY_ORDER.indexOf(b) + 1 || 99));
    const open = (city: string) => this.cinemaFavOpen.indexOf(city) >= 0;
    return (
      <Page title="收藏影城" subtitle={ids.length ? `已收藏 ${ids.length} 間` : `全台 ${this.cinemas.length} 間影城`} onBack={() => this.back()}>
        <Search mag value={this.cinemaFavQuery} placeholder="搜尋影城，例如：松仁、in89、台南" onInput={(t) => { this.cinemaFavQuery = t; }} />
        {k ? (
          <Section title={`符合「${this.cinemaFavQuery.trim()}」的 ${hits.length} 間`}>
            {hits.map(row)}
            {hits.length ? null : <Note text="找不到相符的影城，換個關鍵字試試。" />}
          </Section>
        ) : (
          <>
            <Section title={`已收藏（${ids.length}）`} hint={ids.length ? "點名稱進那間影城；點 ♥ 取消收藏。" : "還沒有收藏。用上面的搜尋找影城，或展開下面的縣市點 ☆。"}>
              {favs.map(row)}
              {gone.map((id) => <Item icon="⚠️" title={id} subtitle="這間影城已經不在清單上（可能歇業或改名）" chevron={false} action={{ label: "移除", hint: "從收藏拿掉", onTap: () => { this.settings.favorites = ids.filter((z) => z !== id); saveSettings(this.settings); this.pushSync(); } }} />)}
            </Section>
            <Section title="全台影城" hint="點縣市展開，再點 ♡ 收藏。">
              {cities.map((city) => {
                const list = this.cinemas.filter((c) => c.city === city);
                const n = list.filter(isFav).length;
                return (
                  <>
                    <Item kv title={city} right={`${n ? `已收藏 ${n}｜` : ""}${list.length} 間 ${open(city) ? "▾" : "▸"}`} chevron={false} onTap={() => { this.cinemaFavOpen = open(city) ? this.cinemaFavOpen.filter((x) => x !== city) : [...this.cinemaFavOpen, city]; }} />
                    {open(city) ? list.map(row) : null}
                  </>
                );
              })}
            </Section>
          </>
        )}
      </Page>
    );
  }
  issuerQuery = ""; // 發行商頁的搜尋字
  /** 開某個出品國別歷年的片：歷年電影、全部年份、只看這一國（主要出品國）、新的在前 */
  openCountry(id: string) {
    this.movieMode = "year"; this.boxYears = Array.from({ length: new Date().getFullYear() - 2014 }, (_, i) => String(2016 + i)); this.boxCountry = [id]; this.boxIssuer = []; this.boxGenre = []; this.boxStatus = ""; this.movieQuery = ""; this.sortBy.year = "date"; this.ascBy.year = false;
    this.go(() => this.movieListView(), `讀取${id}出品的片…`);
  }
  /** 票房資訊的各列：出品國別、發行可以點，列出同一國（主要出品國）、同一家發行商歷年的片 */
  infoRows(x: BoxOfficeItem, info: Parameters<typeof boxInfoRows>[1]): string[] {
    const land = boxMainCountry(x.country), firm = boxMainIssuer((info && info.issue) || x.issue);
    return boxInfoRows(x, info).map(([label, value]) => <Item kv title={label} right={value} onTap={label === "出品國別" && land ? () => this.openCountry(land) : label === "發行" && firm ? () => this.openIssuer(firm) : undefined} />);
  }
  /** 開某一家發行商歷年發行的片：歷年電影、全部年份、只看這一家、新的在前 */
  openIssuer(id: string) {
    this.movieMode = "year"; this.boxYears = Array.from({ length: new Date().getFullYear() - 2014 }, (_, i) => String(2016 + i)); this.boxIssuer = [id]; this.boxCountry = []; this.boxGenre = []; this.boxStatus = ""; this.movieQuery = ""; this.sortBy.year = "date"; this.ascBy.year = false;
    this.go(() => this.movieListView(), `讀取${id}發行的片…`);
  }
  /** 發行商頁：管理收藏發行商的地方。上面是已經收藏的，下面是全部的發行商（2016 年至今、依發行的片數排），可以搜尋。
   *  點名稱看那一家歷年發行的片；點右邊的愛心收藏或取消 */
  async issuerManageView(): Promise<string> {
    const allYears = Array.from({ length: new Date().getFullYear() - 2014 }, (_, i) => String(2016 + i));
    const board = await loadMovieBoard({ scope: "year", sort: "total", years: allYears });
    const favs = this.settings.favIssuers || [];
    const isFav = (id: string) => favs.indexOf(id) >= 0;
    const toggle = (id: string) => { this.settings.favIssuers = isFav(id) ? favs.filter((z) => z !== id) : [...favs, id]; saveSettings(this.settings); };
    const count: Record<string, number> = {};
    for (const c of board.issuers) count[c.id] = c.count;
    const k = this.issuerQuery.trim().toLowerCase();
    const list = board.issuers.filter((c) => !k || c.id.toLowerCase().includes(k)).sort((a, b) => b.count - a.count);
    const MAX = 60; // 沒搜尋時先列片數最多的 60 家，其餘用搜尋找（全部有好幾百家）
    const shown = k ? list : list.slice(0, MAX);
    const recent = issuerRecent(await loadBoxOfficeFull().catch(() => null), board.issuers.map((c) => c.id));
    const row = (id: string) => <Item icon="🏢" title={id} subtitle={[count[id] ? `2016 年至今發行 ${count[id]} 部` : "目前的資料裡沒有它發行的片", (recent[id] || []).length ? `近 30 天新片 ${recent[id].length} 部` : ""].filter(Boolean).join("｜")} onTap={() => this.openIssuer(id)} action={{ label: isFav(id) ? "♥" : "♡", hint: isFav(id) ? "取消收藏這家發行商" : "收藏這家發行商", onTap: () => toggle(id) }} />;
    return (
      <Page title="收藏發行商" subtitle={favs.length ? `已收藏 ${favs.length} 家` : `共 ${board.issuers.length} 家發行商`} onBack={() => this.back()}>
        <Search mag value={this.issuerQuery} placeholder={`搜尋發行商（共 ${board.issuers.length} 家）`} onInput={(t) => { this.issuerQuery = t; }} />
        {k ? null : (
          <Section title={`已收藏（${favs.length}）`} hint={favs.length ? "點名稱看它歷年發行的片；點 ♥ 取消收藏。" : "還沒有收藏。在下面的清單點 ☆ 就可以收藏，收藏的會出現在首頁。"}>
            {favs.map(row)}
          </Section>
        )}
        <Section title={k ? `符合「${this.issuerQuery.trim()}」的 ${list.length} 家` : `發行最多片的 ${shown.length} 家`} hint={k ? "" : list.length > MAX ? `其餘 ${list.length - MAX} 家可以用上面的搜尋找。發行商來自官方票房資料；聯合發行的片算第一家。` : "發行商來自官方票房資料；聯合發行的片算第一家。"}>
          {shown.map((c) => row(c.id))}
          {shown.length ? null : <Note text="找不到相符的發行商，換個關鍵字試試。" />}
        </Section>
      </Page>
    );
  }
  /** 清單裡的搜尋只找目前這一類：下面放一列，直接帶到首頁的全域搜尋（電影、影城一起找） */
  searchAllLink(q: string): string {
    return (
      <Section>
        <Item icon="🔎" title={`在全部電影和影城裡找「${q}」`} subtitle="現正上映、即將上映、歷年電影、影展、影城一起找" accent onTap={() => { this.homeQuery = q; this.switchTab("home"); }} />
      </Section>
    );
  }
  // ── 片庫：場次、票房資料裡沒有的片，從 TMDB 找；點開才建檔，建了就固定 ──
  catJob: { q: string; job: Promise<CatalogCandidate[]> } | null = null; // 首頁搜尋：同一個字在所有電影（TMDB）裡找到的
  /** 點開一筆 TMDB 的搜尋結果。先問它是 IMDb 的哪一部：場次、票房資料裡有同一部（管理員或資料流程認定的 IMDb 編號相同）就開那一頁，不另外建檔。
   *  沒有才建檔。片名跟台灣資料裡的片相同時：年份差一年以內當同一部；差更多是同名的別部片，建檔時片名加上年份分開 */
  async openTw(tw: Awaited<ReturnType<typeof twFilmOfImdb>>, date = ""): Promise<boolean> {
    if (!tw) return false;
    if (date) this.movieFor = ""; // 分享連結帶了日期：停在那一天（已經過了的，電影頁自己會換回預設的日子）
    if (tw.kind === "now") this.go(() => this.movieView(tw.m, date), `讀取《${tw.m.title}》的放映影城…`);
    else if (tw.kind === "soon") this.go(() => this.soonMovieView(tw.u), `讀取《${tw.u.title}》…`);
    else this.go(() => this.boxMovieView(tw.x), `讀取《${tw.x.name}》…`);
    return true;
  }
  /** TMDB 搜尋結果的一筆是哪一部（不開頁面）：台灣資料裡認定成同一個 IMDb 編號的片（tw）→ 片名相同、年份對得上的那一部（same = 片名）→ 都沒有才建檔（film）。
   *  電影頁（openCatalog）和發文頁選片共用，兩邊才會認成同一部 */
  async catalogResolve(c: CatalogCandidate): Promise<{ tw: Awaited<ReturnType<typeof twFilmOfImdb>>; same: string; film: CatalogFilm | null }> {
    const name = c.t || c.o;
    const pk = await catalogPeek(c.id);
    const tw = await twFilmOfImdb(pk.id).catch(() => null);
    if (tw) return { tw, same: "", film: null };
    let dis = false;
    if (!pk.film) {
      const hits = await globalSearch(name, []).catch(() => null);
      const same = (t: string) => communityKey(t) === communityKey(name);
      const ys: number[] = [];
      const thisYear = Number(todayTPE().slice(0, 4));
      if (hits) {
        for (const m of hits.now) if (same(m.title)) ys.push(Number((m.release || "").slice(0, 4)) || thisYear);
        for (const e of hits.soon) if (same(e.title)) ys.push(Number(((e.m ? e.m.release : e.u ? e.u.release : "") || "").slice(0, 4)) || thisYear);
        for (const x of hits.year) if (same(x.name)) ys.push(Number(String(x.release || "").slice(0, 4)) || 0);
      }
      // TMDB 記的台灣上映年（ty）對得上的也算同一部（重映）
      if (ys.some((y) => y && ((c.y && Math.abs(y - c.y) <= 1) || (c.ty && Math.abs(y - c.ty) <= 1)))) return { tw: null, same: name, film: null };
      dis = ys.length > 0;
    }
    return { tw: null, same: "", film: await catalogOpen(c.id, dis) };
  }
  async openCatalog(c: CatalogCandidate): Promise<void> {
    try {
      const r = await this.catalogResolve(c);
      if (r.tw) { await this.openTw(r.tw); return; }
      if (r.same) { await this.openTitle(r.same); return; }
      const f = r.film!;
      this.go(() => this.favMovieView({ key: communityKey(f.title), title: f.title, en: f.o && f.o !== f.title ? f.o : undefined, at: 0 }), `讀取《${f.title}》…`);
    } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
  }
  // ── 首頁 ──
  homeQuery = ""; // 首頁的全域搜尋
  gsJob: { q: string; job: Promise<GlobalHits> } | null = null; // 目前這個搜尋字的結果（重畫時不用再找一次）
  /** 首頁那一排海報放什麼（設定頁可以換）：本週新片（預設）、熱映中、不顯示 */
  homeRail(): "week" | "hot" | "off" { const r = this.settings.homeRail; return r === "hot" || r === "off" ? r : "week"; }
  /** 首頁那一排海報的資料：同一天、同一種 10 分鐘內只整理一次；讀不到（場次來源連不上）先當沒有，1 分鐘後再試 */
  weekMemo: Record<string, { day: string; until: number; job: Promise<WeekFilm[]> }> = {};
  weekJob(mode: "week" | "hot" = this.homeRail() === "hot" ? "hot" : "week"): Promise<WeekFilm[]> {
    const hot = mode === "hot", day = todayTPE() + (hot ? "|hot" : ""), had = this.weekMemo[mode];
    if (had && had.day === day && Date.now() < had.until) return had.job;
    const memo = { day, until: Date.now() + 600e3, job: Promise.resolve([] as WeekFilm[]) };
    // 「這星期沒有新片」要兩份資料都讀到才記（開眼的片單讀不到時是空的，不能當成沒有新片）
    const src: Promise<[WeekFilm[], unknown[]]> = hot ? loadMovies().then((ms) => [hotFilms(ms, WEEK_MAX), ms]) : Promise.all([loadWeekFilms(), loadUpcoming().catch(() => [] as UpcomingFilm[])]);
    memo.job = src.then(
      ([list, up]) => { if (list.length || up.length) { try { platform().cacheSet(hot ? "home-hot.txt" : "home-week.txt", day + "|" + list.length); } catch (_) {} } else memo.until = Date.now() + 60e3; return list; },
      () => { memo.until = Date.now() + 60e3; return [] as WeekFilm[]; },
    );
    return (this.weekMemo[mode] = memo).job;
  }
  /** 一張海報怎麼找（首頁那一排、說明卡和設定頁的小手機共用同一張） */
  railPoster = (w: WeekFilm) => (w.m ? this.posterJobOf.movie(w.m) : () => (w.u && w.u.poster ? posterGiven(w.title, w.u.poster) : moviePoster(w.title, undefined, undefined, undefined, true)));
  /** 小手機要畫的東西：兩種各前 4 部的海報（今天的真實資料）。不擋畫面：還沒讀好的先畫灰色的格子，讀好再補 */
  async railDemoData(): Promise<{ week: { src: string; today: boolean }[]; hot: { src: string; today: boolean }[] }> {
    const jobs = [this.weekJob("week"), this.weekJob("hot")];
    const got = await Promise.all(jobs.map((j) => Promise.race([j, sleep(this.rerendering ? 0 : 150).then(() => null)])));
    const wait = jobs.filter((_, i) => !got[i]);
    if (wait.length) this.late = [...(this.late || []), ...wait];
    const lists = got.map((l) => (l || []).slice(0, 4));
    const thumb = await this.listThumbs(lists.flatMap((l) => l.map((w) => ({ key: "wk|" + w.key, job: this.railPoster(w) }))), 200);
    const today = todayTPE();
    const of = (l: WeekFilm[]) => l.map((w) => ({ src: (thumb("wk|" + w.key) || { src: "" }).src, today: w.release === today }));
    return { week: of(lists[0]), hot: of(lists[1]) };
  }
  /** 小手機：照比例畫出首頁的樣子（搜尋框、那一排海報、四格入口、下面的清單），給說明卡和設定頁示範三種設定。純示意，讀螢幕的工具略過 */
  miniPhone(kind: "week" | "hot" | "off", posters: { src: string; today: boolean }[], cls = ""): string {
    const slots = [0, 1, 2, 3].map((i) => posters[i] || null);
    return (
      <span class={"mph " + kind + (cls ? " " + cls : "")} aria-hidden="true">
        <i class="mph-s" />
        {kind === "off" ? null : <span class="mph-h"><b>{RAIL_LABEL[kind]}</b><i /></span>}
        {kind === "off" ? null : (
          <span class="mph-r">
            {slots.map((x) => <span class="mph-p">{x && x.src ? <img src={x.src} alt="" loading="lazy" onerror="this.remove()" /> : null}{kind === "week" && x ? <em class={x.today ? "on" : ""} /> : null}</span>)}
          </span>
        )}
        <span class="mph-g"><i /><i /><i /><i /></span>
        <i class="mph-l" /><i class="mph-l s" />
      </span>
    );
  }
  railDemo = 0; // 說明卡的小手機現在示範第幾種（只有關掉動態效果的裝置用得到：點一下換下一種）
  /** 首頁的說明卡（每台裝置一次）：小手機輪流示範三種樣子，下面問一題，照回答帶到設定頁（先幫他選好，按儲存才算數） */
  railIntroCard(demo: { week: { src: string; today: boolean }[]; hot: { src: string; today: boolean }[] }): string {
    const kinds = ["week", "hot", "off"] as const;
    const seen = () => { this.settings.railIntro = Date.now(); saveSettings(this.settings); };
    const ask = (pick: "week" | "hot" | "off") => () => { useEvent(pick === "week" ? "railweek" : pick === "hot" ? "railhot" : "railoff"); seen(); this.railDraft = { pick, rec: pick }; this.go(() => this.homeRailView(), "讀取中…"); };
    const cur = this.railDemo % 3;
    return (
      <div class="rd">
        <button class="rd-x" aria-label="先不用" onTap={() => { useEvent("railx"); seen(); }}><i class="xi" aria-hidden="true" /></button>
        <h2 class="rd-t">首頁可以放一排電影海報</h2>
        <button class="rd-demo" aria-label="示範三種樣子：本週新片、熱映中、不顯示" onTap={() => { this.railDemo = (cur + 1) % 3; }}>
          <span class="rd-stack">{kinds.map((k, i) => this.miniPhone(k, k === "hot" ? demo.hot : demo.week, "k" + i + (i === cur ? " cur" : "")))}</span>
          <span class="rd-labs" aria-hidden="true">
            {kinds.map((k, i) => <span class={"rd-lab k" + i + (i === cur ? " cur" : "")}><b>{RAIL_LABEL[k]}</b><span>{RAIL_DESC[k]}</span></span>)}
          </span>
        </button>
        <div class="rd-q">打開片刻，你最常想做什麼？</div>
        <button class="rd-a" onTap={ask("week")}><span>看看這星期有什麼新片</span><i class="cv ar r" aria-hidden="true" /></button>
        <button class="rd-a" onTap={ask("hot")}><span>找現在最多影城在演的片</span><i class="cv ar r" aria-hidden="true" /></button>
        <button class="rd-a" onTap={ask("off")}><span>直接找場次就好</span><i class="cv ar r" aria-hidden="true" /></button>
      </div>
    );
  }
  railDraft: { pick: "week" | "hot" | "off"; rec?: "week" | "hot" | "off" } | null = null; // 設定頁選了還沒儲存的；rec = 從說明卡的回答帶過來的推薦
  /** 設定「首頁的電影海報」：三個選項各畫一支小手機（今天的真實資料）。選了先當草稿，右上「儲存」才寫入 */
  async homeRailView(): Promise<string> {
    const cur = this.homeRail();
    if (!this.railDraft) this.railDraft = { pick: cur };
    const d = this.railDraft, dirty = d.pick !== cur;
    const demo = await this.railDemoData();
    const done = () => { this.railDraft = null; this.back(); };
    const save = async () => {
      const fromAsk = !!d.rec;
      // 從說明卡的問答進來、選的剛好就是現在的設定：按儲存一樣算確認，說一聲
      if (!dirty) { done(); if (fromAsk) await this.ui.toast(`首頁維持「${RAIL_LABEL[cur]}」，之後可以在設定裡換`); return; }
      this.settings.homeRail = d.pick;
      if (!this.settings.railIntro) this.settings.railIntro = Date.now(); // 自己換過了：首頁的說明卡不用再出現
      saveSettings(this.settings); done();
      await this.ui.toast(`已改成「${RAIL_LABEL[d.pick]}」` + (fromAsk ? "，之後可以在設定裡換" : ""));
    };
    const leave = () => { if (dirty) { this.leaveAsk = "homerail"; return; } done(); };
    const kinds = ["week", "hot", "off"] as const;
    return (
      <Page title="首頁的電影海報" onBack={leave} right={<button class={"bar-save" + (dirty || d.rec ? "" : " off")} onTap={save}>儲存</button>}>
        {this.leaveDlg("homerail", { title: "要儲存嗎？", text: `現在離開的話，首頁還是「${RAIL_LABEL[cur]}」。`, ok: "儲存", onOk: save, no: "不儲存", onNo: done, stay: "繼續選" })}
        <div class="sec-title hrc-title">首頁搜尋框下面放什麼</div>
        <div class="hrc-list" role="radiogroup" aria-label="首頁的電影海報">
          {kinds.map((k) => (
            <button class={"hrc" + (d.pick === k ? " on" : "")} role="radio" aria-checked={d.pick === k ? "true" : "false"} onTap={() => { d.pick = k; }}>
              {this.miniPhone(k, k === "hot" ? demo.hot : demo.week)}
              <span class="hrc-b">
                <span class="hrc-t">{RAIL_LABEL[k]}</span>
                <span class="hrc-d">{RAIL_DESC[k]}</span>
                {d.rec === k ? <span class="hrc-rec">依你的回答推薦</span> : cur === k ? <span class="hrc-rec now">目前的設定</span> : null}
              </span>
              <i class="hrc-r" aria-hidden="true" />
            </button>
          ))}
        </div>
        <div class="hint">小手機裡是今天的資料。</div>
      </Page>
    );
  }
  /** 本週新片的一張：海報（左上角標上映日）、片名、片長・分級 */
  weekCard(w: WeekFilm, thumb?: { src: string; url?: string; pending?: boolean }, dated = true): string {
    const today = dated && w.release === todayTPE(), m = w.m, u = w.u;
    // 熱映中不標上映日（都是已經上映的片）
    const when = !dated ? "" : today ? "今天上映" : w.approx ? "本週上映" : `${Number(w.release.slice(5, 7))}/${Number(w.release.slice(8, 10))} 上映`;
    const sub = [runtimeLabel(w.title, w.release, w.runtime), ratingShort(w.rating)].filter(Boolean).join("・");
    return (
      <button class="hwk-c" aria-label={when ? `${w.title}，${when}` : w.title} onTap={m ? () => this.go(() => this.movieView(m, ""), `讀取《${m.title}》的放映影城…`) : u ? () => this.go(() => this.soonMovieView(u), `讀取《${u.title}》…`) : undefined}>
        {thumb && thumb.pending && !thumb.src ? <span class="hwk-p none" /> : (
          <GenPoster cls="hwk-p" title={w.title}>
            {thumb && thumb.src ? <img src={thumb.src} data-url={thumb.url && thumb.url !== thumb.src ? thumb.url : undefined} alt="" loading="lazy" onerror="if(this.dataset.url&&this.src!==this.dataset.url){this.src=this.dataset.url}else{this.remove()}" /> : null}
          </GenPoster>
        )}
        {when ? <span class={"hwk-d" + (today ? " on" : "")}>{when}</span> : null}
        <span class="hwk-n">{esc(w.title)}</span>
        <span class="hwk-s">{sub ? esc(sub) : "&nbsp;"}</span>
      </button>
    );
  }
  /** 首頁四格入口的一格 */
  quickTile(icon: string, title: string, sub: string, onTap: () => void): string {
    return (
      <button class="qg-c" onTap={onTap}>
        <span class="qg-i" aria-hidden="true">{emojiIcon(icon, 22) || icon}</span>
        <span class="qg-b"><span class="qg-t">{title}</span><span class="qg-s">{esc(sub)}</span></span>
      </button>
    );
  }
  async homeView(): Promise<string> {
    // 場次來源讀不到：首頁照常顯示（收藏、片單、社群都還能用），最上面放一條提醒和「重試」；重畫時會再讀一次
    let srcDown = false;
    if (!this.cinemas.length) try { this.cinemas = await loadCinemas(); } catch (_) { srcDown = true; }
    this.calendarName = (await currentCalendar(this.settings)).title;
    const favs = this.settings.favorites.map((id) => this.cinemas.find((c) => c.id === id)).filter(Boolean) as Cinema[];
    // 收藏電影：收合時只顯示有幾部（不用讀資料）；展開才查每部片現在的狀態
    const favMovies = this.settings.favMovies || [];
    const favIssuers = this.settings.favIssuers || [];
    // 只讀展開的那一種的資料
    const favN = { c: favs.length || (srcDown ? this.settings.favorites.length : 0), m: favMovies.length, p: (this.settings.favPeople || []).length, i: favIssuers.length };
    if (/[?&]fav=1/.test(String((globalThis as any).location?.search || "")) && !this.favTabSeen) this.settings.favTab = "m";
    this.favTabSeen = true;
    // 首頁「我的收藏」：四種各一列，一次只展開一種（"-" 或沒記過 = 都收合）
    const favTab: "c" | "m" | "p" | "i" | "-" = this.settings.favTab || "-";
    // 一種超過 FAV_HOME 筆：預設只列前幾筆，「顯示全部」在原地展開（記在這台裝置，下次回首頁照舊）
    const favFull = this.settings.favFull || [];
    const favLim = (k: string) => (favFull.indexOf(k) >= 0 ? Infinity : FAV_HOME);
    const favMore = (k: string, n: number, unit: string) => n > FAV_HOME ? <Item title={favFull.indexOf(k) >= 0 ? `只顯示前 ${FAV_HOME} ${unit}` : `顯示全部 ${n} ${unit}`} accent chevron={false} right={favFull.indexOf(k) >= 0 ? "▴" : "▾"} onTap={() => { this.settings.favFull = favFull.indexOf(k) >= 0 ? favFull.filter((x) => x !== k) : [...favFull, k]; saveSettings(this.settings); }} /> : "";
    const favPick = (k: "c" | "m" | "p" | "i") => { this.settings.favTab = favTab === k ? "-" : k; saveSettings(this.settings); };
    this.favOpen = favTab === "c"; this.favMovOpen = favTab === "m"; this.favPplOpen = favTab === "p"; this.favIssOpen = favTab === "i";
    // 展開時：每部片現在的狀態要查好幾份資料。這次執行查過（5 分鐘內）就直接用；
    // 還沒查好就先畫上一次記在手機上的那一份（狀態、說明、海報），查好最新的再在原位換上
    const favJob = this.favMovOpen && favMovies.length ? this.favRowsJob() : null;
    const favGot = favJob ? await Promise.race([favJob, sleep(this.rerendering ? 0 : 150).then(() => null)]) : [];
    const favSnap = favJob && !favGot ? favSnapGet(this.favSig()) : null;
    if (favJob && !favGot) this.late = [...(this.late || []), favJob];
    const favRows: FavRow[] = favGot || [];
    const openFav = (r: FavRow) => this.openFavRow(r);
    const favEmpty = ([["c", "影城"], ["m", "電影"], ["p", "影人"], ["i", "發行商"]] as const).filter(([k]) => !favN[k]).map(([, n]) => n);
    const favNone = !this.settings.favorites.length && !favMovies.length && !favIssuers.length && !(this.settings.favPeople || []).length;
    // 收藏發行商近 30 天的新片（展開那一組才讀票房資料；讀太久就先不標，讀好再補上）
    const issJob = this.favIssOpen && favIssuers.length ? loadBoxOfficeFull().catch(() => null) : null;
    const issBox = issJob ? await Promise.race([issJob, sleep(this.rerendering ? 0 : 300).then(() => undefined)]) : null;
    if (issJob && issBox === undefined) this.late = [...(this.late || []), issJob];
    const issRecent = issuerRecent(issBox || null, favIssuers);
    // 收藏影人現在有沒有片在上映（展開才查，要讀人名索引；讀太久就先列名字，讀好再補上）
    const favPeople = this.settings.favPeople || [];
    const pplJob = this.favPplOpen && favPeople.length ? this.favPeopleJob(favPeople) : null;
    const pplSt = pplJob ? await Promise.race([pplJob, sleep(this.rerendering ? 0 : 300).then(() => null)]) : null;
    if (pplJob && !pplSt) this.late = [...(this.late || []), pplJob];
    const favThumb = await this.listThumbs(favRows.map((r) => ({ key: r.fav.key, job: this.posterJobOf.fav(r) })), 200);
    // 本週新片（搜尋框下面那一排海報）：不擋首頁，讀太久先留位置（今天查過這星期沒有新片就不留），讀好再補上
    // 搜尋中不畫這一排，也就不讀（不然每打一個字都要等它、重查一次海報）
    const rail = this.homeRail();
    const weekJob = this.homeQuery.trim() || rail === "off" ? null : this.weekJob();
    // 說明卡（每台裝置一次；搜尋中不出現）：小手機要兩種的海報，跟上面那一排同時讀，不另外多等
    const demoJob = !this.settings.railIntro && !this.homeQuery.trim() && !srcDown ? this.railDemoData() : null;
    const weekGot = weekJob ? await Promise.race([weekJob, sleep(this.rerendering ? 0 : 150).then(() => null)]) : [];
    if (weekJob && !weekGot) this.late = [...(this.late || []), weekJob];
    const week = (weekGot || []).slice(0, WEEK_MAX);
    const weekThumb = await this.listThumbs(week.map((w) => ({ key: "wk|" + w.key, job: this.railPoster(w) })), 200);
    const railIntro = demoJob ? this.railIntroCard(await demoJob) : null;
    const weekHold = !weekGot && platform().cacheGet(rail === "hot" ? "home-hot.txt" : "home-week.txt") !== todayTPE() + (rail === "hot" ? "|hot" : "") + "|0";
    // 最新的狀態和海報都有了：記成下一次的快照
    if (favGot && favRows.length) favSnapSet(this.favSig(), favRows.map((r) => ({ key: r.fav.key, kind: r.kind, line: r.line, poster: (favThumb(r.fav.key) || {}).url || r.fav.poster || "" })));
    // 用快照畫的列：點了要等最新的查好，才知道該開哪一頁
    const openSnap = async (key: string) => { const row = ((await favJob) || []).find((r) => r.fav.key === key); if (row) this.openFavRow(row); };
    // 全域搜尋：有打字就把下面的入口和收藏換成分組的結果（影城、現正上映、即將上映、歷年電影、影展），清空就恢復
    const q = this.homeQuery.trim();
    if (q) {
      // 歷年電影和影展片單第一次要下載（一兩秒）：超過 0.15 秒就先畫已經有的（影城），讀好再在原地補上。
      // 不能讓整頁換成「讀取中」，不然搜尋欄會不見、鍵盤會收起來
      if (!this.gsJob || this.gsJob.q !== q) this.gsJob = { q, job: globalSearch(q, this.cinemas) };
      const gs = this.gsJob.job;
      const people = await this.peopleSection(q); // 影人：跟片名同時找（人名索引第一次要下載，讀好再補上）
      const peopleSec = people.html;
      // 發行商：名字包含搜尋字的（最多 3 家），點了看它歷年發行的片。票房資料讀好了才找
      const firms = Array.from(q).length >= 2 && (await Promise.race([gs, sleep(0).then(() => null)])) ? boxIssuers((await loadFilmIndex()).years).filter((c) => c.id.toLowerCase().replace(/臺/g, "台").includes(q.toLowerCase().replace(/臺/g, "台"))).slice(0, 3) : [];
      const firmSec = firms.length ? <Section title="發行商">{firms.map((c) => <Item icon="🏢" title={c.id} subtitle={`2016 年至今發行 ${c.count} 部`} onTap={() => this.openIssuer(c.id)} />)}</Section> : "";
      const got = await Promise.race([gs, sleep(this.rerendering ? 0 : 150).then(() => null)]);
      const pendingGs = !got;
      const k0 = q.toLowerCase().replace(/臺/g, "台");
      const hits: GlobalHits = got || { cinemas: this.cinemas.filter((c) => `${c.name} ${c.city} ${c.district} ${c.id} ${c.aliases || ""}`.toLowerCase().replace(/臺/g, "台").includes(k0)), now: [], soon: [], year: [], fest: [], best: [], loose: false };
      // 所有電影（TMDB）：場次、票房資料裡沒有的片也一起找，併在「歷年電影」那一組後面。
      // 停手 0.7 秒才真的去查（中途又改了字的那幾次不發請求，省伺服器向 TMDB 查詢的額度）
      const cq = Array.from(q).length >= 2 ? q : "";
      if (cq && (!this.catJob || this.catJob.q !== cq)) this.catJob = { q: cq, job: sleep(700).then(() => (this.homeQuery.trim() === cq ? catalogFind(cq) : [])).catch(() => [] as CatalogCandidate[]) };
      const catJob = cq && this.catJob ? this.catJob.job : null;
      const catGot = catJob ? await Promise.race([catJob, sleep(0).then(() => null)]) : [];
      const pendingCat = !catGot;
      if (pendingGs || pendingCat || people.wait.length) this.late = [pendingGs ? gs : null, pendingCat ? catJob : null, ...people.wait].filter(Boolean) as Promise<unknown>[];
      // 台灣資料裡已經列出來的同一部（片名相同、年份對得上）不重複列
      const twYears: Record<string, number[]> = {};
      const noteY = (t: string, y: number) => { (twYears[communityKey(t)] ||= []).push(y); };
      const thisYear = Number(todayTPE().slice(0, 4));
      for (const m of hits.now) noteY(m.title, Number((m.release || "").slice(0, 4)) || thisYear);
      for (const e of hits.soon) noteY(e.title, Number(((e.m ? e.m.release : e.u ? e.u.release : "") || "").slice(0, 4)) || thisYear);
      for (const x of hits.year) noteY(x.name, Number(String(x.release || "").slice(0, 4)) || 0);
      const cats = pendingGs ? [] : (catGot || []).filter((c) => (c.t || c.o) && !(twYears[communityKey(c.t || c.o)] || []).some((y) => y && ((c.y && Math.abs(y - c.y) <= 1) || (c.ty && Math.abs(y - c.ty) <= 1))));
      // 片名跟搜尋字完全一樣的排最前面（多半就是要找的那一部），其餘接在台灣資料後面
      const exact = (c: CatalogCandidate) => communityKey(c.t || c.o) === communityKey(q);
      const catRow = (c: CatalogCandidate) => <Item title={c.t || c.o} subtitle={[c.y ? `${c.y} 年` : "", c.o && c.o !== c.t ? c.o : "", "無票房紀錄"].filter(Boolean).join("｜")} onTap={() => this.openCatalog(c)} />;
      const yearRows: string[] = [
        ...cats.filter(exact).map(catRow),
        ...hits.year.map((x) => <Item title={x.name} subtitle={[boxIsRerun(x) ? "重映" : boxHasLaterRun(x) ? "首映" : "", String(x.release || "").slice(0, 10).replace(/-/g, "/") + " 上映", `票房 ${money(x.total)}`].filter(Boolean).join("｜")} tag={{ text: STATUS_LABEL[boxStatus(x)], tone: boxStatus(x) }} onTap={() => this.go(() => this.boxMovieView(x), `讀取《${x.name}》…`)} />),
        ...cats.filter((c) => !exact(c)).map(catRow),
      ];
      const total = hits.cinemas.length + hits.now.length + hits.soon.length + yearRows.length + hits.fest.length;
      const MAX = 5;
      const tools = this.showAllOf("home|" + q, MAX);
      const { lim, more, head } = tools; // 每一組先列 5 筆，點「顯示全部」在原地展開
      return (
        <Page title="🎬 片刻" subtitle={pendingGs || (pendingCat && !total) ? `正在找「${q}」…` : `「${q}」找到 ${total} 筆`}>
          <Search mag value={this.homeQuery} placeholder="搜尋電影、影城、影人（可空格分隔）" onInput={(t) => { this.homeQuery = t; }} />
          {pendingGs ? null : peopleSec}
          {pendingGs ? null : firmSec}
          {pendingGs ? null : this.searchTop(hits, q, tools)}
          {hits.cinemas.length ? (
            <Section>
              {head("cinemas", `影城（${hits.cinemas.length}）`)}
              {hits.cinemas.slice(0, lim("cinemas")).map((c) => this.cinemaItem(c))}
              {more("cinemas", hits.cinemas.length, "間")}
            </Section>
          ) : null}
          {hits.now.length ? (
            <Section>
              {head("now", `現正上映（${hits.now.length}）`)}
              {hits.now.slice(0, lim("now")).map((m) => <Item title={m.title} subtitle={movieLines(m).filter(Boolean).join("\n")} tag={nowTag(m)} onTap={() => this.go(() => this.movieView(m, ""), `讀取《${m.title}》的放映影城…`)} />)}
              {more("now", hits.now.length, "部")}
            </Section>
          ) : null}
          {hits.soon.length ? (
            <Section>
              {head("soon", `即將上映（${hits.soon.length}）`)}
              {hits.soon.slice(0, lim("soon")).map((e) => <Item title={e.title} subtitle={e.lines.filter(Boolean).join("\n")} onTap={e.m ? () => this.go(() => this.movieView(e.m!, ""), `讀取《${e.title}》的放映影城…`) : e.u ? () => this.go(() => this.soonMovieView(e.u!), `讀取《${e.title}》…`) : undefined} />)}
              {more("soon", hits.soon.length, "部")}
            </Section>
          ) : null}
          {yearRows.length ? (
            <Section hint={cats.length ? "2016 年以前或沒在台灣上映的片，台灣票房無紀錄。" : ""}>
              {head("year", `歷年電影（${yearRows.length}）`)}
              {yearRows.slice(0, lim("year"))}
              {more("year", yearRows.length, "部")}
            </Section>
          ) : null}
          {hits.fest.length ? (
            <Section>
              {head("fest", `影展（${hits.fest.length}）`)}
              {hits.fest.slice(0, lim("fest")).map(({ f, film }) => <Item title={film.title} subtitle={`${f.start.slice(0, 4)} ${f.name}`} onTap={() => this.go(() => this.festivalFilmView(f, film))} />)}
              {more("fest", hits.fest.length, "部")}
            </Section>
          ) : null}
          {pendingGs || (pendingCat && !total) ? <Note text="正在找電影…" /> : total || peopleSec || firmSec ? null : <Empty icon="🔎" text="找不到相符的電影、影城或影人，換個關鍵字試試。" />}
        </Page>
      );
    }
    // 年度回顧的卡片只給登入而且片單裡有片的人（沒登入、沒紀錄的點進去是空的）：片數背景讀，讀到再補畫
    const yearOn = IS_WEB && !!yearCardYear() && this.settings.yearCardOff !== yearCardYear() && signedIn();
    if (yearOn && (!this.meMem || Date.now() - this.meMem.at > 60e3) && !this.meJob) {
      this.meJob = social<{ user: Profile | null; counts: SocialCounts; admin?: boolean }>("me").then((d) => { this.meMem = { at: Date.now(), data: d }; }, () => undefined).then(() => { this.meJob = null; });
      this.late = [...(this.late || []), this.meJob];
    }
    const yearCard = yearOn && !!this.meMem && (this.meMem.data.counts?.films || 0) > 0;
    // 站長公告的卡片：這台已經會收到推播的不重複顯示；按掉的那一則不再出現
    const pushNews = this.pushSt === "on" && notifyPrefs(this.settings).news !== false;
    const nt = this.notice;
    const homeNotice = IS_WEB && nt && !pushNews && this.settings.noticeOff !== nt.id && (!nt.fav || (this.settings.favMovies || []).length > 0) ? nt : null;
    // 還沒開通知的：首頁提醒一次（按掉後 30 天內不再出現；還沒加到主畫面的由上面那一條提醒）
    const installCard = IS_WEB && !this.isStandalone() && !this.settings.installOff && !(globalThis as any).__installed;
    const homeAskNotify = IS_WEB && this.pushSt === "off" && !installCard && !(Date.now() - (this.settings.notifyCardOff || 0) < 30 * 864e5);
    return (
      <Page title="🎬 片刻" subtitle={srcDown ? "全台電影場次一次查" : `全台 ${this.cinemas.length} 間影城場次一次查`} left={this.sync() ? <button class="bell" aria-label="記一筆" onTap={() => this.openPicker()}><i class="plus" aria-hidden="true" /></button> : undefined} right={this.bell()}>
        {this.logBar()}
        {srcDown ? <div class="warnbar"><span>{lucide("triangle-alert", 16, "lead")}{IS_WEB ? "場次資料暫時讀不到，收藏、看過的片、社群照常可用。連點兩下下方「首頁」可重新整理。" : "場次資料暫時讀不到，稍後再試。收藏、看過的片和社群不受影響。"}</span><button class="warnbar-go" onTap={() => {}}>重試</button></div> : null}
        {IS_WEB && !this.isStandalone() && !this.settings.installOff && !(globalThis as any).__installed ? (
          <div class="nb nb-top">
            <span class="nb-i" aria-hidden="true">{emojiIcon("📲", 20) || "📲"}</span>
            <span class="nb-t">把片刻加到主畫面：像 App 一樣開啟，還能收到通知。</span>
            <button class="nb-go" onTap={() => this.go(() => this.installView())}>怎麼加</button>
            <button class="nb-x" aria-label="不再提醒" onTap={() => { this.settings.installOff = true; saveSettings(this.settings); }}><i class="xi" aria-hidden="true" /></button>
          </div>
        ) : null}
        {homeNotice ? (
          <div class="nb nb-top">
            <span class="nb-i" aria-hidden="true">{emojiIcon("📣", 20) || "📣"}</span>
            <span class="nb-t"><b>{esc(homeNotice.title)}</b><br />{esc(homeNotice.body)}</span>
            <button class="nb-go" onTap={() => { const t = (/[?&]tab=(\w+)/.exec(homeNotice.url) || [])[1]; if (t) this.openLink(t); }}>看看</button>
            <button class="nb-x" aria-label="不再顯示" onTap={() => { this.settings.noticeOff = homeNotice.id; saveSettings(this.settings); }}><i class="xi" aria-hidden="true" /></button>
          </div>
        ) : null}
        {homeAskNotify ? (
          <div class="nb nb-top">
            <span class="nb-i" aria-hidden="true">{emojiIcon("🔔", 20) || "🔔"}</span>
            <span class="nb-t">開通知：收藏的電影開放場次、上映、快下檔時告訴你。</span>
            <button class="nb-go" onTap={() => this.go(() => this.notifyView())}>去開啟</button>
            <button class="nb-x" aria-label="先不要" onTap={() => { this.settings.notifyCardOff = Date.now(); saveSettings(this.settings); }}><i class="xi" aria-hidden="true" /></button>
          </div>
        ) : null}
        {this.planCard()}
        {this.comboSheet()}
        {yearCard && !(homeNotice && /tab=year/.test(homeNotice.url)) ? (
          <div class="nb nb-top">
            <span class="nb-i" aria-hidden="true">{emojiIcon("✨", 20) || "✨"}</span>
            <span class="nb-t">{`你的 ${yearCardYear()} 年度回顧出來了`}</span>
            <button class="nb-go" onTap={() => { this.yearPick = 0; this.go(() => this.yearView(), "整理這一年…"); }}>看回顧</button>
            <button class="nb-x" aria-label="不再提醒" onTap={() => { this.settings.yearCardOff = yearCardYear(); saveSettings(this.settings); }}><i class="xi" aria-hidden="true" /></button>
          </div>
        ) : null}
        <Search mag value={this.homeQuery} placeholder="搜尋電影、影城、影人（可空格分隔）" onInput={(t) => { this.homeQuery = t; }} />
        {railIntro}
        {week.length || weekHold ? (
          <div class="hwk">
            <div class="hwk-h">
              <h2 class="hwk-t">{rail === "hot" ? "熱映中" : "本週新片"}</h2>
              {rail === "hot"
                ? <button class="hwk-more" onTap={() => { this.movieMode = "box"; this.switchTab("movies"); }}>現正上映<i class="cv ar r" aria-hidden="true" /></button>
                : <button class="hwk-more" onTap={() => this.openLink("soon")}>即將上映<i class="cv ar r" aria-hidden="true" /></button>}
            </div>
            <div class="hwk-row">
              {week.length ? week.map((w) => this.weekCard(w, weekThumb("wk|" + w.key), rail !== "hot")) : [0, 1, 2, 3].map(() => <span class="hwk-c hold" aria-hidden="true"><span class="hwk-p none" /><span class="hwk-n">&nbsp;</span><span class="hwk-s">&nbsp;</span></span>)}
            </div>
          </div>
        ) : null}
        <div class="qg">
          {this.quickTile("🕘", "現在可以看", "依時段找場次", () => this.go(() => this.nowView()))}
          {this.quickTile("🎞️", "依電影找", "先選片再選影城", () => {
            // 一律開「現正上映」的全部電影：不停在上次看的分類（即將上映、歷年、影展），也不帶上次的搜尋字和篩選
            this.movieMode = "box"; this.movieQuery = ""; this.filt = ""; this.boxCountry = []; this.boxGenre = []; this.boxIssuer = [];
            this.sortBy.now = "cinemas"; this.ascBy.now = false; // 排序用「所有電影」（照票房排只有有票房資料的片，不是全部）
            this.go(() => this.movieListView(), "讀取電影清單…");
          })}
          {this.quickTile("🧭", "附近的影城", "依目前位置排序", () => this.go(() => this.nearbyView(), "取得目前位置…"))}
          {this.quickTile("🎦", "依縣市找", srcDown ? "也可以搜尋影城" : `全台 ${this.cinemas.length} 間`, () => this.go(() => this.citiesView()))}
        </div>
        {/* 四種收藏各一張卡片（靠近一點排成一組）：展開後各自的清單不會混在一起。預設收合，點一下在那一列下面展開；還沒有收藏的，展開後是一個直接帶過去的連結 */}
        {/* 四種收藏都還沒有：收成一列「我的收藏」（四列空的佔掉半個首頁）；點了在下面展開四個「去找…來收藏」的入口。有任何一種收藏就照原本四張卡片 */}
        {favNone ? (
          <Section>
            <Item head icon="♥" title="我的收藏（還沒有）" open={this.favAllOpen} chevron={false} onTap={() => { this.favAllOpen = !this.favAllOpen; }} action={{ label: this.favAllOpen ? "▾" : "▸", hint: this.favAllOpen ? "收合我的收藏" : "展開我的收藏", onTap: () => { this.favAllOpen = !this.favAllOpen; } }} />
            <div class="fav-sub">
            {this.favAllOpen ? <Item icon="🎦" title="去找影城來收藏" subtitle="搜尋或從各縣市的清單裡點愛心（♡ 變 ♥）" full onTap={() => { this.cinemaFavQuery = ""; this.go(() => this.cinemaManageView()); }} /> : null}
            {this.favAllOpen ? <Item icon="🎞" title="去找電影來收藏" subtitle="上映中、即將上映、已下檔、影展的片，點愛心（♡ 變 ♥）" full onTap={() => { this.favQuery = ""; this.go(() => this.favManageView(), "讀取電影…"); }} /> : null}
            {this.favAllOpen ? <Item icon="👤" title="去找影人來收藏" subtitle="搜尋名字後點愛心；電影頁點導演、演員的名字也可以" full onTap={() => { this.favPplQuery = ""; this.go(() => this.favPeopleView(), "讀取影人…"); }} /> : null}
            {this.favAllOpen ? <Item icon="🏢" title="去選發行商來收藏" subtitle="搜尋或從清單裡點愛心，之後可以看它歷年發行的片" full onTap={() => { this.issuerQuery = ""; this.go(() => this.issuerManageView(), "讀取發行商…"); }} /> : null}
            </div>
          </Section>
        ) : (
        <section class="sec fav-acc">
          <h2 class="sec-title">我的收藏</h2>
          <div class="group">
            {favN.c ? <>
            <Item head icon="🎦" title="影城" right={favN.c ? `${favN.c} 間` : "還沒有"} open={favTab === "c"} chevron={false} onTap={() => favPick("c")} action={{ label: favTab === "c" ? "▾" : "▸", hint: favTab === "c" ? "收合收藏的影城" : "展開收藏的影城", onTap: () => favPick("c") }} />
            {favTab === "c" ? <div class="fav-panel">{favs.length ? [
              ...favs.slice(0, favLim("c")).map((c) => <Item title={cinemaLabel(c.name)} right={favs.some((x) => x.city !== c.city) ? `${c.city.replace(/[市縣]$/, "")} ${c.district}`.trim() : c.district} onTap={() => this.go(() => this.cinemaView(c), `讀取 ${c.name} 的場次…`)} />),
              favMore("c", favs.length, "間"),
              <Item title="管理收藏影城" accent onTap={() => { this.cinemaFavQuery = ""; this.go(() => this.cinemaManageView()); }} />,
            ].join("") : <Item icon="👉" title="去找影城來收藏" subtitle={srcDown && this.settings.favorites.length ? "影城清單暫時讀不到，等一下再試" : "搜尋或從各縣市的清單裡點愛心（♡ 變 ♥）。收藏後可以從這裡直接進那間影城。"} accent full onTap={() => { this.cinemaFavQuery = ""; this.go(() => this.cinemaManageView()); }} />}</div> : null}
            </> : null}
            {favN.m ? <>
            <Item head icon="🎞" title="電影" right={favN.m ? `${favN.m} 部` : "還沒有"} open={favTab === "m"} chevron={false} onTap={() => favPick("m")} action={{ label: favTab === "m" ? "▾" : "▸", hint: favTab === "m" ? "收合收藏的電影" : "展開收藏的電影", onTap: () => favPick("m") }} />
            {favTab === "m" ? <div class="fav-panel">{favMovies.length ? [
              ...(favGot ? favRows.slice(0, favLim("m")).map((r) => <Item thumb={favThumb(r.fav.key)} title={r.fav.title} subtitle={r.line} onTap={() => openFav(r)} />)
                : favSnap ? favMovies.slice(0, favLim("m")).map((f) => { const sn = favSnap.find((x) => x.key === f.key); const u = (sn && sn.poster) || f.poster || ""; return <Item thumb={{ src: u ? posterSrc(u) : "", url: u || undefined }} title={f.title} subtitle={sn ? sn.line : "讀取中…"} onTap={() => openSnap(f.key)} />; })
                : favMovies.slice(0, favLim("m")).map((f) => <Item thumb={{ src: f.poster ? posterSrc(f.poster) : "", url: f.poster, pending: !f.poster }} title={f.title} subtitle="讀取中…" onTap={() => openSnap(f.key)} />)),
              favMore("m", favMovies.length, "部"),
              <Item title="管理收藏電影" accent onTap={() => { this.favQuery = ""; this.go(() => this.favManageView(), "讀取電影…"); }} />,
            ].join("") : <Item icon="👉" title="去找電影來收藏" subtitle="上映中、即將上映、已下檔、影展的片都找得到，點愛心（♡ 變 ♥）就收藏" accent full onTap={() => { this.favQuery = ""; this.go(() => this.favManageView(), "讀取電影…"); }} />}</div> : null}
            </> : null}
            {favN.p ? <>
            <Item head icon="👤" title="影人" right={favN.p ? `${favN.p} 位` : "還沒有"} open={favTab === "p"} chevron={false} onTap={() => favPick("p")} action={{ label: favTab === "p" ? "▾" : "▸", hint: favTab === "p" ? "收合收藏的影人" : "展開收藏的影人", onTap: () => favPick("p") }} />
            {favTab === "p" ? <div class="fav-panel">{favPeople.length ? [
              ...favPeople.slice(0, favLim("p")).map((f) => this.favPersonRow(f, (pplSt || {})[f.id])),
              favMore("p", favPeople.length, "位"),
              <Item title="管理收藏影人" accent onTap={() => { this.favPplQuery = ""; this.go(() => this.favPeopleView(), "讀取影人…"); }} />,
            ].join("") : <Item icon="👉" title="去找影人來收藏" subtitle="搜尋名字後點愛心（♡ 變 ♥）就收藏；電影頁點導演、演員的名字也能進影人頁收藏" accent full onTap={() => { this.favPplQuery = ""; this.go(() => this.favPeopleView(), "讀取影人…"); }} />}</div> : null}
            </> : null}
            {favN.i ? <>
            <Item head icon="🏢" title="發行商" right={favN.i ? `${favN.i} 家` : "還沒有"} open={favTab === "i"} chevron={false} onTap={() => favPick("i")} action={{ label: favTab === "i" ? "▾" : "▸", hint: favTab === "i" ? "收合收藏的發行商" : "展開收藏的發行商", onTap: () => favPick("i") }} />
            {favTab === "i" ? <div class="fav-panel">{favIssuers.length ? [
              ...favIssuers.slice(0, favLim("i")).map((id) => <Item title={id} subtitle={(issRecent[id] || []).length ? `近 30 天上映：${issRecent[id].slice(0, 2).map((x) => x.name).join("、")}${issRecent[id].length > 2 ? `等 ${issRecent[id].length} 部` : ""}` : ""} right={(issRecent[id] || []).length ? `新片 ${issRecent[id].length}` : ""} onTap={() => this.openIssuer(id)} />),
              favMore("i", favIssuers.length, "家"),
              <Item title="管理收藏發行商" accent onTap={() => { this.issuerQuery = ""; this.go(() => this.issuerManageView(), "讀取發行商…"); }} />,
            ].join("") : <Item icon="👉" title="去選發行商來收藏" subtitle="搜尋或從清單裡點愛心（♡ 變 ♥）。收藏後可以從這裡看它歷年發行的片" accent full onTap={() => { this.issuerQuery = ""; this.go(() => this.issuerManageView(), "讀取發行商…"); }} />}</div> : null}
            </> : null}
          </div>
          {/* 還沒有收藏的種類不各佔一列：收成一行說明（使用者要的） */}
          {favEmpty.length ? <p class="hint">{esc(`在${favEmpty.join("、")}頁按 ♡，就會出現在這裡。`)}</p> : null}
        </section>
        )}
        {/* 待看清單：跟收藏分開（有興趣、還沒看的片） */}
        <Section>
          <Item icon="🔖" title="待看清單" subtitle={(this.settings.watch || []).length ? "" : "有興趣、還沒看的片先記下來"} right={(this.settings.watch || []).length ? `${(this.settings.watch || []).length} 部` : ""} onTap={() => this.openWatch()} />
        </Section>
        {/* 最上面那一條「加到主畫面」還在的時候，下面不再放一次 */}
        {installCard ? null : this.installEntry()}
        {await this.versionNote()}
      </Page>
    );
  }

  // ── 設定 ──
  // ── 用 Google 登入同步設定（網頁版）──
  syncNote = ""; // 同步那一組下方的一句話（剛登入、登入失敗…）
  syncMute = false; // 正在套用伺服器的設定：這次存檔不要再傳回去
  syncTimer: any = null;
  sync(): any { return IS_WEB ? (globalThis as any).__sync : null; }
  /** 開啟時：剛從 Google 登入回來就把兩邊的設定合起來；已經登入的話，伺服器上的比較新就套用過來。之後每次存設定都自動上傳 */
  async syncStart(): Promise<void> {
    const sy = this.sync();
    if (!sy) return;
    setSiteBase(String((globalThis as any).__api || (globalThis as any).location?.origin || "")); // App 版：打正式站（web/shim.ts 的 API_BASE）
    (globalThis as any).__loginPick = () => { this.linkErr = ""; this.go(() => this.loginView()); }; // 按登入：先選用 Apple 還是 Google
    setAccount(() => sy.token()); // 登入的人：評分、貼文改用帳號身分
    setNotesViaSite(true); // 貼文經過自己的伺服器讀（才有作者的暱稱）
    setSettingsSavedHook(() => {
      if (this.syncMute || !sy.on()) return;
      const G = globalThis as any;
      G.clearTimeout(this.syncTimer);
      this.syncTimer = G.setTimeout(() => { sy.push(syncPick(this.settings)).catch(() => false); this.favPubSync().catch(() => undefined); }, 1200);
    });
    const applyLocal = (next: Settings) => { this.syncMute = true; this.settings = next; saveSettings(next); this.syncMute = false; };
    const fin: string = await sy.finish();
    if (fin === "link") { // 連結另一種登入回來：回到「同步與登出」看結果
      const b = sy.linkBack; sy.linkBack = null; this.linkBackTo = true;
      if (b && b.ways) await this.linkDone(b); else this.linkErr = (b && b.err) || "";
    }
    if (fin === "fail") { this.syncNote = "登入沒有完成，請再試一次。"; return; }
    if (fin === "ok") {
      this.pushSync(); // 有開通知的話，讓伺服器知道這台現在登入的是誰（有人回覆、追蹤時才推得到這台）
      const r = await sy.pull();
      if (r && r.data) applyLocal(syncMerge(this.settings, r.data as Partial<SyncData>));
      await sy.push(syncPick(this.settings));
      const adopted = await adoptRatings().catch(() => 0); // 這台原本匿名評的分、寫的貼文併進帳號
      // 登入前按了某個人的「登入後追蹤」：現在追蹤，等一下直接開他的個人頁
    try {
        const G = globalThis as any;
        const who = String(G.sessionStorage.getItem("ms:follow-after-login") || "").slice(0, 16);
        G.sessionStorage.removeItem("ms:follow-after-login");
        if (who) { await social("follow", { name: who, on: true }).catch(() => undefined); this.followedAfterLogin = who; }
        else if (inviteHeld()) this.inviteBack = true;
      } catch (_) {}
      this.syncNote = (r && r.data ? "已登入，這台和帳號裡的收藏已經合在一起。" : "已登入，這台的設定已經存到帳號裡。") + (adopted ? `這台原本評過的 ${adopted} 部片也併進你看過的片了。` : "");
      return;
    }
    if (!sy.on()) return;
    const r = await Promise.race([sy.pull(), sleep(2500).then(() => null)]);
    if (r && r.data && r.at > sy.at()) { applyLocal(syncApply(this.settings, r.data as Partial<SyncData>)); sy.setAt(r.at); }
  }
  /** 設定頁的一列：點進去才是登入、同步、登出這些選項 */
  /** 管理員專區（設定頁「同步與登出」下面那一列點進來）：只有管理員名單裡的 Google 帳號登入後才看得到那一列；
   *  就算有人硬開這一頁，裡面每個動作伺服器都會再驗一次身分 */
  adminTodo: { at: number; notes: number; fb: number; users: number; genres: number; uploads: number; same?: number; stubs?: number } | null = null; // 管理員待處理的數量（幾分鐘內不重讀）
  /** 管理員待處理的數量：被檢舉或被隱藏的貼文、還沒處理的意見回饋、被檢舉的帳號。讀不到的那一項當 0 */
  async loadAdminTodo(force = false): Promise<{ notes: number; fb: number; users: number; genres: number; uploads: number; same?: number; stubs?: number }> {
    if (!force && this.adminTodo && Date.now() - this.adminTodo.at < 180e3) return this.adminTodo;
    const sy = this.sync();
    const [n, f, u, g, up, same, stubs] = await Promise.all([
      sy.admin({ op: "flagged" }).then((r: any) => Object.keys(r.flagged || {}).reduce((a, k) => a + (r.flagged[k] || []).filter((x: any) => !x.keep).length, 0), () => 0), // 按過「沒問題」的不算
      sy.adm("fb", { op: "list" }).then((r: any) => Number(r.open) || 0, () => 0),
      sy.adm("users", { op: "list" }).then((r: any) => (r.list || []).length, () => 0),
      sy.admin({ op: "genres" }).then((r: any) => (r.list || []).length, () => 0),
      social<{ reported: number }>("upload-list", { count: 1 }).then((r) => Number(r.reported) || 0, () => 0), // 被檢舉的特典照片
      this.sameNameTodo().catch(() => 0), // 有使用者資料、同名對到兩部片、還沒分開的
      social<{ open: number }>("stub-list", { count: 1 }).then((r) => Number(r.open) || 0, () => 0), // 還沒處理的票根樣式回報
    ]);
    this.adminTodo = { at: Date.now(), notes: n, fb: f, users: u, genres: g, uploads: up, same, stubs };
    return this.adminTodo;
  }
  /** 有使用者資料的片裡，同一個片名對到兩個以上電影編號、而且還沒分開的有幾部（兩部片共用同一個討論區） */
  async sameNameTodo(): Promise<number> {
    const r = await this.sync().adm("users", { op: "film-audit" });
    const titles: string[] = (r.list || []).filter((x: { k: string }) => !/〔\d{4}〕$/.test(x.k)).map((x: { title: string }) => x.title); // 已經分出去的那一邊不算
    if (!titles.length) return 0;
    const [ids, moves] = await Promise.all([auditIdents(titles), auditMoves()]);
    return titles.filter((t) => { const m = (ids[t] || {}).multi; return !!m && !m.some((f) => moves.alias[f] !== undefined); }).length;
  }
  async adminHomeView(): Promise<string> {
    const t = await this.loadAdminTodo(true).catch(() => ({ notes: 0, fb: 0, users: 0, genres: 0, uploads: 0, same: 0, stubs: 0 }));
    const due = (n: number, unit: string) => (n ? `● ${n} ${unit}` : "");
    return (
      <Page title="管理員專區" onBack={() => this.back()}>
        <Section title="待處理" hint="右邊的紅點數字是還沒處理的。">
          <Item icon="💬" title="意見回饋" right={due(t.fb, "則待處理")} onTap={() => { this.adminFbTab = "open"; this.go(() => this.adminFeedbackView(), "讀取回饋…"); }} />
          <Item icon="🛡" title="貼文管理" right={due(t.notes, "則待複查")} onTap={() => { this.adminTab = "flagged"; this.go(() => this.adminNotesView(), "讀取貼文…"); }} />
          <Item icon="🏷" title="類別回報" right={due(t.genres || 0, "部待審")} onTap={() => this.go(() => this.adminGenreView(), "讀取中…")} />
          <Item icon="🪪" title="帳號管理" right={due(t.users, "個被檢舉")} onTap={() => { this.adminUserQ = ""; this.go(() => this.adminUsersView(), "讀取帳號…"); }} />
        </Section>
        <Section title="內容">
          <Item icon="🎁" title="海報特典" onTap={() => this.go(() => this.adminBonusView(), "讀取中…")} />
          <Item icon="🖼" title="特典配圖" subtitle="幫大家記的特典換圖、補圖" onTap={() => { this.adminGiftQ = ""; this.go(() => this.adminGiftsView(), "讀取中…"); }} />
          <Item icon="📷" title="使用者上傳的照片" right={due(t.uploads, "張待處理")} onTap={() => this.go(() => this.adminUploadsView(), "讀取中…")} />
          <Item icon="🎟" title="票根樣式回報" right={due(t.stubs || 0, "則待處理")} onTap={() => this.go(() => this.adminStubView(), "讀取中…")} />
          <Item icon="🧾" title="電影編號盤點" right={due(t.same || 0, "部同名待分開")} onTap={() => this.go(() => this.adminAuditView(), "盤點中…")} />
          <Item icon="🗓" title="每月主題" onTap={() => this.go(() => this.adminMonthView(), "讀取中…")} />
          <Item icon="📣" title="發送公告" onTap={() => { this.newsPlan = null; this.go(() => this.adminNewsView(), "讀取中…"); }} />
        </Section>
        <Section title="系統" hint="只有管理員名單裡的 Google 帳號登入後才看得到這一區。">
          <Item icon="🔄" title="排程狀況" onTap={() => this.go(() => this.dataStatusView(true), "讀取中…")} />
          <Item icon="📈" title="用量" onTap={() => this.go(() => this.adminUsageView(), "讀取用量…")} />
          <Item icon="👥" title="管理員名單" onTap={() => this.go(() => this.adminListView(), "讀取名單…")} />
        </Section>
      </Page>
    );
  }
  meJob: Promise<void> | null = null; // 首頁在背景讀帳號資訊（年度回顧卡片要看片單有沒有片）
  meMem: { at: number; data: { user: Profile | null; counts: SocialCounts; admin?: boolean } } | null = null; // 設定頁最上面的帳號資訊（一分鐘內不重讀）
  /** 上一次讀到的自己（暱稱、頭像、公開與否）：存在這台裝置，設定頁一打開就先畫這份，不用等伺服器；讀到新的再換掉。
   *  自己改了頭像、暱稱時當場換成新的，不會先閃一下舊圖。只認同一個登入（換帳號、登出就不用） */
  meLast: { acct: string; user: Profile | null; admin?: boolean } | null | undefined = undefined;
  meAcct(): string { const sy = this.sync(); const t = sy && sy.on() ? String(sy.token() || "") : ""; return t ? t.slice(-16) : ""; }
  meLastNow(): { user: Profile | null; admin?: boolean } | null {
    if (this.meLast === undefined) { try { this.meLast = JSON.parse((globalThis as any).localStorage.getItem("ms:me-last") || "null"); } catch (_) { this.meLast = null; } }
    const a = this.meAcct();
    return this.meLast && a && this.meLast.acct === a ? this.meLast : null;
  }
  meKeep(user: Profile | null, admin?: boolean): void {
    const a = this.meAcct();
    const lite = user ? { name: user.name, color: user.color, emoji: user.emoji || "", ph: user.ph || "", mb: user.mb, mem: user.mem, mh: user.mh, inv: user.inv, pub: !!user.pub, hidden: !!user.hidden } : null;
    if (user && user.inv !== undefined && !this.themeOk(user) && this.settings.theme) { delete this.settings.theme; themeApply(); saveSettings(this.settings); } // 換了一個還不能用主題色的帳號
    this.meLast = a ? { acct: a, user: lite, admin: !!admin } : null;
    try { const ls = (globalThis as any).localStorage; if (this.meLast) ls.setItem("ms:me-last", JSON.stringify(this.meLast)); else ls.removeItem("ms:me-last"); } catch (_) {}
  }
  /** 現在要畫的自己：剛讀到的優先，沒有就用上一次存的 */
  meNow(): { user: Profile | null; admin?: boolean } | null { return this.meMem ? this.meMem.data : this.meLastNow(); }
  /** 設定頁最上面：沒登入 = 用 Google 登入；登入了 = 帳號資訊（暱稱、Gmail、片單和追蹤的數字），以及片單、同步的入口 */
  async accountSection(): Promise<string> {
    const sy = this.sync();
    if (!sy) return "";
    if (!sy.on())
      return (
        <Section title="帳號" hint="登入後：收藏和設定會跟著帳號走；評過的片會記在你的個人頁；可以取暱稱、公開個人頁、追蹤別人。不登入也能照常使用。登入即表示同意服務條款（設定 → 關於片刻）。">
          <Item icon="👤" title={LOGIN()} subtitle="同步收藏、記錄看過的片、追蹤片友" accent onTap={() => sy.login()} />
        </Section>
      );
    if (!this.meMem || Date.now() - this.meMem.at > 60e3) {
      // 最多等 0.9 秒，不拖慢設定頁；等不到先顯示「讀取中」，下次重畫就有了
      const job = social<{ user: Profile | null; counts: SocialCounts; admin?: boolean; unread?: number }>("me").then((d) => { this.meMem = { at: Date.now(), data: d }; this.meKeep(d.user, d.admin); this.setUnread(d.unread || 0); return d.admin ? this.loadAdminTodo().then(() => undefined, () => undefined) : undefined; }, () => undefined); // 管理員：順便讀還有幾件沒處理
      await Promise.race([job, sleep(this.meLastNow() ? 0 : 900)]); // 有上一次存的就先畫那份，不等
      this.late.push(job); // 還沒讀完的話，讀好之後補畫一次
    }
    const me = this.meNow();
    // 管理員：設定頁外面就看得到還有幾件沒處理（背景讀，讀好補畫上去；三分鐘內不重讀）
    if (me && me.admin && (!this.adminTodo || Date.now() - this.adminTodo.at > 180e3)) this.late.push(this.loadAdminTodo().then(() => undefined, () => undefined));
    const todoN = me && me.admin && this.adminTodo ? this.adminTodo.notes + this.adminTodo.fb + this.adminTodo.users + this.adminTodo.genres + this.adminTodo.uploads + (this.adminTodo.same || 0) + (this.adminTodo.stubs || 0) : 0;
    // 個人檔案的那一列拿掉了：設定是從個人頁右上角進來的，不用再點回個人頁（使用者定的）。這裡只留帳號的開關和同步
    // 上面「帳號」只放登入的 Google 帳號（同步與登出）；下面「隱私」放公開個人頁、推薦片友兩個開關
    const rows = this.privacyRows();
    const email = String((sy.email && sy.email()) || "");
    return (
      <>
        <Section title="帳號"><Item icon="🔄" title="同步與登出" subtitle={email || "收藏和設定自動同步中"} onTap={() => this.go(() => this.syncView())} /></Section>
        {rows ? <Section title="隱私">{rows}</Section> : null}
        {me && me.admin ? <Section><Item icon="🛡" title="管理員專區" subtitle="處理回饋、貼文與帳號" right={todoN ? `● ${todoN} 件待處理` : ""} onTap={() => this.go(() => this.adminHomeView(), "讀取中…")} /></Section> : null}
      </>
    );
  }
  /** 跳出來的小視窗（不是整頁）：標題、幾行說明、確定和取消。點視窗外面等於取消。放在畫面的任何地方都可以（固定在螢幕中間） */
  dialog(o: { title: string; lines: string[]; ok: string; cancel: string; danger?: boolean; onOk: () => void | Promise<void>; onCancel: () => void }): string {
    return (
      <div class="dlg-wrap">
        <div class="dlg-bg" onTap={o.onCancel}></div>
        <div class="dlg" role="alertdialog" aria-modal="true" aria-label={o.title}>
          <div class="dlg-tx">
            <b>{esc(o.title)}</b>
            {o.lines.length > 1 ? <ul>{o.lines.map((l) => <li>{esc(l)}</li>).join("")}</ul> : <p>{esc(o.lines[0] || "")}</p>}
          </div>
          <div class="dlg-act">
            <button type="button" onTap={o.onCancel}>{esc(o.cancel)}</button>
            <button type="button" class={o.danger ? "ok danger" : "ok"} onTap={o.onOk}>{esc(o.ok)}</button>
          </div>
        </div>
      </div>
    );
  }
  /** 設定頁帳號卡裡的兩列：公開個人頁的開關（改之前先說清楚會怎樣）、同步與登出 */
  privacyRows(): string {
    const sy = this.sync();
    if (!sy || !sy.on()) return "";
    const me = this.meNow(), u = me && me.user;
    return (
      <>
        {u && !u.hidden ? <Item sw={!!u.pub} icon="🌐" title="公開個人頁" subtitle={u.pub ? "任何人都能看你的個人頁、追蹤你" : "只有你同意追蹤的人看得到"} chevron={false} onTap={() => { this.pubAsk = Date.now(); }} /> : null}
        {u && !u.hidden ? <Item sw={!this.settings.feedSugOff} icon="👥" title="推薦片友" subtitle="在「為你推薦」看到可能想追蹤的片友" chevron={false} onTap={() => { this.settings.feedSugOff = !this.settings.feedSugOff; saveSettings(this.settings); if (this.feedMem) this.feedMem = null; }} /> : null}
        {u ? <Item icon="🚫" title="封鎖名單" subtitle="封鎖的片友看不到你的個人頁、不能追蹤你" onTap={() => { this.blocksMem = null; this.go(() => this.blocksView(), "讀取中…"); }} /> : null}
        {u && !u.hidden && Date.now() - this.pubAsk < 60e3 ? this.dialog({
          title: u.pub ? "改成不公開？" : "公開個人頁？",
          lines: u.pub
            ? ["看過的片、貼文、粉絲和追蹤名單只有你同意追蹤的人看得到", "別人還是看得到你的暱稱、頭像、自我介紹和四個數字", "想追蹤你的人要先送出要求、等你同意", "你寫的貼文在討論區會顯示成匿名", "現有的粉絲不會被移除"]
            : ["任何人都看得到你看過的片（片名、分數、貼文、觀影日期）、粉絲和追蹤名單", "不用你同意就能追蹤你", "你寫的貼文旁邊會顯示暱稱", "還在等你同意的追蹤要求會全部直接通過", "設成只有自己看得到的那幾筆不會公開"],
          ok: u.pub ? "改成不公開" : "公開", danger: !!u.pub, cancel: "取消",
          onCancel: () => { this.pubAsk = 0; },
          onOk: async () => {
            this.pubAsk = 0;
            try { await social("profile-set", { name: u.name, pub: !u.pub }); this.meKeep({ ...u, pub: !u.pub }, !!(me && me.admin)); this.meMem = null; this.diaryMem = null; await this.ui.toast(u.pub ? "個人頁改成不公開了" : "個人頁公開了"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
          },
        }) : null}
      </>
    );
  }
  syncLink(): string {
    const sy = this.sync();
    if (!sy) return "";
    return (
      <Section title="同步">
        <Item icon="🔄" title={"帳號同步"} subtitle={sy.on() ? "收藏和設定有變動會自動同步" : "讓主畫面的 App 和瀏覽器用同一份收藏"} right={sy.on() ? "已登入" : "未登入"} onTap={() => this.go(() => this.syncView())} />
      </Section>
    );
  }
  syncWho: { admin: boolean; ways?: LoginWays | null } | null = null; // 這次登入是不是管理員（這次開啟問過一次就記著）


  // ── 我的片單、個人頁、追蹤（只有網頁版；要用 Google 登入）──
  diaryTab = "mine"; // 片單頁看哪一塊：mine 我的片單／feed 動態／people 找人
  peopleQ = ""; // 找人的搜尋字
  diaryMem: { at: number; list: DiaryEntry[] } | null = null; // 自己的片單（一分鐘內不重讀）
  profileDraft: ProfileDraft | null = null; // 編輯個人檔案時還沒存的內容
  diaryJob: Promise<DiaryEntry[]> | null = null; // 正在讀的那一次：同時要的人共用，不重複發請求
  async myDiary(force = false): Promise<DiaryEntry[]> {
    if (!force && this.diaryMem && Date.now() - this.diaryMem.at < 60e3) return this.diaryMem.list;
    if (!force && this.diaryJob) return this.diaryJob;
    const job = this.diaryRead(force);
    this.diaryJob = job;
    try { return await job; } finally { if (this.diaryJob === job) this.diaryJob = null; }
  }
  async diaryRead(force: boolean): Promise<DiaryEntry[]> {
    const r = await social<{ list: DiaryEntry[] }>("mine");
    this.diaryMem = { at: Date.now(), list: r.list || [] }; this.diaryBad = this.diaryErr = false;
    this.diaryMore = (r.list || []).length >= 100; // 伺服器一次只給最近 100 筆：更早的要用 myEntry 照片名鍵補讀
    if (force) this.diaryMiss = {};
    return this.diaryMem.list;
  }
  diaryErr = false; // 剛才要重讀自己的片單卻讀不到（手上那份過期了）
  diaryAsk: Record<string, 1> = {}; // 評分卡：正在背景補讀的片
  diaryMore = false; // 自己的片單超過 100 筆（myDiary 拿到的只是最近 100 筆）
  diaryMiss: Record<string, number> = {}; // 補讀過、確定沒有紀錄的片（一分鐘內不重問）
  /** 自己在某一部片的那一筆。片單超過 100 筆時，較早的片不在 myDiary 裡：向伺服器只拿這一筆（讀一列），拿到就放進記憶體那一份，
   *  其他照 diaryMem 找的地方也認得。不這樣做的話，較早記的片會被當成沒記過（發文時把原本的觀影蓋掉、電影頁說沒看過） */
  async myEntry(k: string): Promise<DiaryEntry | null> {
    const list = await this.myDiary().catch(() => { this.diaryErr = true; return [] as DiaryEntry[]; });
    const hit = list.find((e) => e.k === k) || null;
    if (hit || !k || !this.diaryMore || !signedIn()) return hit;
    if (this.diaryMiss[k] && Date.now() - this.diaryMiss[k] < 60e3) return null;
    const r = await social<{ list: DiaryEntry[]; one?: number }>("mine", { m: k, one: 1 }).catch(() => null);
    if (!r) return null; // 連不上：不記成「沒有」，下次再問
    const e = r.one ? (r.list || []).find((x) => x.k === k) || null : null; // 舊版伺服器不認 one（回的是最近 100 筆）：當作沒有
    if (!e) { this.diaryMiss[k] = Date.now(); return null; }
    if (this.diaryMem && !this.diaryMem.list.some((x) => x.k === k)) this.diaryMem.list.push(e);
    return e;
  }
  /** 改紀錄之前用：一定重讀，讀不到就丟出錯誤（myEntry 讀不到和沒有都回 null，只能拿來顯示） */
  async entrySure(k: string): Promise<DiaryEntry | null> {
    const hit = (await this.myDiary(true)).find((x) => x.k === k) || null;
    if (hit || !this.diaryMore) return hit;
    const r = await social<{ list: DiaryEntry[]; one?: number }>("mine", { m: k, one: 1 });
    const e = r.one ? (r.list || []).find((x) => x.k === k) || null : null;
    if (e && this.diaryMem && !this.diaryMem.list.some((x) => x.k === k)) this.diaryMem.list.push(e);
    return e;
  }
  /** 用片名開那部片的頁面（上映中、即將上映、已下檔、影展片都找得到） */
  async openTitle(title: string, fid?: string): Promise<void> {
    // 紀錄上有電影編號：先開「現在認定成同一個編號」的那一部（同名的別部片、改過片名的才不會開錯）；找不到才照舊用片名
    if (fid && /^tt\d+$/.test(fid) && (await this.openTw(await twFilmOfImdb(fid).catch(() => null)))) return;
    const fav: FavMovie = { key: communityKey(title), title, at: 0 };
    const row = (await favMovieRows({ ...this.settings, favMovies: [fav] }).catch(() => [] as FavRow[]))[0];
    if (row) this.openFavRow(row); else this.go(() => this.favMovieView(fav), `讀取《${title}》…`);
  }
  sharePick = 0; // 「分享片刻給朋友」選了哪一段文字
  /** 分享片刻給朋友：先選一段文字（預選第一段），按「分享」才開系統的分享選單。
   *  送出去的是「選中的那段文字、換行、片刻的網址」；短標籤、字數、「預設」只是給選的人看的 */
  shareAppView(): string {
    const n = this.cinemas.length || 106; // 影城間數跟著實際的清單走（還沒讀到就用 106）
    const OPTIONS = [
      // 每一句講一個不同的重點（不是每句都在講幾間影城）：查場次、電影頁、評分、討論區、追蹤影人、票房、影展、找片
      { label: "查場次", text: `每次查電影都要開好幾個 App，後來我都用片刻，一次查全台 ${n} 間影城的場次，選好還能直接加到行事曆。` },
      { label: "電影頁", text: "片刻的電影頁一頁看完：簡介、海報、預告、四大評分、導演編劇演員、票房，還有全台的場次。" },
      { label: "四大評分", text: "想知道一部片值不值得看，我都先開片刻：IMDb、爛番茄、爆米花、TMDB 四個評分一次看。" },
      { label: "寫影評", text: "片刻可以幫每部看過的電影打分數、寫心得，討論區還能看別人的想法，也能跟朋友互相追蹤、看對方最近看了哪幾部。" },
      { label: "我的特典", text: "看電影拿到的海報、小卡，片刻可以拍照記下來，也查得到每部片有發哪些特典。" },
      { label: "影人作品", text: "片刻查得到導演、編劇、演員的介紹和所有作品，喜歡的影人還能收藏起來。" },
      { label: "看票房", text: "片刻看得到每週和歷年的台灣票房，可以照國別、發行商、類別篩選，再照票房或評分排。" },
      { label: "影展", text: "影展的片單、時刻表和簡介，片刻都整理好了，排片方便很多。" },
      { label: "找片看", text: "不知道要看什麼的時候，我用片刻找：現在有哪些場次、附近的影城在演什麼、有哪些特別場，一次看。" },
    ];
    const pick = OPTIONS[this.sharePick] || OPTIONS[0];
    return (
      <Page title="分享片刻給朋友" onBack={() => this.back()}>
        {/* 直接列出每一句的全文，點一句選它（打勾）；下面兩顆按鈕。網址會自動接在後面，寫在說明裡 */}
        <Section title="選一句話" hint={`分享時會附上片刻的網址：${SITE_URL.replace(/^https?:\/\//, "")}`}>
          {OPTIONS.map((o, i) => (
            <Item title={o.text} check={i === this.sharePick} accent={i === this.sharePick} chevron={false} onTap={() => { this.sharePick = i; }} />
          ))}
        </Section>
        {/* 句子多、頁面長：兩顆按鈕固定在畫面下方（底部分頁列的上面），不用捲到底才按得到；下面留一塊空白，最後一句才不會被按鈕蓋住 */}
        <div class="fixbar-sp" />
        <div class="fixbar">
          <Button label="分享" onTap={async () => { useEvent("ashare"); await (ShareSheet as any).present([pick.text, SITE_URL + "/"], "已複製分享文字"); }} />
          <Button label="只複製連結" kind="secondary" onTap={async () => { useEvent("ashare"); Pasteboard.copy(SITE_URL + "/"); await this.ui.toast("已複製連結"); }} />
        </div>
      </Page>
    );
  }
  // ── 邀請朋友（網頁版；手機 App 版還不能登入，不放）──
  // 朋友從 /s?iv=代號 進來、第一次登入（Google 或 Apple）並取好暱稱就算一位（伺服器算，見 web/social.js 的 inviteCount）。
  // 放映廳是一張固定的圖（/invite-hall.jpg），頭像照座位的位置疊上去；朋友那一邊只看得到坐了幾位，不說是誰
  /** seats：每個座位坐了誰（null = 有人坐，但不說是誰）；top：銀幕上的字 */
  inviteHall(seats: ({ name: string; color: string; emoji?: string; ph?: string } | null)[], top: string, label: string): string {
    imgFont();
    return (
      <div class="hall" role="img" aria-label={label}>
        <img src="/invite-hall.jpg" alt="" width="1074" height="900" />
        <div class="hall-scr">{top}</div>
        {seats.slice(0, HALL_SEATS.length).map((u, i) => (
          <span class={"hall-s" + (i < 5 ? " far" : "")} style={`left:${HALL_SEATS[i][0]}%;top:${HALL_SEATS[i][1]}%`}>{u ? this.avatar({ ...u, mb: 0 } as typeof u) : <span class="av anon">{lucide("user", 18)}</span>}</span>
        ))}
      </div>
    );
  }
  inviteLink(code: string): string { return `${SITE_URL}/s?iv=${code}`; }
  async inviteView(): Promise<string> {
    const r = await social<InviteInfo>("invite");
    if (r.mem) return this.memberView(r);
    const left = r.goal - r.n, link = this.inviteLink(r.code);
    // 有人刪掉帳號、或被停用：人數照算、名單上沒有他，座位就坐一個不具名的
    const seats = Array.from({ length: Math.min(r.n, r.goal) }, (_, i) => r.list[i] || null);
    const top = <><b>還差 {left} 位</b><span>坐滿 {r.goal} 位，成為片刻會員</span></>;
    return (
      <Page title="邀請朋友" still onBack={() => { this.inviteAll = false; this.back(); }}>
        {this.inviteHall(seats, top, `${r.goal} 個座位坐了 ${r.n} 位，還差 ${left} 位成為片刻會員`)}
        <div class="iv-btns">
          <Button label="分享邀請連結" onTap={async () => { useEvent("ivshare"); await (ShareSheet as any).present(["我在片刻幫你留了一個位子，一起記錄看過的電影：", link], "已複製邀請連結"); }} />
          <div class="iv-2">
            <button class="pf-btn" onTap={async () => { useEvent("ivshare"); Pasteboard.copy(link); await this.ui.toast("已複製邀請連結"); }}>複製連結</button>
            <button class="pf-btn" onTap={() => { useEvent("ivcard"); this.go(() => this.inviteCardView(r.code), "產生圖卡…"); }}>QR Code 圖卡</button>
          </div>
          <p class="hint">朋友從你的連結進來，第一次登入並取好暱稱，就算一位。連結打不開時，也可以請他取暱稱時填你的邀請代號 <button class="iv-code" aria-label={`複製邀請代號 ${r.code}`} onTap={async () => { useEvent("ivshare"); Pasteboard.copy(r.code); await this.ui.toast("已複製邀請代號"); }}>{r.code}<i class="ic-em" aria-hidden="true">{lucide("copy", 14)}</i></button></p>
        </div>
        <Section title="坐滿後會多這些">
          {INVITE_PERKS.map(([ic, t, d], i) => <button class="item me-perk tap" onTap={() => { if (t === "主題色" && r.n >= r.theme) this.go(() => this.themeView()); else this.unlockOpen(i, true); }}><span class="me-perk-i" aria-hidden="true">{lucide(ic, 20)}</span><div><b>{t}</b><span>{t === "主題色" ? (r.n >= r.theme ? "已經先開放給你了" : `${d}；滿 ${r.theme} 位就先開放`) : d}</span></div><i class="cv r" aria-hidden="true" /></button>)}
        </Section>
        {this.inviteFriends(r, "已加入")}
      </Page>
    );
  }
  /** 邀請頁、會員頁共用：已經加入的朋友 */
  inviteFriends(r: InviteInfo, title: string): string {
    const recent = r.list.slice().reverse(), shown = this.inviteAll ? recent : recent.slice(0, 5);
    return (
        <Section title={`${title}（${r.n}）`} hint={r.n > r.list.length ? "有朋友刪掉了帳號：名單上不會列出，人數照算。" : ""}>
          {shown.length ? shown.map((u) => <button class="item iv-row" onTap={() => this.go(() => this.profileView(u.name), "讀取個人頁…")}>{this.avatar(u)}<span class="iv-n">{this.nameMark(u.name, u)}</span><span class="iv-d">{mdY(new Date(u.at + 288e5).toISOString().slice(0, 10))} 加入</span></button>) : <Note text={r.n ? "加入的朋友都刪掉帳號了。" : "還沒有朋友加入。"} />}
          {recent.length > shown.length ? <button class="iv-more" onTap={() => { this.inviteAll = true; }}>看全部 {recent.length} 位</button> : null}
        </Section>
    );
  }
  // ── 片刻會員（邀請滿 10 位；主題色滿 3 位先開放）──
  isMember(): boolean { const m = this.meNow(); return !!(m && m.user && m.user.mem); }
  themeOk(u: Profile | null): boolean { return !!u && !!(u.mem || (u.inv || 0) >= 3); }
  /** 頭像外面一圈光和繞圈的字（會員頁、導覽） */
  memberRing(u: { name: string; color: string; emoji?: string; ph?: string }, year: number): string {
    return (
      <div class="mb-ring" role="img" aria-label={`片刻會員 ${year}`}>
        <img src="/member-corona.webp" alt="" />
        <svg viewBox="0 0 240 240" aria-hidden="true"><defs><linearGradient id="mbg" gradientUnits="userSpaceOnUse" x1="50" y1="40" x2="195" y2="205"><stop offset="0" stop-color="#fff3d2" /><stop offset=".4" stop-color="#ffd0ac" /><stop offset=".72" stop-color="#ffc4e2" /><stop offset="1" stop-color="#d2daff" /></linearGradient><path id="mbp" d="M120 201a81 81 0 1 1 .1 0" /></defs><text font-size="13.5" font-weight="700" fill="url(#mbg)" textLength="506" lengthAdjust="spacing"><textPath href="#mbp">{`片刻會員・${year}・`.repeat(3)}</textPath></text></svg>
        {this.avatar({ name: u.name, color: u.color, emoji: u.emoji, ph: u.ph }, true)}
      </div>
    );
  }
  memberQr(link: string): string {
    const q = (globalThis as any).__qr ? (globalThis as any).__qr(link) : null;
    return q ? <span class="mb-qr" role="img" aria-label="你的邀請 QR Code"><svg viewBox={`0 0 ${q.n} ${q.n}`} shape-rendering="crispEdges" aria-hidden="true"><path d={q.d} fill="#0b0b0d" /></svg><img src="/icon-192.png" alt="" /></span> : "";
  }
  async memberView(r: InviteInfo): Promise<string> {
    imgFont();
    if (!this.meMem || !this.meMem.data.user || !this.meMem.data.user.mem) { const d = await social<{ user: Profile | null; counts: SocialCounts; admin?: boolean }>("me"); this.meMem = { at: Date.now(), data: d }; this.meKeep(d.user, d.admin); }
    const u = this.meMem.data.user!, year = new Date(r.mem + 288e5).getUTCFullYear(), link = this.inviteLink(r.code);
    if (!this.settings.memberSeen) return this.memberDoneView(r);
    const theme = (APP_COLORS.find((x) => x[0] === (this.settings.theme || "blue")) || APP_COLORS[0])[1], tone = MEMBER_TONES.find((x) => x[0] === this.settings.cardTone);
    const list = await this.myDiary().catch(() => null);
    return (
      <Page title="片刻會員" still onBack={() => { this.inviteAll = false; this.back(); }}>
        <div class="mb-card">
          {this.memberRing(u, year)}
          <div class="mb-gl mb-id">
            <div><span class="mb-mk"><img src="/icon-192.png" alt="" />片刻</span><b>{esc(u.name)}</b><p>掃了就是你的邀請</p></div>
            {this.memberQr(link)}
          </div>
        </div>
        <div class="iv-btns">
          <Button label="分享會員卡" onTap={() => { useEvent("mbcard"); this.go(() => this.memberCardView(r.code, year), "產生會員卡…"); }} />
          <div class="iv-2">
            <button class="pf-btn" onTap={async () => { useEvent("ivshare"); Pasteboard.copy(link); await this.ui.toast("已複製邀請連結"); }}>複製邀請連結</button>
            <button class="pf-btn" onTap={() => { useEvent("ivcard"); this.go(() => this.inviteCardView(r.code), "產生圖卡…"); }}>邀請圖卡</button>
          </div>
        </div>
        <Section title="會員功能" hint="外框是公開的，片友在你的頭像旁邊看得到；關掉就只有你知道自己是會員。">
          <Item title="顯示會員外框" sw={!u.mh} chevron={false} onTap={async () => {
            const on = !!u.mh;
            try { await social("member-set", { frame: on }); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); return; }
            if (on) { delete u.mh; u.mb = year; } else { u.mh = 1; delete u.mb; }
            this.meKeep(u, this.meMem!.data.admin);
          }} />
          <Item title="會員圖卡" right={tone ? tone[1] : "三款"} onTap={() => this.go(() => this.memberCardsView(), "產生圖卡…")} />
          <Item title="觀影總覽" right={list ? `${list.length} 部` : ""} onTap={() => this.go(() => this.overviewView(), "整理觀影紀錄…")} />
          <Item title="主題色" right={theme} onTap={() => this.go(() => this.themeView())} />
          <Item title="典藏紀念票" onTap={() => this.go(() => this.goldPickView(), "讀取中…")} />
          <Item title="功能導覽" onTap={() => this.unlockOpen(0)} />
        </Section>
        {this.inviteFriends(r, "你邀請的朋友")}
      </Page>
    );
  }
  /** 成為會員後第一次打開：全場坐滿 */
  memberDoneView(r: InviteInfo): string {
    const seats = Array.from({ length: r.goal }, (_, i) => r.list[i] || null);
    const seen = () => { this.settings.memberSeen = Date.now(); saveSettings(this.settings); };
    return (
      <div class="mb-full done">
        {this.inviteHall(seats, <><b>片刻會員</b><span>{r.goal} 位都到了，開演</span></>, "放映廳坐滿了")}
        <h1>全場坐滿，<br />你是片刻會員了</h1>
        <p class="mb-l">謝謝你帶 {r.goal} 位朋友來。<br />會員不會到期，也不用付費。</p>
        <button class="mb-go" onTap={() => { seen(); this.unlockOpen(0); }}>看看多了什麼</button>
        <button class="mb-later" onTap={seen}>之後再看</button>
      </div>
    );
  }
  /** 五個會員功能的導覽。peek = 還不是會員，從邀請頁點一列先看看（只看那一個） */
  unlockAt = 0; unlockPeek = false; unlockTone = 1; unlockTheme = "red";
  unlockOpen(i: number, peek = false): void { this.unlockAt = i; this.unlockPeek = peek; this.unlockTheme = this.settings.theme || (peek ? "red" : "blue"); this.go(() => this.unlockView(), "讀取中…"); }
  /** 導覽、會員圖卡頁拿來示範的片：自己最近看過、沒有設成只有自己看得到的那一部 */
  async demoFilm(): Promise<DiaryEntry | null> {
    const list = signedIn() ? await this.myDiary().catch(() => [] as DiaryEntry[]) : [];
    return list.filter((e) => !e.priv).sort((a, b) => b.at - a.at)[0] || null;
  }
  async demoCard(tone: string, kind: "story" | "post" = "story"): Promise<string> {
    const e = await this.demoFilm(), title = e ? e.title : "片刻", u = (this.meNow() || { user: null }).user;
    const poster = e ? await Promise.race([this.topPoster(e).catch(() => ""), sleep(12000).then(() => "")]) : "";
    return (ShareSheet as any).movieImage({ title, poster, link: e ? this.movieLink(title) : SITE_URL, scan: e ? "掃描看這部片" : "掃描打開片刻", ...(tone ? { tone } : {}), name: u ? u.name : "", color: profileColor(u ? u.color : "gray"), ink: profileInk(u ? u.color : "gray"), emoji: u ? u.emoji || "" : "🎬", photo: u ? u.ph || "" : "", text: "", plain: true }, kind).catch(() => "");
  }
  async unlockView(): Promise<string> {
    imgFont();
    const i = this.unlockAt, [title, line] = UNLOCK[i], peek = this.unlockPeek, m = this.meNow(), u = (m && m.user) || ({ name: "片刻", color: "blue", emoji: "🎬" } as Profile);
    const year = u.mem ? new Date(u.mem + 288e5).getUTCFullYear() : Number(todayTPE().slice(0, 4));
    let demo = "";
    if (i === 0) demo = <>{this.memberRing(u, year)}<div class="mb-gl mb-post"><div>{this.avatar({ name: u.name, color: u.color, emoji: u.emoji, ph: u.ph, mb: year })}<span><b>{esc(u.name)}</b><small>貼文、留言、片友名單都看得到</small></span></div></div></>;
    else if (i === 1) {
      this.makeBegin("產生會員圖卡");
      const urls: string[] = await this.makeAll(MEMBER_TONES.map(([t]) => this.demoCard(t)), "畫圖卡", 1); this.makeEnd();
      const at = this.unlockTone, pos = (k: number) => (k - at + 3) % 3; // 0 中間、1 右邊、2 左邊
      demo = <><div class="mb-fan">{urls.map((x, k) => x ? <img src={x} alt={k === at ? `${MEMBER_TONES[k][1]}圖卡` : ""} style={`z-index:${pos(k) ? 1 : 2};transform:translate(${["-50%", "14%", "-114%"][pos(k)]},-50%) scale(${pos(k) ? 0.82 : 1}) rotate(${[0, 5, -5][pos(k)]}deg);opacity:${pos(k) ? 0.75 : 1}`} /> : null)}</div>
        <div class="mb-pick">{MEMBER_TONES.map(([, n], k) => <button class={k === at ? "on" : ""} aria-pressed={k === at ? "true" : "false"} onTap={() => { this.unlockTone = k; }}>{n}</button>)}</div></>;
    } else if (i === 2) { const o = peek ? null : await this.myDiary().then(overviewOf).catch(() => null); demo = this.overviewCard(o && o.films ? o : OV_SAMPLE, !(o && o.films)); }
    else if (i === 3) demo = <>{this.themeDemo(this.unlockTheme)}<div class="mb-gl" style="width:100%;max-width:400px">{this.themeSeats(this.unlockTheme, (t) => { this.unlockTheme = t; if (!peek) this.colorSet(t); })}</div></>;
    else { const url = await this.goldDemo(); demo = url ? <img class="mb-tk" src={url} alt="典藏款觀影紀念票（模擬票根）" /> : ""; }
    const last = peek || i === UNLOCK.length - 1;
    return (
      <div class={"mb-full" + (i % 4 === 0 ? " dusk" : "")}>
        <div class="mb-top">
          <button class="mb-c" aria-label={peek || !i ? "返回" : "上一個"} onTap={() => { if (peek || !i) this.back(); else { this.unlockAt = i - 1; (globalThis as any).scrollTo(0, 0); } }}><i class="cv l" aria-hidden="true" /></button>
          {peek ? null : <span class="mb-dots" role="img" aria-label={`第 ${i + 1} 個，共 5 個`}>{UNLOCK.map((_, k) => <i class={k === i ? "on" : ""} />)}</span>}
          {peek ? <span class="mb-later">邀滿 {i === 3 ? 3 : 10} 位開放</span> : <button class="mb-c" aria-label="關閉" onTap={() => this.back()}>{lucide("x", 20)}</button>}
        </div>
        <h1>{title}</h1>
        <p class="mb-l">{line}</p>
        <div class="mb-demo">{demo}</div>
        <button class="mb-go" onTap={() => { if (last) this.back(); else { this.unlockAt = i + 1; (globalThis as any).scrollTo(0, 0); } }}>{peek ? "知道了" : last ? "完成" : "下一個"}</button>
      </div>
    );
  }
  /** 分享會員卡 */
  async memberCardView(code: string, year: number): Promise<string> {
    const sheet = ShareSheet as any, u = (this.meNow() || { user: null }).user;
    this.makeBegin("產生會員卡");
    let url = "";
    try { if (u) url = await sheet.memberImage({ name: u.name, color: profileColor(u.color), ink: profileInk(u.color), emoji: u.emoji || "", photo: u.ph || "", link: this.inviteLink(code), year }).catch(() => ""); } finally { this.makeEnd(); }
    return <Page title="會員卡" still onBack={() => this.back()}>{this.cardBox(url, "片刻會員卡", "pianke-member.png", "ivshare", "QR Code 是你的邀請連結：成為會員後也能繼續邀。")}</Page>;
  }
  /** 圖卡預覽＋分享、儲存兩顆按鈕 */
  cardBox(url: string, alt: string, file: string, ev: "ivshare" | "mshare", hint: string): string {
    const sheet = ShareSheet as any, canSend = !!(sheet.canSendImage && sheet.canSendImage());
    const send = (save: boolean) => async () => {
      const r = await sheet.sendImage(url, file, save, "");
      if (r === "shared" || r === "saved") useEvent(ev);
      if (r === "saved") await this.ui.toast("已存成圖片檔"); else if (r === "fail") await this.ui.toast("圖片沒有產生成功，再試一次");
    };
    return (
      <Section hint={hint}>
        {url ? <div class="yr-pv story"><img src={url} alt={alt} /></div> : <Note kind="warn" text="圖片沒有產生成功，回上一頁再試一次。" />}
        {url ? <div class="yr-btns">{canSend ? <Button label="分享" onTap={send(false)} /> : null}<Button kind={canSend ? "secondary" : undefined} label="儲存圖片" onTap={send(true)} /></div> : null}
      </Section>
    );
  }
  /** 會員圖卡：挑一款當之後分享圖卡的樣子（電影圖卡、貼文圖卡都用這一款，分享時也能再換） */
  async memberCardsView(): Promise<string> {
    this.makeBegin("產生圖卡");
    let url = "", film: DiaryEntry | null = null;
    try { film = await this.demoFilm(); url = await this.demoCard(await this.cardTone()); } finally { this.makeEnd(); }
    return (
      <Page title="會員圖卡" still subtitle={film ? `《${film.title}》` : ""} onBack={() => this.back()}>
        {this.tonePick()}
        {this.cardBox(url, "會員圖卡", "pianke-movie.png", "mshare", "選好的款式會用在你之後分享的電影圖卡和貼文圖卡，分享時也可以再換。")}
      </Page>
    );
  }
  /** 觀影總覽的主卡：總部數、每年幾部、三個「最常」 */
  overviewCard(o: Overview, sample = false): string {
    const max = Math.max(1, ...o.years.map((x) => x[1])), day = o.days.indexOf(Math.max(...o.days)), n = o.years.length;
    const rows: [string, string][] = [["最常去的影城", o.places[0] ? `${o.places[0][0]}・${o.places[0][1]} 次` : ""], ["最常一起看的人", o.people[0] ? `${o.people[0][0]}・${o.people[0][1]} 次` : ""], ["最常看的日子", o.days[day] ? "星期" + "日一二三四五六"[day] : ""]];
    const shown = rows.filter((x) => x[1]);
    return (
      <div class="mb-gl ov" style="width:100%;max-width:400px">
        <div class="ov-n"><b>{o.films}</b><span>部{sample ? "（示範數字）" : n > 1 ? `，${n} 年來看過的` : "，看過的"}</span></div>
        {n ? <div class="ov-b">{o.years.slice().reverse().map(([y, c]) => <span class={c === max ? "top" : ""}><em>{c}</em><i style={`height:${Math.round((c / max) * 118)}px`} />{y}</span>)}</div> : null}
        {shown.length ? <div class="ov-r">{shown.map(([a, b]) => <div><span>{a}</span><b>{esc(b)}</b></div>)}</div> : null}
      </div>
    );
  }
  async overviewView(): Promise<string> {
    imgFont();
    const list = await this.myDiary(), o = overviewOf(list);
    if (!this.restoring) useEvent("mover");
    const rank = (title: string, xs: [string, number][]) => xs.length ? <Section title={title}><div class="ov-l">{xs.slice(0, 5).map(([a, n]) => <div class="item"><span>{esc(a)}</span><b>{n} 次</b></div>)}</div></Section> : null;
    return (
      <Page title="觀影總覽" still onBack={() => this.back()}>
        {o.films ? <div class="mb-card">{this.overviewCard(o)}</div> : <Section><Note text="還沒有看過的片。記下看過的片和日期，這裡就會長出來。" /></Section>}
        {o.undated && o.films ? this.undatedBar(o.undated) : null}
        {rank("最常去的影城", o.places)}
        {rank("最常一起看的人", o.people)}
        {o.days.some((n) => n) ? <Section title="星期幾看的">{<div class="ov-l">{[1, 2, 3, 4, 5, 6, 0].map((d) => <div class="item"><span>星期{"日一二三四五六"[d]}</span><b>{o.days[d]} 次</b></div>)}</div>}</Section> : null}
        {o.avg ? <Section hint="同一年看好幾次的片算一部；影城、片友、星期照每一次算。"><div class="ov-l"><div class="item"><span>平均給分</span><b>{o.avg} 分</b></div></div></Section> : null}
      </Page>
    );
  }
  // 主題色
  colorSet(t: string): void { if (t === "blue") delete this.settings.theme; else this.settings.theme = t; saveSettings(this.settings); themeApply(this.settings.theme); useEvent("mtheme"); }
  themeSeats(now: string, pick: (t: string) => void): string {
    return <div class="th-seats">{APP_COLORS.map(([id, name], k) => <button class={id === now ? "on" : ""} aria-pressed={id === now ? "true" : "false"} onTap={() => pick(id)}><i style={`background-position:${k * 25}% 0`} aria-hidden="true" />{name}</button>)}</div>;
  }
  themeDemo(t: string): string {
    return <div class="th-demo" data-theme={t} aria-hidden="true"><div class="t">今晚看什麼<span>看預告</span></div><div class="c"><span class="on">今天</span><span>明天</span><span>星期四</span></div><div class="g">加入行事曆</div></div>;
  }
  themeView(): string {
    const now = this.settings.theme || "blue";
    return (
      <Page title="主題色" still onBack={() => this.back()}>
        <Section hint="點了馬上換，只換這台裝置。分享出去的圖卡照舊。"><div style="padding:12px 8px">{this.themeSeats(now, (t) => this.colorSet(t))}</div></Section>
        <Section title="換了之後"><div style="padding:0">{this.themeDemo(now)}</div></Section>
      </Page>
    );
  }
  // 典藏紀念票
  /** 可以做紀念票的觀影：在影城看、有日期的每一次（新的在前） */
  async cinemaViews(): Promise<{ title: string; cinema: string; day: string }[]> {
    const list = await this.myDiary().catch(() => [] as DiaryEntry[]);
    return list.flatMap((e) => (e.title && !comboIs(e.title) ? viewingsOf(e).filter((v) => /^c\|/.test(v.loc || "") && /^\d{4}-\d{2}-\d{2}$/.test(v.seen)).map((v) => ({ title: e.title, cinema: locText(v.loc!), day: v.seen })) : [])).sort((a, b) => b.day.localeCompare(a.day));
  }
  async goldDemo(): Promise<string> {
    const v = this.unlockPeek ? undefined : (await this.cinemaViews())[0], sheet = ShareSheet as any;
    const x = { ...(v || { title: "片刻", cinema: "你常去的影城", day: todayTPE() }), time: "", ver: "", rating: "", seat: "" };
    return sheet.stubImage ? sheet.stubImage({ ...this.stubSpecs(x)[0], kind: "gold", bare: true }).catch(() => "") : "";
  }
  async goldPickView(): Promise<string> {
    const vs = (await this.cinemaViews()).slice(0, 60);
    return (
      <Page title="典藏紀念票" still subtitle="選一場" onBack={() => this.back()}>
        {vs.length ? <Section hint="在影城看過、有填日期的每一場都可以做。">{vs.map((v) => <Item title={v.title} subtitle={`${mdY(v.day)}・${cinemaLabel(v.cinema)}`} onTap={() => { this.openStub({ ...v, time: "", ver: "", rating: "", seat: "", edit: true }); this.stubPick = "gold"; }} />)}</Section>
          : <Section><Note text="還沒有在影城看過的紀錄。記一筆時填上日期和影城，就能做成紀念票。" /></Section>}
      </Page>
    );
  }
  inviteAll = false; // 邀請頁的名單展開看全部了嗎
  /** 邀請圖卡：限時動態 9:16 一張（圖在手機上畫，web/shim.ts 的 inviteCard） */
  async inviteCardView(code: string): Promise<string> {
    const sheet = ShareSheet as any;
    this.makeBegin("產生邀請圖卡");
    let url = "";
    try {
      const [u] = await this.makeAll<any>([social<{ user: Profile | null }>("me").then((r) => r.user).catch(() => null)], "準備圖卡", 0.3);
      if (u) url = await sheet.inviteImage({ name: u.name, color: profileColor(u.color), ink: profileInk(u.color), emoji: u.emoji || "", photo: u.ph || "", link: this.inviteLink(code) }).catch(() => "");
    } finally { this.makeEnd(); }
    const canSend = !!(sheet.canSendImage && sheet.canSendImage());
    const send = (save: boolean) => async () => {
      const r = await sheet.sendImage(url, "pianke-invite.png", save, "");
      if (r === "shared" || r === "saved") useEvent("ivshare");
      if (r === "saved") await this.ui.toast("已存成圖片檔"); else if (r === "fail") await this.ui.toast("圖片沒有產生成功，再試一次");
    };
    return (
      <Page title="邀請圖卡" still onBack={() => this.back()}>
        <Section hint="QR Code 是你的邀請連結：可以直接給朋友掃，或發限時動態。">
          {url ? <div class="yr-pv story"><img src={url} alt="邀請圖卡：幫你留了一個位子" /></div> : <Note kind="warn" text="圖片沒有產生成功，回上一頁再試一次。" />}
          {url ? (
            <div class="yr-btns">
              {canSend ? <Button label="分享" onTap={send(false)} /> : null}
              <Button kind={canSend ? "secondary" : undefined} label="儲存圖片" onTap={send(true)} />
            </div>
          ) : null}
        </Section>
      </Page>
    );
  }
  /** 朋友打開邀請連結看到的那一頁 */
  async inviteOpen(code: string): Promise<void> {
    if (!this.restoring) useEvent("ivlink");
    const r = await social<InviteWho>("invite-who", { code }).catch(() => null);
    if (r && r.self) { this.switchTab("me"); this.go(() => this.inviteView(), "讀取中…"); return; } // 自己點自己的連結
    if (r && r.had) { inviteHold(""); this.switchTab("me"); this.go(() => this.profileView(r.user.name), "讀取個人頁…"); return; } // 早就有暱稱的人：不算邀請，直接看邀請人的個人頁
    if (r) inviteHold(code);
    this.switchTab("home");
    this.go(() => this.inviteFriendView(code, r));
  }
  inviteFriendView(code: string, r: InviteWho | null): string {
    if (!r) return <Page title="邀請連結" still onBack={() => this.back()}><Note kind="warn" text="這個邀請連結打不開（可能是連線問題，或對方的帳號已經刪除）。按返回一樣可以使用片刻。" /></Page>;
    this.pageRoute = `iv=${code}`;
    const u = r.user, app = inAppName(), G = globalThis as any;
    // 朋友看到的永遠有一個空位（邀請人已經坐滿也一樣）
    const seats = Array.from({ length: Math.min(r.n, r.goal - 1) }, () => null);
    const login = () => { if (signedIn()) { this.profileDraft = null; this.pfHist = null; this.go(() => this.profileEditView(null, true, true)); } else { const sy = this.sync(); if (sy) sy.login(); } };
    // LINE：網址加上 openExternalBrowser=1 就會改用手機的瀏覽器開；已經加過還在 LINE 裡，才請他自己開
    const line = app === "LINE" && !/openExternalBrowser=1/.test(String(G.location.search));
    return (
      <Page title="片刻" still onBack={() => this.back()} backLabel="先逛逛">
        {this.inviteHall(seats, <>{this.avatar(u)}<strong>{esc(u.name)}幫你留了一個位子</strong></>, `${u.name}幫你留了一個位子`)}
        <h2 class="iv-h">在片刻一起看電影</h2>
        <Section>
          {INVITE_WHY.map(([ic, t, d]) => <div class="item me-perk"><span class="me-perk-i" aria-hidden="true">{lucide(ic, 20)}</span><div><b>{t}</b><span>{d}</span></div></div>)}
        </Section>
        {app && !line ? (
          <>
            <Note kind="warn" text={`Google 不讓人在 ${app} 裡面登入。請點右上角的選單，選「在瀏覽器開啟」；或複製連結，貼到 Safari、Chrome 打開。`} />
            <Button label="複製連結" onTap={async () => { Pasteboard.copy(this.inviteLink(code)); await this.ui.toast("已複製，貼到瀏覽器打開"); }} />
          </>
        ) : line ? <Button label="用瀏覽器打開，繼續登入" onTap={() => { G.location.href = `${G.location.origin}/s?iv=${code}&openExternalBrowser=1`; }} />
          : <Button label={signedIn() ? "取一個暱稱入座" : LOGIN()} onTap={login} />}
        <p class="hint">取好暱稱後，{esc(u.name)} 會看到你的暱稱和頭像。登入即表示同意服務條款（設定 → 關於片刻）。</p>
      </Page>
    );
  }
  /** 取好暱稱、算進邀請之後：坐進自己的位子，順便問要不要追蹤邀請人 */
  inviteSeatedView(by: Profile, n: number): string {
    const m = this.meNow(), meU = (m && m.user) || null;
    const at = Math.min(n, HALL_SEATS.length) - 1;
    const seats = Array.from({ length: at + 1 }, (_, i) => (i === at && meU ? meU : null));
    const leave = () => { this.inviteFollowed = ""; this.switchTab("home"); };
    return (
      <Page title="入座了" still onBack={leave}>
        {this.inviteHall(seats, <><b>入座了</b><span>{esc(by.name)}旁邊的位子是你的</span></>, `入座了，${by.name}旁邊的位子是你的`)}
        <h2 class="iv-h">{meU ? `${esc(meU.name)}，歡迎來到片刻` : "歡迎來到片刻"}</h2>
        <Section hint={`追蹤 ${by.name}，就看得到對方最近看了什麼。`}>
          <div class="item iv-row">{this.avatar(by)}<span class="iv-n">{this.nameMark(by.name, by)}</span>
            {this.inviteFollowed ? <span class="iv-d">{this.inviteFollowed === "asked" ? "已送出追蹤要求" : "追蹤中"}</span> : <button class="ac-btn go" onTap={async () => {
              try { const x = await social<{ requested: boolean }>("follow", { name: by.name, on: true }); this.meMem = null; this.inviteFollowed = x.requested ? "asked" : "on"; } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
            }}>追蹤</button>}
          </div>
        </Section>
        <Button label="開始用片刻" onTap={leave} />
      </Page>
    );
  }
  inviteFollowed: "" | "on" | "asked" = "";
  inviteBack = false; // 剛登入回來、手上有邀請代號：接著取暱稱
  inviteWhoMem: { code: string; r: InviteWho | null } = { code: "", r: null };
  /** 第一次看到個人頁上的「邀請朋友」：示範一次（寫法照 peopleTip） */
  inviteTipDue = false;
  inviteTip(): void {
    if (this.settings.inviteTourSeen || this.inviteTipDue || this.tourRan) return;
    this.inviteTipDue = true;
    const depth = this.stack.length, tab = this.tab;
    (globalThis as any).setTimeout(() => {
      this.inviteTipDue = false;
      const G = globalThis as any, D = G.document;
      if (this.settings.inviteTourSeen || this.tourRan || this.stack.length !== depth || this.tab !== tab) return;
      if (D && ((D.activeElement && /^(INPUT|TEXTAREA)$/.test(D.activeElement.tagName)) || D.querySelector(".dlg-wrap"))) return;
      if (typeof G.__tour !== "function" || !G.__tour(INVITE_TOUR)) return;
      this.tourRan = true;
      this.settings.inviteTourSeen = Date.now(); saveSettings(this.settings);
    }, 1200);
  }
  /** 個人頁上的入口：還差幾位、進度條 */
  inviteCard(u: Profile): string {
    if (!IS_WEB || (globalThis as any).__shell || u.hidden || u.inv === undefined) return ""; // App 版先不放（App 裡還沒試過）；伺服器還沒更新就先不放
    this.inviteTip();
    const n = Math.min(u.inv, 10);
    return (
      <button class="me-inv" onTap={() => { useEvent(u.mem ? "mbopen" : "ivopen"); this.go(() => this.inviteView(), "讀取中…"); }}>
        <img src="/invite-thumb.jpg" alt="" width="64" height="64" />
        <span class="mi-b"><b>{u.mem ? "片刻會員" : "邀請朋友"}</b><span>{u.mem ? "外框、圖卡、主題色都在這裡換" : `還差 ${10 - n} 位，成為片刻會員`}</span>
          {u.mem ? null : <i class="mi-bar" aria-hidden="true"><i style={`width:${n * 10}%`} /></i>}</span>
        <i class="cv r" aria-hidden="true" />
      </button>
    );
  }
  /** 只複製個人頁連結（不帶名片圖、不開分享選單）；網址寫法跟分享個人頁一樣 */
  async copyProfileLink(name: string, mine: boolean, code = ""): Promise<void> {
    useEvent(mine ? "pshare" : "oshare");
    Pasteboard.copy(code ? `${SITE_URL}/s?p=${code}` : `${SITE_URL}/s?u=${encodeURIComponent(name)}`);
    await this.ui.toast("已複製個人頁連結");
  }
  /** 分享個人頁：跳出系統的分享選單（不支援的瀏覽器改成複製連結） */
  async shareProfile(name: string, mine: boolean, code = "", card?: { u: { color: string; emoji?: string; ph?: string; bio?: string; th?: string; ig?: string; tw?: string }; counts: SocialCounts | null }): Promise<void> {
    // 有短代號就用短代號（網址乾淨）；沒有才退回用暱稱（中文會變成一長串 %E5…）
    const url = code ? `${SITE_URL}/s?p=${code}` : `${SITE_URL}/s?u=${encodeURIComponent(name)}`;
    useEvent(mine ? "pshare" : "oshare");
    if (!IS_WEB) { Pasteboard.copy(url); await this.ui.toast("已複製個人頁連結"); return; }
    const items = [mine ? `我在片刻記錄看過的電影，來追蹤我：${name}` : `${name} 在片刻的個人頁`, url];
    const sheet = ShareSheet as any;
    // 附上一張名片圖（頭像、暱稱、數字、自介、社群帳號）；這台裝置不能分享圖片時只分享文字和連結
    if (card && sheet.presentCard) {
      const c = card.counts, u = card.u as Record<string, string | undefined>;
      await sheet.presentCard(items, {
        name, color: profileColor(card.u.color), ink: profileInk(card.u.color), emoji: card.u.emoji || "", photo: card.u.ph || "", bio: card.u.bio || "",
        stats: c ? [{ n: c.films, label: "看過" }, { n: c.notes, label: "貼文" }, (c.giftsPub ?? c.gifts) ? { n: (c.giftsPub ?? c.gifts)!, label: "特典" } : null, { n: c.followers, label: "粉絲" }, (c.giftsPub ?? c.gifts) ? null : { n: c.following, label: "追蹤中" }].filter(Boolean) : [], // 名片上放四個數字：有特典就放特典（追蹤中讓位）
        socials: SOCIALS.filter((x) => u[x.id]).map((x) => ({ name: x.name, handle: `@${u[x.id]}` })), link: url, cta: mine ? "來追蹤我" : "看看他的個人頁",
      });
    } else await ShareSheet.present(items);
  }
  /** 頭像：底色＋表情符號；沒選表情符號就用暱稱的第一個字 */
  avatar(u: { name: string; color: string; emoji?: string; ph?: string; mb?: number }, big = false): string {
    // 有大頭貼：照片蓋在底色＋字上面；載入前先顯示素色的圓（.ph 把底下的字藏起來，不然會先閃一下表情符號），載不出來（或被拿掉）才把照片移開、露出原本的頭像。只收 ImgBB 的網址
    const ph = u.ph && /^https:\/\/i\.ibb\.co\//.test(u.ph) || (u.ph && /^(data:image\/|blob:)/.test(u.ph)) ? u.ph : "";
    return <span class={"av" + (big ? " big" : "") + (u.emoji ? " emo" : "") + (ph ? " hasph" : "") + (u.mb ? " mb" : "")} style={`background:${profileColor(u.color)};color:${profileInk(u.color)}`} aria-hidden="true">{esc(u.emoji || Array.from(u.name)[0] || "?")}{ph ? <img src={ph} alt="" onerror="this.parentNode.classList.remove('hasph');this.remove()" /> : null}</span>;
  }
  /** 底部頁籤的大頭貼：有自己的資料就畫頭像，還沒登入或還沒讀到就是灰色的人形 */
  tabAvatar(): string {
    const m = this.meNow(), u = m && m.user;
    return u ? <span class="tab-av">{this.avatar({ name: u.name, color: u.color, emoji: u.emoji, ph: u.ph, mb: u.mb })}</span> : <span class="tab-av none">{lucide("user", 18)}</span>;
  }
  // 片單、貼文清單的篩選：只在這一頁有效，離開就清掉（不記在設定裡，免得下次進來以為片子不見了）。key = 哪一份清單
  listF: { key: string; sc: string; yr: string; x: string } | null = null;
  listFDraft: { sc: string; yr: string; x: string } | null = null; // 篩選面板開著時還沒套用的選擇（null = 面板關著）
  listFAnim = false;
  listFOf(key: string): { key: string; sc: string; yr: string; x: string } {
    if (!this.listF || this.listF.key !== key) { this.listF = { key, sc: "", yr: "", x: "" }; this.listFDraft = null; }
    return this.listF;
  }
  /** 清單最上面那一列：左邊幾筆、右邊「篩選」「排序」兩顆。排序是系統的選單（蓋在膠囊上的 select），窄螢幕只寫排的是哪一項＋方向箭頭 */
  listBar(count: string, f: { sc: string; yr: string; x: string }, sorts: { id: string; label: string }[], sortId: string, onSort: (id: string) => void): string {
    const n = (f.sc ? 1 : 0) + (f.yr ? 1 : 0) + (f.x ? 1 : 0), sort = sorts.find((o) => o.id === sortId) || sorts[0], down = /[新高].*到|倒序/.test(sort.label);
    return (
      <div class="gs-bar">
        <span class="gs-n">{esc(count)}</span>
        <span class="gs-acts">
          <button class={"gs-pill" + (n ? " on" : "")} aria-label={n ? `篩選（已選 ${n} 項）` : "篩選"} onTap={() => { this.listFDraft = { sc: f.sc, yr: f.yr, x: f.x }; this.listFAnim = true; }}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M2.5 4.5h11M4.5 8h7M6.5 11.5h3" /></svg>
            篩選{n ? <b>{n}</b> : null}
          </button>
          <span class="gs-pill">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 13V3M2 5.5 4.5 3 7 5.5M11.5 3v10M9 10.5l2.5 2.5 2.5-2.5" /></svg>
            <span class="gs-l">{esc(sort.label)}</span><span class="gs-s">{esc(sort.label.split("：")[0])}{down ? "↓" : "↑"}</span>
            <select class="wk-s" name="dsort" aria-label="排序方式" onInput={(v: Record<string, string>) => { if (sorts.some((o) => o.id === v.dsort)) onSort(v.dsort); }}>
              {sorts.map((o) => <option value={o.id} selected={o.id === sort.id}>{esc(o.label)}</option>)}
            </select>
          </span>
        </span>
      </div>
    );
  }
  /** 篩選面板：從下面滑上來，一組一排膠囊（同一組只能選一個，再點一次取消），按「套用」才生效 */
  listSheet(groups: { id: "sc" | "yr" | "x"; title: string; opts: { id: string; label: string }[] }[], apply: () => void): string {
    const d = this.listFDraft;
    if (!d) return "";
    const anim = this.listFAnim; this.listFAnim = false;
    const close = () => { this.listFDraft = null; };
    return (
      <>
        <div class="sh-bg" role="button" aria-label="關閉篩選" onTap={close} />
        <div class={"sh fl" + (anim ? " in" : "")} role="dialog" aria-label="篩選">
          <button class="sh-grab" aria-label="關閉篩選" onTap={close}><i aria-hidden="true" /></button>
          <div class="sh-hd"><b>篩選</b>{d.sc || d.yr || d.x ? <button class="sh-r" onTap={() => { this.listFDraft = { sc: "", yr: "", x: "" }; }}>清除</button> : null}</div>
          <div class="sh-body fl-body">
            {groups.filter((g) => g.opts.length).map((g) => (
              <div class="fl-g">
                <span class="fl-t">{esc(g.title)}</span>
                <div class="fl-row">{g.opts.map((o) => <button class={"fl-c" + (d[g.id] === o.id ? " on" : "")} aria-pressed={d[g.id] === o.id ? "true" : "false"} onTap={() => { this.listFDraft = { ...d, [g.id]: d[g.id] === o.id ? "" : o.id }; }}>{esc(o.label)}</button>)}</div>
              </div>
            ))}
          </div>
          <div class="fl-act"><Button label="套用" onTap={() => { if (this.listF) this.listF = { ...this.listF, sc: d.sc, yr: d.yr, x: d.x }; this.listFDraft = null; apply(); }} /></div>
        </div>
      </>
    );
  }
  /** 個人頁最上面那一塊：頭像（顏色＋暱稱第一個字）、暱稱、四個數字 */
  /** 個人卡片上的數字點進去：那個人的片單／有發文的／粉絲／追蹤中。name 空的 = 看自己的 */
  async profileListView(name: string, kind: "films" | "notes" | "followers" | "following"): Promise<string> {
    type R = { user: Profile | null; self: boolean; pub?: number /* 這個人的個人頁是公開的：他的紀錄可以分享 */; entries?: DiaryEntry[]; people?: { name: string; color: string; emoji?: string; ph?: string; films: number; following: boolean; me?: number }[]; total: number; unlisted?: number };
    const TITLE = { films: "看過", notes: "貼文", followers: "粉絲", following: "追蹤中" };
    if (kind === "notes") return this.postsListView(name);
    let r: R | null = null, failed = "";
    try { r = await social<R>("list", { ...(name ? { name } : {}), kind }); } catch (e) { failed = String((e as Error)?.message || e); }
    const who = name || (r && r.user ? r.user.name : "我");
    if (!r) return <Page title={TITLE[kind]} subtitle={who} onBack={() => this.back()}><Section><Note kind="warn" text={failed} /></Section></Page>;
    const people = r.people || [];
    // 排序：記錄時間、看過日期（沒填的用記錄那一天）、分數（沒評分的排最後）、片名，各有正反兩個方向。選的排法記在這台，片單和貼文共用
    const sort = DIARY_SORTS.find((o) => o.id === this.settings.diarySort) || DIARY_SORTS[0], dir = sort.id.endsWith("-") ? -1 : 1, by = sort.id.slice(0, -1);
    const seenDay = (e: DiaryEntry) => (/^\d{4}-\d{2}-\d{2}/.test(e.seen || "") ? e.seen.slice(0, 10) : new Date(e.at + 8 * 3600e3).toISOString().slice(0, 10));
    const f = this.listFOf("films:" + name);
    const yearOf = (e: DiaryEntry) => (/^\d{4}-/.test(e.seen || "") ? e.seen.slice(0, 4) : "");
    const inCinema = (e: DiaryEntry) => /^c\|/.test(e.loc || "") || e.loc === "h|cinema" || (e.how || []).some((h) => h === "cinema" || h === "second");
    const years = [...new Set((r.entries || []).map(yearOf).filter(Boolean))].sort().reverse();
    const pass = (e: DiaryEntry) => (!f.sc || (f.sc === "hi" ? e.s >= 8 : f.sc === "mid" ? e.s >= 5 && e.s <= 7 : f.sc === "lo" ? e.s >= 1 && e.s <= 4 : !e.s))
      && (!f.yr || yearOf(e) === f.yr)
      && (!f.x || (f.x === "post" ? !!e.x : f.x === "gift" ? (e.gn || 0) > 0 : f.x === "cinema" ? inCinema(e) : !/^\d{4}-/.test(e.seen || "")));
    const filtering = !!(f.sc || f.yr || f.x);
    const entries = (r.entries || []).filter(pass).sort((a, b) => (by === "score" ? (!a.s !== !b.s ? (a.s ? -1 : 1) : dir * (a.s - b.s) || b.at - a.at) : dir * (by === "title" ? a.title.localeCompare(b.title, "zh-Hant") || a.at - b.at : by === "seen" ? seenDay(a).localeCompare(seenDay(b)) || a.at - b.at : a.at - b.at)));
    const listThumb = entries.length ? await this.diaryThumbs(entries) : () => undefined;
    return (
      <Page title={`${TITLE[kind]}（${r.total}）`} subtitle={who} onBack={() => { this.listF = this.listFDraft = null; this.back(); }}>
        {kind === "films" && (r.entries || []).length > 1 ? this.listBar(filtering ? `符合 ${entries.length} 部` : `共 ${r.total} 部`, f, DIARY_SORTS, sort.id, (id) => { this.settings.diarySort = id; saveSettings(this.settings); }) : null}
        {kind === "films" ? (
          <Section hint={r.total > (r.entries || []).length ? `只${filtering ? "在" : "列"}最近 ${(r.entries || []).length} 筆${filtering ? "裡找" : ""}。` : r.self ? "含你設成只有自己看得到的那幾筆。" : ""}>
            {filtering && !entries.length ? <Note text="沒有符合的片。" /> : entries.length ? <div class="en-list">{entries.map((e) => this.filmRow(e, () => (r!.self ? this.go(() => this.entryView(e.title, e)) : this.openTitle(e.title, e.fid)), listThumb(e.k), !!r!.self, !!r!.self || !!r!.pub, r!.user || undefined))}</div> : <Note text="還沒有看過的片。" />}
          </Section>
        ) : (
          <Section hint={r.unlisted ? `另外有 ${r.unlisted} 位沒有公開個人頁，不會列出來。` : "只會列出有公開個人頁的帳號。"}>
            {people.length ? people.map((u) => (u.me ? <div class="item"><span class="us-main">{this.avatar(u)}<span class="us-name">{esc(u.name)}</span><span class="us-sub">你自己</span></span></div> : this.userItem(u))) : <Note text={r.total ? "他們都沒有公開個人頁。" : kind === "followers" ? "還沒有粉絲。" : "還沒有追蹤任何人。"} />}
          </Section>
        )}
        {kind === "films" ? this.listSheet([
          { id: "sc", title: "分數", opts: [{ id: "hi", label: "8–10 分" }, { id: "mid", label: "5–7 分" }, { id: "lo", label: "1–4 分" }, { id: "none", label: "沒評分" }] },
          { id: "yr", title: "看過的年份", opts: years.map((y) => ({ id: y, label: y })) },
          { id: "x", title: "其他", opts: [{ id: "post", label: "有貼文" }, { id: "gift", label: "有特典" }, { id: "cinema", label: "在電影院看" }, { id: "nodate", label: "沒有日期" }] },
        ], () => undefined) : null}
        {this.unfDlg()}
      </Page>
    );
  }
  /** 某個人的貼文：一則貼文一張卡（一部片發了兩則就列兩則），新的在前；一次讀 20 部片，按「更多」接著讀。name 空的 = 自己的 */
  async postsListView(name: string): Promise<string> {
    type R = { user: Profile | null; self: boolean; pub?: number; posts: PostRow[]; more: boolean; next: number; total: number; all?: number; years?: string[]; exact?: number /* 照每一則貼文算的（數字是幾則、可以篩有雷） */ };
    let failed = "";
    const f = this.listFOf("posts:" + name), filtering = !!(f.sc || f.yr || f.x);
    const sortId = (POST_SORTS.find((o) => o.id === this.settings.diarySort) || POST_SORTS[0]).id; // 片單用的排法貼文沒有的（看過日期…）：照發文時間
    const q = [sortId, f.sc, f.yr, f.x].join("|");
    const load = async (offset: number) => {
      const r = await social<R>("list", { ...(name ? { name } : {}), kind: "notes", posts: 1, offset, sort: sortId, sc: f.sc, yr: f.yr, ph: f.x === "photo" ? 1 : 0, ...(f.x === "spoil" ? { spf: 1 } : f.x === "nospoil" ? { spf: 0 } : {}) });
      const old = offset && this.postsMem && this.postsMem.name === name && this.postsMem.q === q ? this.postsMem.posts : [];
      const seen = new Set(old.map((x) => x.k + ":" + x.id));
      this.postsMem = { name, posts: [...old, ...(r.posts || []).filter((x) => !seen.has(x.k + ":" + x.id))], next: r.next, more: !!r.more, total: r.total, all: r.all || r.total, years: r.years || [], exact: !!r.exact, q, self: !!r.self, pub: !!r.pub, user: r.user, at: Date.now() };
    };
    if (!this.postsMem || this.postsMem.name !== name || this.postsMem.q !== q || Date.now() - this.postsMem.at > 5 * 60e3) { this.postsMem = null; try { await load(0); } catch (e) { failed = String((e as Error)?.message || e); } }
    const m = this.postsMem as App["postsMem"];
    const who = name || (m && m.user ? m.user.name : "我");
    const leave = () => { this.listF = this.listFDraft = null; this.back(); };
    if (!m) return <Page title="貼文" subtitle={who} onBack={leave}><Section><Note kind="warn" text={failed} /></Section></Page>;
    const thumb = m.posts.length ? await this.diaryThumbs(m.posts.filter((x, i, all) => all.findIndex((y) => y.k === x.k) === i) as unknown as DiaryEntry[]) : () => undefined;
    return (
      <Page title="貼文" subtitle={who} onBack={leave}>
        {m.all > 1 || filtering ? this.listBar(`${filtering ? "符合" : "共"} ${m.total} ${m.exact ? "則" : "部"}`, f, POST_SORTS, sortId, (id) => { this.settings.diarySort = id; saveSettings(this.settings); }) : null}
        <div class={"disc full" + (m.all > 1 || filtering ? " gap" : "")}>
          {m.posts.length ? <div class="po-list">{m.posts.map((x) => this.postCard(x, thumb(x.k), m.self, m.self || m.pub, m.user || undefined))}</div> : <Section><Note text={filtering ? "沒有符合的貼文。" : "還沒有發過貼文。"} /></Section>}
          {m.self && m.posts.length ? <p class="hint">含你設成只有自己看得到的那幾筆。</p> : null}
        </div>
        {m.more ? <div class="pc-more"><button class="pf-btn" onTap={async () => { try { await load(m.next); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } }}>更多</button></div> : null}
        {this.listSheet([
          { id: "sc", title: "分數", opts: [{ id: "hi", label: "8–10 分" }, { id: "mid", label: "5–7 分" }, { id: "lo", label: "1–4 分" }] },
          { id: "yr", title: "發文的年份", opts: m.years.map((y) => ({ id: y, label: y })) },
          { id: "x", title: "其他", opts: [{ id: "photo", label: "有照片" }, ...(m.exact ? [{ id: "spoil", label: "有雷" }, { id: "nospoil", label: "沒有雷" }] : [])] },
        ], () => undefined)}
        {this.cardDlgs()}
      </Page>
    );
  }
  /** onNum：有給的話，四個數字可以點（點了看清單） */
  /** note = 卡片最下面的一行小字；onNum = 數字可以點；extra = 接在最下面的內容（共同追蹤）；
   *  tag = 暱稱旁邊的小標（公開／不公開…）；sub = 暱稱下面的一行小字（設定頁放登入的 Gmail） */
  profileCard(u: { name: string; color: string; emoji?: string; ph?: string; mb?: number; bg?: string; bio?: string }, c: SocialCounts | null, note = "", onNum?: (kind: "films" | "notes" | "followers" | "following" | "gifts") => void, extra = "", tag?: { text: string; tone: string } | { text: string; tone: string }[], sub = ""): string {
    const tags = Array.isArray(tag) ? tag : tag ? [tag] : [];
    // 五個數字排成一列，放在頭像那一排的下面、佔整個卡片寬、每格等寬置中（擠在頭像右邊的話每格只有四十幾點寬，數字一大就撞在一起）；
    // 上面大大的數字、下面小字說明；有給 onNum 的話可以點進清單。一萬以上寫成「1.2萬」、十萬以上「12萬」，格子才放得下
    const short = (n: number) => (n >= 1e7 ? `${+(n / 1e8).toFixed(1)}億` : n >= 1e4 ? `${+(n / 1e4).toFixed(n >= 1e5 ? 0 : 1)}萬` : String(n));
    const num = (kind: "films" | "notes" | "followers" | "following" | "gifts", n: number, label: string) => (onNum ? <button class="pf-stat" onTap={() => onNum(kind)} aria-label={`${n} ${label}`}><b>{short(n)}</b><span>{label}</span></button> : <span class="pf-stat"><b>{short(n)}</b><span>{label}</span></span>);
    const who = u as { th?: string; ig?: string; tw?: string } & typeof u;
    const socials = SOCIALS.filter((x) => who[x.id]);
    return (
      <div class="pf">
        <div class="pf-top">
          {this.avatar(u, true)}
          <div class="pf-body">
            <div class="pf-name"><span>{esc(u.name)}{this.badgeMark(u)}{tags.filter((t) => t.tone === "lock").map((t) => <i class="ic-em pf-lk" role="img" aria-label={t.text}>{lucide("lock", 15)}</i>)}</span>{tags.filter((t) => t.tone !== "lock").map((t) => <span class={"pf-tag " + t.tone}>{esc(t.text)}</span>)}</div>
            {sub ? <div class="pf-sub">{esc(sub)}</div> : null}
            {u.mb ? <div class="pf-mb">片刻會員 {u.mb}</div> : null}
          </div>
          {/* 社群帳號：卡片右上角一排小圖示（圓角方形），點了開那個帳號；帳號名稱不寫出來，留給報讀 */}
          {socials.length ? <div class="pf-sos">{socials.map((x) => <button class="pf-so" aria-label={`${x.name}：@${who[x.id]}`} onTap={() => Safari.open(x.url(who[x.id]!))}>{socialIcon(x.id)}</button>)}</div> : null}
        </div>
        {c ? <div class="pf-nums">{num("films", c.films, "看過")}{num("notes", c.notes, "貼文")}{num("gifts", c.gifts || 0, "特典")}{num("followers", c.followers, "粉絲")}{num("following", c.following, "追蹤中")}</div> : null}
        {u.bio ? <div class="pf-bio">{esc(u.bio)}</div> : null}
        {note ? <div class="pf-note">{esc(note)}</div> : null}
        {extra}
      </div>
    );
  }
  /** 片單上的一筆：片名、分數、看過的日期、貼文（有雷的摺疊）。by = 動態裡是誰的紀錄 */
  /** 片單上幾筆紀錄的海報（先等一下，還沒好的讀好再補畫）。回傳 片名鍵 → 海報 */
  diaryThumbs(list: DiaryEntry[]): Promise<(key: string) => { src: string; url?: string; pending?: boolean } | undefined> {
    const known = catalogKnow(list.map((e) => e.title)).catch(() => undefined); // 片庫的片：先問到是哪一部，海報才不用片名猜
    return this.listThumbs(list.map((e) => ({ key: e.k, job: () => known.then(() => posterLight(e.title)) })), 250);
  }
  /** 小海報（片單的列、貼文卡、紀錄頁的電影卡共用）：還在讀的先留空格，讀不到的用片名畫一張 */
  posterBox(title: string, thumb?: { src: string; url?: string; pending?: boolean }): string {
    const fallback = "if(this.dataset.url&&this.src!==this.dataset.url){this.src=this.dataset.url}else{this.remove()}";
    return thumb && thumb.pending && !thumb.src ? <span class="thumb none" /> : (
      <GenPoster cls="thumb" title={title}>
        {thumb && thumb.src ? <img src={thumb.src} data-url={thumb.url && thumb.url !== thumb.src ? thumb.url : undefined} alt="" loading="lazy" onerror={fallback} /> : null}
      </GenPoster>
    );
  }
  /** 日期寫短一點：今年的只寫 月/日，其他年份寫 年/月/日。給 2026-12-05 或時間戳 */
  dayShort(d: string | number): string {
    const iso = typeof d === "number" ? new Date(d + 8 * 3600e3).toISOString().slice(0, 10) : d;
    const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso);
    return m ? (m[1] === todayTPE().slice(0, 4) ? "" : m[1] + "/") + Number(m[2]) + "/" + Number(m[3]) : "";
  }
  /** 同上，後面加星期：「12/19（六）」 */
  dayWeek(d: string): string { return `${this.dayShort(d)}（${"日一二三四五六"[new Date(d + "T00:00:00Z").getUTCDay()]}）`; }
  /** 片單上的一列：一部片一列。海報、片名、分數／哪天・在哪裡・跟誰／小標記（看過幾次、幾則貼文、幾件特典、只有自己）。
   *  貼文的內容不放在這裡（那是「貼文」清單的事）。share：可不可以分享成圖卡；by = 別人的紀錄是誰的 */
  filmRow(e: DiaryEntry, onTap: () => void, thumb?: { src: string; url?: string; pending?: boolean }, own = false, share = false, by?: { name: string; color: string; emoji?: string; ph?: string; mb?: number }): string {
    const canShare = IS_WEB && share && !e.priv && !e.sp && !!(e.x || e.s);
    const shareNote = { id: 0, x: e.x || "", sp: 0, s: e.s, at: e.at, mine: own ? 1 : 0, by: own ? undefined : by } as ReviewNote;
    const day = this.dayShort(e.seen), withWho = withLabel(e);
    const parts = [day || (own ? "沒有日期" : ""), placeLabel(e), withWho].filter(Boolean);
    if (!parts.length) parts.push(`${noteDate(e.at)}記錄`);
    const pn = e.x ? Math.max(1, e.pn || 0) : 0;
    const marks = [(e.vn || 0) > 1 ? `看過 ${e.vn} 次` : "", pn ? `${BUBBLE}${pn}` : "", e.gn ? `🎁 ${e.gn}` : "", e.priv ? "\u0001" : ""].filter(Boolean);
    const say = `《${e.title}》${e.s ? `，${e.s} 分` : ""}${pn ? `，${pn} 則貼文` : ""}${e.gn ? `，${e.gn} 件特典` : ""}`;
    return (
      <div class="dy">
        <button class="en-poster p44" aria-hidden="true" tabindex="-1" onTap={onTap}>{this.posterBox(e.title, thumb)}</button>
        <div class="dy-b">
          <div class="dy-main" role="button" aria-label={say} onTap={onTap}>
            <div class="dy-top"><span class="en-title">{esc(e.title)}</span>{e.s ? <span class={"nt-score " + ratingTier("imdb", e.s)}>{e.s} 分</span> : null}</div>
            <div class="dy-segs"><div>{parts.map((t) => <span>{esc(t)}</span>)}</div></div>
          </div>
          {marks.length || canShare ? (
            <div class="dy-marks">
              {marks.map((m) => <i>{m.startsWith("<svg") ? m : m.charCodeAt(0) === 1 ? <span class="ic-em" role="img" aria-label="只有自己看得到">{lucide("lock", 13)}</span> : esc(m)}</i>)}
              {canShare ? <button class="en-share" aria-label="分享（長按複製連結）" onTap={() => this.shareNoteAsk(e.title, shareNote)} onLongPress={async () => { Pasteboard.copy(this.noteLink(e.title, shareNote)); await this.ui.toast("已複製連結"); }}>{PLANE}</button> : null}{this.shareNoteDlg(e.title, shareNote)}
            </div>
          ) : null}
        </div>
      </div>
    );
  }
  /** 個人頁「看過」、貼文清單上的一張：共用的貼文卡（postCardU）。只有評分、只標看過的也用這張（沒有內文那一段）。
   *  c、p 有給才顯示數字（個人頁上的沒有另外查）。own = 自己的：點片名那一列到「我的紀錄」，別人的到電影頁 */
  voteMem: Record<string, { p: number; my: number }> = {}; // 在個人頁、貼文清單上按過推噓的那幾則（清單上的數字沒有「我按了哪一個」）
  postCard(p: { k: string; fid?: string; title: string; s: number; x: string; sp?: number; at: number; f1?: number; id?: number; c?: number; p?: number; ed?: number; hidden?: number; priv?: number; ph?: string[]; seen?: string; loc?: string; how?: string[]; w?: { name: string; go?: number; me?: number }[]; wn?: number }, thumb: { src: string; url?: string; pending?: boolean } | undefined, own: boolean, share: boolean, by?: { name: string; color: string; emoji?: string; ph?: string; mb?: number }): string {
    const canShare = IS_WEB && share && !p.priv && !p.sp && !p.hidden && !!(p.x || p.s);
    const shareNote = { id: p.id || 0, x: p.x || "", sp: 0, s: p.s, at: p.at, mine: own ? 1 : 0, by: own ? undefined : by } as ReviewNote;
    const mark = -(p.id || p.at), shown = own || !p.sp || this.noteShown.indexOf(mark) >= 0;
    const talk = () => { this.noteReset(); this.noteFocus = { x: p.x, at: Date.now() }; this.go(() => this.notesView(p.title), "讀取貼文…"); };
    const key = `p:${p.k}:${p.id || p.at}:${own ? "" : by ? by.name : ""}`;
    const vm = this.voteMem[key];
    const vote = (dir: number) => async () => { if (this.pfLast) this.pfReuse = this.pfLast.name; const r = await this.cardVote(p.title, p.id || 0, dir, p.x, by ? by.name : "", !!vm); if (r) this.voteMem[key] = r; };
    const anon = own && this.mineAnon(p.priv);
    const pre = () => { if (this.pfLast) this.pfReuse = this.pfLast.name; }; // 個人頁上只是開合選單、按推噓：沿用剛讀的那一份，不整頁重讀
    return this.postCardU({
      mark: key, pre,
      by: own ? null : by || null, f1: !!p.f1, mine: own, anon, lock: own && !!p.priv, at: p.at, ed: !!(p.ed && p.x), sp: !!(p.sp && p.x), s: p.s,
      film: { title: p.title, fid: p.fid, thumb, onTap: own ? () => this.go(() => this.entryView(p.title), "讀取中…") : undefined },
      meta: p.x ? this.viewMeta(p) : "", // 觀影那一行跟著貼文走（跟討論區同一個人看到的一樣）；只有分數、只標看過的不寫
      body: p.x ? this.postBody(p.x, shown, () => { this.noteShown = [...this.noteShown, mark]; }, { onTap: talk }) : "",
      photos: p.ph && p.ph.length && shown ? this.photoGrid(p.ph, own) : "",
      warn: p.hidden ? "這則被多人檢舉，目前別人看不到。" : "",
      vote: p.x ? { n: vm ? vm.p : p.p, my: vm ? vm.my : 0, off: own || !!p.hidden, up: vote(1), down: vote(-1) } : undefined,
      talk: p.x ? { n: p.c, onTap: talk } : undefined,
      share: canShare ? this.postShare(p.title, shareNote, { anon }) : "",
      menu: p.x ? this.postMenuItems({ title: p.title, id: p.id, x: p.x, mine: own, sp: !!p.sp, by: own ? undefined : by, pre }) : "",
    });
  }
  postsMem: { name: string; posts: PostRow[]; next: number; more: boolean; total: number; all: number; years: string[]; exact: boolean; q: string; self: boolean; pub: boolean; user: Profile | null; at: number } | null = null; // 貼文清單讀到哪裡（按「更多」接著讀）
  /** 一份片單依月份分組（有觀影日期的照那一天，沒有的照記錄的時間）；新的月份在前 */
  diaryGroups(list: DiaryEntry[]): { label: string; rows: DiaryEntry[] }[] {
    const when = (e: DiaryEntry): string => (/^\d{4}-\d{2}-\d{2}$/.test(e.seen) ? e.seen : new Date(e.at + 8 * 3600e3).toISOString().slice(0, 10));
    const sorted = list.slice().sort((a, b) => when(b).localeCompare(when(a)) || b.at - a.at);
    const out: { label: string; rows: DiaryEntry[] }[] = [];
    for (const e of sorted) {
      const d = when(e), label = `${d.slice(0, 4)} 年 ${Number(d.slice(5, 7))} 月`;
      if (!out.length || out[out.length - 1].label !== label) out.push({ label, rows: [] });
      out[out.length - 1].rows.push(e);
    }
    return out;
  }
  diaryUndated = false; // 我的片單只看「未填日期」的
  /** 年度回顧頁首：「片單裡還有 N 部沒填觀影日期。補日期 ›」，點了到我的片單、只列沒填日期的 */
  undatedBar(n: number): string {
    return (
      <button class="yr-undated" onTap={() => { this.diaryUndated = true; this.diaryTab = "mine"; this.go(() => this.diaryView(), "讀取個人頁…"); }}>
        <span>看過的片裡還有 {n} 部沒有日期。</span><b>補日期 ›</b>
      </button>
    );
  }
  /** 設定 → 我的片單：自己看過、評過的片（追蹤對象的動態、找人在底部的「社群」頁籤） */
  /** 我的片單（自己的個人頁）。embed：放進社群頁的「我」分頁，只回內容、不包 Page */
  /** root：底部「我的個人頁」頁籤的根畫面：左上角「＋」發文、右上角齒輪進設定 */
  async diaryView(embed = false, root = false): Promise<string> {
    const sy = this.sync();
    const gear = root ? <button class={"bell" + (this.logUnread() ? " dot" : "")} aria-label="設定" onTap={() => this.go(() => this.settingsView())}>{lucide("settings", 22)}</button> : undefined;
    const plus = root ? <button class="bell" aria-label="記一筆" onTap={() => this.openPicker()}><i class="plus" aria-hidden="true" /></button> : undefined;
    const wrap = (inner: string, name = "") => (embed ? inner : <Page title={name || "我的個人頁"} subtitle={name ? "我的個人頁" : undefined} onBack={root ? undefined : () => this.back()} left={plus} right={gear}>{inner}</Page>);
    if (!sy || !sy.on())
      return wrap(
          <>
            {/* 沒登入：用白話列出登入後能做什麼（使用者要的），再給一顆登入鈕。隱私的細節在隱私權政策，這裡不講技術名詞 */}
            <div class="me-intro">
              <div class="me-art" aria-hidden="true">{ME_ART}</div>
              <b>把看過的電影都記下來</b>
              <span>登入後，這裡就是你的個人頁</span>
            </div>
            <Section>
              {ME_PERKS.map(([ic, t, d]) => <div class="item me-perk"><span class="me-perk-i" aria-hidden="true">{lucide(ic, 20)}</span><div><b>{t}</b><span>{d}</span></div></div>)}
            </Section>
            <div class="me-login"><Button label={LOGIN()} onTap={() => sy && sy.login()} /></div>
            <p class="hint">不登入也能查場次、收藏和匿名評分。登入即表示同意服務條款（設定 → 關於片刻）。</p>
          </>
      );
    let me: { user: Profile | null; counts: SocialCounts } | null = null, failed = "";
    try { me = await social("me"); } catch (e) { failed = String((e as Error)?.message || e); }
    if (!me) return wrap(<Section><Note kind="warn" text={failed} /></Section>);
    const user = me.user;
    // 還沒取暱稱：先帶去設定（可以按「稍後再說」跳過，只用不公開的片單）
    this.hasProfile = !!user;
    if (!user && !profileSkipped()) {
      if (!embed && !root) return this.profileEditView(null, true);
      return wrap(<Section hint="取一個暱稱、公開個人頁，別人才找得到你、能追蹤你；也可以先不取，看過的片只有自己看得到。"><Item icon="👤" title="先取一個暱稱" accent onTap={() => { this.profileDraft = null; this.pfHist = null; this.go(() => this.profileEditView(null, true)); }} /></Section>);
    }
    let body = "";
    {
      const list = await this.myDiary().catch(() => null);
      const thumb = list && list.length ? await this.diaryThumbs(list) : () => undefined;
      // 「未填日期」篩選：年度回顧只算有日期的，讓人集中補（沒有沒填日期的就不顯示這一排）
      const undated = list ? list.filter((e) => !/^\d{4}-\d{2}-\d{2}$/.test(e.seen)) : [];
      if (!undated.length) this.diaryUndated = false;
      const groups = list ? (this.diaryUndated ? [{ label: "沒有日期", rows: undated.slice().sort((a, b) => b.at - a.at) }] : this.diaryGroups(list)) : [];
      body = !list ? <Note kind="warn" text="看過的片暫時讀不到" /> : list.length ? (
        <>
          {undated.length ? (
            <div class="diary-seg"><Seg active={this.diaryUndated ? "u" : ""} items={[{ id: "", label: `全部 ${list.length}` }, { id: "u", label: `沒有日期 ${undated.length}` }]} onPick={(v) => { this.diaryUndated = v === "u"; }} /></div>
          ) : null}
          {groups.map((g) => (
            <Section title={`${g.label}（${g.rows.length} 部）`}>
              <div class="en-list">{g.rows.map((e) => this.filmRow(e, () => this.go(() => this.entryView(e.title, e)), thumb(e.k), true, true))}</div>
            </Section>
          ))}
          <p class="hint">評分、記看過或記特典的片會出現在這裡。點一部片可以看全部紀錄。</p>
        </>
      ) : <Section><Note text="還沒有看過的片。到任何一部電影的頁面評分或標記看過，就會記在這裡。" /></Section>;
    }
    return wrap(
      <>
        <Section>
          {user ? this.profileCard(user, me.counts, user.hidden ? "個人頁目前被站長停用，別人看不到。" : "", (kind) => (kind === "gifts" ? this.openGifts("") : this.go(() => this.profileListView("", kind), "讀取中…")), "", user.hidden ? { text: "已被停用", tone: "bad" } : user.pub ? { text: "公開", tone: "good" } : { text: "不公開", tone: "" }) : <Note kind="warn" text="還沒有設定暱稱：別人找不到你、不能追蹤你，貼文也是匿名。你還是可以追蹤別人。" />}
          <div class="pf-btns">
            <button class="pf-btn" onTap={() => { this.profileDraft = null; this.pfHist = null; this.go(() => this.profileEditView(user || null)); }}>{user ? <><span class="lg">編輯個人檔案</span><span class="sm">編輯檔案</span></> : "設定暱稱"}</button>
            {user && user.pub && !user.hidden ? <button class="pf-btn" onTap={() => this.shareProfile(user.name, true, user.code, { u: user, counts: me.counts })}><span class="lg">分享個人頁</span><span class="sm">分享</span></button> : null}
            {/* 只要網址（不帶名片圖、不開分享選單）：點一下複製 */}
            {user && user.pub && !user.hidden ? <button class="pf-btn icon" aria-label="複製個人頁連結" title="複製個人頁連結" onTap={() => this.copyProfileLink(user.name, true, user.code)}>{LINK_ICON}</button> : null}
            <button class="pf-btn icon" aria-label="搜尋片友" onTap={() => this.openPeople()}>{PERSON_ADD}</button>
          </div>
        </Section>
        {user ? this.inviteCard(user) : null}
        {this.meShortcuts(me.counts && me.counts.gifts ? me.counts.gifts : 0)}
        {await this.badgeRow()}
        {body}
      </>
    , user ? user.name : "");
  }
  meStyle: "grid" | "list" = "grid"; // 「我」頁的捷徑：四格／一列一列（給使用者選的兩個版本）
  /** 「我」頁：待看清單、我的特典、年度回顧三個捷徑（看過的片就在下面的片單） */
  meShortcuts(gifts: number): string {
    const watchN = (this.settings.watch || []).length;
    const year = () => { this.yearPick = 0; this.go(() => this.yearView(), "整理這一年…"); };
    const gift = () => this.openGifts("");
    if (this.meStyle === "grid") return (
      <div class="me-tiles">
        <button class="me-tile" onTap={() => this.openWatch()}><span class="mt-i" aria-hidden="true">{emojiIcon("🔖", 22) || "🔖"}</span><b>{watchN ? `${watchN}` : "－"}</b><span>待看清單</span></button>
        <button class="me-tile" onTap={gift}><span class="mt-i" aria-hidden="true">{emojiIcon("🎁", 22) || "🎁"}</span><b>{gifts ? `${gifts}` : "－"}</b><span>我的特典</span></button>
        {IS_WEB ? <button class="me-tile" onTap={year}><span class="mt-i" aria-hidden="true">{emojiIcon("✨", 22) || "✨"}</span><b>{`${new Date().getFullYear()}`}</b><span>年度回顧</span></button> : null}
      </div>
    );
    return (
      <Section>
        {IS_WEB ? <Item icon="✨" title="年度回顧" subtitle="這一年看了什麼，做成一張圖分享" onTap={year} /> : null}
        <Item icon="🔖" title="待看清單" subtitle={watchN ? "" : "有興趣、還沒看的片先記下來"} right={watchN ? `${watchN} 部` : ""} onTap={() => this.openWatch()} />
        <Item icon="🎁" title="我的特典" subtitle={gifts ? "" : "看電影拿到的海報、小卡，記在這裡"} right={gifts ? `${gifts} 件` : ""} onTap={gift} />
      </Section>
    );
  }
  // ── 匯出我的資料（只有網頁版）：給 Letterboxd 的匯入檔，或一份完整備份。要帶哪些內容由使用者勾 ──
  exp: { csv: string; url: string; name: string; n: number; matched: number; kind: "lbx" | "all"; w?: { csv: string; url: string; name: string; n: number } } | null = null;
  expKind: "lbx" | "all" = "lbx";
  expPick: ExportPick = { s: true, seen: true, loc: true, w: true, x: true, gifts: true, tops: true, grids: true, watch: true, badges: true };
  /** 把整份片單讀回來（一次 100 筆），對上 IMDb 編號和年份，做成 CSV */
  async exportBuild(): Promise<void> {
    const kind = this.expKind, pick = { ...this.expPick };
    const all: DiaryEntry[] = [];
    for (let offset = 0; offset < 20000; offset += 100) {
      const r = await social<{ list: DiaryEntry[]; total: number }>("mine", { offset });
      all.push(...(r.list || []));
      if (!r.list || r.list.length < 100) break;
    }
    const watchList = pick.watch ? this.settings.watch || [] : [];
    if (!all.length && !watchList.length) throw new Error("還沒有看過的片，沒有東西可以匯出。");
    // 年度總表：片名 → 可能有好幾個年份（同名的重拍、重映）；IMDb 編號 → 年份
    const years = await loadYearRatings().catch(() => null);
    // 也記 TMDB 的電影編號（tm）：匯給 Letterboxd 時一起帶（tmdbID 欄），沒有 IMDb 編號的片也認得出來
    const byName: Record<string, { imdb: string; year: string; tm?: number }[]> = {}, yearOf: Record<string, string> = {}, tmOf: Record<string, number> = {};
    for (const key of Object.keys((years && years.ratings) || {})) {
      const r = years!.ratings[key], cut = key.lastIndexOf("|"), name = key.slice(0, cut), tm = Number(r.tm) > 0 ? Number(r.tm) : 0;
      if (r.id || tm) (byName[name] || (byName[name] = [])).push({ imdb: r.id || "", year: String(r.y || key.slice(cut + 1)), ...(tm ? { tm } : {}) });
      if (r.id) { yearOf[r.id] = String(r.y || key.slice(cut + 1)); if (tm) tmOf[r.id] = tm; }
    }
    const hit: Record<string, 1> = {};
    const known = (e: ExportEntry) => {
      // 紀錄上已經記著是哪一部（電影編號）就用它；沒有才照片名找：同名的取「看的那一年以前、最新的那一部」
      if (/^tt\d+$/.test(e.fid || "")) { hit[e.k] = 1; const tm = tmOf[e.fid as string]; return { imdb: e.fid as string, year: yearOf[e.fid as string] || "", ...(tm ? { tm } : {}) }; }
      const list = byName[communityKey(e.title)] || byName[e.k];
      if (!list || !list.length) return null;
      hit[e.k] = 1;
      const upTo = /^\d{4}/.test(e.seen) ? e.seen.slice(0, 4) : "9999";
      const sorted = list.slice().sort((a, b) => b.year.localeCompare(a.year));
      return sorted.find((x) => x.year <= upTo) || sorted[sorted.length - 1];
    };
    const entries: ExportEntry[] = all.map((e) => ({ k: e.k, title: e.title, fid: e.fid, s: e.s, x: e.x, sp: e.sp, seen: e.seen, views: viewingsOf(e).map((v, i) => ({ seen: v.seen, place: (i === 0 ? placeLabel(e) : "") || (v.loc ? locText(v.loc) : ""), w: v.w.map((u) => u.name) })) }));
    let csv = "";
    const day = (at: number) => new Date(at + 8 * 3600e3).toISOString().slice(0, 10);
    const matched = () => Object.keys(hit).length;
    let nMatched = 0;
    // 待看清單：跟片單一樣照電影編號、片名找 IMDb 編號和年份（不算進「帶有 IMDb 編號」的部數）
    const watchRows = (): ExportWatch[] => watchList.map((f) => { const m = known({ k: f.key, title: f.title, fid: f.fid, s: 0, x: "", seen: "", views: [] }); return { title: f.title, imdb: m ? m.imdb : "", year: m ? m.year : "", d: day(f.at), ...(m && m.tm ? { tm: m.tm } : {}) }; });
    if (kind === "lbx") { csv = all.length ? letterboxdCsv(entries, known, pick) : ""; nMatched = matched(); }
    else {
      // 完整備份：每一則貼文都帶（片單上只記最新一則，其餘的要到那部片的討論區讀；讀不到的那部就只帶最新一則）
      const posts: Record<string, ExportPost[]> = {};
      const todo = pick.x ? all.filter((e) => e.x) : [];
      for (let i = 0; i < todo.length; i += 4) await Promise.all(todo.slice(i, i + 4).map(async (e) => {
        const n = await loadNotes(e.title).catch(() => null);
        const mine = n ? n.notes.filter((x) => x.mine && !x.r && !x.del).sort((a, b) => b.at - a.at) : [];
        if (mine.length) posts[e.k] = mine.map((x) => ({ x: x.x, sp: x.sp ? 1 : 0, at: x.at }));
      }));
      const gifts = pick.gifts ? await this.myGifts().catch(() => [] as Gift[]) : [];
      const tops = pick.tops ? await social<{ tops: Record<string, string[]> }>("year-top", { all: 1 }).then((r) => r.tops || {}, () => ({} as Record<string, string[]>)) : {};
      const grids = pick.grids ? await social<{ grids: Record<string, GridCell[]> }>("year-grid", { all: 1 }).then((r) => r.grids || {}, () => ({} as Record<string, GridCell[]>)) : {};
      const bd = pick.badges ? await this.badges().catch(() => null) : null;
      const bs = bd ? BADGES.filter((b) => bd.got.indexOf(b.id) >= 0).map((b) => ({ name: b.name, d: bd.gat[b.id] ? day(bd.gat[b.id]) : "" })).concat((bd.mgot || []).filter((x) => badgeOf(x.id)).map((x) => ({ name: `${badgeOf(x.id)!.name}（${badgeOf(x.id)!.how}）`, d: day(x.at) }))) : [];
      const gs = gifts.map((g) => ({ k: g.k, title: g.title, kind: (GIFT_KINDS.find((x) => x.id === g.kind) || { label: g.kind }).label, name: [g.name, g.size || ""].filter(Boolean).join(" "), cinema: g.cinema, d: g.d }));
      csv = backupCsv(entries, posts, gs, known, pick, day, tops, grids, [], bs);
      nMatched = matched();
      if (watchList.length) csv = backupCsv(entries, posts, gs, known, pick, day, tops, grids, watchRows(), bs);
    }
    const G = globalThis as any;
    const blob = (text: string): string => { try { return G.URL.createObjectURL(new G.Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" })); } catch (_) { return ""; } };
    try { if (this.exp && this.exp.url) G.URL.revokeObjectURL(this.exp.url); if (this.exp && this.exp.w && this.exp.w.url) G.URL.revokeObjectURL(this.exp.w.url); } catch (_) {}
    // 給 Letterboxd：待看清單是另外一個檔（Letterboxd 的片單匯入）
    const wCsv = kind === "lbx" && watchList.length ? letterboxdWatchCsv(watchRows()) : "";
    this.exp = { csv, url: csv ? blob(csv) : "", name: `pianke-${kind === "lbx" ? "letterboxd" : "backup"}-${todayTPE()}.csv`, n: all.length, matched: nMatched, kind, ...(wCsv ? { w: { csv: wCsv, url: blob(wCsv), name: `pianke-watchlist-${todayTPE()}.csv`, n: watchList.length } } : {}) };
  }
  exportView(): string {
    const kind = this.expKind, pick = this.expPick, e = this.exp && this.exp.kind === kind ? this.exp : null, lbx = kind === "lbx";
    // 每一項：App 裡叫什麼（跟「我的紀錄」上的欄位同名）、匯到 Letterboxd 之後放在哪一欄、完整備份裡放在哪
    const FIELDS: { id: keyof ExportPick; icon: string; label: string; to: string; all: string }[] = [
      { id: "s", icon: "⭐", label: "分數", to: "Rating10 欄：Letterboxd 會換成半顆星到五顆星", all: "「看過」那一列的分數欄" },
      { id: "seen", icon: "📅", label: "哪一天看的", to: "WatchedDate 欄：每看一次一列，會進 Letterboxd 的日記；第二次以後在 Rewatch 欄標成重看", all: "每看一次一列「觀影」，日期欄" },
      { id: "loc", icon: "📍", label: "在哪裡看", to: "Tags 欄（標籤）：影城或平台的名稱", all: "「觀影」那一列的在哪裡看欄" },
      { id: "x", icon: "✏️", label: "貼文", to: "Review 欄（影評）：一部片只帶最新一則，放在最近那一次。「有雷」沒有對應的欄位，匯過去要自己再標", all: "每一則一列「貼文」，有雷的另外標" },
      { id: "w", icon: "👥", label: "跟誰一起看", to: "", all: "「觀影」那一列，寫片友的暱稱" },
      { id: "gifts", icon: "🎁", label: "特典", to: "", all: "每一件一列「特典」：種類、名稱、哪一天、哪間影城" },
      { id: "tops", icon: "🏆", label: "年度前十", to: "", all: "自己排過的名單，每一名一列「年度前十」：哪一年、第幾名" },
      { id: "grids", icon: "🎞", label: "年度 16 格", to: "", all: "填了片的每一格一列「年度 16 格」：哪一年、題目" },
      { id: "badges", icon: "🏅", label: "徽章", to: "", all: "每一枚一列「徽章」：哪一枚、哪一天拿到，每月限定的也列" },
      { id: "watch", icon: "🔖", label: "待看清單", to: "另外一個檔（imdbID、tmdbID、Title、Year 欄）：在 Letterboxd 新增片單或 Watchlist 頁用「Import」上傳", all: "每部一列「待看」，日期欄寫加進來的那一天" },
    ];
    // 給 Letterboxd 時：匯得過去的排在一起（照上面的順序），Letterboxd 沒有的接在後面。之後新增項目照這個規則自動排
    const shown = lbx ? [...FIELDS.filter((f) => f.to), ...FIELDS.filter((f) => !f.to)] : FIELDS;
    const flip = (id: keyof ExportPick) => { pick[id] = !pick[id]; this.exp = null; };
    return (
      <Page title="匯出我的資料" onBack={() => this.back()}>
        <Chips tabs>
          <Chip label="給 Letterboxd" muted={!lbx} onTap={() => { this.expKind = "lbx"; }} />
          <Chip label="完整備份" muted={lbx} onTap={() => { this.expKind = "all"; }} />
        </Chips>
        <Section title="要匯出的內容" hint={lbx ? "片名、年份和 IMDb、TMDB 編號一定會帶（imdbID、tmdbID、Title、Year 欄），Letterboxd 靠它們認出是哪一部。" : "一份表格，每一列是看過、觀影、貼文、特典其中一種。只是給你自己留底，不保證別的服務讀得懂。"}>
          {shown.map((f) => (lbx && !f.to
            ? <Item full icon={f.icon} title={f.label} subtitle="Letterboxd 沒有這一欄，要帶請用「完整備份」" right="不帶" chevron={false} />
            : <Item full icon={f.icon} check={pick[f.id]} title={f.label} subtitle={lbx ? f.to : f.all} chevron={false} onTap={() => flip(f.id)} />))}
        </Section>
        <Section hint="會匯出你看過的每一部（含你設成只有自己看得到的）。檔案是在你的手機上做出來的，不會傳給別人。">
          <div class="nb-ask">
            <div class="nb-ico" aria-hidden="true">{emojiIcon("📤", 20) || "📤"}</div>
            <b>{e ? `準備好了：看過 ${e.n} 部${e.w ? `・待看 ${e.w.n} 部` : ""}` : lbx ? "做成 Letterboxd 可以匯入的檔案" : "做成一份完整備份"}</b>
            <p>{e
              ? `其中 ${e.matched} 部帶有 IMDb 或 TMDB 編號${lbx ? "，Letterboxd 可以直接認出來；" : "；"}其餘 ${e.n - e.matched} 部只有中文片名${lbx ? "，匯入時可能要自己對一下" : ""}。`
              : lbx ? "一個 CSV 表格檔，到 Letterboxd 的匯入頁（letterboxd.com/import）上傳，就能把片刻的紀錄搬過去。" : "一個 CSV 表格檔，可以用試算表打開。貼文比較多的話要等一下。"}</p>
          </div>
          <div class="nt-form">
            {e && e.url ? <a class="btn primary lb-pick" href={e.url} download={e.name}>下載 {esc(e.name)}</a> : null}
            {e && e.w && e.w.url ? <a class="btn secondary lb-pick" href={e.w.url} download={e.w.name}>下載待看清單 {esc(e.w.name)}</a> : null}
            {e && e.csv ? <Button label="複製檔案內容" kind="secondary" onTap={async () => { Pasteboard.copy(e.csv); await this.ui.toast("已複製，可以貼到備忘錄或試算表"); }} /> : null}
            <Button label={e ? "重新產生" : "產生匯出檔"} kind={e ? "secondary" : "primary"} onTap={async () => { try { await this.exportBuild(); } catch (err) { await this.ui.toast(String((err as Error)?.message || err)); } }} />
          </div>
        </Section>
        {e && lbx ? (
          <Section title="怎麼匯進 Letterboxd">
            <ol class="lb-steps">
              <li>用瀏覽器打開 letterboxd.com/import 並登入。</li>
              <li>選剛才下載的 CSV 檔上傳。</li>
              <li>Letterboxd 會列出對到的片讓你確認，再按匯入。</li>
            </ol>
            <div class="nt-form"><Button label="打開 Letterboxd 的匯入頁" kind="secondary" onTap={() => Safari.open("https://letterboxd.com/import/")} /></div>
          </Section>
        ) : null}
      </Page>
    );
  }
  // ── 從 Letterboxd 匯入（只有網頁版）──
  lbx: {
    stage: "match" | "review" | "import" | "done";
    /** on = 這一筆要不要匯；noteOn = 影評要不要匯；sp = 有雷；have／haveX = 片刻裡已經有的分數、貼文；keep = 已經有分數時保留片刻的（不改成 Letterboxd 的） */
    rows: { it: LbxItem; title: string; k: string; imdb: string; note: string; cut: boolean; on: boolean; noteOn: boolean; sp: boolean; have: number; haveX: string; keep: boolean; open: boolean; plain: boolean }[];
    edit: string; // 正在修改哪一筆的影評（片名鍵）
    miss: LbxItem[];
    /** Letterboxd 的待看清單：對到台灣片名、還沒在片刻待看清單裡也還沒看過的（on = 要不要加）；had = 已經在待看或看過、略過的部數；wmiss = 對不到片名的 */
    want: { it: LbxWant; title: string; k: string; imdb: string; on: boolean }[]; had: number; wmiss: LbxWant[];
    done: number; total: number; ticks: Promise<void>[]; bump: () => void;
    result: { ok: number; have: number; noNote: number; fail: number; why: string[]; want: number; full: number };
    err: string; all: boolean;
  } | null = null;
  /** 選好檔案：讀檔 → 一批一批問伺服器台灣片名（畫面上顯示進度）→ 列出清單讓使用者勾選 */
  async lbxStart(): Promise<void> {
    const G = globalThis as any;
    const files: { name: string; data: ArrayBuffer }[] = G.__files || [];
    G.__files = null;
    const { items, want } = await readLetterboxd(files);
    if (!items.length && !want.length) throw new Error("檔案裡沒有任何紀錄。");
    // 看過的和待看清單一起對照片名（同一個伺服器查法），前面是看過的、後面是待看
    const queue: ({ it: LbxItem; w?: undefined } | { w: LbxWant; it?: undefined })[] = [...items.map((it) => ({ it })), ...want.map((w) => ({ w }))];
    const BATCH = 12, steps = Math.ceil(queue.length / BATCH) + 1;
    // 每做完一批就讓畫面重畫一次：先準備好「每一批一個」的通知，畫面第一次畫的時候全部掛上去
    const fire: (() => void)[] = [];
    const ticks = Array.from({ length: steps }, () => new Promise<void>((ok) => fire.push(ok)));
    let at = 0;
    const st = (this.lbx = { stage: "match" as const, rows: [], miss: [], want: [], had: 0, wmiss: [], done: 0, total: queue.length, ticks, bump: () => { const f = fire[at++]; if (f) f(); }, result: { ok: 0, have: 0, noNote: 0, fail: 0, why: [], want: 0, full: 0 }, err: "", all: false, edit: "" }) as NonNullable<App["lbx"]>;
    void (async () => {
      try {
        const [years, mine] = await Promise.all([loadYearRatings().catch(() => null), this.myDiary().catch(() => [] as DiaryEntry[])]);
        // IMDb 編號 → 片刻用的片名（同一部片有好幾種版本的話取最短的那個，就是本片）
        const byImdb: Record<string, string> = {};
        for (const key of Object.keys((years && years.ratings) || {})) { const id = years!.ratings[key].id, name = key.split("|")[0]; if (id && (!byImdb[id] || name.length < byImdb[id].length)) byImdb[id] = name; }
        const max = LBX_NOTE_MAX;
        const inWatch = new Set((this.settings.watch || []).map((f) => f.key));
        for (let i = 0; i < queue.length; i += BATCH) {
          if (this.lbx !== st) return; // 使用者重來或離開了
          const part = queue.slice(i, i + BATCH);
          const r = await social<{ list: ({ zh: string; imdb: string; y: number } | null)[] }>("lbx-match", { items: part.map((p) => (p.it ? { n: p.it.name, y: p.it.year } : { n: p.w!.name, y: p.w!.year })) });
          part.forEach((p, j) => {
            const m = r.list[j];
            if (p.w) {
              // 待看清單：跟看過的同一套認片名；已經在片刻待看清單、或已經看過的（片刻或這次要匯入的）略過
              if (!m || !m.zh) { st.wmiss.push(p.w); return; }
              const kn = m.imdb ? byImdb[m.imdb] : "";
              const wt = kn && kn !== lbxNorm(m.zh) ? kn : m.zh, wk = dataKey(wt);
              if (st.want.some((x) => x.k === wk)) return;
              if (inWatch.has(wk) || mine.some((e) => e.k === wk) || st.rows.some((x) => x.k === wk)) { st.had++; return; }
              st.want.push({ it: p.w, title: wt, k: wk, imdb: /^tt\d{6,10}$/.test(m.imdb || "") ? m.imdb : "", on: true });
              return;
            }
            const it = p.it!;
            if (!m || !m.zh) { st.miss.push(it); return; }
            // 這部片在片刻已經有固定的片名（年度總表裡有）就用那個，評分才會算在同一部片上
            const known = m.imdb ? byImdb[m.imdb] : "";
            const title = known && known !== lbxNorm(m.zh) ? known : m.zh;
            const k = dataKey(title);
            if (st.rows.some((x) => x.k === k)) return; // 兩筆對到同一部片：留第一筆
            const old = mine.find((e) => e.k === k);
            const have = (old && old.s) || 0, haveX = (old && old.x) || "";
            const n = it.x ? lbxNote(it.x, max) : { x: "", cut: false };
            // 片刻已經有的那幾筆：預設不匯，由使用者一筆一筆決定；影評跟片刻的一模一樣就不用再匯
            st.rows.push({ it, title, k, imdb: /^tt\d{6,10}$/.test(m.imdb || "") ? m.imdb : "", note: n.x, cut: n.cut, on: !have, noteOn: !!n.x && !n.cut && n.x !== haveX && (it.s > 0 || have > 0), sp: false, have, haveX, keep: true, open: false, plain: !/[\u3400-\u9fff]/.test(title) });
          });
          st.done = Math.min(queue.length, i + BATCH);
          st.bump();
        }
        st.stage = "review";
      } catch (e) { st.err = String((e as Error)?.message || e); st.stage = "review"; }
      st.bump();
    })();
  }
  /** 按下匯入：把勾選的那幾筆一批一批送出 */
  lbxSend(): void {
    const st = this.lbx;
    if (!st) return;
    const todo = st.rows.filter((r) => r.on);
    // 待看清單：存在這台裝置的設定裡（跟自己按「加入待看」一樣），同步到帳號。接在原本的後面，照 Letterboxd 加進去的日期新的在前；超過上限的不加
    const wants = st.want.filter((w) => w.on);
    if (wants.length) {
      const now = this.settings.watch || [], have = new Set(now.map((f) => f.key));
      const add: FavMovie[] = wants.filter((w) => !have.has(w.k)).map((w) => {
        const t = w.it.at ? Date.parse(w.it.at + "T12:00:00+08:00") : NaN;
        return { key: w.k, title: w.title, ...(w.imdb ? { fid: w.imdb } : {}), at: Number.isFinite(t) ? Math.min(Date.now(), t) : Date.now() };
      });
      const room = Math.max(0, WATCH_MAX - now.length);
      this.settings.watch = [...now, ...add.slice(0, room)];
      st.result.want = Math.min(add.length, room); st.result.full = add.length - st.result.want;
      saveSettings(this.settings); this.pushSync();
    }
    const BATCH = 15, fire: (() => void)[] = [];
    st.ticks = Array.from({ length: Math.ceil(todo.length / BATCH) + 1 }, () => new Promise<void>((ok) => fire.push(ok)));
    let at = 0;
    st.bump = () => { const f = fire[at++]; if (f) f(); };
    st.stage = "import"; st.done = 0; st.total = todo.length; st.err = "";
    const WHY: Record<string, string> = { "no links": "有連結或聯絡方式", "too long": "太長", "too many notes": "這部片你已經寫滿 5 則", duplicate: "跟已經有的重複", "vote first": "沒有評分" };
    void (async () => {
      try {
        for (let i = 0; i < todo.length; i += BATCH) {
          if (this.lbx !== st) return;
          const part = todo.slice(i, i + BATCH);
          // 電影編號：先照片刻自己的認定；認不出來的用比對 Letterboxd 時 TMDB 給的 IMDb 編號
          const fids = await fidsFor(part.map((p) => p.k)).catch(() => ({} as Record<string, string>));
          const fidOf = (p: { k: string; imdb: string }) => (/^(tt|tm)\d+$/.test(fids[p.k] || "") ? fids[p.k] : p.imdb || fids[p.k] || "");
          const r = await social<{ list: string[] }>("lbx-import", { items: part.map((p) => ({ m: p.k, fid: fidOf(p), title: p.title, s: p.have && p.keep ? 0 : p.it.s, seen: p.it.seen, vs: p.it.views, ...(p.have ? { over: 1 } : {}), ...(p.noteOn && p.note ? { x: p.note, sp: p.sp ? 1 : 0 } : {}) })) });
          part.forEach((p, j) => {
            const code = r.list[j] || "fail";
            if (code === "ok") st.result.ok++;
            else if (code === "have") st.result.have++;
            else if (code.indexOf("note:") === 0) { st.result.ok++; st.result.noNote++; st.result.why.push(`《${p.title}》：${WHY[code.slice(5)] || "沒有通過檢查"}`); }
            else st.result.fail++;
          });
          st.done = Math.min(todo.length, i + BATCH);
          st.bump();
        }
      } catch (e) { st.err = String((e as Error)?.message || e); }
      st.stage = "done";
      this.diaryMem = null; this.meMem = null;
      st.bump();
    })();
  }
  lbxView(): string {
    const st = this.lbx;
    const back = () => { this.lbx = null; this.back(); };
    if (!st) {
      return (
        <Page title="從 Letterboxd 匯入" onBack={back}>
          <Section title="先到 Letterboxd 下載你的資料">
            <ol class="lb-steps">
              <li>用瀏覽器打開 letterboxd.com 並登入（App 裡沒有這個功能）。</li>
              <li>進 Settings → Data，按 Export Your Data。</li>
              <li>會下載一個 zip 檔，存在「檔案」App 的下載項目。</li>
            </ol>
            <div class="nt-form"><Button label="打開 Letterboxd 的匯出頁" kind="secondary" onTap={() => Safari.open("https://letterboxd.com/settings/data/")} /></div>
          </Section>
          <Section title="再選那個 zip 檔" hint="檔案只在你的手機上讀取，不會上傳。接下來會先列出清單讓你一筆一筆確認，按下匯入之前不會寫入任何東西。">
            <div class="nt-form">
              <label class="btn primary lb-pick">選擇 Letterboxd 匯出的 zip 檔<input type="file" accept=".zip,.csv,application/zip,text/csv" multiple onFile={() => this.lbxStart()} /></label>
            </div>
          </Section>
          <p class="hint">會匯入：評分（半顆星換成 1 分，五顆星 = 10 分，會算進片刻的平均）、觀影日期、影評（變成貼文，最多留 {LBX_NOTE_MAX} 字，可以逐筆決定要不要匯、有沒有雷）、待看清單（Watchlist）。片刻裡已經評過分的片不會被蓋掉。</p>
        </Page>
      );
    }
    if (st.stage === "match" || st.stage === "import") {
      for (const t of st.ticks) this.late.push(t);
      return (
        <Page title="從 Letterboxd 匯入" onBack={back}>
          <Section><div class="lb-prog"><b>{st.done}／{st.total}</b>{st.stage === "match" ? "正在對照台灣片名…" : "正在匯入…"}<br />請停在這一頁，不要關掉。</div></Section>
        </Page>
      );
    }
    if (st.stage === "done") {
      const r = st.result;
      return (
        <Page title="匯入完成" onBack={back}>
          {st.err ? <Section><Note kind="warn" text={`中途停下來了：${st.err}。已經匯入的不受影響，可以再匯一次，匯過的會自動略過。`} /></Section> : null}
          <Section>
            <Item kv title="匯入" right={`${r.ok} 部`} chevron={false} />
            {r.have ? <Item kv title="片刻已經評過，略過" right={`${r.have} 部`} chevron={false} /> : null}
            {r.fail ? <Item kv title="沒有成功" right={`${r.fail} 部`} chevron={false} /> : null}
            {r.noNote ? <Item kv title="評分有匯入，但影評沒有" right={`${r.noNote} 則`} chevron={false} /> : null}
            {r.want ? <Item kv title="加進待看清單" right={`${r.want} 部`} chevron={false} /> : null}
            {r.full ? <Item kv title={`待看清單滿了（最多 ${WATCH_MAX} 部），沒加進去`} right={`${r.full} 部`} chevron={false} /> : null}
          </Section>
          {r.why.length ? <Section title="沒匯入的影評"><div class="lb-list">{r.why.slice(0, 30).map((w) => <div class="lb-sub" style="padding:6px 0">{esc(w)}</div>)}</div></Section> : null}
          <Section><div class="nt-form"><Button label="看我的個人頁" onTap={() => { this.lbx = null; this.back(); }} />{r.want ? <Button label="看待看清單" kind="secondary" onTap={() => { this.lbx = null; this.back(); this.openWatch(); }} /> : null}</div></Section>
        </Page>
      );
    }
    // 確認清單：分成「新的」和「片刻已經有的」兩段；每一筆各自決定，沒有一次全部套用的選項
    const picked = st.rows.filter((r) => r.on), notes = picked.filter((r) => r.noteOn && r.note).length, wanted = st.want.filter((w) => w.on).length;
    const fresh = st.rows.filter((r) => !r.have), dup = st.rows.filter((r) => r.have);
    const LIMIT = 120;
    const keepEdit = (v?: Record<string, string>) => { const r = st.rows.find((x) => x.k === st.edit); if (r && v && typeof v.lbx === "string") { const n = lbxNote(v.lbx, LBX_NOTE_MAX); r.note = n.x; r.cut = false; if (!n.x) r.noteOn = false; } };
    const tap = (fn: () => void) => (v: Record<string, string>) => { keepEdit(v); fn(); };
    const row = (r: (typeof st.rows)[number]) => {
      const editing = st.edit === r.k;
      const canNote = !!r.note && (r.it.s > 0 || r.have > 0);
      const sameNote = !!r.note && r.note === r.haveX;
      const long = Array.from(r.note).length > 90;
      return (
        <div class={"lb" + (r.on ? "" : " off")}>
          <button class="lb-ck" aria-pressed={r.on ? "true" : "false"} aria-label={`匯入《${r.title}》`} onTap={tap(() => { r.on = !r.on; })}><i class={"ck" + (r.on ? " on" : "")} /></button>
          <div class="lb-body">
            <div class="lb-top"><b>{esc(r.title)}</b>{r.it.s ? <span class={"nt-score " + ratingTier("imdb", r.it.s)}>{r.it.s} 分</span> : <span class="fb-tag">只標看過</span>}</div>
            <div class="lb-sub">{esc([`${r.it.name}${r.it.year ? `（${r.it.year}）` : ""}`, /^\d{4}-/.test(r.it.seen) ? r.it.seen.replace(/-/g, "/") + " 看的" : "", r.plain ? "沒有台灣片名" : ""].filter(Boolean).join("｜"))}</div>
            {r.have ? (
              <div class="lb-have">
                <div class="lb-haveline"><span>片刻現在</span><b class={"nt-score " + ratingTier("imdb", r.have)}>{r.have} 分</b></div>
                {r.haveX ? <div class="lb-havex">{esc(r.haveX)}</div> : null}
                {r.on && r.it.s && r.it.s !== r.have ? (
                  <div class="lb-seg" role="group" aria-label="分數用哪一個">
                    <button class={r.keep ? "on" : ""} aria-pressed={r.keep ? "true" : "false"} onTap={tap(() => { r.keep = true; })}>分數維持 {r.have} 分</button>
                    <button class={r.keep ? "" : "on"} aria-pressed={r.keep ? "false" : "true"} onTap={tap(() => { r.keep = false; })}>改成 {r.it.s} 分</button>
                  </div>
                ) : r.on && r.it.s === r.have ? <div class="lb-sub">分數一樣，不會變。</div> : null}
              </div>
            ) : null}
            {canNote && editing ? (
              <div class="lb-edit">
                <textarea class="fb-area note" name="lbx" maxlength={String(LBX_NOTE_MAX)} aria-label="修改影評">{esc(r.note)}</textarea>
                <div class="lb-opts">
                  <button class="cm-tag on" onTap={(v: Record<string, string>) => { keepEdit(v); st.edit = ""; }}>改好了</button>
                  <span class="lb-sub" style="align-self:center">最多 {LBX_NOTE_MAX} 字，換行會變成空白</span>
                </div>
              </div>
            ) : canNote ? (
              <>
                {r.have ? <div class="lb-sub" style="margin-top:8px">Letterboxd 的影評{sameNote ? "（跟片刻的一樣，不用再匯）" : r.haveX ? "（會多一則，原本那則留著）" : ""}</div> : null}
                <button class={"lb-x" + (r.open || !long ? "" : " clamp") + (r.noteOn && r.on ? "" : " dim")} aria-label={long ? "展開或收合影評" : undefined} onTap={tap(() => { r.open = !r.open; })}><span>{esc(r.note)}</span>{long ? <i>{r.open ? "收合" : "展開"}</i> : null}</button>
                {r.on && !sameNote ? (
                  <div class="lb-opts">
                    <button class={"cm-tag" + (r.noteOn ? " on" : "")} aria-pressed={r.noteOn ? "true" : "false"} onTap={tap(() => { r.noteOn = !r.noteOn; })}>{r.noteOn ? "匯入影評 ✓" : "匯入影評"}</button>
                    {r.noteOn ? <button class={"cm-tag" + (r.sp ? " on" : "")} aria-pressed={r.sp ? "true" : "false"} onTap={tap(() => { r.sp = !r.sp; })}>{r.sp ? "有雷 ✓" : "有雷？"}</button> : null}
                    {r.noteOn ? <button class="cm-tag" onTap={tap(() => { st.edit = r.k; })}>{lucide("pencil", 14, "lead")}修改</button> : null}
                  </div>
                ) : null}
                {r.cut && r.on ? <div class="lb-sub" style="margin-top:6px">原文超過 {LBX_NOTE_MAX} 字，後面截掉了；可以按「修改」自己調整。</div> : null}
              </>
            ) : null}
          </div>
        </div>
      );
    };
    const list = (rows: typeof st.rows) => { const shown = st.all ? rows : rows.slice(0, LIMIT); return <><div class="lb-list">{shown.map(row)}</div>{rows.length > shown.length ? <Item title={`顯示全部 ${rows.length} 部`} accent chevron={false} onTap={tap(() => { st.all = true; })} /> : null}</>; };
    const go = (v: Record<string, string>) => { keepEdit(v); st.edit = ""; if (picked.length || wanted) this.lbxSend(); };
    const any = picked.length + wanted;
    return (
      <Page title="確認要匯入的" subtitle={[`已選 ${picked.length} 部`, notes ? `影評 ${notes} 則` : "", st.want.length ? `待看 ${wanted} 部` : ""].filter(Boolean).join("、")} onBack={back} right={any ? <button class="bar-save" onTap={go}>匯入</button> : undefined}>
        {st.err ? <Section><Note kind="warn" text={st.err === "no tmdb" || /503/.test(st.err) ? "片名對照的服務還沒設定好，暫時不能匯入。" : `對照片名時停下來了：${st.err}。下面是已經對到的。`} /></Section> : null}
        {fresh.length ? (
          <Section title={`新的（${fresh.length} 部）`} hint="勾掉不想匯入的。影評會變成公開的貼文：有提到劇情的請點「有雷？」，別人要點開才看得到；想改寫可以按「修改」。">
            <div class="lb-bar"><button class="cm-tag" onTap={tap(() => { const on = fresh.some((r) => !r.on); for (const r of fresh) r.on = on; })}>{fresh.some((r) => !r.on) ? "全部勾選" : "全部取消"}</button></div>
            {list(fresh)}
          </Section>
        ) : null}
        {dup.length ? (
          <Section title={`片刻已經有的（${dup.length} 部）`} hint="這幾部你在片刻已經評過分。預設不動；想處理哪一部就勾哪一部，再各自決定分數要不要改、影評要不要加進去。">
            {list(dup)}
          </Section>
        ) : null}
        {st.want.length ? (
          <Section title={`待看清單（${st.want.length} 部）`} hint={`會加進片刻的待看清單，不算看過、不評分。${st.had ? `另外 ${st.had} 部已經在待看清單或看過了，略過。` : ""}`}>
            <div class="lb-bar"><button class="cm-tag" onTap={tap(() => { const on = st.want.some((w) => !w.on); for (const w of st.want) w.on = on; })}>{st.want.some((w) => !w.on) ? "全部勾選" : "全部取消"}</button></div>
            <div class="lb-list">{(st.all ? st.want : st.want.slice(0, LIMIT)).map((w) => (
              <div class={"lb" + (w.on ? "" : " off")}>
                <button class="lb-ck" aria-pressed={w.on ? "true" : "false"} aria-label={`把《${w.title}》加進待看清單`} onTap={tap(() => { w.on = !w.on; })}><i class={"ck" + (w.on ? " on" : "")} /></button>
                <div class="lb-body">
                  <div class="lb-top"><b>{esc(w.title)}</b></div>
                  <div class="lb-sub">{esc([`${w.it.name}${w.it.year ? `（${w.it.year}）` : ""}`, w.it.at ? w.it.at.replace(/-/g, "/") + " 加的" : ""].filter(Boolean).join("｜"))}</div>
                </div>
              </div>
            ))}</div>
            {st.want.length > LIMIT && !st.all ? <Item title={`顯示全部 ${st.want.length} 部`} accent chevron={false} onTap={tap(() => { st.all = true; })} /> : null}
          </Section>
        ) : st.had ? <Section><Note text={`Letterboxd 待看清單裡的 ${st.had} 部已經在片刻的待看清單或看過了，不用再加。`} /></Section> : null}
        {!st.rows.length && !st.want.length && !st.err ? <Section><Note text="沒有對到任何一部片。" /></Section> : null}
        {st.rows.length || st.want.length ? <Section><div class="nt-form"><Button label={any ? `匯入這 ${any} 部` : "先勾選要匯入的"} onTap={go} /></div></Section> : null}
        {st.miss.length || st.wmiss.length ? <Section title={`對不到台灣片名（${st.miss.length + st.wmiss.length} 部，不會匯入）`}><div class="lb-list">{[...st.miss, ...st.wmiss].slice(0, 60).map((m) => <div class="lb-sub" style="padding:5px 0">{esc(m.name)}{m.year ? `（${m.year}）` : ""}</div>)}</div></Section> : null}
      </Page>
    );
  }
  /** 清單裡的一個帳號：點名字看個人頁，右邊追蹤／取消追蹤 */
  userItem(u: { name: string; color: string; emoji?: string; ph?: string; mb?: number; bg?: string; films?: number; following?: boolean; priv?: number; requested?: number }): string {
    // 不公開帳號：按的是「要求追蹤」，對方同意前顯示「已要求」（再按一下收回）
    const state = u.following ? "on" : u.requested ? "asked" : "";
    return (
      <div class="item">
        <button class="us-main" onTap={() => this.go(() => this.profileView(u.name), "讀取個人頁…")}>
          {this.avatar(u)}
          <span class="us-name">{esc(u.name)}{this.badgeMark(u)}{u.priv ? <i class="us-lock" aria-label="不公開帳號">{lucide("lock", 13)}</i> : null}</span>
          {u.films !== undefined ? <span class="us-sub">已記錄 {u.films} 部</span> : null}
        </button>
        {signedIn() ? <button class={"us-follow" + (state ? " on" : "")} onTap={async () => {
          const on = !state;
          if (state === "on" && u.priv) { this.unfAsk = u.name; return; } // 不公開帳號：退追前先問
          try { const r = await social<{ requested: boolean }>("follow", { name: u.name, on }); this.meMem = null; await this.ui.toast(!on ? (state === "asked" ? "已收回追蹤要求" : "已取消追蹤") : r.requested ? "已送出追蹤要求，等對方同意" : `已追蹤 ${u.name}`); if (on) await this.askNickname(); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
        }}>{state === "on" ? "追蹤中" : state === "asked" ? "已要求" : u.priv ? "要求追蹤" : "追蹤"}</button> : null}
      </div>
    );
  }
  /** 編輯個人檔案：暱稱（唯一）、顏色、要不要公開；最下面可以把片單和個人檔案整個刪掉 */
  followedAfterLogin = ""; // 登入前按了誰的「登入後追蹤」（登入完成時填上）
  hasProfile: boolean | null = null; // 登入的帳號取過暱稱了嗎（null = 還沒問過伺服器）
  /** 登入的人評分、發文之後：還沒取暱稱就帶去設定一次。設過、或按過「稍後再說」就不再問（之後到 設定 → 我的片單 改） */
  async askNickname(): Promise<void> {
    if (!signedIn() || profileSkipped() || this.hasProfile) return;
    if (this.hasProfile === null) {
      const me = await social<{ user: Profile | null }>("me").catch(() => null);
      if (!me) return;
      this.hasProfile = !!me.user;
    }
    if (!this.hasProfile) { this.profileDraft = null; this.pfHist = null; this.go(() => this.profileEditView(null, true, true)); return; }
    await this.askNotify();
  }
  pushSt = ""; // 這台裝置的通知狀態（on／off／needs-install／denied／unsupported），社群頁籤上的提醒用
  /** 開通知的按鈕（data-perm：按下去的那一刻就跟系統要權限，iPhone 規定要這樣） */
  notifyButton(label: string, cls: string, after?: () => void): string {
    return <button class={cls} data-perm="notify" onTap={async () => {
      const p = this.push();
      try {
        const st: string = p ? await p.enable(notifyPayload(this.settings)) : "unsupported";
        this.pushSt = st;
        await this.ui.toast(st === "on" ? "通知已開啟" : st === "denied" ? `沒有取得通知的權限，可以到${this.notifyWhere()}打開` : "沒有開啟通知");
      } catch (e) { await this.ui.toast(String((e as Error)?.message || "開啟失敗，請稍後再試")); }
      if (after) after();
    }}>{esc(label)}</button>;
  }
  /** 寫了貼文、回覆或追蹤別人之後：還沒開通知的話問一次要不要開（只問一次；之後社群頁籤上還是有一條提醒） */
  /** 第一次從主畫面開啟：問完通知之後，邀請用 Google 登入（只問這一次；已經登入的不問） */
  peopleTipDue = false;
  tourRan = false; // 這次打開已經出現過一段示範了（同一次打開最多一段）
  castOpenFor = ""; // 哪一部片的演員名單展開了（超過 15 位時先列 10 位）
  upForgetAsk = 0;
  askLogin(): void {
    const sy = this.sync();
    if (!sy || sy.on()) return;
    this.go(() => (
      <Page title="歡迎使用片刻" onBack={() => this.back()}>
        <Section>
          <div class="nb-ask">
            <div class="nb-ico" aria-hidden="true">{emojiIcon("👤", 20) || "👤"}</div>
            <b>登入片刻</b>
            <p>不登入也能查場次。登入之後多這些：</p>
          </div>
          <Item icon="💾" title="紀錄不會不見" subtitle="收藏、評分、看過的片存在帳號裡，換手機或重裝都還在" chevron={false} />
          <Item icon="🎞" title="自己的個人頁" subtitle="評過分、發過文的片集中在一起，還能記觀影日期" chevron={false} />
          <Item icon="👥" title="跟大家互動" subtitle="取暱稱、追蹤片友、看他們最近看了什麼；有人回覆你會通知" chevron={false} />
          <div class="nt-form">
            <Button label={LOGIN()} onTap={() => sy.login()} />
            <Button label="先不用" kind="secondary" onTap={() => this.back()} />
          </div>
        </Section>
        <p class="hint">{inShell() ? "在網頁版登入過的，用同一種方式登入，收藏、看過的片和設定會自動帶回來。" : "在瀏覽器登入過，這裡也要再登入一次（主畫面的片刻是另一份），登入後收藏、看過的片和設定會自動帶回來。"}</p>
        <p class="hint">伺服器只存帳號的識別碼（經過雜湊），email 只留在這台裝置上顯示用。之後也可以在「設定」最上面登入。</p>
      </Page>
    ));
  }
  installJust = false; // 這次開啟已經顯示過「接著加到主畫面」了（不要再疊一頁「要先加到主畫面才能開通知」）
  /** 剛在瀏覽器裡登入：接著教一次怎麼加到主畫面（只出現一次，可以跳過）。先放在取暱稱那一頁的下面，取完暱稱就會看到 */
  /** 開某一頁（通知、站長公告帶的 ?tab=…；公告卡片也用這個） */
  openLink(tab: string, from?: string): void {
    if (tab === "activity") {
      // 社群通知的推播（舊的連結也是這個）：開通知頁；帶了是哪一則（&nid=…）就再開那一則（追蹤要求留在通知頁按接受）
      this.switchTab("home"); this.openNotice();
      const nid = Number((/[?&]nid=(\d+)/.exec(from !== undefined ? from : String((globalThis as any).location?.search || "")) || [])[1] || 0);
      if (nid && signedIn()) {
        const step: View = async () => {
          const acts = (await social<{ list: Activity[] }>("activity").catch(() => null))?.list || [];
          const a = acts.find((x) => x.id === nid);
          const i = this.stack.indexOf(step);
          if (i >= 0) this.stack.splice(i, 1);
          const f = a && a.kind !== "request" ? this.actOpen(a) : undefined;
          if (f) f();
          return this.stack[this.stack.length - 1]();
        };
        this.go(step, "讀取通知…");
      }
    }
    else if (tab === "social") { if (this.sync()) this.switchTab("activity"); }
    else if (tab === "admin") { this.switchTab("settings"); if (this.sync()) this.go(() => this.adminHomeView(), "讀取中…"); } // 從「有新的檢舉／回饋」的通知點進來
    else if (tab === "adminaudit") { this.switchTab("settings"); if (this.sync()) { this.go(() => this.adminHomeView(), "讀取中…"); this.go(() => this.adminAuditView(), "盤點中…"); } } // 從「有新的待處理項目」的通知點進來：直接開電影編號盤點
    else if (tab === "adminusage") { this.switchTab("settings"); if (this.sync()) { this.go(() => this.adminHomeView(), "讀取中…"); this.go(() => this.adminUsageView(), "讀取用量…"); } } // 從「用量提醒」的通知點進來：直接開用量頁
    else if (tab === "adminfb") {
      // 從「新的意見回饋」的通知點進來：直接開管理員的回饋清單；網址帶了是哪一則（&fb=…）就再開那一則
      this.switchTab("settings");
      const sy = this.sync();
      if (sy) {
        this.adminFbTab = "open";
        this.go(() => this.adminFeedbackView(), "讀取回饋…");
        const id = (/[?&]fb=([\w-]{6,40})/.exec(from !== undefined ? from : String((globalThis as any).location?.search || "")) || [])[1];
        // 兩頁一次疊好（清單在下、那一則在上）：按返回會回到清單。找不到那一則（被刪了）就顯示清單
        if (id) this.go(async () => {
          const r: any = await sy.adm("fb", { op: "list" }).catch(() => null);
          const f = ((r && r.list) || []).find((x: Feedback) => x.id === id);
          if (!f) return this.adminFeedbackView();
          if (this.adminFbFor !== id) { this.adminFbFor = id; this.adminFbStatus = f.status; this.adminFbReply = null; this.adminFbUndo = 0; }
          return this.adminFeedbackItemView(f);
        }, "讀取回饋…");
      }
    }
    else if (tab === "year") { this.yearPick = 0; this.go(() => this.yearView(), "整理這一年…"); } // 從站長公告點進來
    else if (tab === "log") this.openLog();
    else if (tab === "now" || tab === "past") { this.movieMode = tab === "now" ? "box" : "year"; this.switchTab("movies"); }
    else if (tab === "diary") { this.diaryTab = "mine"; this.diaryMem = null; this.diaryUndated = false; if (this.meEntry === "seg") { this.feedTab = "me"; this.switchTab("activity"); } else if (this.sync()) { this.switchTab("me"); } else { this.switchTab("activity"); if (signedIn()) this.go(() => this.diaryView(), "讀取個人頁…"); } } // 舊的「我的片單」連結：開社群的「我」
    else if (tab === "notify") { this.switchTab("settings"); this.go(() => this.notifyView()); }
    else if (tab === "feedback") { this.switchTab("settings"); this.fbCat = ""; this.fbDraft = ""; this.fbForce = true; this.go(() => this.feedbackView(), "讀取中…"); } // 從「你的意見回饋有新進度」的通知點進來
    else if (tab === "soon" || tab === "fest") { this.movieMode = tab; this.switchTab("movies"); }
  }
  notice: SiteNotice | null = null; // 站長公告（App 裡的卡片）
  /** 首頁要用的兩件事（這台的通知狀態、有沒有站長公告）：開機後在背景問，問到了再重畫首頁 */
  async homeExtras(): Promise<void> {
    const p = this.push();
    const [st, n] = await Promise.all([p ? p.refresh().catch(() => "") : Promise.resolve(""), loadNotice()]);
    const changed = st !== this.pushSt || (n ? n.id : 0) !== (this.notice ? this.notice.id : 0);
    this.pushSt = st; this.notice = n;
    if (changed && this.tab === "home" && this.stack.length === 1) this.ui.refresh().catch(() => false);
  }
  installAfterLogin(): void {
    if (!IS_WEB || this.isStandalone() || (globalThis as any).__installed || this.settings.installLogin) return;
    this.settings.installLogin = true; saveSettings(this.settings);
    this.installJust = true;
    this.go(() => this.installView("login"));
  }
  /** 回傳有沒有真的跳出詢問頁 */
  async askNotify(first = false): Promise<boolean> {
    const p = this.push();
    // 問過之後兩個禮拜內不再問（選了「稍後再說」的人，之後追蹤別人、發文時還會再問一次）
    const last = Number(this.settings.notifyAsked) || 0;
    if (!p || (!first && !signedIn()) || Date.now() - last < 14 * 864e5) return false;
    const st: string = await p.refresh().catch(() => "");
    this.pushSt = st;
    if (st !== "off" && st !== "needs-install") return false;
    if (st === "needs-install" && this.installJust) return false;
    this.settings.notifyAsked = Date.now(); saveSettings(this.settings);
    // 第一次開啟時：按了開啟或稍後再說，接著問要不要登入
    const next = () => { this.back(); if (first) this.askLogin(); };
    this.go(() => (
      <Page title={first ? "歡迎使用片刻" : "要開通知嗎？"} onBack={() => this.back()}>
        <Section>
          <div class="nb-ask">
            <div class="nb-ico" aria-hidden="true">{emojiIcon("🔔", 20) || "🔔"}</div>
            <b>{first ? "要開啟通知嗎？" : "有人回覆你的時候，馬上知道"}</b>
            <p>{first
              ? "開了通知，你收藏的電影開放場次、上映、快下檔時會通知你；登入之後，有人回覆、提到或追蹤你也會通知。每一種都可以各別關掉。"
              : "開了通知，有人回覆或提到你、追蹤你，手機會跳通知，主畫面的片刻圖示也會顯示數字。推和噓不會吵你，只會列在「社群」裡。"}</p>
            {this.pushSt === "needs-install" ? <p class="nb-warn">iPhone 要先把片刻「加入主畫面」，從主畫面打開才能開通知。</p> : null}
          </div>
          <div class="nt-form">
            {this.pushSt === "needs-install"
              ? <Button label="看怎麼加入主畫面" onTap={() => { this.back(); this.go(() => this.notifyView(), "讀取中…"); }} />
              : this.notifyButton("開啟通知", "btn primary", next)}
            <Button label="稍後再說" kind="secondary" onTap={next} />
          </div>
        </Section>
        <p class="hint">之後可以在 設定 → 通知 隨時開關，也可以只關掉其中幾種。</p>
      </Page>
    ));
    return true;
  }
  /** 社群頁籤最上面的提醒：這台還沒開通知（可以按掉，按掉後只在通知頁留著） */
  pushNudge(force = false): string {
    const st = this.pushSt;
    if (!this.push() || !st || st === "on" || st === "unsupported") return "";
    const lost = st === "off" && !!this.push().lost && this.push().lost(); // 開過通知、但訂閱失效了：一定要提醒（按掉過也一樣）
    if (this.settings.notifyNudgeOff && !force && !lost) return "";
    const text = lost ? "這台的通知失效了（系統偶爾會讓它過期），現在收不到通知。"
      : st === "denied" ? `通知被關掉了。到${this.notifyWhere()}打開，才收得到回覆和追蹤的通知。`
      : st === "needs-install" ? "把片刻加入主畫面，才能在有人回覆、追蹤你時收到通知。"
      : "還沒開通知：有人回覆、提到或追蹤你時，你不會馬上知道。";
    return (
      <div class="nb">
        <span class="nb-i" aria-hidden="true">{emojiIcon("🔔", 20) || "🔔"}</span>
        <span class="nb-t">{text}</span>
        {st === "off" ? this.notifyButton(lost ? "重新開啟" : "開啟", "nb-go") : st === "needs-install" ? <button class="nb-go" onTap={() => this.go(() => this.notifyView(), "讀取中…")}>怎麼做</button> : null}
        {!force && !lost ? <button class="nb-x" aria-label="不再提醒" onTap={() => { this.settings.notifyNudgeOff = true; saveSettings(this.settings); }}><i class="xi" aria-hidden="true" /></button> : null}
      </div>
    );
  }
  /** first = 第一次設定（有歡迎說明和「稍後再說」）；pushed = 是另外開的一頁（存好、跳過都要退回原本那一頁） */
  pfAvOpen = false; // 編輯個人檔案：頭像的選項有沒有展開
  pfLeaveAsk = false; // 編輯個人檔案按返回：正在問「儲存／捨棄修改／繼續編輯」
  leaveAsk = ""; // 其他表單按返回：正在問要不要存／送出（值是哪一頁，換頁就不算）
  // 返回確認的對話框（特典、再記一次、意見回饋、回報場次、調整名單共用；樣式跟編輯個人檔案、發文頁一樣）
  leaveDlg(id: string, o: { title: string; text: string; ok: string; onOk: (v: Record<string, string>) => unknown; no: string; onNo: () => void; stay: string }): string | null {
    if (this.leaveAsk !== id) return null;
    const close = () => { this.leaveAsk = ""; };
    return (
      <div class="dlg-wrap">
        <div class="dlg-bg" onTap={close}></div>
        <div class="dlg" role="alertdialog" aria-modal="true" aria-label={o.title}>
          <div class="dlg-tx"><b>{esc(o.title)}</b><p>{esc(o.text)}</p></div>
          <div class="dlg-col">
            <button type="button" class="ok" onTap={async (v: Record<string, string>) => { close(); await o.onOk(v); }}>{esc(o.ok)}</button>
            <button type="button" class="danger" onTap={() => { close(); o.onNo(); }}>{esc(o.no)}</button>
            <button type="button" onTap={close}>{esc(o.stay)}</button>
          </div>
        </div>
      </div>
    );
  }
  pfHist: string[] | null = null; // 用過的大頭貼（展開「更換頭像」時才讀；null = 還沒讀）
  pfDrop = ""; // 正在問要不要移除的那張用過的照片
  pfCrop = ""; // 正在裁切的照片（這台裝置上的暫時網址）
  pfUp = false; // 大頭貼上傳中
  /** 裁切大頭貼：照片可以拖、可以縮放（兩指、滑鼠滾輪、下面的拉桿），圓框裡的就是頭像。只動這一塊畫面，不重畫整頁。
   *  按「使用」時從原圖直接取出那一塊、縮成 320px 的 JPEG（順便去掉拍攝資訊） */
  cropSheet(src: string, cancel: () => void, use: (img: string) => void | Promise<void>): string {
    const G = globalThis as any;
    if (!G.__crop) {
      const st = { w: 1, h: 1, S: 280, k: 1, z: 1, zmax: 4, x: 0, y: 0, im: null as any };
      const fit = () => { const m = (st.w * st.k * st.z - st.S) / 2, n = (st.h * st.k * st.z - st.S) / 2; st.x = Math.max(-m, Math.min(m, st.x)); st.y = Math.max(-n, Math.min(n, st.y)); if (st.im) st.im.style.transform = `translate(-50%,-50%) translate(${st.x}px,${st.y}px) scale(${st.z})`; };
      const zoom = (z: number, slider = true) => { const was = st.z; st.z = Math.max(1, Math.min(st.zmax, z)); st.x *= st.z / was; st.y *= st.z / was; fit(); if (slider && st.im) { const r = st.im.closest(".crp").querySelector("input[type=range]"); if (r) r.value = String(st.z); } };
      G.__crop = { st, zoom,
        init(im: any) {
          const stage = im.parentNode; st.im = im; st.w = im.naturalWidth || 1; st.h = im.naturalHeight || 1; st.S = stage.clientWidth || 280;
          st.k = st.S / Math.min(st.w, st.h); st.z = 1; st.x = st.y = 0;
          st.zmax = Math.max(1, Math.min(4, Math.min(st.w, st.h) / 320)); // 放到取出的那一塊不到 320 像素就不再放大（再大會糊）
          im.style.width = st.w * st.k + "px"; im.style.height = st.h * st.k + "px"; fit(); im.style.opacity = "1";
          const r = stage.closest(".crp").querySelector("input[type=range]"); if (r) { r.max = String(st.zmax); r.value = "1"; r.disabled = st.zmax <= 1.01; }
          const pts: Record<string, { x: number; y: number }> = {}; let d0 = 0, z0 = 1;
          const dist = () => { const p = Object.values(pts); return p.length < 2 ? 0 : Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
          stage.onpointerdown = (e: any) => { e.preventDefault(); try { stage.setPointerCapture(e.pointerId); } catch (_) { /* 舊瀏覽器 */ } pts[e.pointerId] = { x: e.clientX, y: e.clientY }; d0 = dist(); z0 = st.z; };
          stage.onpointermove = (e: any) => {
            const p = pts[e.pointerId]; if (!p) return;
            const n = Object.keys(pts).length;
            if (n === 1) { st.x += e.clientX - p.x; st.y += e.clientY - p.y; }
            p.x = e.clientX; p.y = e.clientY;
            if (n >= 2 && d0 > 0) zoom(z0 * dist() / d0); else fit();
          };
          stage.onpointerup = stage.onpointercancel = (e: any) => { delete pts[e.pointerId]; d0 = dist(); z0 = st.z; };
          stage.onwheel = (e: any) => { e.preventDefault(); zoom(st.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); };
        },
        out(): string {
          if (!st.im) return "";
          const side = st.S / (st.k * st.z), cx = st.w / 2 - st.x / (st.k * st.z), cy = st.h / 2 - st.y / (st.k * st.z), c = G.document.createElement("canvas");
          c.width = c.height = 320;
          const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 320, 320); g.imageSmoothingQuality = "high";
          g.drawImage(st.im, cx - side / 2, cy - side / 2, side, side, 0, 0, 320, 320);
          return c.toDataURL("image/jpeg", 0.88);
        } };
    }
    return (
      <div class="dlg-wrap crp">
        <div class="dlg-bg"></div>
        <div class="dlg" role="dialog" aria-modal="true" aria-label="調整大頭貼">
          <div class="crp-body">
            <b>調整大頭貼</b>
            <div class="crp-stage"><img src={src} alt="" draggable="false" onload="window.__crop&&__crop.init(this)" /><i aria-hidden="true" /></div>
            <input type="range" min="1" max="4" step="0.01" value="1" aria-label="縮放" oninput="window.__crop&&__crop.zoom(+this.value,false)" />
            <p>拖曳照片調整位置，兩指或拉桿縮放。</p>
          </div>
          <div class="dlg-act">
            <button type="button" onTap={cancel}>取消</button>
            <button type="button" class="ok" onTap={async () => { const img = G.__crop.out(); if (img) await use(img); else cancel(); }}>使用</button>
          </div>
        </div>
      </div>
    );
  }
  async profileEditView(user: Profile | null, first = false, pushed = false): Promise<string> {
    // 第一次設定：預設勾公開（要交朋友得公開；不想公開可以自己取消）
    // 第一次取暱稱：先填上 Google 帳號的名稱（去掉空白和符號、最多 16 個字），使用者可以改
    const sy0 = this.sync();
    const suggest = !user && sy0 && sy0.gname ? Array.from(String(sy0.gname() || "").normalize("NFC").replace(/[^\p{L}\p{N}_]/gu, "")).slice(0, 16).join("") : "";
    const d: ProfileDraft = this.profileDraft || { name: user ? user.name : suggest.length >= 2 ? suggest : "", color: user ? user.color : "blue", emoji: (user && user.emoji) || "", ph: (user && user.ph) || "", bio: (user && user.bio) || "", th: (user && user.th) || "", ig: (user && user.ig) || "", tw: (user && user.tw) || "", pub: user ? !!user.pub : first, fp: { ...(this.settings.favPub || {}) } };
    // 從邀請連結來的：上面寫是誰邀請的（邀請人只在第一次取暱稱時算）
    const held = first && !user ? inviteHeld() : "";
    if (held && this.inviteWhoMem.code !== held) this.inviteWhoMem = { code: held, r: await social<InviteWho>("invite-who", { code: held }).catch(() => null) };
    const inviter = held && this.inviteWhoMem.r ? this.inviteWhoMem.r.user : null;
    /** 每個按鈕都帶著輸入框目前的內容：暱稱、自己打的表情符號、色盤選的顏色（跟目前的不一樣才算有改） */
    const keep = (v?: Record<string, string>) => {
      const picked = v && /^#[0-9a-f]{6}$/i.test(v.c || "") && v.c.toLowerCase() !== profileColor(d.color).toLowerCase() ? v.c.toLowerCase() : d.color;
      this.profileDraft = { ...d, name: v && typeof v.n === "string" ? v.n : d.name, emoji: v && typeof v.e === "string" ? v.e.trim() : d.emoji, bio: v && typeof v.b === "string" ? v.b : d.bio, th: v && typeof v.th === "string" ? v.th : d.th, ig: v && typeof v.ig === "string" ? v.ig : d.ig, tw: v && typeof v.tw === "string" ? v.tw : d.tw, iv: v && typeof v.iv === "string" ? v.iv : d.iv, color: picked };
    };
    const custom = /^#/.test(d.color);
    // 自己加的表情符號（存在這台裝置的設定裡）；目前用的那個如果不在清單上也列出來
    const saved = (this.settings.myEmoji || []).filter((e) => PROFILE_EMOJI.indexOf(e) < 0);
    const mine = [...saved];
    for (const e of [user && user.emoji, d.emoji]) if (e && PROFILE_EMOJI.indexOf(e) < 0 && mine.indexOf(e) < 0) mine.push(e); // 原本用的、現在選的也留在格子裡
    const pickPhoto = (v: Record<string, string>) => {
      keep(v);
      const G = globalThis as any, f = (G.__files || [])[0]; G.__files = null;
      if (f && f.data) this.pfCrop = G.URL.createObjectURL(new G.Blob([f.data]));
    };
    const save = async (v: Record<string, string>) => {
              keep(v);
              const p = this.profileDraft!;
              // 自己填的邀請代號：先確認找得到人，填錯就停下來讓他改
              const typed = first && !user && !inviter ? String(p.iv || "").trim().toLowerCase() : "";
              if (typed && !(INVITE_CODE.test(typed) && (await social<InviteWho>("invite-who", { code: typed }).catch(() => null)))) { await this.ui.toast("找不到這個邀請代號，請再確認一次"); return; }
              let inv: { by: Profile; n: number } | null = null;
              try { const sent = await social<{ inv?: { by: Profile; n: number } }>("profile-set", { ...(first && !user ? { iv: inviter ? held : typed } : {}), name: p.name.trim(), color: p.color, emoji: p.emoji, photo: p.ph, bio: p.bio, th: p.th.trim(), ig: p.ig.trim(), tw: p.tw.trim(), pub: p.pub }); inv = sent.inv || null; if (first) inviteHold(""); if (p.fp && user) await this.favPubSet(p.fp); this.profileDraft = null; this.pfAvOpen = false; this.hasProfile = true; { const was = this.meNow(); this.meKeep({ ...((was && was.user) || {}), name: p.name.trim(), color: p.color, emoji: p.emoji, ph: p.ph, pub: p.pub } as Profile, !!(was && was.admin)); } this.meMem = null; this.atMem = null; setProfileSkipped(false); if (!inv) await this.ui.toast(first ? "暱稱設定好了" : "已儲存"); if (!first || pushed) this.back(); if (inv) { const got = inv; this.inviteFollowed = ""; this.go(() => this.inviteSeatedView(got.by, got.n)); } } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    // 用過的大頭貼：展開「更換頭像」才讀一次
    if (user && this.pfAvOpen && this.pfHist === null) this.pfHist = await social<{ list: string[] }>("avatar-list").then((r) => r.list || [], () => []);
    const hist = (this.pfHist || []).slice(0, 6);
    const dropAsk = this.pfDrop ? (
      <div class="dlg-wrap">
        <div class="dlg-bg" onTap={() => { this.pfDrop = ""; }}></div>
        <div class="dlg" role="alertdialog" aria-modal="true" aria-label="要移除這張照片嗎？">
          <div class="dlg-tx"><b>要移除這張照片嗎？</b><p>移除後就不能再選回來，要用得重新上傳。</p></div>
          <div class="dlg-col">
            <button type="button" class="danger" onTap={async (v: Record<string, string>) => {
              keep(v);
              const url = this.pfDrop; this.pfDrop = "";
              try { await social("avatar-drop", { url }); this.pfHist = (this.pfHist || []).filter((x) => x !== url); await this.ui.toast("已移除"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
            }}>移除</button>
            <button type="button" onTap={() => { this.pfDrop = ""; }}>取消</button>
          </div>
        </div>
      </div>
    ) : null;
    // 按返回：改過任何一欄就先問（儲存／捨棄修改／繼續編輯，跟發文頁同一種），沒改直接走。第一次取暱稱的不問（有「稍後再說」）
    const fpSig = (fp?: FavPubOn) => FAV_PUB_KINDS.map((k) => (fp && fp[k.id] ? 1 : 0)).join("");
    const sig = (x: typeof d) => JSON.stringify([x.name.trim(), x.color, x.emoji, x.ph, x.bio.trim(), x.th.trim(), x.ig.trim(), x.tw.trim(), !!x.pub, fpSig(x.fp)]);
    const base = user ? sig({ name: user.name, color: user.color, emoji: user.emoji || "", ph: user.ph || "", bio: user.bio || "", th: user.th || "", ig: user.ig || "", tw: user.tw || "", pub: !!user.pub, fp: this.settings.favPub }) : "";
    const leave = (v?: Record<string, string>) => {
      keep(v);
      if (user && !this.pfUp && sig(this.profileDraft!) !== base) { this.pfLeaveAsk = true; return; }
      this.profileDraft = null; this.pfAvOpen = false;
      this.back();
    };
    const discard = () => { this.pfLeaveAsk = false; this.profileDraft = null; this.pfAvOpen = false; this.back(); };
    const ask = this.pfLeaveAsk ? (
      <div class="dlg-wrap">
        <div class="dlg-bg" onTap={() => { this.pfLeaveAsk = false; }}></div>
        <div class="dlg" role="alertdialog" aria-modal="true" aria-label="要儲存修改嗎？">
          <div class="dlg-tx"><b>要儲存修改嗎？</b><p>現在離開的話，這次改的內容不會存。</p></div>
          <div class="dlg-col">
            <button type="button" class="ok" onTap={async (v: Record<string, string>) => { this.pfLeaveAsk = false; await save(v); }}>儲存</button>
            <button type="button" class="danger" onTap={discard}>捨棄修改</button>
            <button type="button" onTap={() => { this.pfLeaveAsk = false; }}>繼續編輯</button>
          </div>
        </div>
      </div>
    ) : null;
    return (
      <Page title={user ? "編輯個人檔案" : first ? "先取一個暱稱" : "設定暱稱"} onBack={leave} right={<button class="bar-save" onTap={save}>儲存</button>}>
        {inviter ? <div class="iv-from"><Section hint={`取好暱稱就入座。${inviter.name} 會看到你的暱稱和頭像。`}><div class="item iv-row">{this.avatar(inviter)}<span class="iv-n">{esc(inviter.name)}邀請你加入</span><button class="iv-no" onTap={(v: Record<string, string>) => { keep(v); inviteHold(""); this.inviteWhoMem = { code: "", r: null }; }}>不是</button></div></Section></div> : null}
        {first && !inviter ? <Note text={(pushed ? "剛才的動作已經完成了。接下來，" : "歡迎使用「我的個人頁」。") + "取一個暱稱、公開個人頁，別人才找得到你、能追蹤你，你寫的貼文旁邊也會顯示暱稱。只會問這一次，之後在「設定 → 我的個人頁」可以改。\n不想公開也沒關係：取消下面的「公開我的個人頁」，或按最下面的「稍後再說」，看過的片就只有你自己看得到（還是可以追蹤別人）。"} /> : null}
        <div class="pe-top">
          {this.avatar({ name: d.name || "?", color: d.color, emoji: d.emoji, ph: d.ph, mb: user ? user.mb : 0 }, true)}
          <button class="pe-change" aria-expanded={this.pfAvOpen ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); this.pfAvOpen = !this.pfAvOpen; }}>{this.pfAvOpen ? "收起" : "更換頭像"}</button>
        </div>
        {this.pfAvOpen ? (
          <Section hint="照片請放自己拍的、可以公開的；看得到你暱稱的人都看得到。用過的照片會留最近 6 張，點一下就能換回。不放照片就是底色加表情符號，選「字」用暱稱的第一個字。">
            <div class="nt-form pe-av">
              <div class="pe-ph">
                <label class="pe-btn">{this.pfUp ? "上傳中…" : d.ph ? "換一張照片" : "上傳照片"}{this.pfUp ? null : <input type="file" accept="image/*" aria-label="上傳照片" onFile={pickPhoto} />}</label>
                {d.ph ? <button class="pe-btn quiet" onTap={(v: Record<string, string>) => { keep(v); this.profileDraft = { ...this.profileDraft!, ph: "" }; }}>不用照片</button> : null}
              </div>
              {hist.length ? (
                <div class="pe-hist" role="group" aria-label="用過的照片">
                  {hist.map((u) => (
                    <span class="ph-h">
                      <button class={"ph-hb" + (u === d.ph ? " on" : "")} aria-label="換回這張照片" aria-pressed={u === d.ph ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); this.profileDraft = { ...this.profileDraft!, ph: u }; }}><img src={u} alt="" loading="lazy" /></button>
                      {u !== (user ? user.ph || "" : "") && u !== d.ph ? <button class="ph-hx" aria-label="從用過的照片移除" onTap={(v: Record<string, string>) => { keep(v); this.pfDrop = u; }}><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6" /></svg></button> : null}
                    </span>
                  ))}
                </div>
              ) : null}
              <div class="em-grid">
                <button class={"em" + (!d.emoji ? " on" : "")} aria-label="不用表情符號，用暱稱的第一個字" onTap={(v: Record<string, string>) => { keep(v); this.profileDraft = { ...this.profileDraft!, emoji: "" }; }}>字</button>
                {[...PROFILE_EMOJI, ...mine].map((e) => <button class={"em" + (e === d.emoji ? " on" : "")} aria-pressed={e === d.emoji ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); this.profileDraft = { ...this.profileDraft!, emoji: e }; }}>{e}</button>)}
                <button class="em add" aria-label="加一個自己的表情符號" onTap={async (v: Record<string, string>) => {
                  keep(v);
                  const ask = (globalThis as any).prompt;
                  const raw = typeof ask === "function" ? ask("輸入一個表情符號（用鍵盤的表情符號鍵）", "") : null;
                  const e = String(raw || "").trim();
                  if (!e) return;
                  if (e.length > 32 || !/^(?:[\u{1F1E6}-\u{1F1FF}]{2}|\p{Extended_Pictographic}[\p{Extended_Pictographic}\u200D\uFE0F\u{1F3FB}-\u{1F3FF}]*)$/u.test(e)) { await this.ui.toast("只能放一個表情符號"); return; }
                  if (PROFILE_EMOJI.indexOf(e) < 0 && saved.indexOf(e) < 0) { this.settings.myEmoji = [...saved, e].slice(-14); saveSettings(this.settings); }
                  this.profileDraft = { ...this.profileDraft!, emoji: e };
                }}>＋</button>
              </div>
              {d.emoji && saved.indexOf(d.emoji) >= 0 ? <button class="em-del" onTap={(v: Record<string, string>) => { keep(v); this.settings.myEmoji = saved.filter((x) => x !== d.emoji); saveSettings(this.settings); this.profileDraft = { ...this.profileDraft!, emoji: "" }; }}>從清單移除 {d.emoji}</button> : null}
              <div class="sw-row">
                {PROFILE_COLORS.map((c) => <button class={"sw" + (c.id === d.color ? " on" : "")} style={`background:${c.hex}`} aria-label={c.id} aria-pressed={c.id === d.color ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); this.profileDraft = { ...this.profileDraft!, color: c.id }; }} />)}
                <label class={"sw pick" + (custom ? " on" : "")} style={custom ? `background:${d.color}` : ""} aria-label="自訂顏色">
                  <input type="color" name="c" value={profileColor(d.color)} onInput={(v: Record<string, string>) => { keep(v); }} />
                </label>
              </div>
            </div>
          </Section>
        ) : null}
        <Section title="基本資料" hint={(!user && suggest.length >= 2 ? "暱稱先填了你帳號的名稱，是本名的話建議換一個。" : "") + "暱稱 2～16 個字（中英文、數字、底線），不能重複或冒用他人，14 天內只能改一次。自我介紹最多 80 個字、4 行，不能放連結。"}>
          <label class="pe-row"><span>暱稱</span><input name="n" maxlength="16" autocomplete="off" autocapitalize="off" value={d.name} placeholder="例如：愛看片的小明" /></label>
          <label class="pe-row ml"><span>自我介紹</span><textarea name="b" rows="3" maxlength="80" autocomplete="off" placeholder="選填，可以換行">{esc(d.bio)}</textarea></label>
        </Section>
        {first && !user && !inviter ? <Section title="邀請代號" hint="選填。朋友邀請你來的話，填他給你的 7 個字。"><label class="pe-row"><span>代號</span><input name="iv" maxlength="7" autocomplete="off" autocapitalize="off" spellcheck="false" value={d.iv || ""} placeholder="例如：k7m2x9p" /></label></Section> : null}
        <Section title="社群帳號" hint="選填。公開個人頁時，會變成個人頁右上角的小圖示。">
          {SOCIALS.map((x) => <label class="pe-row" aria-label={x.name}>{socialIcon(x.id)}<i>@</i><input name={x.id} maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" value={d[x.id]} placeholder={`${x.name} 帳號名稱`} /></label>)}
        </Section>
        {user ? (
          <Section title="個人頁顯示收藏" hint={(d.pub ? "打開的那一種會列在你的個人頁上，任何人都看得到。" : "你是不公開帳號：只有你同意追蹤的人看得到。") + "收藏有增減會自動跟著更新；關掉就從個人頁拿掉。待看清單不會公開。"}>
            {FAV_PUB_KINDS.map((k) => { const on = !!(d.fp && d.fp[k.id]), n = this.favPubCount(k.id); return <Item sw={on} title={k.label} subtitle={n ? `收藏了 ${n} ${k.unit}` : "還沒有收藏"} chevron={false} onTap={(v: Record<string, string>) => { keep(v); this.profileDraft = { ...this.profileDraft!, fp: { ...(this.profileDraft!.fp || {}), [k.id]: !on } }; }} />; })}
          </Section>
        ) : null}
        {first ? (
          <Section title="公開" hint="公開：任何人都看得到你看過的片、評分、貼文，可以直接追蹤你，你寫的貼文旁邊會顯示暱稱。不公開：別人看得到你的暱稱、頭像和自我介紹，但看過的片和貼文要你同意追蹤後才看得到，討論區的貼文顯示成匿名。之後在設定的帳號那一區可以隨時切換。">
            <div class="nt-form">
              <button class={"nt-check" + (d.pub ? " on" : "")} aria-pressed={d.pub ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); this.profileDraft = { ...this.profileDraft!, pub: !d.pub }; }}>
                <i class={"ck" + (d.pub ? " on" : "")} /><span>公開我的個人頁</span>
              </button>
              <Button label="儲存" onTap={save} />
              <Button label="稍後再說" kind="secondary" onTap={() => { setProfileSkipped(true); this.profileDraft = null; if (pushed) this.back(); }} />
            </div>
          </Section>
        ) : null}
        {this.pfCrop ? this.cropSheet(this.pfCrop, () => { const G = globalThis as any; try { G.URL.revokeObjectURL(this.pfCrop); } catch (_) { /* 沒關係 */ } this.pfCrop = ""; }, async (img) => {
          const G = globalThis as any; try { G.URL.revokeObjectURL(this.pfCrop); } catch (_) { /* 沒關係 */ }
          this.pfCrop = ""; this.pfUp = true; await this.redrawSoon();
          try { const r = await social<{ url: string }>("gift-upload", { img, m: "", share: false, kind: "avatar" }); if (this.profileDraft) this.profileDraft = { ...this.profileDraft, ph: r.url }; }
          catch (err) { const m = String((err as Error)?.message || err); await this.ui.toast(/host|imgbb|圖床/.test(m) ? "圖床暫時不能用，請稍後再試" : "照片上傳失敗：" + m).catch(() => undefined); }
          this.pfUp = false;
        }) : null}
        {ask}
        {dropAsk}
      </Page>
    );
  }
  /** 把帳號的片單和社交資料刪乾淨（伺服器一次處理 20 筆，送到沒有為止） */
  async wipeSocial(): Promise<void> {
    for (let i = 0; i < 200; i++) { const r = await social<{ left: number }>("wipe"); if (!r.left) break; }
    forgetMyVotes();
    this.diaryMem = null; this.meMem = null; this.meKeep(null); this.feedMem = this.postsMem = null; // 設定頁的帳號卡、動態也要重讀，不然還顯示刪掉前的暱稱
    this.hasProfile = false;
  }
  /** 個人頁顯示的收藏：這一種現在要送給伺服器的清單（只有顯示要用的欄位） */
  favPubList(kind: FavPubKind): unknown[] {
    const s = this.settings;
    if (kind === "m") return (s.favMovies || []).map((f) => ({ k: f.key, t: f.title, ...(f.poster && /^https:\/\/image\.tmdb\.org\//.test(f.poster) ? { p: f.poster } : {}) }));
    if (kind === "c") return s.favorites.map((id) => { const c = this.cinemas.find((x) => x.id === id); return c ? { id, n: c.name } : null; }).filter(Boolean);
    if (kind === "i") return (s.favIssuers || []).slice();
    return (s.favPeople || []).map((f) => ({ id: f.id, n: f.name, ...(f.img ? { img: f.img } : {}) }));
  }
  favPubCount(kind: FavPubKind): number { const s = this.settings; return kind === "m" ? (s.favMovies || []).length : kind === "c" ? s.favorites.length : kind === "i" ? (s.favIssuers || []).length : (s.favPeople || []).length; }
  favPubSent: Partial<Record<FavPubKind, string>> = {}; // 這次開 App 送過的清單（一樣就不再送）
  /** 開著的那幾種：收藏有變就把新的清單送過去（設定存檔後、同步時一起做） */
  async favPubSync(): Promise<void> {
    const on = this.settings.favPub || {};
    if (!signedIn() || !FAV_PUB_KINDS.some((k) => on[k.id])) return;
    if (on.c && !this.cinemas.length) this.cinemas = await loadCinemas().catch(() => [] as Cinema[]);
    for (const k of FAV_PUB_KINDS) {
      if (!on[k.id]) continue;
      const list = this.favPubList(k.id), sig = JSON.stringify(list);
      if (this.favPubSent[k.id] === sig) continue;
      this.favPubSent[k.id] = sig;
      await social("fav-pub", { kind: k.id, list }).catch(() => { this.favPubSent[k.id] = ""; });
    }
  }
  /** 編輯個人檔案按儲存：開了的送清單、關了的請伺服器刪掉 */
  async favPubSet(fp: FavPubOn): Promise<void> {
    const was = this.settings.favPub || {};
    if (fp.c && !this.cinemas.length) this.cinemas = await loadCinemas().catch(() => [] as Cinema[]);
    for (const k of FAV_PUB_KINDS) {
      if (!!fp[k.id] === !!was[k.id]) continue;
      if (fp[k.id]) { const list = this.favPubList(k.id); await social("fav-pub", { kind: k.id, list }); this.favPubSent[k.id] = JSON.stringify(list); }
      else { await social("fav-pub", { kind: k.id, off: 1 }); delete this.favPubSent[k.id]; }
    }
    this.settings.favPub = { ...fp };
    saveSettings(this.settings);
  }
  /** 個人頁的「收藏」區塊（本人在編輯個人檔案打開的那幾種）：電影是一排海報，影城、發行商、影人各一列（幾個＋前幾個名字），點了看全部 */
  async profileFavs(name: string, f: FavPubData): Promise<string> {
    const m = f.m || [], c = f.c || [], i = f.i || [], pp = f.p || [];
    if (!m.length && !c.length && !i.length && !pp.length) return "";
    const STRIP = 12;
    const thumb = m.length ? await this.listThumbs(m.slice(0, STRIP).map((x) => ({ key: "pf|" + x.k, job: () => (x.p ? posterGiven(x.t, x.p) : posterLight(x.t)) })), 300) : () => undefined;
    const names = (l: string[]) => l.slice(0, 3).join("、") + (l.length > 3 ? "…" : "");
    const open = (kind: FavPubKind) => this.go(() => this.profileFavView(name, kind, f), "讀取中…");
    return (
      <Section title="收藏">
        {m.length ? <>
          <Item head icon="🎞" title="電影" right={`${m.length} 部`} onTap={() => open("m")} />
          <div class="gf-strip pf-fav">
            {m.slice(0, STRIP).map((x) => { const t = thumb("pf|" + x.k); return <button class="gf" onTap={() => this.openTitle(x.t)} aria-label={x.t}>{t && t.src ? <img src={t.src} alt="" loading="lazy" /> : <span class="gf-none" aria-hidden="true">{emojiIcon("🎞", 24) || "🎞"}</span>}<b>{esc(x.t)}</b></button>; })}
            {m.length > STRIP ? <button class="gf-more" aria-label={`看全部 ${m.length} 部電影`} onTap={() => open("m")}><b>{m.length}</b><span>看全部</span></button> : null}
          </div>
        </> : null}
        {c.length ? <Item icon="🎦" title="影城" subtitle={names(c.map((x) => cinemaLabel(x.n)))} right={`${c.length} 間`} onTap={() => open("c")} /> : null}
        {i.length ? <Item icon="🏢" title="發行商" subtitle={names(i)} right={`${i.length} 家`} onTap={() => open("i")} /> : null}
        {pp.length ? <Item icon="👤" title="影人" subtitle={names(pp.map((x) => x.n))} right={`${pp.length} 位`} onTap={() => open("p")} /> : null}
      </Section>
    );
  }
  /** 個人頁收藏的全部清單（一種） */
  async profileFavView(name: string, kind: FavPubKind, f: FavPubData): Promise<string> {
    const k = FAV_PUB_KINDS.find((x) => x.id === kind)!;
    let body = "";
    if (kind === "m") {
      const m = f.m || [];
      const thumb = await this.listThumbs(m.map((x) => ({ key: "pf|" + x.k, job: () => (x.p ? posterGiven(x.t, x.p) : posterLight(x.t)) })), 300);
      body = m.map((x) => <Item thumb={thumb("pf|" + x.k)} title={x.t} onTap={() => this.openTitle(x.t)} />).join("");
    } else if (kind === "c") {
      if (!this.cinemas.length) this.cinemas = await loadCinemas().catch(() => [] as Cinema[]);
      body = (f.c || []).map((x) => { const cm = this.cinemas.find((y) => y.id === x.id); return <Item icon="🎦" title={cinemaLabel(cm ? cm.name : x.n)} subtitle={cm ? `${cm.city} ${cm.district}` : "影城清單上已經沒有這一間"} muted={!cm} onTap={cm ? () => this.go(() => this.cinemaView(cm), `讀取 ${cm.name} 的場次…`) : undefined} />; }).join("");
    } else if (kind === "i") {
      body = (f.i || []).map((x) => <Item icon="🏢" title={x} onTap={() => this.openIssuer(x)} />).join("");
    } else {
      body = (f.p || []).map((x) => this.personRow({ id: x.id, name: x.n, orig: "", img: x.img || "", n: 0, roles: 0 }, "")).join("");
    }
    return (
      <Page title={`收藏的${k.label}`} subtitle={`${name}・${(f[kind] || []).length} ${k.unit}`} onBack={() => this.back()}>
        <Section>{body}</Section>
      </Page>
    );
  }
  /** 某個人的公開個人頁 */
  async profileView(name: string): Promise<string> {
    type P = { user: Profile; gifts?: Gift[]; self?: boolean; private?: boolean; locked?: boolean; requested?: boolean; counts?: SocialCounts; dist?: number[]; list?: DiaryEntry[]; following?: boolean; since?: number; mutual?: { list: { name: string; color: string; emoji?: string; ph?: string }[]; more: number }; favs?: FavPubData; blocked?: number; bell?: number; fme?: number; priv?: number };
    let p: P | null = null, failed = "";
    // 只是打開／關上「⋯」選單、按鈴鐺：沿用剛剛讀的，不整頁重讀
    const reuse = this.pfReuse === name && this.pfLast && this.pfLast.name === name && Date.now() - this.pfLast.at < 120e3 ? (this.pfLast.p as P) : null;
    this.pfReuse = "";
    if (reuse) p = reuse;
    else try { p = await social<P>("profile", { name }); } catch (e) { failed = String((e as Error)?.message || e); }
    if (p) { this.pfLast = { name, at: Date.now(), p }; this.pageRoute = `u=${encodeURIComponent(name)}`; }
    else if (this.pfMenu === name) this.pfMenu = "";
    if (!p) return <Page title="個人頁" onBack={() => this.back()}><Note kind="warn" text={failed === "找不到這個帳號" ? "找不到這個帳號（可能改了暱稱，或已經刪除）。" : failed} /></Page>;
    const u = p.user;
    if (p.locked) {
      // 不公開帳號：看得到暱稱、頭像、自我介紹和四個數字，其他要對方同意追蹤才看得到
      const ask = async (on: boolean) => {
        try { const r = await social<{ following: boolean; requested: boolean }>("follow", { name: u.name, on }); this.meMem = null; await this.ui.toast(!on ? "已收回追蹤要求" : r.requested ? "已送出追蹤要求，等對方同意" : `已追蹤 ${u.name}`); if (on) await this.askNickname(); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
      };
      return (
        <Page title={u.name} subtitle="個人頁" onBack={() => { this.pfMenu = ""; this.back(); }} right={this.profileHead(u.name, !!p.blocked, false, !!p.bell, u.code)}>
          <Section>
            {this.profileCard(u, p.counts || null, "", undefined, "", [{ text: "不公開帳號", tone: "lock" }, ...(p.fme ? [{ text: "追蹤了你", tone: "" }] : [])])}
            {p.blocked ? this.blockedBar(u.name) : <div class="pf-btns">
              {!signedIn() ? (
                <button class="pf-btn go" onTap={() => { try { (globalThis as any).sessionStorage.setItem("ms:follow-after-login", u.name); } catch (_) {} const sy = this.sync(); if (sy) sy.login(); }}>登入後要求追蹤</button>
              ) : p.requested ? (
                <button class="pf-btn" onTap={() => ask(false)}>已送出要求（點一下收回）</button>
              ) : (
                <button class="pf-btn go" onTap={() => ask(true)}>{p.fme ? "要求回追" : "要求追蹤"}</button>
              )}
            </div>}
          </Section>
          <Section>
            <div class="pf-lock"><b><i class="ic-em" aria-hidden="true">{lucide("lock", 17)}</i>這是不公開帳號</b><p>對方同意你的追蹤要求之後，才看得到對方看過的片、貼文、粉絲和追蹤名單。</p></div>
          </Section>
          {this.visitorCard()}
          {this.blockDlg()}
        </Page>
      );
    }
    const dist = p.dist || [], max = Math.max(1, ...dist), rated = dist.reduce((a, b) => a + b, 0);
    // 共同追蹤：「A、B 和另外 N 人都在追蹤」
    const mu = p.mutual;
    const mutualLine = mu && mu.list.length ? (
      <button class="pf-mutual" onTap={() => this.go(() => this.profileListView(u.name, "followers"), "讀取中…")}>
        <span class="pf-faces">{mu.list.map((x) => this.avatar(x))}</span>
        <span>{esc(mu.list.map((x) => x.name).join("、"))}{mu.more ? ` 和另外 ${mu.more} 人` : ""}{mu.list.length + mu.more > 1 ? "都" : "也"}在追蹤</span>
      </button>
    ) : "";
    const list = p.list || [];
    const pThumb = list.length ? await this.diaryThumbs(list) : () => undefined;
    const favSec = await this.profileFavs(u.name, p.favs || {});
    return (
      <Page title={u.name} subtitle="個人頁" onBack={() => { this.pfMenu = ""; this.back(); }} right={p.self ? undefined : this.profileHead(u.name, !!p.blocked, !!p.following, !!p.bell, u.code, () => this.shareProfile(u.name, false, u.code, { u, counts: p!.counts || null }))}>
        <Section>
          {this.profileCard(u, p.counts || null, p.self ? "這是你的個人頁（別人看到的不含你設成只有自己看得到的那幾筆）" : "", (kind) => (kind === "gifts" ? this.openGifts(p!.self ? "" : u.name) : this.go(() => this.profileListView(u.name, kind), "讀取中…")), mutualLine, [...(p.priv ? [{ text: "不公開帳號", tone: "lock" }] : []), ...(p.fme ? [{ text: "追蹤了你", tone: "" }] : [])])}
          {p.blocked ? this.blockedBar(u.name) : <div class="pf-btns">
            {p.self ? (
              <button class="pf-btn" onTap={() => { this.profileDraft = null; this.pfHist = null; this.go(() => this.profileEditView(u)); }}>編輯個人檔案</button>
            ) : signedIn() ? (
              <button class={"pf-btn" + (p.following ? "" : " go")} onTap={async () => {
                if (p!.following && p!.priv) { this.pfReuse = u.name; this.unfAsk = u.name; return; } // 不公開帳號：退追前先問（之後要重新要求）
                try { await social("follow", { name: u.name, on: !p!.following }); this.meMem = null; this.pfLast = null; await this.ui.toast(p!.following ? "已取消追蹤" : `已追蹤 ${u.name}`); if (!p!.following) await this.askNickname(); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
              }}>{p.following ? <><span class="lg">追蹤中 ✓</span><span class="sm">追蹤中</span></> : p.fme ? "回追" : "追蹤"}</button>
            ) : (
              <button class="pf-btn go" onTap={() => {
                // 記下「登入後要追蹤誰」，從 Google 回來就自動追蹤、回到這一頁，再帶去取暱稱
                try { (globalThis as any).sessionStorage.setItem("ms:follow-after-login", u.name); } catch (_) {}
                const sy = this.sync(); if (sy) sy.login();
              }}><span class="lg">登入後追蹤</span><span class="sm">追蹤</span></button>
            )}
            {p.self ? <button class="pf-btn" onTap={() => this.shareProfile(u.name, true, u.code, { u, counts: p!.counts || null })}>分享</button> : null}
            {p.self ? <button class="pf-btn icon" aria-label="複製個人頁連結" title="複製個人頁連結" onTap={() => this.copyProfileLink(u.name, true, u.code)}>{LINK_ICON}</button> : null}
          </div>}
        </Section>
        {p.counts && p.counts.gifts && p.gifts && p.gifts.length ? (
          <Section title={`特典（${p.counts.gifts}）`}>
            {/* 一排可以左右滑的海報；還有更多的話，最後一格是「看全部」 */}
            <div class="gf-strip">
              {p.gifts.map((g) => this.giftTile(g, true, !!p!.self, u.name))}
              {p.counts.gifts > p.gifts.length ? <button class="gf-more" aria-label={`看全部 ${p.counts.gifts} 件特典`} onTap={() => this.openGifts(p!.self ? "" : u.name)}><b>{p.counts.gifts}</b><span>看全部</span></button> : null}
            </div>
          </Section>
        ) : null}
        {u.bgs && u.bgs.length ? <Section title={`徽章（${u.bgs.length}）`}><div class="bdg-row">{u.bgs.map((id) => badgeOf(id)!).filter(Boolean).map((b) => <div class="bdg-i">{badgeSvg(b.id)}<div><b>{b.name}</b><span>{b.how}</span></div></div>)}</div></Section> : null}
        {favSec}
        {rated ? (
          <Section title={`評分分布（${rated} 部）`}>
            <div class="cm"><div class="cm-hist wide" aria-hidden="true">
              <div class="bars">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => <i class={dist[v - 1] ? "" : "zero"} style={`height:${Math.max(8, Math.round(((dist[v - 1] || 0) / max) * 100))}%`} />)}</div>
              <div class="axis"><span>1 分</span><span>10 分</span></div>
            </div></div>
          </Section>
        ) : null}
        {list.length ? (
          <section class="sec disc full">
            <h2 class="sec-title">{`看過（${p.counts ? p.counts.films : list.length}）`}</h2>
            <div class="po-list">{list.map((e) => this.postCard(e, pThumb(e.k), !!p!.self, !!p!.self || !p!.private, p!.user))}</div>
            {list.length >= 50 ? <p class="hint">只列最近 50 筆。</p> : null}
          </section>
        ) : <Section title={`看過（${p.counts ? p.counts.films : list.length}）`}><Note text="還沒有公開的紀錄。" /></Section>}
        {this.visitorCard()}
        {this.cardDlgs()}
        {this.unfDlg()}
      </Page>
    );
  }
  /** 還沒登入的訪客（從分享連結、QR Code 進來的）：個人頁最下面告訴他片刻是什麼、可以怎麼開始。不擋內容 */
  visitorCard(): string {
    const sy = this.sync();
    if (!IS_WEB || !sy || signedIn()) return "";
    const canInstall = !this.isStandalone() && !(globalThis as any).__installed;
    return (
      <Section title="你也可以用片刻" hint="片刻是查台灣電影場次、記錄看過電影的網站，不用下載，不登入也能查場次。">
        <Item icon="🎞" title="建立自己的個人頁" subtitle="登入後，記下看過的電影、評分和特典" onTap={() => sy.login()} />
        <Item icon="🎬" title="查電影場次" subtitle="上映中、即將上映，各影城今天的時刻" onTap={() => this.switchTab("movies")} />
        {canInstall ? <Item icon="📲" title="加到主畫面" subtitle="像 App 一樣開啟，還能收通知" onTap={() => this.go(() => this.installView())} /> : null}
      </Section>
    );
  }
  pfMenu = ""; // 個人頁右上角「⋯」開著的是誰
  pfReuse = ""; // 下一次畫這個人的個人頁沿用 pfLast（開關選單、按鈴鐺不用重讀）
  pfLast: { name: string; at: number; p: unknown } | null = null;
  blockAsk = ""; // 正在問要不要封鎖誰
  /** 別人個人頁右上角：鈴鐺（追蹤中才有：發新貼文時通知我）、「⋯」（複製連結、封鎖、檢舉） */
  profileHead(name: string, blocked: boolean, following: boolean, bell: boolean, code?: string, share?: () => Promise<void>): string {
    const open = this.pfMenu === name;
    const close = () => { this.pfReuse = name; this.pfMenu = ""; };
    const setBell = async () => {
      try {
        await social("bell", { name, on: !bell });
        if (!bell) useEvent("bell");
        const last = this.pfLast && this.pfLast.name === name ? (this.pfLast.p as { bell?: number }) : null;
        if (last) { last.bell = bell ? 0 : 1; this.pfReuse = name; }
        await this.ui.toast(bell ? `不再通知${name}的新貼文` : `${name}發新貼文時會通知你`);
      } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    return (
      <span class="bar-acts pf-head">
        {signedIn() && following && !blocked ? <button class={"bell" + (bell ? " on" : "")} aria-label={bell ? `已開啟${name}的發文通知，點一下關掉` : `${name}發新貼文時通知我`} aria-pressed={bell ? "true" : "false"} onTap={setBell}>{lucide(bell ? "bell!" : "bell", 22)}</button> : null}
        <button class={"bell" + (open ? " on" : "")} aria-label="更多" aria-expanded={open ? "true" : "false"} onTap={() => { this.pfReuse = name; this.pfMenu = open ? "" : name; }}>{'<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>'}</button>
        {open ? <>
          <span class="pf-menu-bg" onTap={close}></span>
          <span class="po-menu pf-menu" role="menu">
            {share ? <button role="menuitem" onTap={() => { close(); sleep(50).then(() => share()).catch(() => undefined); /* 先讓選單收起來，再開始做圖卡 */ }}>{lucide("share", 20)}分享個人頁（圖卡＋連結）</button> : null}
            <button role="menuitem" onTap={async () => { close(); await this.copyProfileLink(name, false, code); }}>{lucide("link", 20)}複製個人頁連結</button>
            {signedIn() ? <button role="menuitem" class={blocked ? "" : "danger"} onTap={async () => { close(); if (blocked) await this.blockSet(name, false); else { this.pfReuse = name; this.blockAsk = name; } }}>{lucide("ban", 20)}{blocked ? "解除封鎖" : "封鎖"}</button> : null}
            <button role="menuitem" class="danger" onTap={() => { close(); this.go(() => this.reportUserView(name)); }}>{lucide("flag", 20)}檢舉</button>
          </span>
        </> : null}
      </span>
    );
  }
  /** 個人頁上「你封鎖了…」：取代追蹤、分享那一排 */
  blockedBar(name: string): string {
    return <div class="pf-blk"><span>你封鎖了{esc(name)}</span><button class="us-follow on" onTap={() => this.blockSet(name, false)}>解除封鎖</button></div>;
  }
  unfAsk = ""; // 正在問「要不要取消追蹤」的不公開帳號
  /** 退追不公開帳號前先問一次：之後要再追蹤得重新要求、等對方同意（公開帳號不問，點了就取消） */
  unfDlg(): string {
    const n = this.unfAsk;
    if (!n) return "";
    return this.dialog({
      title: `取消追蹤${n}？`,
      lines: ["這是不公開帳號，之後要再追蹤得重新送出要求、等對方同意。"],
      ok: "取消追蹤", cancel: "先不要", danger: true,
      onCancel: () => { this.unfAsk = ""; this.pfReuse = n; },
      onOk: async () => {
        this.unfAsk = "";
        try { await social("follow", { name: n, on: false }); this.meMem = null; this.pfLast = null; await this.ui.toast("已取消追蹤"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
      },
    });
  }
  /** 封鎖前先問一次（使用者定的文字） */
  blockDlg(): string {
    const n = this.blockAsk;
    if (!n) return "";
    return this.dialog({
      title: `封鎖${n}？`,
      lines: [`你會看不到${n}的貼文，留言會收成一行；你們互相的追蹤、標記會拿掉，對方也不能再追蹤你、看你的個人頁。對方不會收到通知，之後可以在「設定 → 隱私 → 封鎖名單」解除。`],
      ok: "封鎖", cancel: "取消", danger: true,
      onCancel: () => { this.blockAsk = ""; this.pfReuse = n; },
      onOk: async () => { this.blockAsk = ""; await this.blockSet(n, true); },
    });
  }
  /** 封鎖／解除封鎖：動態、貼文、個人頁都要重讀。封鎖後的提示可以按「復原」 */
  async blockSet(name: string, on: boolean, undo = true): Promise<boolean> {
    try { await social("block", { name, on }); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); return false; }
    if (on) useEvent("block");
    this.feedMem = this.postsMem = null; this.meMem = null; this.pfLast = null; this.blocksMem = null; this.atMem = null; this.friendsMem = {};
    forgetNotes();
    if (on && undo) this.ui.toastAct(`已封鎖${name}`, "復原", () => { this.blockSet(name, false, false).then(() => this.ui.refresh()).catch(() => undefined); });
    else await this.ui.toast(on ? `已封鎖${name}` : `已解除封鎖${name}`);
    return true;
  }
  blocksMem: { name: string; color: string; emoji?: string; ph?: string; at: number }[] | null = null;
  /** 設定 → 隱私 → 封鎖名單 */
  async blocksView(): Promise<string> {
    let failed = "";
    if (!this.blocksMem) try { this.blocksMem = (await social<{ list: { name: string; color: string; emoji?: string; ph?: string; at: number }[] }>("blocks", {})).list || []; } catch (e) { failed = String((e as Error)?.message || e); }
    const list = this.blocksMem || [];
    return (
      <Page title="封鎖名單" subtitle={list.length ? `${list.length} 位片友` : undefined} onBack={() => this.back()}>
        {failed ? <Note kind="warn" text={failed} /> : list.length ? (
          <Section hint="封鎖的片友看不到你的個人頁、不能追蹤或標記你；他們的貼文你也看不到。解除封鎖後不會自動恢復追蹤。">
            {list.map((x) => (
              <div class="item">
                <span class="us-main">{this.avatar(x)}<span class="us-two"><span class="us-name">{esc(x.name)}</span><span class="us-sub">{esc(noteDate(x.at))} 封鎖</span></span></span>
                <button class="us-follow on" onTap={async () => { if (await this.blockSet(x.name, false)) this.blocksMem = list.filter((y) => y.name !== x.name); }}>解除封鎖</button>
              </div>
            ))}
          </Section>
        ) : <Section hint="在片友的個人頁右上角「⋯」或貼文的「⋯」可以封鎖。"><Item title="沒有封鎖任何片友" chevron={false} muted /></Section>}
      </Page>
    );
  }
  reportUserView(name: string): string {
    const WHY = [{ id: "name", label: "暱稱不雅或不當" }, { id: "fake", label: "冒用他人名義" }, { id: "avatar", label: "大頭貼或頭像不當" }, { id: "abuse", label: "騷擾或其他不當行為" }];
    return (
      <Page title="檢舉帳號" onBack={() => this.back()}>
        <Section title={`檢舉「${name}」的原因`} hint="檢舉是匿名的，站長會複查。個別貼文有問題的話，請到那則貼文按「檢舉」。">
          {WHY.map((w) => <Item title={w.label} onTap={async () => {
            try { await social("report-user", { name, why: w.id }); await this.ui.toast("已送出檢舉，謝謝你的回報"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
            this.back();
          }} />)}
        </Section>
      </Page>
    );
  }
  /** 人名、暱稱之外的日期欄（不自動儲存的）：整列都能點，選了之後列上的字跟著換 */
  /** 記特典的單選列：一排膠囊＋隱藏欄位（放不下就左右滑）。點了只改畫面和隱藏欄位，不重畫整頁（填到一半的字才不會不見）；連動的都在 __gwPick（src/ui.ts） */
  giftChoice(label: string, name: string, opts: { id: string; label: string; icon?: string }[], value: string): string {
    return (
      <div class="gw-f">
        <span>{esc(label)}</span>
        <input type="hidden" name={name} value={value} />
        <div class="gw-cs" role="radiogroup" aria-label={label}>
          {opts.map((x) => <button type="button" role="radio" class={"gw-c" + (x.id === value ? " on" : "")} aria-checked={x.id === value ? "true" : "false"} data-v={x.id} onclick="__gwPick(this)">{x.icon ? lucide(x.icon, 15) : null}{esc(x.label)}</button>)}
        </div>
      </div>
    );
  }
  dateRow(name: string, value: string, aria: string, week = false): string { // week：寫「12/19（六）」（特典表單）
    const has = /^\d{4}-/.test(value);
    return (
      <label class={"wt-pick" + (has ? " on" : "")}>
        <span class="wt-text">{has ? (week ? this.dayWeek(value) : value.replace(/-/g, "/")) : week ? "選日期" : "選擇日期"}</span>
        <span class="wt-ico" aria-hidden="true">{emojiIcon("📅", 20) || "📅"}</span>
        <input name={name} type="date" max={todayTPE()} value={has ? value : ""} aria-label={aria} onclick={DATE_OPEN} onkeydown={DATE_KEY}
          oninput={week ? "__gwDay(this)" : "var l=this.parentNode;l.querySelector('.wt-text').textContent=this.value?this.value.replace(/-/g,'/'):'選擇日期';l.classList.toggle('on',!!this.value)"} />
      </label>
    );
  }
  // ── 特典收藏：自己記「哪部片拿到哪一張特典」，圖從那部片的 TMDB 海報裡挑 ──
  giftMem: Gift[] | null = null;
  giftDraft: GiftDraft | null = null;
  async myGifts(force = false): Promise<Gift[]> {
    if (!signedIn()) return [];
    if (!this.giftMem || force) this.giftMem = (await social<{ list: Gift[] }>("gifts")).list || [];
    return this.giftMem;
  }
  openGiftForm(title: string, opts: GiftOpts = {}): void {
    this.giftDraft = null;
    this.go(() => this.giftFormView(title, opts), "讀取中…");
  }
  /** 收藏牆上的一格：圖（沒有配圖就是類型圖示）、特典名稱、片名／影城。自己的點了是修改（刪除也在裡面）；別人的點了去電影頁 */
  giftTile(g: Gift, withTitle = true, mine = false, name = ""): string {
    const src = giftImg(g.img), label = giftLabel(g);
    const sub = [withTitle ? g.title : "", g.cinema, g.d ? this.dayShort(g.d) : ""].filter(Boolean).join("・");
    return (
      <button class="gf" onTap={() => this.go(() => this.giftDetailView(g, mine ? "" : name), "讀取中…")} aria-label={`${g.title}：${label}`}>
        {src ? <img src={src} alt="" loading="lazy" /> : <span class="gf-none" aria-hidden="true">{lucide(giftIcon(g.kind), 32)}</span>}
        <b>{esc(label)}</b>
        {sub ? <span>{esc(sub)}</span> : null}
      </button>
    );
  }
  /** 收藏清單的一列：左邊縮圖（沒配圖就是類型圖示），右邊片名、特典（類型・版本・自己取的名稱）、領取影城・日期（有填才有）；點了看詳情 */
  giftRow(g: Gift, name: string, withTitle = true): string {
    const src = giftImg(g.img, "w185"), what = [giftLabel({ ...g, name: "" }), g.name].filter(Boolean).join("・");
    const where = [g.cinema, g.d ? this.dayShort(g.d) : ""].filter(Boolean).join("・");
    return (
      <button class="gl" onTap={() => this.go(() => this.giftDetailView(g, name), "讀取中…")} aria-label={[withTitle ? g.title : "", what, where].filter(Boolean).join("，")}>
        {src ? <img src={src} alt="" loading="lazy" /> : <span class="gl-none" aria-hidden="true">{lucide(giftIcon(g.kind), 24)}</span>}
        <span class="gl-txt">
          {withTitle ? <b>{esc(g.title)}</b> : null}
          <span class={withTitle ? "" : "gl-main"}>{esc(what)}</span>
          {where ? <em>{esc(where)}</em> : null}
        </span>
        <i class="cv r" aria-hidden="true" />
      </button>
    );
  }
  /** 一件特典的詳情：自己的右上角有「編輯」（刪除在編輯頁最下面）；別人的只能看 */
  giftMenu: Gift["id"] = 0; // 特典詳情右上「⋯」打開的那一件
  giftDelAsk: Gift["id"] = 0; // 正在問「刪除這件特典？」
  async giftDetailView(g0: Gift, name: string): Promise<string> {
    // 自己的：改完回來要是新的內容，所以每次都從自己的清單重拿這一筆
    const g = name ? g0 : (await this.myGifts().catch(() => [] as Gift[])).find((x) => x.id === g0.id) || g0;
    const src = giftImg(g.img, "w500"), kind = giftKind(g.kind);
    const hall = GIFT_HALLS.find((x) => x.id && x.id === g.hall), size = g.kind === "poster" ? giftSizeLabel(g.size) : "";
    const open = !name && this.giftMenu === g.id, close = () => { this.giftMenu = 0; };
    const del = async () => {
      this.giftDelAsk = 0;
      try { await social("gift-del", { id: g.id }); } catch (e) {
        const now = await this.myGifts(true).catch(() => null); // 沒收到回應：先看是不是其實刪掉了
        if (!now || now.some((x) => x.id === g.id)) { await this.ui.toast(String((e as Error)?.message || e)); return; }
      }
      this.meMem = null; this.giftMem = null;
      const [left] = await Promise.all([this.myGifts(true).catch(() => null), this.myDiary(true).catch(() => { this.diaryMem = null; })]);
      this.back();
      // 這部片什麼都沒有了：不停在空的「我的紀錄」
      if (left && !left.some((x) => x.k === g.k) && this.pageOfEntry === `${this.stack.length}|${g.k}` && this.diaryMem && !(await this.myEntry(g.k))) this.back();
      await this.ui.toast("已刪除");
    };
    const menu = name ? undefined : (
      <span class="bar-acts pf-head">
        <button class={"bell" + (open ? " on" : "")} aria-label="更多" aria-expanded={open ? "true" : "false"} onTap={() => { this.giftMenu = open ? 0 : g.id; }}>{lucide("ellipsis", 22)}</button>
        {open ? <>
          <span class="pf-menu-bg" onTap={close}></span>
          <span class="po-menu pf-menu" role="menu">
            <button role="menuitem" onTap={() => { close(); this.openGiftForm(g.title, { edit: g }); }}>{lucide("square-pen", 20)}編輯特典</button>
            <button role="menuitem" class="danger" onTap={() => { close(); this.giftDelAsk = g.id; }}>{lucide("trash-2", 20)}刪除這件特典</button>
          </span>
        </> : null}
      </span>
    );
    return (
      <Page title="特典" subtitle={name || undefined} onBack={() => { close(); this.giftDelAsk = 0; this.back(); }} right={menu}>
        <Section>
          <div class="gd">
            {src ? <figure><img src={src} alt="" /><figcaption>{giftMine(g.img) ? <>{name ? "片友上傳的照片" : "自己上傳的照片"}{name && signedIn() ? <button type="button" class="gd-rep" onTap={async () => { try { await social("upload-report", { url: g.img }); await this.ui.toast("已檢舉，管理員會來看"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } }}>{lucide("flag", 13, "lead")}檢舉</button> : null}</> : "電影配圖・圖片來自 TMDB（不一定是實際拿到的那一款）"}</figcaption></figure>
              : <figure><span class="gd-none" aria-hidden="true">{lucide(giftIcon(g.kind), 56)}</span><figcaption>沒有配圖</figcaption></figure>}
          </div>
        </Section>
        <Section>
          <Item icon="🎬" title={g.title} subtitle="看這部片" onTap={() => this.openTitle(g.title, g.fid)} />
          <Item kv title="類型" right={kind.label} />
          {size ? <Item kv title="尺寸" right={esc(size)} /> : null}
          {hall ? <Item kv title="影廳版本" right={hall.label} /> : null}
          {g.name ? <Item kv title="名稱" right={g.name} /> : null}
          {g.cinema ? <Item kv title="領取影城" right={g.cinema} /> : null}
          {g.d ? <Item kv title="領取日期" right={this.dayWeek(g.d)} /> : null}
        </Section>
        {!name && this.giftDelAsk === g.id ? this.askDlg({ title: "刪除這件特典？", text: "刪掉後不能復原。觀影紀錄、評分和貼文不受影響。", ok: "刪除", onOk: del, onCancel: () => { this.giftDelAsk = 0; } }) : null}
      </Page>
    );
  }
  yearPick = 0; // 年度回顧看哪一年（0 = 還沒選，用最近有紀錄的那一年）
  yearKind: "story" | "post" = "story";
  yearText: Record<number, string> = {}; // 年度回顧的貼文文字：使用者改過的（照年份記；沒改過就用自動產生的）
  // ── 年度前十：這一年看的片排出前十名，做成一張海報牆的圖 ──
  yearMode: "review" | "top" | "grid" = "review";
  topMem: Record<number, { list: string[] | null; at: number }> = {}; // 自己排過的名單（照年份；list = null 是沒排過，照分數自動排）
  topDraft: { year: number; keys: string[]; base?: string } | null = null; // 「調整名單」頁正在排的那一份（按儲存才寫入）
  topSure = false;
  yearModeSeg(): string {
    return <Seg active={this.yearMode} items={[{ id: "review", label: "年度回顧" }, { id: "top", label: "年度前十" }, { id: "grid", label: "16 格" }]} onPick={(id) => { this.yearMode = id === "top" || id === "grid" ? id : "review"; }} />;
  }
  async topSaved(year: number): Promise<{ list: string[] | null; at: number }> {
    if (!this.topMem[year]) this.topMem[year] = await social<{ list: string[] | null; at: number }>("year-top", { year }).then((r) => ({ list: r.list || null, at: r.at || 0 }), () => ({ list: null, at: 0 }));
    return this.topMem[year];
  }
  /** 這一年看的片（一部片一筆，seen 是那一年裡最近的那一次）：跟年度回顧同一個算法 */
  yearEntries(list: DiaryEntry[], year: number): DiaryEntry[] {
    const datesOf = (e: DiaryEntry) => viewingsOf(e).map((v) => v.seen).filter((d) => /^\d{4}-\d{2}/.test(d));
    return list.map((e) => { const d = datesOf(e).filter((x) => Number(x.slice(0, 4)) === year).sort().pop(); return d ? (d === e.seen ? e : { ...e, seen: d }) : null; }).filter(Boolean) as DiaryEntry[];
  }
  /** 系統推薦的順序：分數高的在前，同分的比較晚看的在前，再相同就照片名鍵（固定的規則，換裝置順序才不會跳）。只排有分數、沒設成只有自己看得到的 */
  topRank(es: DiaryEntry[]): DiaryEntry[] {
    return es.filter((e) => e.s > 0 && !e.priv).sort((a, b) => b.s - a.s || b.seen.localeCompare(a.seen) || a.k.localeCompare(b.k));
  }
  /** 產圖的進度視窗（web/shim.ts 的 prog）：查海報這一段先開、一張一張往前走到一半，畫圖那一段由 ShareSheet 接著同一條進度條跑完。
   *  用法：makeBegin → await this.makeAll(...) → await sheet.xxxImage(...) → makeEnd。很快做完（有快取）就不會跳出來 */
  makeBegin(title: string): void { const sh = ShareSheet as any; if (sh.progBegin) sh.progBegin(title, "準備中…"); }
  makeEnd(): void { const sh = ShareSheet as any; if (sh.progEnd) sh.progEnd(); }
  makeAll<T>(jobs: Promise<T>[], label: string, upto = 0.5): Promise<T[]> {
    const sh = ShareSheet as any; let done = 0;
    const n = jobs.length, tick = () => { done++; if (sh.progSet) sh.progSet(upto * done / n, `${label} ${done}/${n}`); };
    return Promise.all(jobs.map((j) => j.then((v) => { tick(); return v; }, (e) => { tick(); throw e; })));
  }
  /** 要畫進分享圖裡的海報（年度回顧、前十、16 格共用）：先用片刻平常顯示的那一張（cardImgOk：畫得進去的來源）；
   *  畫不進去的才照「這部片是哪一部」的認定去 TMDB 拿（跟特典配圖同一條路）；都沒有就只寫片名 */
  async topPoster(e: DiaryEntry): Promise<string> {
    const p0 = await posterLight(e.title).catch(() => "");
    if (cardImgOk(p0)) return p0; // 跟清單、電影頁同一張（開眼、IMDb 的海報由伺服器轉一手才畫得進去）
    const imdb = await filmImdbId(e.title, releaseOf(e.title) || undefined).catch(() => "");
    const wall = imdb ? await giftWall(imdb).catch(() => [] as WallPoster[]) : [];
    return wall.length ? giftImg(wall[0].p, "w342") : "";
  }
  /** 年度前十的那一頁：進來就有圖可以分享；沒排過的照分數自動排，排過的照自己排的（海報上的分數永遠是最新的） */
  async yearTopBody(year: number, years: number[], es: DiaryEntry[], user: Profile | null, undated: number): Promise<string> {
    const sheet = ShareSheet as any;
    const saved = await this.topSaved(year);
    const byK: Record<string, DiaryEntry> = {};
    for (const e of es) byK[e.k] = e;
    const auto = this.topRank(es).slice(0, 10);
    const keys = saved.list || auto.map((e) => e.k);
    const bad = saved.list ? saved.list.filter((k) => !byK[k]) : []; // 排進去之後觀影日期被刪掉、改到別年的
    const items = keys.map((k) => byK[k]).filter(Boolean);
    // 排過之後才看的片、才改分數擠進推薦前十的片：提醒一下，要不要放進來由使用者決定
    const fresh = saved.list ? auto.filter((e) => saved.list!.indexOf(e.k) < 0 && e.at > saved.at) : [];
    const edit = () => { this.topDraft = { year, keys: keys.slice(), base: keys.join("\n") }; this.topSure = false; this.go(() => this.yearTopEditView(year), "讀取中…"); };
    const head = (
      <>
        {years.length > 1 ? <Chips scroll>{years.map((y) => <Chip label={`${y}`} muted={y !== year} onTap={() => { this.yearPick = y; }} />)}</Chips> : null}
        {this.yearModeSeg()}
      </>
    );
    if (items.length < 3)
      return (
        <Page title="年度回顧" subtitle={`${year} 年・${es.length} 部`} onBack={() => this.back()}>
          {head}
          {undated ? this.undatedBar(undated) : null}
          <Section>
            <Empty icon="🏆" text={es.length < 3 ? `${year} 年有填觀影日期的片還不到 3 部，排不出名單。多記幾部再來。` : `${year} 年有評分的片不到 3 部，系統排不出推薦名單。可以自己從看過的片裡挑。`} />
            {es.length >= 3 ? <div class="gf-add"><Button label="自己挑" onTap={edit} /></div> : null}
          </Section>
        </Page>
      );
    const quick = <T,>(job: Promise<T>, ms: number, fb: T) => Promise.race([job.catch(() => fb), sleep(ms).then(() => fb)]);
    this.makeBegin("產生年度前十的圖");
    const posters = await this.makeAll(items.map((e) => quick(this.topPoster(e), 15000, "")), "整理海報");
    const shareable = !!(user && user.pub && !user.hidden);
    const title = items.length >= 10 ? `${year} 年度前十` : `${year} 年度前 ${items.length}`;
    const spec = {
      name: user ? user.name : "我", color: profileColor(user ? user.color : "blue"), ink: profileInk(user ? user.color : "blue"), emoji: (user && user.emoji) || "", photo: (user && user.ph) || "", year, head: title,
      items: items.map((e, i) => ({ poster: posters[i], s: e.s, title: e.title })),
      link: shareable ? (user!.code ? `${SITE_URL}/s?p=${user!.code}&y=1` : `${SITE_URL}/s?u=${encodeURIComponent(user!.name)}&y=1`) : SITE_URL, scan: shareable ? "掃描看我的個人頁" : "掃描打開片刻",
    };
    useEvent("year");
    const kind = this.yearKind, url: string = sheet.topImage ? await sheet.topImage(spec, kind).catch(() => "") : "";
    this.makeEnd();
    const file = `pianke-${year}-top-${kind}.png`, canShare = !!(sheet.canSendImage && sheet.canSendImage());
    const text = `我的${title} 🎬\n` + items.map((e, i) => `${i + 1}. 《${e.title}》`).join("\n") + `\n\n${shareable ? "我的個人頁" : "用片刻記錄你看的電影"} 👉 ${spec.link}\n#片刻 #${year}年度前十`;
    const send = (save: boolean) => async () => {
      if (!save) Pasteboard.copy(text);
      const r = await sheet.sendImage(url, file, save, save ? "" : text);
      if (r !== "fail") useEvent("yshare");
      if (r === "saved") await this.ui.toast(save ? "已存成圖片檔" : "已存成圖片檔，貼文文字已複製"); else if (r === "fail") await this.ui.toast("圖片沒有產生成功，再試一次");
      else if (r === "shared") await this.ui.toast("貼文文字已複製，沒帶進去的話貼上就好");
    };
    const noPoster = posters.filter((p) => !p).length;
    return (
      <Page title="年度回顧" subtitle={`${year} 年・${es.length} 部`} onBack={() => this.back()}>
        {head}
        {bad.length ? <Note kind="warn" text={`名單裡有 ${bad.length} 部片現在不算在 ${year} 年（觀影日期被清掉或改到別年了），這張圖先不放。到「調整名單」補日期或換一部。`} /> : null}
        {fresh.length ? <button class="yr-undated" onTap={edit}><span>有 {fresh.length} 部新片可以考慮放進來：{esc(fresh.slice(0, 2).map((e) => `《${e.title}》`).join("") + (fresh.length > 2 ? "…" : ""))}</span><b>調整名單 ›</b></button> : null}
        <Seg active={kind} items={[{ id: "story", label: "限時動態（9:16）" }, { id: "post", label: "貼文（4:5）" }]} onPick={(id) => { this.yearKind = id === "post" ? "post" : "story"; }} />
        <Section hint={[saved.list ? "這是你自己排的名單：海報上的分數會跟著更新，入選的片和名次不會自己變。" : "還沒調整過：名單照你的分數自動排（同分的比較晚看的在前），不放設成只有自己看得到的片。", noPoster ? `有 ${noPoster} 部片在 TMDB 沒有海報，那一格只寫片名。` : "海報來自 TMDB。"].join("")}>
          {url ? <div class={"yr-pv " + kind}><img src={url} alt={`${title}的圖`} /></div> : <Note kind="warn" text="圖片沒有產生成功，回上一頁再進來試一次。" />}
          <div class="yr-btns">
            {url && canShare ? <Button label="分享" onTap={send(false)} /> : null}
            {url ? <Button kind="secondary" label="儲存圖片" onTap={send(true)} /> : null}
            <Button kind="secondary" label="調整名單" onTap={edit} />
          </div>
        </Section>
      </Page>
    );
  }
  /** 調整年度前十：上移、下移、換一部、拿掉、加一部；按「儲存排名」才寫入。儲存之後入選的片和名次就照這一份，不再自動變 */
  async yearTopEditView(year: number): Promise<string> {
    const d = this.topDraft && this.topDraft.year === year ? this.topDraft : (this.topDraft = { year, keys: [] });
    const all = await this.myDiary().catch(() => [] as DiaryEntry[]);
    const es = this.yearEntries(all, year), byK: Record<string, DiaryEntry> = {}, anyK: Record<string, DiaryEntry> = {};
    for (const e of es) byK[e.k] = e;
    for (const e of all) anyK[e.k] = e;
    const saved = await this.topSaved(year);
    const thumb = await this.diaryThumbs(d.keys.map((k) => byK[k] || anyK[k]).filter(Boolean));
    const move = (i: number, to: number) => () => { if (to < 0 || to >= d.keys.length) return; const k = d.keys.splice(i, 1)[0]; d.keys.splice(to, 0, k); };
    const pick = (slot: number) => () => { this.go(() => this.yearTopPickView(year, slot), "讀取中…"); };
    const valid = d.keys.filter((k) => byK[k]);
    const undated = all.filter((e) => !viewingsOf(e).some((v) => /^\d{4}-\d{2}/.test(v.seen))).length;
    const save = async () => {
      if (!valid.length) { await this.ui.toast("名單是空的，先加幾部片"); return; }
      if (valid.length < d.keys.length) { await this.ui.toast("有片子不算在這一年了：先補日期、換一部或拿掉"); return; }
      try {
        const r = await social<{ list: string[] | null; at: number }>("year-top", { year, list: d.keys });
        this.topMem[year] = { list: r.list || null, at: r.at || Date.now() };
        this.topDraft = null; this.back(); await this.ui.toast("已儲存排名");
      } catch (err) { await this.ui.toast(String((err as Error)?.message || err)); }
    };
    const resort = () => { const rank = (k: string) => { const e = byK[k]; return e ? (e.s > 0 ? 0 : 1) : 2; }; d.keys.sort((a, b) => rank(a) - rank(b) || (byK[b] ? byK[b].s : 0) - (byK[a] ? byK[a].s : 0) || (byK[b] ? byK[b].seen : "").localeCompare(byK[a] ? byK[a].seen : "") || a.localeCompare(b)); };
    const reset = async () => {
      if (!this.topSure) { this.topSure = true; return; }
      this.topSure = false;
      try {
        if (saved.list) await social("year-top", { year, clear: 1 });
        this.topMem[year] = { list: null, at: 0 }; this.topDraft = null; this.back(); await this.ui.toast("已換回推薦名單，之後會照分數自動更新");
      } catch (err) { await this.ui.toast(String((err as Error)?.message || err)); }
    };
    const discard = () => { this.topDraft = null; this.back(); };
    const leave = () => { if (d.base !== undefined && d.keys.join("\n") !== d.base) { this.leaveAsk = "top"; return; } discard(); };
    return (
      <Page title="調整名單" subtitle={`${year} 年度前十`} onBack={leave}>
        {this.leaveDlg("top", { title: "要儲存排名嗎？", text: "現在離開的話，這次調整的名單和順序不會存。", ok: "儲存", onOk: save, no: "捨棄修改", onNo: discard, stay: "繼續調整" })}
        <Section hint="第 1 名在最上面。名次由你決定，不必照分數；看過但沒評分的片也可以選（圖上不寫分數）。">
          {d.keys.length ? d.keys.map((k, i) => {
            const e = byK[k], gone = e ? null : anyK[k];
            const sub = e ? [e.s ? `${e.s} 分` : "未評分", this.dayShort(e.seen) ? `${this.dayShort(e.seen)} 看的` : "", e.priv ? "只有自己看得到・會出現在圖上" : ""].filter(Boolean).join("・") : "不算在這一年了：補觀影日期，或換一部";
            return (
              <div class={"tp-row" + (e ? "" : " bad")}>
                <b class="tp-n">{i + 1}</b>
                <span class="en-poster p44">{this.posterBox(e ? e.title : gone ? gone.title : k, thumb(k))}</span>
                <span class="tp-b"><span class="tp-t">{esc(e ? e.title : gone ? gone.title : k)}</span><small>{esc(sub)}</small>
                <span class="tp-acts">
                  <button aria-label="上移" aria-disabled={i ? undefined : "true"} onTap={move(i, i - 1)}><i class="cv u" aria-hidden="true" /></button>
                  <button aria-label="下移" aria-disabled={i < d.keys.length - 1 ? undefined : "true"} onTap={move(i, i + 1)}><i class="cv d" aria-hidden="true" /></button>
                  <button class="tx" aria-label={`把第 ${i + 1} 名換成另一部`} onTap={pick(i)}>換</button>
                  <button aria-label="拿掉" onTap={() => { d.keys.splice(i, 1); }}><i class="xi" aria-hidden="true" /></button>
                </span></span>
              </div>
            );
          }) : <div class="rc-empty">名單是空的，加幾部片進來。</div>}
          {d.keys.length < 10 ? <div class="gf-add"><button class="btn secondary" onTap={pick(-1)}>＋ 加一部（還可以放 {10 - d.keys.length} 部）</button></div> : null}
        </Section>
        {undated ? this.undatedBar(undated) : null}
        <Section hint="「重新依評分排序」只重排上面這幾部。「重新產生推薦名單」會丟掉你挑的片和順序，換回系統照分數挑的十部，之後也會跟著分數自動更新。">
          <div class="nt-form tp-save">
            <Button label="儲存排名" onTap={save} />
            <Button kind="secondary" label="重新依評分排序" onTap={resort} />
            <Button kind="danger" label={this.topSure ? "再按一次，確定換回推薦名單" : "重新產生推薦名單"} onTap={reset} />
          </div>
        </Section>
      </Page>
    );
  }
  /** 年度前十：挑一部放進名單（slot = 換掉第幾名；-1 = 加在最後）。列的是這一年看過、還不在名單裡的片，有分數的照分數排前面 */
  async yearTopPickView(year: number, slot: number): Promise<string> {
    const d = this.topDraft;
    if (!d) return <Page title="選一部" onBack={() => this.back()}><Section><Note text="回上一頁再試一次。" /></Section></Page>;
    const es = this.yearEntries(await this.myDiary().catch(() => [] as DiaryEntry[]), year).filter((e) => d.keys.indexOf(e.k) < 0);
    const rows = es.slice().sort((a, b) => b.s - a.s || b.seen.localeCompare(a.seen) || a.k.localeCompare(b.k));
    const thumb = rows.length ? await this.diaryThumbs(rows) : () => undefined;
    return (
      <Page title={slot >= 0 ? `換掉第 ${slot + 1} 名` : "加一部"} subtitle={`${year} 年看過的片`} onBack={() => this.back()}>
        <Section hint="找不到？沒有日期的片不知道是哪一年看的，先到個人頁補上日期。">
          {rows.length ? rows.map((e) => (
            <Item title={e.title} thumb={thumb(e.k)} subtitle={[this.dayShort(e.seen) ? `${this.dayShort(e.seen)} 看的` : "", e.priv ? "只有自己看得到・選了會出現在圖上" : ""].filter(Boolean).join("・")} right={e.s ? `${e.s} 分` : "未評分"} chevron={false} onTap={() => { if (slot >= 0 && slot < d.keys.length) d.keys[slot] = e.k; else if (d.keys.length < 10) d.keys.push(e.k); this.back(); }} />
          )) : <div class="rc-empty">這一年看過的片都已經在名單裡了。</div>}
        </Section>
      </Page>
    );
  }
  // ── 年度 16 格：16 個題目（年度最佳、哭最慘…）各填一部這一年看過的片，做成一張 4×4 的海報圖 ──
  gridMem: Record<number, { cells: GridCell[] | null; at: number }> = {}; // 自己存過的（照年份；cells = null 是還沒填過）
  gridDraft: { year: number; cells: GridCell[]; base: string } | null = null; // 「填格子」頁正在改的那一份（按儲存才寫入）
  gridSure = false;
  async gridSaved(year: number): Promise<{ cells: GridCell[] | null; at: number }> {
    if (!this.gridMem[year]) this.gridMem[year] = await social<{ cells: GridCell[] | null; at: number }>("year-grid", { year }).then((r) => ({ cells: r.cells && r.cells.length === GRID_N ? r.cells : null, at: r.at || 0 }), () => ({ cells: null, at: 0 }));
    return this.gridMem[year];
  }
  /** 這一年的 16 格：填過的照填的；沒填過的是預設題目，只有「年度最後一部」先帶這一年最後看的那部 */
  gridCells(saved: GridCell[] | null, es: DiaryEntry[]): GridCell[] {
    if (saved) return saved.map((x) => ({ ...x }));
    const last = es.slice().sort((a, b) => b.seen.localeCompare(a.seen) || (b.at || 0) - (a.at || 0))[0];
    return GRID_TOPICS.map((t) => ({ t, k: t === GRID_LAST && last ? last.k : "" }));
  }
  async yearGridBody(year: number, years: number[], es: DiaryEntry[], user: Profile | null, undated: number): Promise<string> {
    const sheet = ShareSheet as any;
    const saved = await this.gridSaved(year);
    const byK: Record<string, DiaryEntry> = {};
    for (const e of es) byK[e.k] = e;
    const cells = this.gridCells(saved.cells, es);
    const bad = cells.filter((x) => x.k && !byK[x.k]).length; // 填進去之後觀影日期被刪掉、改到別年的：圖上先空著
    const filled = cells.filter((x) => x.k && byK[x.k]);
    const edit = () => { this.gridDraft = { year, cells: cells.map((x) => ({ ...x })), base: JSON.stringify(cells) }; this.gridSure = false; this.go(() => this.yearGridEditView(year), "讀取中…"); };
    const head = (
      <>
        {years.length > 1 ? <Chips scroll>{years.map((y) => <Chip label={`${y}`} muted={y !== year} onTap={() => { this.yearPick = y; }} />)}</Chips> : null}
        {this.yearModeSeg()}
      </>
    );
    if (!es.length)
      return (
        <Page title="年度回顧" subtitle={`${year} 年・0 部`} onBack={() => this.back()}>
          {head}
          {undated ? this.undatedBar(undated) : null}
          <Section><Empty icon="🎞" text={`${year} 年還沒有填觀影日期的片，16 格沒有片可以填。`} /></Section>
        </Page>
      );
    const quick = <T,>(job: Promise<T>, ms: number, fb: T) => Promise.race([job.catch(() => fb), sleep(ms).then(() => fb)]);
    this.makeBegin("產生 16 格的圖");
    const posters = await this.makeAll(cells.map((x) => (x.k && byK[x.k] ? quick(this.topPoster(byK[x.k]), 15000, "") : Promise.resolve(""))), "整理海報");
    const shareable = !!(user && user.pub && !user.hidden);
    const title = `我的 ${year} 電影 16 格`;
    const spec = {
      name: user ? user.name : "我", color: profileColor(user ? user.color : "blue"), ink: profileInk(user ? user.color : "blue"), emoji: (user && user.emoji) || "", photo: (user && user.ph) || "", year, head: title,
      cells: cells.map((x, i) => ({ t: x.t, title: x.k && byK[x.k] ? byK[x.k].title : "", poster: posters[i] })),
      link: shareable ? (user!.code ? `${SITE_URL}/s?p=${user!.code}&y=1` : `${SITE_URL}/s?u=${encodeURIComponent(user!.name)}&y=1`) : SITE_URL, scan: shareable ? "掃描看我的個人頁" : "掃描打開片刻",
    };
    useEvent("year");
    const kind = this.yearKind, url: string = filled.length && sheet.gridImage ? await sheet.gridImage(spec, kind).catch(() => "") : "";
    this.makeEnd();
    const file = `pianke-${year}-16-${kind}.png`, canShare = !!(sheet.canSendImage && sheet.canSendImage());
    const text = `${title} 🎬\n` + cells.filter((x) => x.k && byK[x.k]).map((x) => `${x.t}：《${byK[x.k].title}》`).join("\n") + `\n\n${shareable ? "我的個人頁" : "用片刻記錄你看的電影"} 👉 ${spec.link}\n#片刻 #${year}電影16格`;
    const send = (save: boolean) => async () => {
      if (!save) Pasteboard.copy(text);
      const r = await sheet.sendImage(url, file, save, save ? "" : text);
      if (r !== "fail") useEvent("yshare");
      if (r === "saved") await this.ui.toast(save ? "已存成圖片檔" : "已存成圖片檔，貼文文字已複製"); else if (r === "fail") await this.ui.toast("圖片沒有產生成功，再試一次");
      else if (r === "shared") await this.ui.toast("貼文文字已複製，沒帶進去的話貼上就好");
    };
    return (
      <Page title="年度回顧" subtitle={`${year} 年・${es.length} 部`} onBack={() => this.back()}>
        {head}
        {bad ? <Note kind="warn" text={`有 ${bad} 格填的片現在不算在 ${year} 年（觀影日期被清掉或改到別年了），圖上先空著。到「填格子」補日期或換一部。`} /> : null}
        {undated ? this.undatedBar(undated) : null}
        {filled.length ? <Seg active={kind} items={[{ id: "story", label: "限時動態（9:16）" }, { id: "post", label: "貼文（4:5）" }]} onPick={(id) => { this.yearKind = id === "post" ? "post" : "story"; }} /> : null}
        <Section hint={filled.length ? `填了 ${filled.length} 格${filled.length < GRID_N ? "，沒填的格子會畫成空的" : ""}。題目可以換，也可以自己寫。` : "16 個題目，每一格從這一年看過的片挑一部，同一部可以填好幾格。題目可以換，也可以自己寫。"}>
          {url ? <div class={"yr-pv " + kind}><img src={url} alt={title} /></div> : filled.length ? <Note kind="warn" text="圖片沒有產生成功，回上一頁再進來試一次。" /> : null}
          <div class="yr-btns">
            {url && canShare ? <Button label="分享" onTap={send(false)} /> : null}
            {url ? <Button kind="secondary" label="儲存圖片" onTap={send(true)} /> : null}
            <Button kind={url ? "secondary" : undefined} label={filled.length ? "填格子" : "開始填"} onTap={edit} />
          </div>
        </Section>
      </Page>
    );
  }
  /** 填 16 格：每一格點片＝換一部、點題目＝換題目、× 清掉；按「儲存」才寫入 */
  async yearGridEditView(year: number): Promise<string> {
    const d = this.gridDraft && this.gridDraft.year === year ? this.gridDraft : null;
    if (!d) return <Page title="填格子" onBack={() => this.back()}><Section><Note text="回上一頁再試一次。" /></Section></Page>;
    const all = await this.myDiary().catch(() => [] as DiaryEntry[]);
    const es = this.yearEntries(all, year), byK: Record<string, DiaryEntry> = {}, anyK: Record<string, DiaryEntry> = {};
    for (const e of es) byK[e.k] = e;
    for (const e of all) anyK[e.k] = e;
    const thumb = await this.diaryThumbs(d.cells.map((x) => (x.k ? byK[x.k] || anyK[x.k] : null)).filter(Boolean) as DiaryEntry[]);
    const save = async () => {
      if (d.cells.some((x) => x.k && !byK[x.k])) { await this.ui.toast("有片子不算在這一年了：先補日期、換一部或清掉"); return; }
      try {
        const r = await social<{ cells: GridCell[] | null; at: number }>("year-grid", { year, cells: d.cells });
        this.gridMem[year] = { cells: r.cells || null, at: r.at || Date.now() };
        this.gridDraft = null; this.back(); await this.ui.toast("已儲存 16 格");
      } catch (err) { await this.ui.toast(String((err as Error)?.message || err)); }
    };
    const reset = async () => {
      if (!this.gridSure) { this.gridSure = true; return; }
      this.gridSure = false;
      try {
        await social("year-grid", { year, clear: 1 });
        this.gridMem[year] = { cells: null, at: 0 }; this.gridDraft = null; this.back(); await this.ui.toast("已清空，換回預設題目");
      } catch (err) { await this.ui.toast(String((err as Error)?.message || err)); }
    };
    const discard = () => { this.gridDraft = null; this.back(); };
    const leave = () => { if (JSON.stringify(d.cells) !== d.base) { this.leaveAsk = "grid"; return; } discard(); };
    const n = d.cells.filter((x) => x.k).length;
    return (
      <Page title="填格子" subtitle={`${year} 電影 16 格・已填 ${n} 格`} onBack={leave} right={<button class="bar-save" onTap={save}>儲存</button>}>
        {this.leaveDlg("grid", { title: "要儲存 16 格嗎？", text: "現在離開的話，這次填的片和改的題目不會存。", ok: "儲存", onOk: save, no: "捨棄修改", onNo: discard, stay: "繼續填" })}
        <Section hint="點片名換一部、點題目換題目。同一部片可以填好幾格，沒填的格子圖上會空著。">
          {d.cells.map((x, i) => {
            const e = x.k ? byK[x.k] : null, gone = x.k && !e ? anyK[x.k] : null;
            const sub = !x.k ? "還沒填" : e ? [e.s ? `${e.s} 分` : "", this.dayShort(e.seen) ? `${this.dayShort(e.seen)} 看的` : "", e.priv ? "只有自己看得到・會出現在圖上" : ""].filter(Boolean).join("・") || "未評分" : "不算在這一年了：補觀影日期，或換一部";
            return (
              <div class={"gd-row" + (x.k && !e ? " bad" : "")}>
                <div class="gd-top">
                  <button class="gd-topic" aria-label={`第 ${i + 1} 格的題目「${x.t}」，換題目`} onTap={() => this.go(() => this.yearGridTopicView(year, i), "讀取中…")}><span>{esc(x.t)}</span><i class="cv d" aria-hidden="true" /></button>
                  {x.k ? <button class="gd-clr" aria-label={`清掉「${x.t}」這一格`} onTap={() => { d.cells[i] = { ...x, k: "" }; }}>清掉</button> : null}
                </div>
                <button class="gd-pick" aria-label={`${x.t}：${e ? `《${e.title}》，換一部` : "選一部"}`} onTap={() => this.go(() => this.yearGridPickView(year, i), "讀取中…")}>
                  <span class="en-poster p44">{x.k ? this.posterBox(e ? e.title : gone ? gone.title : x.k, thumb(x.k)) : <span class="gd-empty" aria-hidden="true">＋</span>}</span>
                  <span class="tp-b"><span class="tp-t">{esc(x.k ? (e ? e.title : gone ? gone.title : x.k) : "選一部")}</span><small>{esc(sub)}</small></span>
                  <i class="cv r" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </Section>
        <Section hint="「全部清空」會清掉填好的片，題目換回預設的 16 個。">
          <div class="nt-form tp-save">
            <Button label="儲存" onTap={save} />
            <Button kind="danger" label={this.gridSure ? "再按一次，確定全部清空" : "全部清空"} onTap={reset} />
          </div>
        </Section>
      </Page>
    );
  }
  /** 16 格：挑一部放進第 slot 格。列的是這一年看過的片（已經填在別格的也可以再選），有分數的照分數排前面 */
  async yearGridPickView(year: number, slot: number): Promise<string> {
    const d = this.gridDraft;
    if (!d || !d.cells[slot]) return <Page title="選一部" onBack={() => this.back()}><Section><Note text="回上一頁再試一次。" /></Section></Page>;
    const es = this.yearEntries(await this.myDiary().catch(() => [] as DiaryEntry[]), year);
    const rows = es.slice().sort((a, b) => b.s - a.s || b.seen.localeCompare(a.seen) || a.k.localeCompare(b.k));
    const thumb = rows.length ? await this.diaryThumbs(rows) : () => undefined;
    const cur = d.cells[slot].k;
    return (
      <Page title={d.cells[slot].t} subtitle={`${year} 年看過的片`} onBack={() => this.back()}>
        <Section hint="找不到？沒有日期的片不知道是哪一年看的，先到個人頁補上日期。">
          {rows.length ? rows.map((e) => {
            const used = d.cells.map((x, i) => (x.k === e.k && i !== slot ? x.t : "")).filter(Boolean);
            return <Item title={e.title} thumb={thumb(e.k)} subtitle={[e.k === cur ? "現在填的" : "", used.length ? `也填在「${used.join("、")}」` : "", this.dayShort(e.seen) ? `${this.dayShort(e.seen)} 看的` : "", e.priv ? "只有自己看得到・選了會出現在圖上" : ""].filter(Boolean).join("・")} right={e.s ? `${e.s} 分` : "未評分"} onTap={() => { d.cells[slot] = { ...d.cells[slot], k: e.k }; this.back(); }} />;
          }) : <div class="rc-empty">這一年還沒有填觀影日期的片。</div>}
        </Section>
      </Page>
    );
  }
  gridTopicText = ""; // 換題目頁：自己寫的題目（打到一半換頁也留著）
  /** 16 格：換第 slot 格的題目。從清單選一個，或自己寫（最多 8 個字） */
  async yearGridTopicView(year: number, slot: number): Promise<string> {
    const d = this.gridDraft;
    if (!d || !d.cells[slot]) return <Page title="換題目" onBack={() => this.back()}><Section><Note text="回上一頁再試一次。" /></Section></Page>;
    const cur = d.cells[slot].t;
    const set = (t: string) => { d.cells[slot] = { ...d.cells[slot], t }; this.gridTopicText = ""; this.back(); };
    const mine = async (v?: Record<string, string>) => {
      const t = Array.from(String((v && v.gt) || "").replace(/\s+/g, " ").trim()).join("");
      if (!t) { await this.ui.toast("先寫題目"); return; }
      if (Array.from(t).length > GRID_TOPIC_MAX) { await this.ui.toast(`題目最多 ${GRID_TOPIC_MAX} 個字`); return; }
      set(t);
    };
    const used = (t: string) => d.cells.map((x, i) => (x.t === t && i !== slot ? i + 1 : 0)).filter(Boolean);
    const row = (t: string) => { const u = used(t); return <Item title={t} right={t === cur ? "現在的題目" : u.length ? `用在第 ${u.join("、")} 格` : undefined} chevron={false} onTap={() => set(t)} />; };
    return (
      <Page title="換題目" subtitle={`第 ${slot + 1} 格・現在是「${cur}」`} onBack={() => { this.gridTopicText = ""; this.back(); }}>
        <Section title="自己寫" hint={`最多 ${GRID_TOPIC_MAX} 個字，不能放連結。`}>
          <div class="nt-form gd-own">
            <input class="field" name="gt" maxlength={String(GRID_TOPIC_MAX)} autocomplete="off" placeholder="例：最想帶爸媽看" value={this.gridTopicText} />
            <Button label="用這個" onTap={mine} />
          </div>
        </Section>
        <Section title="預設的題目">{GRID_TOPICS.map(row)}</Section>
        <Section title="更多題目">{GRID_MORE.map(row)}</Section>
      </Page>
    );
  }
  /** 年度回顧：這一年看了幾部、最愛的幾部、幾個數字，畫成一張圖（限時動態／貼文兩種尺寸），可以分享或存檔。
   *  只算有填觀影日期的片；圖在這台裝置上畫，不經過伺服器 */
  async yearView(): Promise<string> {
    const sheet = ShareSheet as any;
    if (!IS_WEB || !sheet.yearImage) return <Page title="年度回顧" onBack={() => this.back()}><Section><Note text="年度回顧目前只有網頁版有。" /></Section></Page>;
    const [list, gifts, meData] = await Promise.all([
      this.myDiary().catch(() => [] as DiaryEntry[]), this.myGifts().catch(() => [] as Gift[]),
      this.meMem ? Promise.resolve(this.meMem.data) : social<{ user: Profile | null; counts: SocialCounts; admin?: boolean }>("me").then((d) => { this.meMem = { at: Date.now(), data: d }; return d; }).catch(() => null), // 記起來：這一頁每換一次分頁、年份都會重畫，不用每次再問一次
    ]);
    const user = meData ? meData.user : null;
    // 看了不只一次的片：每一次各算在它那一年（同一年看兩次還是算一部，用那一年裡最近的那一次）
    const datesOf = (e: DiaryEntry) => viewingsOf(e).map((v) => v.seen).filter((d) => /^\d{4}-\d{2}/.test(d));
    const dated = list.filter((e) => datesOf(e).length);
    const years = Array.from(new Set(dated.flatMap((e) => datesOf(e).map((d) => Number(d.slice(0, 4)))))).sort((a, b) => b - a);
    const undated = list.length - dated.length;
    if (!years.length)
      return (
        <Page title="年度回顧" onBack={() => this.back()}>
          <Section><Empty icon="🎞" text={list.length ? "看過的片都還沒有填觀影日期，算不出是哪一年看的。補上觀影日期就可以了。" : "還沒有看過的片。看過的片評個分、填上觀影日期，年底就有回顧可以看。"} /></Section>
          {undated ? this.undatedBar(undated) : null}
        </Page>
      );
    const year = years.indexOf(this.yearPick) >= 0 ? this.yearPick : years[0];
    const es = dated.map((e) => { const d = datesOf(e).filter((x) => Number(x.slice(0, 4)) === year).sort().pop(); return d ? (d === e.seen ? e : { ...e, seen: d }) : null; }).filter(Boolean) as DiaryEntry[];
    if (this.yearMode === "top") return this.yearTopBody(year, years, es, user, undated);
    if (this.yearMode === "grid") return this.yearGridBody(year, years, es, user, undated);
    // 進影城幾次：這一年每一次在電影院看的都算（同一部看兩次算兩次）
    const visits = list.reduce((n, e) => n + viewingsOf(e).filter((v, i) => Number(v.seen.slice(0, 4)) === year && (/^c\|/.test(v.loc || "") || (i === 0 && !v.loc && (e.how || []).some((h) => h === "cinema" || h === "second")))).length, 0);
    const months = Array.from({ length: 12 }, (_, i) => es.filter((e) => Number(e.seen.slice(5, 7)) === i + 1).length);
    const rated = es.filter((e) => e.s > 0), inCinema = es.filter((e) => (e.how || []).some((h) => h === "cinema" || h === "second")).length;
    // 今年最愛：分數最高的五部（同分看誰比較晚看）；設成只有自己看得到的不放，免得分享出去
    const top = rated.filter((e) => !e.priv).sort((a, b) => b.s - a.s || b.seen.localeCompare(a.seen)).slice(0, 5);
    const quick = <T,>(job: Promise<T>, ms: number, fb: T) => Promise.race([job.catch(() => fb), sleep(ms).then(() => fb)]);
    this.makeBegin("產生年度回顧圖");
    const [posters, genreLists] = await Promise.all([
      // 海報要畫進圖裡：見 topPoster
      Promise.all(top.map((e) => quick(this.topPoster(e), 15000, ""))),
      this.makeAll(es.slice(0, 120).map((e) => quick(movieGenres(e.title, releaseOf(e.title) || undefined), 6000, [] as string[])), "整理這一年看的片"),
    ]);
    const gcount: Record<string, number> = {};
    for (const gs of genreLists) for (const g of gs) gcount[g] = (gcount[g] || 0) + 1;
    const genre = Object.keys(gcount).sort((a, b) => gcount[b] - gcount[a])[0] || "";
    const giftN = gifts.filter((g) => (g.d || new Date(g.at + 8 * 3600e3).toISOString()).slice(0, 4) === String(year)).length;
    const peak = months.indexOf(Math.max(...months));
    const shareable = !!(user && user.pub && !user.hidden);
    const spec = {
      name: user ? user.name : "我", color: profileColor(user ? user.color : "blue"), ink: profileInk(user ? user.color : "blue"), emoji: (user && user.emoji) || "", photo: (user && user.ph) || "", year, films: es.length,
      sub: inCinema ? (visits > inCinema ? `其中 ${inCinema} 部在電影院看，進影城 ${visits} 次` : `其中 ${inCinema} 部在電影院看`) : `平均每個月 ${(es.length / (year === Number(todayTPE().slice(0, 4)) ? Number(todayTPE().slice(5, 7)) : 12)).toFixed(1)} 部`,
      top: top.map((e, i) => ({ poster: posters[i], s: e.s, title: e.title })),
      stats: [
        rated.length ? { v: (rated.reduce((a, e) => a + e.s, 0) / rated.length).toFixed(1), unit: "分", label: "平均評分" } : { v: "-", label: "平均評分" },
        { v: genre || "-", label: "最常看的類型" },
        { v: String(giftN), unit: "件", label: "特典" },
        { v: String(rated.filter((e) => e.s >= 9).length), unit: "部", label: "給了 9 分以上" },
        { v: String(es.filter((e) => e.x).length), unit: "則", label: "貼文" },
        { v: String(peak + 1), unit: "月", label: "看最多的月份" },
      ],
      months, link: shareable ? (user!.code ? `${SITE_URL}/s?p=${user!.code}&y=1` : `${SITE_URL}/s?u=${encodeURIComponent(user!.name)}&y=1`) : SITE_URL, scan: shareable ? "掃描看我的個人頁" : "掃描打開片刻",
    };
    useEvent("year");
    const kind = this.yearKind, url: string = await sheet.yearImage(spec, kind).catch(() => "");
    this.makeEnd();
    const file = `pianke-${year}-${kind}.png`, canShare = !!(sheet.canSendImage && sheet.canSendImage());
    // 貼文文字：這一年的幾個數字＋個人頁連結，跟圖片一起分享出去；可以自己改。平均分數寫明是「我給的」，免得被當成片子的評分
    const avg = rated.length ? (rated.reduce((a, e) => a + e.s, 0) / rated.length).toFixed(1) : "";
    const autoText = [
      `${year} 年我看了 ${es.length} 部電影 🎬`,
      avg ? `⭐ 我給的平均 ${avg} 分` : "",
      genre ? `🎞 最常看的類型：${genre}片` : "",
      giftN ? `🎁 收了 ${giftN} 件特典` : "",
      top.length ? `🏆 年度最愛：《${top[0].title}》` : "",
    ].filter(Boolean).join("\n") + `\n\n${shareable ? "我的個人頁" : "用片刻記錄你看的電影"} 👉 ${spec.link}\n#片刻 #${year}年度回顧`;
    const text0 = this.yearText[year] !== undefined ? this.yearText[year] : autoText;
    const textOf = (v: Record<string, string>) => { const t = String(v && v.yt !== undefined ? v.yt : text0).trim(); if (t !== autoText) this.yearText[year] = t; return t; };
    const send = (save: boolean) => async (v: Record<string, string>) => {
      const t = save ? "" : textOf(v);
      if (t) Pasteboard.copy(t); // 臉書、IG 不收外面帶進去的文字：先複製好，進去貼上就行
      else textOf(v);
      const r = await sheet.sendImage(url, file, save, t);
      if (r !== "fail") useEvent("yshare");
      if (r === "saved") await this.ui.toast(save || !t ? "已存成圖片檔" : "已存成圖片檔，貼文文字已複製"); else if (r === "fail") await this.ui.toast("圖片沒有產生成功，再試一次");
      else if (r === "shared" && t) await this.ui.toast("貼文文字已複製，沒帶進去的話貼上就好");
    };
    return (
      <Page title="年度回顧" subtitle={`${year} 年・${es.length} 部`} onBack={() => this.back()}>
        {years.length > 1 ? <Chips scroll>{years.map((y) => <Chip label={`${y}`} muted={y !== year} onTap={() => { this.yearPick = y; }} />)}</Chips> : null}
        {this.yearModeSeg()}
        {undated ? this.undatedBar(undated) : null}
        <Seg active={kind} items={[{ id: "story", label: "限時動態（9:16）" }, { id: "post", label: "貼文（4:5）" }]} onPick={(id) => { this.yearKind = id === "post" ? "post" : "story"; }} />
        <Section hint={[shareable ? "右下角的 QR Code 會連到你的個人頁。" : "個人頁沒有公開，QR Code 只會連到片刻首頁；到設定公開個人頁，別人掃了才看得到你的個人頁。", "「今年最愛」不會放你設成只有自己看得到的片。海報來自 TMDB。"].filter(Boolean).join("")}>
          {url ? <div class={"yr-pv " + kind}><img src={url} alt={`${year} 年度回顧圖`} /></div> : <Note kind="warn" text="圖片沒有產生成功，回上一頁再進來試一次。" />}
          {/* 按鈕在圖的下面排成一列；預覽圖的高度照螢幕縮小，讓圖和按鈕在同一個畫面裡看得到，不用往下滑 */}
          {url ? (
            <div class="yr-btns">
              {canShare ? <Button label="分享" onTap={send(false)} /> : null}
              <Button kind="secondary" label="複製文字" onTap={async (v: Record<string, string>) => { Pasteboard.copy(textOf(v)); await this.ui.toast("已複製貼文文字"); }} />
              <Button kind="secondary" label="儲存圖片" onTap={send(true)} />
            </div>
          ) : null}
          {url ? (
            <div class="yr-txt">
              <span class="cm-taghead">貼文文字（可以改）</span>
              <textarea class="fb-area" name="yt" rows="7" maxlength="400" aria-label="貼文文字">{esc(text0)}</textarea>
              <div class="yr-tip">{canShare ? "按「分享」會連同圖片一起帶出去，並自動複製：X、Threads、LINE 會直接帶入；臉書和 Instagram 不收外面帶的文字，進去長按貼上就好。" : "這個瀏覽器不能直接分享圖片：先「儲存圖片」、「複製文字」，再到要發文的地方貼上。"}</div>
            </div>
          ) : null}
        </Section>
      </Page>
    );
  }
  /** 特典收藏牆：不給暱稱 = 自己的 */
  giftSeen: { name: string; list: Gift[] } | null = null; // 正在看的那個人的特典：同一頁重畫（換排法、接著畫）不重讀
  giftLimit = GIFT_PAGE; // 特典清單先畫幾件（快滑到底才接著畫）
  openGifts(name: string, film = ""): void { this.giftSeen = null; this.giftLimit = GIFT_PAGE; this.go(() => this.giftsView(name, film), "讀取特典…"); }
  async giftsView(name: string, film = ""): Promise<string> {
    let list: Gift[] = [], failed = "";
    try { const seen = this.giftSeen && this.giftSeen.name === name ? this.giftSeen : null; list = !name ? await this.myGifts(!seen) : seen ? seen.list : (await social<{ list: Gift[] }>("gifts", { name })).list || []; this.giftSeen = { name, list }; } catch (e) { failed = String((e as Error)?.message || e); }
    // film：只看這一部片的（從電影頁點某個人的「特典 N 件」進來）：列品項和有填的領取影城
    if (film) {
      const fk = dataKey(film), mine = list.filter((g) => g.k === fk);
      return (
        <Page title="特典" subtitle={[name, `《${film}》`].filter(Boolean).join("・")} onBack={() => this.back()} right={!name && !failed ? <button class="bar-save" onTap={() => this.openGiftForm(film)}>記特典</button> : undefined}>
          {failed ? <Section><Note kind="warn" text={failed} /></Section> : !mine.length ? <Section><Empty icon="🎁" text="這部片沒有看得到的特典紀錄" /></Section> : (
            <Section title={`${mine.length} 件`}><div class="gl-list">{mine.map((g) => this.giftRow(g, name, false))}</div></Section>
          )}
          {name && !failed ? <Section><Item icon="🎁" title={`看 ${name} 的全部特典`} onTap={() => this.openGifts(name)} /></Section> : null}
          {mine.length ? <p class="hint">縮圖是電影配圖（來自 TMDB）或自己拍的照片。</p> : null}
        </Page>
      );
    }
    // 排序：收到日期（沒填的用加入那一天）、加入時間、片名，各有正反兩個方向；依日期排的照年份分段，依片名排的不分段。選的排法記在這台
    const sort = GIFT_SORTS.find((o) => o.id === this.settings.giftSort) || GIFT_SORTS[0], dir = sort.id.endsWith("-") ? -1 : 1, by = sort.id.slice(0, -1);
    const addDay = (g: Gift) => new Date(g.at + 8 * 3600e3).toISOString().slice(0, 10), day = (g: Gift) => (by === "got" && g.d) || addDay(g);
    const sorted = list.slice().sort((a, b) => dir * (by === "title" ? a.title.localeCompare(b.title, "zh-Hant") || a.at - b.at : by === "got" ? day(a).localeCompare(day(b)) || a.at - b.at : a.at - b.at));
    const yearOf = (g: Gift) => (by === "title" ? "" : day(g).slice(0, 4));
    const years: { y: string; items: Gift[] }[] = [];
    for (const g of sorted.slice(0, this.giftLimit)) { const y = yearOf(g); const grp = years.find((x) => x.y === y); if (grp) grp.items.push(g); else years.push({ y, items: [g] }); }
    const add = () => this.openPicker({ gift: true });
    return (
      <Page title={name ? "特典" : "我的特典"} subtitle={name || undefined} onBack={() => { this.filt = ""; this.back(); }} right={!name && !failed ? <button class="bar-save bar-wide" onTap={add}>＋ 記特典</button> : undefined}>
        {failed ? <Section><Note kind="warn" text={failed} /></Section> : !list.length ? (
          <div class="group"><p class="rec-none">{name ? "還沒記過特典。" : <><b>還沒記過特典。</b>看電影拿到的海報、小卡，都可以記在這裡。</>}</p></div>
        ) : <>
          {list.length > 1 ? this.filtBar([{ id: "gsort", text: sort.label, on: false, menu: GIFT_SORTS.map((o) => ({ label: o.label, on: o.id === sort.id, onTap: () => { this.settings.giftSort = o.id; this.giftLimit = GIFT_PAGE; saveSettings(this.settings); } })) }]) : null}
          {years.length > 1 ? <p class="hint gl-n">共 {list.length} 件</p> : null}
          {years.map((grp) => (
          <Section title={grp.y ? `${grp.y} 年・${sorted.filter((x) => yearOf(x) === grp.y).length} 件` : undefined}>
            <div class="gl-list">{grp.items.map((g) => this.giftRow(g, name))}</div>
          </Section>
          )).join("")}
          {sorted.length > this.giftLimit ? <button class="auto-more" onTap={() => { this.giftLimit += GIFT_PAGE * 2; }}>{`讀取中…已顯示 ${this.giftLimit}／${sorted.length} 件`}</button> : null}
        </>}
        {list.length ? <p class="hint">縮圖是電影配圖（來自 TMDB）或自己拍的照片。</p> : null}
      </Page>
    );
  }
  /** 記特典／編輯特典（使用者定的，2026-12）：類型（必選）→ 海報尺寸 → 領取日期 → 領取影城 → 配圖（選配圖原地展開海報牆、上傳照片）→ 更多（名稱、影廳版本）。
   *  新增時可以一次選好幾張圖（同一場拿到好幾款），每張各記一件；編輯只能選一張。海報牆按了「選配圖」才去讀 */
  async giftFormView(title: string, opts: GiftOpts = {}): Promise<string> {
    if (!signedIn()) return (
      <Page title="記特典" subtitle={`《${title}》`} onBack={() => this.back()}>
        <Section hint="記下拿到的海報、小卡，會收在你的個人頁。"><div class="lg-login"><span>登入後可以記特典</span><button class="lg-pillbtn" onTap={() => this.recLogin()}>{LOGIN()}</button></div></Section>
      </Page>
    );
    await dataReady();
    const g = opts.edit || null, k = g ? g.k : dataKey(title, opts.release);
    const dkey = k + "#" + (g ? g.id : "");
    if (!this.giftDraft || this.giftDraft.key !== dkey) {
      const d: GiftDraft = { key: dkey, imdb: "", wall: [], err: "", tmdb: 0, keep: null, shared: [], own: {}, load: "", fail: "", why: 0, open: false, more: !!(g && (g.name || g.hall)) };
      // 改自己上傳的照片：先問那張現在有沒有分享（讀不到就當不知道，存的時候不動它）
      // 別台剛改過這一件的話，先換成最新的內容（送出時是整件送，拿舊的會蓋掉）
      if (g) { const now = await this.myGifts(true).catch(() => null), x = now && now.find((y) => y.id === g.id); if (x) Object.assign(g, x); }
      if (g && giftMine(g.img)) d.own = ((await social<{ own: Record<string, boolean> }>("gift-shared", { m: k }).catch(() => null)) || { own: {} }).own || {};
      this.giftDraft = d;
    }
    const d = this.giftDraft, kp = d.keep;
    /** 展開海報牆（第一次按「選配圖」、或讀失敗按「再試一次」）：認出是哪一部、讀 TMDB 的海報和大家分享的照片。填到一半的照樣留著 */
    const loadWall = async (fresh = false) => {
      d.load = "ing"; d.err = "";
      const sh = social<{ list: { url: string; name: string }[]; own: Record<string, boolean> }>("gift-shared", { m: k }).catch(() => null);
      if (!d.imdb) d.imdb = await filmImdbId(title, opts.release).catch(() => "");
      if (d.imdb) { try { const w = await giftWallInfo(d.imdb, fresh); d.wall = w.list; d.tmdb = w.tmdb; } catch (e) { d.err = String((e as Error)?.message || e); } }
      const r = await sh;
      if (r) { d.shared = r.list || []; d.own = { ...(r.own || {}), ...d.own }; }
      d.load = "ok";
    };
    // 預先帶好的值：編輯就是原本那件；新增時照這次看過的（從記一筆來）、不然照最近一次觀影的日期和影城
    const entry = g ? null : await this.myEntry(k), last = viewingsOf(entry)[0];
    const day = (x: string) => (/^\d{4}-/.test(x) ? x : ""), cinOf = (l?: string) => (l && /^c\|/.test(l) ? l.slice(2) : "");
    const lastKind = GIFT_KINDS.some((x) => x.id === this.settings.giftKind) ? this.settings.giftKind! : "";
    const base = g ? { kind: g.kind, size: g.size || (g.kind === "poster" ? "unknown" : ""), hall: g.hall || "", name: g.name, cinema: g.cinema, d: g.d, img: g.img }
      : { kind: lastKind, size: "unknown", hall: "", name: "", cinema: opts.join ? opts.cinema || "" : cinOf(last && day(last.seen) ? last.loc : ""), d: opts.join ? day(opts.seen || "") : last ? day(last.seen) : "", img: "" };
    const v0 = kp ? { kind: kp.kind || "", size: kp.size || "unknown", hall: kp.hall || "", name: kp.name || "", cinema: kp.cinema || "", d: kp.d || "", img: kp.img || "" } : base;
    // 尺寸：清單裡有的直接選；自己填的（x:文字）選「其他」並把字放回輸入框
    const cut = (z: string): [string, string] => (z.startsWith(GIFT_SIZE_CUSTOM) ? ["other", z.slice(GIFT_SIZE_CUSTOM.length)] : [z || "unknown", ""]);
    const [sizeB, textB] = cut(base.size), [sizeId, text0] = cut(v0.size), sizeText = kp ? kp.sizeText || "" : text0;
    const own0 = giftMine(base.img), knownOwn = !own0 || base.img in d.own, shareB = !own0 ? "1" : knownOwn ? (d.own[base.img] ? "1" : "0") : ""; // 空的 = 不知道原本有沒有分享：不送、也不替他勾
    const share0 = kp && kp.share ? kp.share : shareB;
    // 有沒有改過：跟打開這頁時的內容比（畫面上的 __gwCan 用同一種寫法比，決定右上角要不要變淡）
    const sig = (x: Record<string, string>) => [x.kind || "", x.kind === "poster" ? x.size || "" : "", x.kind === "poster" && x.size === "other" ? String(x.sizeText || "").trim() : "", x.hall || "", String(x.name || "").trim(), String(x.cinema || "").trim(), x.d || "", x.img || "", /i\.ibb\.co/.test(x.img || "") ? x.share || "" : ""].join("|");
    const sig0 = sig({ ...base, size: sizeB, sizeText: textB, share: shareB });
    const changed = (v: Record<string, string>) => String(v.busy || "0") !== "0" || sig(v) !== sig0;
    const cur0 = { ...v0, size: sizeId, sizeText, share: share0 };
    const can = !!v0.kind && (!g || changed(cur0));
    // 海報照語言分組：先看中文（臺灣）——最可能是在台灣拿到的那一張；沒有就看中文，再沒有就全部。編輯時先停在原本那張圖的那一組
    const sel0 = v0.img.split(",").filter(Boolean); // 已經選的圖（新增可以好幾張）
    const lostSel = sel0.concat(g && g.img ? [g.img] : []).filter((p, i, a) => !giftMine(p) && a.indexOf(p) === i && !d.wall.some((x) => x.p === p)); // 已經選了、但海報牆還沒讀（或 TMDB 換過圖）：照樣留著給他看
    const wall: (WallPoster & { g: string })[] = [...lostSel.map((p) => ({ p, l: "", r: "" } as WallPoster)), ...d.wall].map((x) => ({ ...x, g: wallLang(x) }));
    const langs = WALL_LANGS.map((x) => ({ ...x, n: wall.filter((w) => w.g === x.id).length })).filter((x) => x.n)
      .sort((a, b) => (b.id === "bg" ? 1 : 0) - (a.id === "bg" ? 1 : 0)); // 背景圖（橫的）排在「全部」後面第一個（使用者定的）
    const cur = d.wall.length ? wall.find((x) => x.p === sel0[0] && lostSel.indexOf(x.p) < 0) : undefined;
    const lang0 = kp && kp.lang && d.wall.length && (kp.lang === "all" || langs.some((x) => x.id === kp.lang)) ? kp.lang : cur ? cur.g : langs.some((x) => x.id === "zh-TW") ? "zh-TW" : langs.some((x) => x.id === "zh") ? "zh" : "all";
    // 自己上傳的照片（ImgBB）：已經選的放在最前面，一直顯示（不分海報語言）
    const mine = sel0.concat(g ? [g.img] : [], kp ? String(kp.ups || "").split(",") : []).filter((p, i, a) => giftMine(p) && a.indexOf(p) === i);
    const byOther = (u: string) => d.shared.find((y) => y.url === u), isOwn = (u: string) => !byOther(u) && (u !== base.img || u in d.own);
    const others = d.shared.filter((x) => mine.indexOf(x.url) < 0);
    // 分享出去的照片上寫的是誰：公開帳號寫暱稱，不公開帳號寫「片友」（伺服器 gift-shared 的規則）
    const meNow = this.meNow(), meU = meNow ? meNow.user : null;
    const shareAs = meU && !meU.pub ? "會顯示成「片友」" : "會顯示暱稱";
    const cinData = JSON.stringify(this.cinemas.map((c) => [c.name, [c.city, c.district].filter(Boolean).join(" "), c.aliases || ""]));
    const verb = opts.join ? "加入" : "儲存";
    // 送出前先記下這部片原本有哪幾件：沒收到回應時才分得出其實存進去了沒有，不會存成兩件
    const landed = async (b: GiftBody): Promise<Gift[]> => {
      const now = await this.myGifts(true), ids = d.ids || [];
      return now.filter((y) => y.k === k && ids.indexOf(y.id) < 0 && y.kind === b.kind && (y.name || "") === b.name && (y.cinema || "") === b.cinema && (y.d || "") === b.d && (b.imgs.length ? b.imgs.indexOf(y.img || "") >= 0 : !y.img));
    };
    /** 上一次送的有存進去幾件：那幾件改成現在表單上的樣子（沒改就不動），不重複新增。回傳還沒存的圖，null = 都好了 */
    const settle = async (b: GiftBody): Promise<string[] | null> => {
      const hit = d.sent ? await landed(d.sent) : [];
      if (!hit.length) return b.imgs;
      const left = b.imgs.slice(), odd: Gift[] = [], put: [Gift, string][] = [];
      for (const y of hit) { const i = left.indexOf(y.img || ""); if (i >= 0) put.push([y, left.splice(i, 1)[0]]); else odd.push(y); }
      for (const y of odd) { if (left.length) put.push([y, left.shift()!]); else if (!b.imgs.length && !put.length) put.push([y, ""]); else await social("gift-del", { id: y.id }); }
      const was = d.sent!, same = was.size === b.size && was.hall === b.hall && was.share === b.share && was.kind === b.kind && was.name === b.name && was.cinema === b.cinema && was.d === b.d;
      for (const [y, p] of put) if (!same || (y.img || "") !== p) await social("gift-set", { ...b, imgs: p ? [p] : [], id: y.id });
      d.sent = undefined;
      return left.length ? left : null;
    };
    const save = async (v: Record<string, string>) => {
      if (this.postBusy) return;
      d.keep = v;
      if (!v.kind) { d.why = Date.now(); return; }
      if (String(v.busy || "0") !== "0") { (globalThis as any).__gwWait?.(); return; }
      if (g && !changed(v)) { await this.ui.toast("沒有改任何地方。"); return; }
      const tidy = (x: string) => String(x || "").replace(/\s+/g, " ").trim(), imgs = String(v.img || "").split(",").filter(Boolean);
      const body: GiftBody = { m: k, title, kind: v.kind, size: v.kind !== "poster" ? "" : v.size === "other" && tidy(v.sizeText) ? GIFT_SIZE_CUSTOM + tidy(v.sizeText) : String(v.size || ""), hall: String(v.hall || ""), name: tidy(v.name), cinema: tidy(v.cinema), d: String(v.d || ""), imgs, imdb: d.imdb,
        ...(imgs.length === 1 && imgs[0] === base.img && !knownOwn ? {} : { share: String(v.share ?? "1") === "1" }) };
      if (noteHasContact(body.name) || noteHasContact(body.cinema)) { await this.ui.toast("名稱、影城不能放網址或聯絡方式"); return; }
      this.settings.giftKind = v.kind; saveSettings(this.settings);
      if (opts.join) {
        const src = body.imgs[0] ? giftImg(body.imgs[0], "w185") : "";
        opts.join({ b: body, src, label: [giftLabel({ ...body, name: "" }), body.name].filter(Boolean).join("・") + (body.imgs.length > 1 ? `（${body.imgs.length} 件）` : ""), sub: [/^\d{4}-/.test(body.d) ? this.dayShort(body.d) : "", body.cinema].filter(Boolean).join("・") });
        this.giftDraft = null; this.back();
        return;
      }
      this.postBusy = true; this.busyMark(true); d.fail = "";
      const want = body.imgs.length || 1;
      let r: { added?: boolean; gifts: Gift[] } | null = null, done = false;
      try {
        if (g) r = await social<{ gifts: Gift[] }>("gift-set", { ...body, id: g.id }); // 重送同一件、同樣的內容：不會變成兩件
        else {
          const left = d.sent ? await settle(body) : body.imgs; // 上一次沒收到回應：先重讀，看是不是其實存進去了
          if (!d.sent) d.ids = (await this.myGifts(!d.ids)).filter((y) => y.k === k).map((y) => y.id);
          if (left) { d.sent = { ...body, imgs: left }; r = await social<{ added?: boolean; gifts: Gift[] }>("gift-add", { ...d.sent }); }
        }
        done = true;
      } catch (e) {
        const msg = String((e as Error)?.message || e);
        if (!g && d.sent) { const hit = await landed(d.sent).catch(() => []); done = hit.length > 0 && hit.length >= (d.sent.imgs.length || 1); }
        if (!done) { d.fail = /failed to fetch|load failed|networkerror|network connection/i.test(msg) ? "連不上網路" : msg; this.toTop = true; }
      } finally { this.postBusy = false; this.busyMark(false); }
      if (!done) return;
      this.giftMem = null; this.meMem = null; this.giftDraft = null;
      await Promise.all([this.myGifts(true).catch(() => []), g ? null : this.myDiary(true).catch(() => { this.diaryMem = null; })]); // 回到上一頁時件數就是新的
      this.back();
      await this.ui.toast(g ? "已儲存" : r && !r.gifts.length ? "這張照片已經記過了" : `已記下 ${(d.ids ? ((this.giftMem as Gift[] | null) || []).filter((y) => y.k === k && d.ids!.indexOf(y.id) < 0).length : 0) || want} 件特典${r && r.added ? "，這部片也記進看過了" : ""}`);
    };
    const discard = () => { this.giftDraft = null; this.back(); };
    const leave = (v?: Record<string, string>) => { if (v && changed(v)) { d.keep = v; this.leaveAsk = "gift"; return; } discard(); };
    this.holdFor(() => { const v = formVals(); return this.giftDraft === d && changed(v && v.kind !== undefined ? v : cur0); });
    const seesPriv = !!(entry || (g ? (this.diaryMem ? this.diaryMem.list : []).find((x) => x.k === k) : null) || { priv: 0 }).priv;
    const flash = !!d.why && Date.now() - d.why < 1500, see = !g && !entry && !opts.noSeen && !!this.diaryMem;
    const seeText = (x: string) => `${verb === "加入" ? "存好這一筆" : "儲存"}後，這部片也會記進看過（${x ? this.dayShort(x) : "沒有日期"}）。`;
    const toggleWall = async (v: Record<string, string>) => {
      d.keep = v; d.open = v.wall !== "1";
      if (d.open && d.load !== "ok" && d.load !== "ing") { d.keep.wall = "1"; loadWall().then(() => { d.keep = formVals() || d.keep; return this.redrawSoon(); }).catch(() => undefined); }
    };
    const pick = `__gwTap(this,${g ? 1 : 0})`;
    const tile = (p: string, cls: string, lang: string, on: boolean, show: boolean, inner: string, aria: string) => <button type="button" class={"gw-i" + cls + (on ? " on" : "")} data-p={p} data-g={lang} aria-pressed={on ? "true" : "false"} style={show ? undefined : "display:none"} onclick={pick} aria-label={aria}>{inner}</button>;
    return (
      <Page title={g ? "編輯特典" : "記特典"} subtitle={`《${title}》`} noTabs onBack={leave} right={<button class={"bar-save" + (can ? "" : " off")} onTap={save}>{verb}</button>}>
        {this.leaveDlg("gift", { title: opts.join ? "要加入嗎？" : "要儲存嗎？", text: opts.join ? "現在離開的話，這件特典不會加進這一筆。" : "現在離開的話，這次填的內容不會存。", ok: verb, onOk: save, no: "不存了", onNo: discard, stay: "繼續修改" })}
        {d.fail ? <p class="hint why" role="alert">沒存成功（{esc(d.fail.replace(/。$/, ""))}），再按一次儲存。</p> : null}
        {opts.join ? <p class="hint">{opts.seen && opts.cinema ? "日期和影城照這次看過的帶入，可以改。" : opts.seen && /^\d{4}-/.test(opts.seen) ? "日期照這次看過的帶入，可以改。" : ""}按「加入」先放進這一筆，回上一頁一起存。</p> : null}
        {see ? <div class="gw-see"><p id="gw-see" data-t={seeText("").replace("沒有日期", "%")}>{seeText(day(v0.d))}</p></div> : null}
        <div class="group gw-form nt-form" id="gw-form" data-edit={g ? "1" : undefined} data-sig={sig0} data-hold={changed(cur0) ? "1" : undefined}>
          <div>
            {this.giftChoice("類型（必選）", "kind", GIFT_KINDS.map((x) => ({ id: x.id, label: x.label, icon: giftIcon(x.id) })), v0.kind)}
            <p class={"gw-why" + (flash ? " hint why flash" : "")} id="gw-why" data-jump={flash ? `gw-${d.why}` : undefined} role={flash ? "alert" : undefined} style={v0.kind ? "display:none" : undefined}>選一種才能{verb}。</p>
          </div>
          <div id="gw-size" style={v0.kind === "poster" ? undefined : "display:none"}>
            {this.giftChoice("海報尺寸", "size", GIFT_SIZES.slice().sort((a, b) => (b.id === "unknown" ? 1 : 0) - (a.id === "unknown" ? 1 : 0)), sizeId)}
            <input class="field gw-sz" id="gw-sz" name="sizeText" maxlength="12" autocomplete="off" value={sizeText} oninput="__gwCan()" placeholder="自己填尺寸（例如 30×42 公分），可以不填" aria-label="其他尺寸" style={sizeId === "other" ? undefined : "display:none"} />
          </div>
          <div class="gw-rows">
            <div class="gw-r"><span>領取日期</span><div class="gw-rv">{this.dateRow("d", v0.d, "領取日期", true)}</div></div>
            {/* 領取影城：打幾個字就在下面列出符合的分店（片刻自己的影城清單，帶縣市）。清單裡沒有的（影展、活動）照樣可以自己打 */}
            <div class="gw-r"><span>領取影城</span>
              <div class="gw-rv"><input class="field" name="cinema" maxlength="30" autocomplete="off" value={v0.cinema} placeholder="選填，搜尋影城" aria-label="領取影城" data-list={cinData} oninput="__cinSug(this);__gwCan()" onfocus="__cinSug(this)" /></div>
            </div>
            <div class="sg gw-sg" id="gw-sug" />
          </div>
          <input type="hidden" id="gw-img" name="img" value={v0.img} />
          <input type="hidden" id="gw-ups" name="ups" value={mine.filter(isOwn).join(",")} />
          <input type="hidden" id="gw-busy" name="busy" value="0" />
          <input type="hidden" id="gw-lang-v" name="lang" value={d.wall.length ? lang0 : ""} />
          <input type="hidden" id="gw-open" name="wall" value={d.open ? "1" : ""} />
          <input type="hidden" id="gw-more-v" name="more" value={(kp ? kp.more === "1" : d.more) ? "1" : ""} />
        </div>
        <section class="sec">
          <h2 class="sec-title">配圖（選填）</h2>
          <div class={"group gw-pics" + (d.open ? " open" : "")} id="gw-wrap" data-k={v0.kind}>
            <div class="gw-two">
              <button type="button" class="gw-bt" aria-expanded={d.open ? "true" : "false"} onTap={toggleWall}>{lucide("image", 17)}選配圖<i class={"cv ar " + (d.open ? "u" : "d")} aria-hidden="true" /></button>
              <label class="gw-bt gw-up" data-pick={pick} data-m={k} data-one={g ? "1" : undefined}>{lucide("camera", 17)}<span id="gw-upt">上傳照片</span>
                <input type="file" accept="image/*" multiple={g ? undefined : true} onchange="__gwUp(this)" aria-label="上傳自己拍的照片" />
              </label>
            </div>
            {d.open ? (
              <div class="gw-tmdb">
                {d.load !== "ok" ? <div class="gw-tip">讀取中…</div> : d.err ? <div class="gw-tip gw-bad"><span>圖片暫時讀不到，可以先不選圖。</span><button type="button" onTap={async (v: Record<string, string>) => { d.keep = v; await loadWall(); d.keep = formVals() || v; }}>再試一次</button></div> : d.wall.length ? (
                  <div class="gw-lang">
                    <span class="gw-lab">海報語言</span>
                    <div class="gw-langs" id="gw-langs" role="radiogroup" aria-label="海報語言">
                      {[{ id: "all", t: "全部", n: wall.length }, ...langs.map((x) => ({ id: x.id, t: x.label, n: x.n }))].map((x) => (
                        <button type="button" role="radio" class={"gw-l" + (x.id === lang0 ? " on" : "")} aria-checked={x.id === lang0 ? "true" : "false"} data-g={x.id} onclick="__gw(this.getAttribute('data-g'))">{esc(x.t)}<i>{x.n}</i></button>
                      ))}
                    </div>
                    {/* 選中的語言在窄螢幕可能被擠到右邊看不到：畫好後把那一排捲到它 */}
                    <img class="gw-scr" alt="" aria-hidden="true" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" onload="var l=document.getElementById('gw-langs'),o=l&&l.querySelector('.on');if(o){var a=l.getBoundingClientRect(),r=o.getBoundingClientRect();if(r.right>a.right)l.scrollLeft+=r.left-a.left-(a.width-r.width)/2;}this.remove()" />
                  </div>
                ) : <div class="gw-tip">{!d.imdb ? "認不出這部片是資料庫裡的哪一部，沒辦法列出海報。" : "這部片在 TMDB 上還沒有海報圖。"}可以自己拍一張上傳，或不選圖。</div>}
              </div>
            ) : null}
            {d.open ? <div class="gw-tip gw-cardtip">小卡在 TMDB 上沒有圖，可以自己拍一張上傳。</div> : null}
            <div class="gw-n" id="gw-n" aria-live="polite">{sel0.length > 1 ? `已選 ${sel0.length} 張，會記成 ${sel0.length} 件` : ""}</div>
            <div class="gw" id="gw" data-g={lang0}>
              {mine.map((p) => { const o = byOther(p); return tile(p, " mine" + (isOwn(p) ? " own" : ""), "mine", sel0.indexOf(p) >= 0, true, <><img src={p} alt="" loading="lazy" /><span class="gw-mine">{esc(o ? `${o.name || "片友"} 拍的` : isOwn(p) ? "我的照片" : "上傳的照片")}</span></>, o ? `${o.name || "片友"} 拍的照片` : isOwn(p) ? "我的照片" : "上傳的照片"); })}
              {others.map((x) => tile(x.url, " mine", "mine", false, true, <><img src={x.url} alt="" loading="lazy" /><span class="gw-mine">{esc(`${x.name || "片友"} 拍的`)}</span><span class="gw-flag" role="button" aria-label="檢舉這張照片" onclick="event.stopPropagation();__gwRep(this.parentNode)">{lucide("flag", 14)}</span></>, `${x.name || "片友"} 拍的照片`))}
              {wall.map((x) => tile(x.p, x.b ? " bg" : "", x.g, sel0.indexOf(x.p) >= 0, lang0 === "all" || x.g === lang0 || lostSel.indexOf(x.p) >= 0, <img src={giftImg(x.p, x.b ? "w500" : "w342")} alt="" loading="lazy" />, x.b ? "這張背景圖" : "這張海報"))}
            </div>
            {/* TMDB 上真的沒有那一張：海報是大家補上去的。連到那部片的海報頁（停在上面選的語言），登入 TMDB 後自己補；補完回來按重新整理就選得到 */}
            {d.open && d.load === "ok" && d.imdb && !d.err ? (
              <div class="gw-tm">
                <span>找不到那一張？</span>
                {d.tmdb ? <button type="button" onTap={async (v: Record<string, string>) => { d.keep = v; await Safari.open(tmdbPosterPage(d.tmdb, String(v.lang || "zh-TW"))); }}>到 TMDB 補海報<i class="cv ar r" aria-hidden="true" /></button> : null}
                <button type="button" onTap={async (v: Record<string, string>) => {
                  d.keep = v; const n = d.wall.length;
                  await loadWall(true); d.keep = formVals() || v;
                  await this.ui.toast(d.err ? "圖片暫時讀不到，請再試一次" : d.wall.length > n ? `多了 ${d.wall.length - n} 張` : "沒有新的海報（剛補上的要等 TMDB 處理，幾分鐘後再試）");
                }}>重新整理</button>
              </div>
            ) : null}
            <label class="gw-share" id="gw-share-row" style={mine.some((p) => sel0.indexOf(p) >= 0 && isOwn(p)) ? undefined : "display:none"}>
              <input type="checkbox" checked={share0 === "1" ? true : undefined} onchange="this.nextElementSibling.value=this.checked?'1':'0';__gwCan()" />
              <input type="hidden" id="gw-share" name="share" value={share0} />
              <span>讓記這部片特典的片友也能選用這張照片（{shareAs}）</span>
            </label>
          </div>
          {d.open ? <p class="hint">{g ? "" : "同一場拿到好幾款可以一次選起來，每張各記一件。"}海報圖來自 TMDB；上傳的照片存在 ImgBB，只當特典的圖。</p> : null}
        </section>
        <div class={"group gw-moreg" + ((kp ? kp.more === "1" : d.more) ? " open" : "")} id="gw-moreg">
          <button type="button" class="item tap gw-moreb" aria-expanded={(kp ? kp.more === "1" : d.more) ? "true" : "false"} onclick="var g=this.parentNode,o=g.classList.toggle('open');this.setAttribute('aria-expanded',o?'true':'false');document.getElementById('gw-more-v').value=o?'1':''"><div class="body"><div class="title">更多</div></div><span class="right">名稱、影廳版本</span><i class="cv d" aria-hidden="true" /></button>
          <div class="gw-form nt-form gw-morec">
            <label class="gw-r"><span>名稱</span><span class="gw-rv"><input class="field" name="name" maxlength="30" autocomplete="off" value={v0.name} oninput="__gwCan()" placeholder="選填，例：第二彈" /></span></label>
            {this.giftChoice("影廳版本（選填）", "hall", GIFT_HALLS, v0.hall)}
          </div>
        </div>
        <p class="hint">{opts.join ? "特典跟著這一筆的「誰看得到」。" : `特典跟著這部片在個人頁的設定：現在是${seesPriv ? "只有自己看得到" : meU ? (meU.pub ? "公開" : "不公開（只有追蹤你的片友看得到）") : meNow ? "只有自己看得到（還沒取暱稱）" : "照你的帳號設定"}。`}</p>
        <div class="lg-pill" role="status">儲存中…</div>
      </Page>
    );
  }
  /** 我的紀錄：一部片的全部（使用者定的，2026-12）。片子列＋四顆按鈕（跟電影頁評分卡同一個元件）→ 每一次觀影（同一天領的特典縮排在下面）→ 貼文 → 特典 → 誰看得到 */
  async entryView(title: string, known?: DiaryEntry): Promise<string> {
    await dataReady();
    const k = known ? known.k : dataKey(title);
    const e = (await this.myEntry(k)) || (this.diaryMem ? null : known) || null;
    const lost = !this.diaryMem || (!e && this.diaryErr) || (!e && this.diaryMore && !this.diaryMiss[k]); // 沒讀到，不是沒有
    const allGifts = lost ? null : await this.myGifts().catch(() => null);
    if (!this.pageRoute) { const id = fidKnown(title); this.pageRoute = `m=${encodeURIComponent(title)}${id ? `&i=${id}` : ""}&rec=1`; } // 換新版後開回這一頁
    if (lost || !allGifts)
      return (
        <Page title="我的紀錄" subtitle={`《${title}》`} onBack={() => this.back()}>
          <div class="group"><div class="disc-st"><span>暫時讀不到這部片的紀錄</span><button class="lg-pillbtn" onTap={async () => { delete this.diaryMiss[k]; await this.myDiary(true).catch(() => []); }}>再試一次</button></div></div>
        </Page>
      );
    const mineGifts = allGifts.filter((g) => g.k === k);
    this.pageOfEntry = `${this.stack.length}|${k}`;
    const notes = await loadNotes(title).catch(() => notesCached(title) || null);
    const all = notes ? notes.notes : [];
    const posts = all.filter((n) => n.mine && !n.r && !n.del).sort((x, y) => y.at - x.at || y.id - x.id);
    const kidsOf = (id: number): number => all.filter((n) => n.r === id).reduce((sum, c) => sum + (c.del || (c.hidden && !c.mine) ? 0 : 1) + kidsOf(c.id), 0);
    const toNotes = (n?: ReviewNote) => { this.noteReset(); if (n) this.noteFocus = { x: n.x, at: Date.now() }; this.go(() => this.notesView(title), "讀取貼文…"); };
    const cm = communityCached(title) || undefined, vote = this.voteSt[communityKey(title)];
    if (!cm && this.rateIsOpen(title)) this.late = [...(this.late || []), communityStats(title).catch(() => null)]; // 展開了評分才要「看完的感覺」：讀好再補上
    const score = e ? e.s : 0;
    const unrate = async () => {
      this.rateClose();
      try { await communityVote(title, 0); } catch (err) { await this.ui.toast(String((err as Error)?.message || err)); return; }
      dropNotesCache(title); this.postsDirty();
      await this.myDiary(true).catch(() => []);
      const left = !!this.diaryMem && !!(await this.myEntry(k));
      if (!left && this.diaryMem) this.back();
      await this.ui.toast(left ? "已取消評分" : "這部片已經從看過裡消失。");
    };
    const thumb = await this.diaryThumbs([{ k, title } as DiaryEntry]);
    const vs = viewingsOf(e);
    // 第二行跟記一筆同一套找法（postFilmInfo），兩邊看到的年份、類別、片長才會一樣
    const info = await Promise.race([this.postFilmInfo(title).catch(() => null), sleep(4000).then(() => null)]);
    const meta = info ? this.filmMeta(title, info) : "", release = info ? info.release : "";
    // 特典照領取日期放到同一天的那一次下面（只是顯示）；一天看兩場的放在比較近的那一次
    const at = (g: Gift) => (g.d ? vs.findIndex((v) => v.seen === g.d) : -1);
    const rest = mineGifts.filter((g) => at(g) < 0);
    const me = this.meNow(), shy = !!(me && me.user && !me.user.pub), named = !!(me && me.user);
    const setPriv = async (on: boolean, undo: boolean) => {
      let why = "";
      const r = (await this.saveWatch(title, { priv: on }, "", (msg) => { why = msg; })) || (await this.entrySure(k).catch(() => null)); // 沒收到回應：重讀，照伺服器現在的設定顯示
      if (!r) { await this.ui.toast(`沒有改成${/failed to fetch|load failed|networkerror|network connection/i.test(why) || !why ? "（連不上網路）" : `（${why.replace(/。$/, "")}）`}，請再按一次`); return; }
      this.postsDirty();
      if (!!r.priv !== on) { await this.ui.toast("沒有改成，請再按一次"); return; }
      const say = on ? "已設成只有自己看得到" : shy ? "已改回只有追蹤你的片友看得到" : "已改回公開";
      if (undo) await this.ui.toastAct(say, "復原", () => { setPriv(!on, false).then(() => this.redrawSoon()).catch(() => undefined); }); else await this.ui.toast("已復原");
    };
    const empty = (t: string) => <div class="group"><p class="rec-none">{t}</p></div>;
    return (
      <Page title="我的紀錄" subtitle={`《${title}》`} onBack={() => this.back()}>
        {!e && mineGifts.length ? <Note text="這部片目前只記了特典，不在看過裡。" /> : null}
        <div class="group rec-top">
          <div class="item tap lg-film" role="button" aria-label={`《${title}》，開電影頁`} onTap={() => this.openTitle(title, e ? e.fid : undefined)}>
            <span class="en-poster p44">{this.posterBox(title, thumb(k))}</span>
            <div class="body"><div class="title">{esc(title)}</div>{meta ? <div class="sub">{esc(meta)}</div> : null}</div>
            <i class="cv r chev" aria-hidden="true" />
          </div>
          <div class="cm">
            {this.fourActs(title, { s: vote && vote.st === "saving" ? vote.s : score, again: viewAgain(vs), release })}
            {this.ratePanel(title, { c: cm, e, s: score, posts: posts.length, release, unrate })}
          </div>
        </div>
        <section class="sec">
          <h2 class="sec-title">{vs.length > 1 ? `觀影紀錄（${vs.length} 次）` : "觀影紀錄"}</h2>
          {vs.length ? (
            <div class="group">{vs.map((v, i) => { const t = this.viewLine(v, e, i === 0); return (
              <>
                <Item title={t.title} subtitle={t.sub} onTap={() => this.openView(title, i)} />
                {mineGifts.filter((g) => at(g) === i).map((g) => this.giftSub(g))}
              </>
            ); })}</div>
          ) : empty("還沒記哪一天看的。")}
          <p class="hint">填了日期才會算進年度回顧。</p>
        </section>
        <section class="sec">
          <h2 class="sec-title">{posts.length ? `貼文（${posts.length}）` : "貼文"}</h2>
          {/* 跟討論區、動態、個人頁同一張貼文卡 */}
          {posts.length ? <div class="po-list">{posts.map((n) => { const c = kidsOf(n.id), anon = !n.by; return this.postCardU({
            mark: `e:${k}:${n.id}`, cls: "in",
            by: n.by || null, f1: !!n.f1, mine: true, anon, lock: !!(e && e.priv), at: n.at, ed: !!n.ed, sp: !!n.sp, s: score || n.s,
            meta: this.viewMeta(n.en),
            body: this.postBody(n.x, true, () => undefined),
            photos: n.im && n.im.length ? this.photoGrid(n.im, true) : "",
            warn: n.hidden ? "這則被多人檢舉，目前別人看不到。" : "",
            vote: { n: n.p || 0, off: true, up: () => undefined, down: () => undefined },
            talk: { n: c, onTap: () => toNotes(n) },
            share: IS_WEB && !n.sp && !n.hidden ? this.postShare(title, n, { anon }) : "",
            menu: this.postMenuItems({ title, id: n.id, x: n.x, mine: true, sp: !!n.sp, kids: c }),
          }); })}</div>
            : !notes ? <div class="group"><div class="disc-st"><span>貼文暫時讀不到</span><button class="lg-pillbtn" onTap={() => { dropNotesCache(title); }}>再試一次</button></div></div> : empty("還沒發貼文。")}
        </section>
        {mineGifts.length ? (
          <section class="sec">
            <h2 class="sec-title">{!rest.length ? `特典（${mineGifts.length}）` : rest.length < mineGifts.length ? `其他特典（${rest.length}）` : `特典（${rest.length}）`}</h2>
            {rest.length ? <div class="group"><div class="gf-grid">{rest.map((g) => this.giftTile(g, false, true))}</div></div> : empty("都列在上面的觀影紀錄裡。")}
          </section>
        ) : null}
        <section class="sec">
          <h2 class="sec-title">誰看得到</h2>
          {e ? <div class="group"><Item title="只有自己看得到" sw={!!e.priv} chevron={false} onTap={() => setPriv(!e.priv, true)} /></div> : null}
          {e ? <p class="hint">{`${e.priv ? "" : "打開後，"}個人頁和動態不顯示這部片。貼文仍會出現在討論區，名字顯示「匿名」；分數照樣算進平均。${shy ? "你的帳號不公開，看過和特典本來就只有追蹤你的片友看得到。" : ""}`}</p>
            : <p class="hint">{mineGifts.length ? `特典跟著你的帳號設定：現在是${named ? (shy ? "不公開（只有追蹤你的片友看得到）" : "公開") : "只有自己看得到（還沒取暱稱）"}。` : ""}先評分或記看過，才能設成只有自己看得到。</p>}
        </section>
        {this.cardDlgs(title)}
      </Page>
    );
  }
  pageOfEntry = ""; // 「我的紀錄」是第幾頁、哪一部片（刪到整列消失時一起離開）
  /** 我的紀錄：縮排在那一次觀影下面的特典 */
  giftSub(g: Gift): string {
    const src = giftImg(g.img, "w185"), label = giftLabel(g);
    return (
      <button class="item tap rec-gift" aria-label={`特典：${label}`} onTap={() => this.go(() => this.giftDetailView(g, ""), "讀取中…")}>
        <span class="rec-gift-l">特典</span>
        {src ? <img class="rec-gift-i" src={src} alt="" loading="lazy" /> : <span class="rec-gift-i" aria-hidden="true">{lucide(giftIcon(g.kind), 16)}</span>}
        <div class="body"><div class="title">{esc(label)}</div></div><i class="cv r chev" aria-hidden="true" />
      </button>
    );
  }
  /** 管理員：審核使用者回報的電影類別。把相同的勾選組聚在一起、數人頭，可以套用某一組或忽略 */
  async adminGenreView(): Promise<string> {
    const sy = this.sync();
    type Rep = { m: string; n: number; title?: string; override: number[]; reports: { g: number[]; n: number; src?: string; tid?: number; tp?: string; more?: ReportMore }[] };
    let list: Rep[] = [], failed = "";
    try { list = (await sy.admin({ op: "genres" })).list || []; } catch (e) { failed = String((e as Error)?.message || e); }
    const act = (body: Record<string, unknown>, done: string, title?: string, g?: number[], p?: string, im?: IdentOver) => async () => { try { await sy.admin(body); if (title && g) noteGenreOver(title, g, p, im); await this.ui.toast(done); this.go(() => this.adminGenreView(), "讀取中…"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } };
    const names = (g: number[]) => g.map((c) => GENRES[c]).filter(Boolean).join("・") || "（清空）";
    // 這部片目前在 App 裡顯示的類別（已核可的優先，其次是 TMDB 自動對到的）：審核時拿來對照
    const nowOf = await Promise.all(list.map((r) => (r.override.length ? Promise.resolve(genreNames(r.override)) : r.title ? movieGenres(r.title).catch(() => [] as string[]) : Promise.resolve([] as string[]))));
    // 這部片目前的海報（有的話）：決定要不要按「＋海報」時對照用
    const curPoster = await Promise.all(list.map((r) => (r.title ? Promise.race([moviePoster(r.title).catch(() => ""), sleep(1500).then(() => "")]) : Promise.resolve(""))));
    return (
      <Page title="類別回報" subtitle="管理員專區" onBack={() => this.back()}>
        {failed ? <Note kind="warn" text={failed} /> : !list.length ? <Note text="目前沒有待審的類別回報。" /> : (
          <Section hint="每一筆會列出使用者選的是 TMDB 的哪一部（海報、片名、年份），點「在 TMDB 查看」可以核對是不是同一部片。標「＋」的是會多出來的類別、劃掉的是會拿掉的。「套用」把這部片改成那一組；「整部套用」是認定這部片就是那一部：類別、海報、三大評分（IMDb、番茄、爆米花）都照它（這部片沒海報、沒評分，或配到別部片時用；請先點「在 TMDB 查看」確認）；「忽略」清掉回報、不改類別。標「照 IMDb」的是從 IMDb 找的片：「整部套用」照回報選的（簡介、演員照 TMDB 或只用 IMDb）、上映日、片長一起認定。回報裡填的片長、上映日只有「整部套用」才會套用。">
            <div class="nt-list">{list.map((r, i) => {
              const cur = nowOf[i];
              return (
                <div class="nt">
                  <div class="nt-head"><span class="en-title">{esc(r.title || r.m)}</span><span class="nt-score">{r.n} 筆回報</span></div>
                  <div class="nt-meta gr-now">{curPoster[i] ? <img class="gr-poster now" src={curPoster[i]} alt="" loading="lazy" /> : null}<span>目前的海報：{curPoster[i] ? "左邊這張" : "沒有"}</span></div>
                  <div class="nt-meta">目前：{cur.length ? esc(cur.join("・")) + (r.override.length ? "（管理員核可的）" : "") : "還沒有類別"}</div>
                  {r.reports.map((rep) => {
                    const want = rep.g.map((c) => GENRES[c]).filter(Boolean);
                    const gone = cur.filter((nm) => want.indexOf(nm) < 0);
                    const im = String(rep.src || "").match(/^IMDb (tt\d{6,10})｜(.*)$/); // 從 IMDb 找的那一部
                    const mo = rep.more || {};
                    const via = im ? (mo.via === "t" && rep.tid ? "t" : "i") : "";
                    const moreLine = [im ? (via === "t" ? "簡介、演員照 TMDB" : "只用 IMDb（不顯示簡介、演員）") : "", mo.rd ? `上映日改成 ${mo.rd.replace(/-/g, "/")}` : "", mo.rt ? `片長 ${mo.rt}${mo.rt2 ? "–" + mo.rt2 : ""} 分鐘` : "", mo.rn ? `補充：${mo.rn}` : ""].filter(Boolean).join("｜");
                    // 整部套用：從 IMDb 找的照回報的選擇（照 TMDB／只用 IMDb）、上映日、片長一起認定；照 TMDB 找的照原本的做法，再加上片長
                    const whole = async () => {
                      const rel = mo.rd || releaseOf(r.title || "") || "";
                      const ry = Number(String(rel).slice(0, 4)) || 0;
                      const rtF = { ...(mo.rt ? { rt: mo.rt, ...(mo.rt2 ? { rt2: mo.rt2 } : {}) } : {}), ...(mo.rn ? { rn: mo.rn } : {}) };
                      let ident: IdentOver | null = null;
                      if (im) {
                        const ny = im[2].match(/^(.*)（(\d{4})）$/);
                        ident = { id: im[1], name: ny ? ny[1] : im[2], year: ny ? Number(ny[2]) : 0, ...(ry ? { ry } : {}), ...(mo.rd ? { rd: mo.rd, ...(mo.rd0 ? { rd0: mo.rd0 } : {}) } : {}), ...(via === "t" ? { tr: 1 } : { nt: 1 }), ...rtF };
                      } else if (rep.tid) {
                        const got = await this.identOf(rep.tid, r.title || "");
                        ident = got ? { ...got, ...rtF } : null;
                      }
                      const p = (!im || via === "t") && rep.tp ? rep.tp : undefined;
                      // 改了上映年的：認定存在那一年的那一筆（同名舊片原本的認定不動），這部片的回報另外清掉
                      const mk = im && mo.rd ? overWriteKey(r.title || r.m, mo.rd) : r.m;
                      if (mk !== r.m) {
                        try { await sy.admin({ op: "genre-apply", m: mk, g: rep.g, ...(p ? { p } : {}), ...(ident ? { im: ident } : {}) }); noteGenreOver(r.title || r.m, rep.g, p, ident || undefined, mo.rd); }
                        catch (e) { await this.ui.toast(String((e as Error)?.message || e)); return; }
                        await act({ op: "genre-clear", m: r.m }, "整部照回報的認定了；海報、評分、上映日大約 10 分鐘後換過來")();
                        return;
                      }
                      await act({ op: "genre-apply", m: r.m, g: rep.g, ...(p ? { p } : {}), ...(ident ? { im: ident } : {}) }, ident ? (im ? "整部照回報的認定了；海報、評分、上映日大約 10 分鐘後換過來" : "類別、海報、評分、簡介都照這一部了") : "類別和海報套用了（這一部在 IMDb 沒有資料，評分和簡介沒換）", r.title || r.m, rep.g, p, ident || undefined)();
                    };
                    return (
                      <div class="gr-row">
                        {rep.tp ? <img class="gr-poster" src={"https://image.tmdb.org/t/p/w92" + rep.tp} alt="" loading="lazy" /> : null}
                        <span class="gr-g">
                          {want.length ? want.map((nm) => <b class={cur.length && cur.indexOf(nm) < 0 ? "add" : ""}>{cur.length && cur.indexOf(nm) < 0 ? "＋" : ""}{esc(nm)}</b>) : <b>（清空）</b>}
                          {gone.map((nm) => <s>{esc(nm)}</s>)}
                          <i>{rep.n} 人</i>
                          <em>{im ? `照 IMDb：${esc(im[2])}` : rep.src ? `照 TMDB：${esc(rep.src)}` : "使用者自己勾選的（沒有對照 TMDB）"}</em>
                          {moreLine ? <em>{esc(moreLine)}</em> : null}
                          {im ? <a class="gr-tmdb" href={`https://www.imdb.com/title/${im[1]}/`} target="_blank" rel="noopener">在 IMDb 查看 ↗</a> : null}
                          {rep.tid ? <a class="gr-tmdb" href={`https://www.themoviedb.org/movie/${rep.tid}?language=zh-TW`} target="_blank" rel="noopener">在 TMDB 查看 ↗</a> : null}
                        </span>
                        <span class="gr-btns">
                          <button class="gr-apply" onTap={act({ op: "genre-apply", m: r.m, g: rep.g }, "已套用", r.title || r.m, rep.g)}>套用</button>
                          {rep.tid || im ? <button class="gr-no" onTap={whole}>整部套用</button> : null}
                        </span>
                      </div>
                    );
                  })}
                  <div class="nt-acts"><button onTap={act({ op: "genre-clear", m: r.m }, "已忽略")}>忽略這部片的回報</button></div>
                </div>
              );
            })}</div>
          </Section>
        )}
      </Page>
    );
  }
  /** 管理員：用量頁那幾個總數點進去的明細。帳號只有暱稱或一組匿名代號（伺服器沒有存 email、裝置型號） */
  async adminUsageDetailView(kind: "accounts" | "sessions" | "diary" | "subs"): Promise<string> {
    const sy = this.sync();
    type Who = { id: string; name: string } | null;
    type Acc = { id: string; name: string; pub: boolean; hidden: boolean; devices: number; last: number; synced: boolean; entries: number; notes: number; subs: number };
    let d: { accounts: Acc[]; sessions: { who: Who; at: number }[]; subs: { who: Who; plat: string; favs: number; kinds: string[]; at: number }[] } | null = null, failed = "";
    try { d = (await sy.adm("usage", { detail: true })).detail; } catch (e) { failed = String((e as Error)?.message || e); }
    const when = (at: number) => (at > 1e12 ? new Date(at + 8 * 3600e3).toISOString().slice(0, 16).replace("T", " ").replace(/-/g, "/") : "時間不明");
    const label = (w: Who | Acc) => (w ? (w.name ? w.name : `沒取暱稱的帳號 #${w.id}`) : "沒有登入");
    const open = (w: Who | Acc) => (w && w.name ? () => this.go(() => this.profileView(w.name), "讀取個人頁…") : undefined);
    const PLAT: Record<string, string> = { apple: "iPhone／iPad／Mac（Apple）", google: "Android／Chrome（Google）", firefox: "Firefox", windows: "Windows（Edge）", other: "其他" };
    const kindLabel = (k: string) => { const f = NOTIFY_KINDS.find((x) => x.id === k); return f ? f.label.replace(/時$/, "") : k; };
    const TITLE = { accounts: "登入過 Google 的帳號", sessions: "目前登入中的裝置", diary: "有片單的帳號", subs: "開了通知的裝置" };
    let rows: string[] = [], hint = "";
    if (d && kind === "accounts") {
      rows = d.accounts.map((a) => <Item title={label(a)} tag={a.name ? { text: a.hidden ? "已停用" : a.pub ? "公開" : "不公開", tone: a.hidden ? "end" : a.pub ? "now" : "soon" } : undefined}
        subtitle={[a.devices ? `登入中 ${a.devices} 台` : "目前沒有登入", a.entries ? `片單 ${a.entries} 筆` : "", a.subs ? `開通知 ${a.subs} 台` : "", a.synced ? "有同步設定" : ""].filter(Boolean).join("｜") + (a.last ? `\n最近一次登入 ${when(a.last)}` : "")} onTap={open(a)} chevron={!!a.name} />);
      hint = "沒取暱稱的帳號只有一組匿名代號：伺服器不存 email 和 Google 名稱，認不出是誰。";
    } else if (d && kind === "sessions") {
      rows = d.sessions.map((x) => <Item title={label(x.who)} subtitle={`登入時間 ${when(x.at)}`} onTap={open(x.who)} chevron={!!(x.who && x.who.name)} />);
      hint = "一個帳號可以同時登入好幾台。伺服器沒有記手機型號或瀏覽器。";
    } else if (d && kind === "diary") {
      rows = d.accounts.filter((a) => a.entries > 0).sort((a, b) => b.entries - a.entries).map((a) => <Item title={label(a)} subtitle={`${a.entries} 筆（有貼文 ${a.notes}）`} right={a.name ? (a.hidden ? "已停用" : a.pub ? "公開" : "不公開") : ""} onTap={open(a)} chevron={!!a.name} />);
    } else if (d && kind === "subs") {
      rows = d.subs.map((x) => <Item title={label(x.who)} subtitle={`${PLAT[x.plat] || x.plat}｜收藏 ${x.favs} 部\n${x.kinds.length ? `開了 ${x.kinds.length} 種：${x.kinds.map(kindLabel).join("、")}` : "每一種都關著"}\n最近一次同步 ${when(x.at)}`} onTap={open(x.who)} chevron={!!(x.who && x.who.name)} />);
      hint = "裝置類型是從推送服務看出來的（Apple 或 Google），不是手機型號。沒有登入的裝置認不出是誰。";
    }
    return (
      <Page title={TITLE[kind]} subtitle="用量明細" onBack={() => this.back()}>
        {failed ? <Note kind="warn" text={failed} /> : <Section title={`共 ${rows.length} 筆`} hint={hint}>{rows.length ? rows : <Note text="沒有資料。" />}</Section>}
      </Page>
    );
  }
  /** 管理員：帳號管理。被檢舉的、被停用的帳號；可以停用個人頁、清掉檢舉、強制改暱稱 */
  adminUserQ = "";
  adminUserAll = false; // 帳號管理：列全部帳號（不是只列被檢舉、被停用的）
  /** 管理員：盤點有使用者資料的片（片單、收藏、特典）各自有沒有電影編號。只看片名和筆數，不看是誰的 */
  movePlan: { kind: "merge" | "split" | "unsplit" | "retag" | "unmerge"; fid: string; nf?: string; from: string; to: string; label: string; entries: number; gifts: number; both: number; favs: number; votes: number; notes: number } | null = null; // 合併／分開：伺服器算好「會搬幾筆」、等管理員按確定
  async adminAuditView(): Promise<string> {
    const sy = this.sync();
    type Row = { cc?: number /* 今天幾間影城在演（只有還沒有資料的上映中片名會帶） */; k: string; title: string; diary: number; rated: number; notes: number; gifts: number; favs: number; fest: number; idn?: number; tmp?: number; tmpAt?: number; pub?: number /* 只在公開評分總表裡有 */; fids?: Record<string, number> /* 紀錄上記的正式編號 → 筆數 */ };
    let list: Row[] = [], users = 0, failed = "";
    let merged: { from: string; to: string; fid: string; at: number; both: number }[] = []; // 留有紀錄、可以復原的合併
    try { const r = await sy.adm("users", { op: "film-audit" }); list = r.list || []; users = r.users || 0; merged = Array.isArray(r.merges) ? r.merges : []; } catch (e) { failed = String((e as Error)?.message || e); }
    // 沒登入的人評過分的片（評分伺服器的公開總表；只有片名鍵）：片單裡沒有的也要算進來
    const rated = await auditRatedKeys().catch(() => [] as string[]);
    for (const k of rated) if (!list.some((r) => r.k === k || communityKey(r.title) === k)) list.push({ k, title: k, diary: 0, rated: 0, notes: 0, gifts: 0, favs: 0, fest: 0, pub: 1 });
    const ids = list.length ? await auditIdents(list.map((r) => r.title)).catch(() => ({} as Awaited<ReturnType<typeof auditIdents>>)) : {};
    // 上映中、還沒有人留下資料的片名（「神隱少女_25周年紀念」這種）：只拿來找「同一個編號、片名不同」的合併候選，不算進上面的統計。
    // 先合併好，之後寫在這個片名底下的評分、貼文、片單就會直接放到同一個討論區
    const have = new Set(list.map((r) => communityKey(r.title)).concat(list.map((r) => r.k)));
    const idle: Row[] = (await loadMovies().catch(() => [] as TwMovie[])).filter((m) => !m.comingSoon && !have.has(communityKey(m.title)) && !comboIs(m.title)).map((m) => ({ k: communityKey(m.title), title: m.title, diary: 0, rated: 0, notes: 0, gifts: 0, favs: 0, fest: 0, cc: m.cinemaCount || 0 }));
    if (idle.length) Object.assign(ids, await auditIdents(idle.map((r) => r.title), false).catch(() => ({})));
    const got = (r: Row) => ids[r.title] || { id: "", src: "" };
    const use = (r: Row) => [r.diary ? `片單 ${r.diary}` : "", r.rated ? `評分 ${r.rated}` : "", r.notes ? `貼文 ${r.notes}` : "", r.gifts ? `特典 ${r.gifts}` : "", r.favs ? `收藏 ${r.favs}` : "", r.pub ? "只有匿名評分" : ""].filter(Boolean).join("｜") || "還沒有資料";
    const none = list.filter((r) => !got(r).id).sort((a, b) => (b.diary + b.gifts + b.favs) - (a.diary + a.gifts + a.favs));
    const multi = list.filter((r) => got(r).multi);
    const by: Record<string, number> = {};
    for (const r of list) { const s = got(r).src || "沒有編號"; by[s] = (by[s] || 0) + 1; }
    const sum = (f: (r: Row) => number) => list.reduce((a, r) => a + f(r), 0);
    // 新寫入的紀錄已經帶編號的筆數；記成暫時編號超過 30 天還沒查到的片（值得看一眼）
    const idn = sum((r) => r.idn || 0), tmp = sum((r) => r.tmp || 0);
    const stale = list.filter((r) => r.tmp && r.tmpAt && Date.now() - r.tmpAt > 30 * 864e5 && !got(r).id);
    // 每個片名認定成哪個編號；不同片名對到同一個編號的 = 可以合併的候選
    const groups: Record<string, Row[]> = {};
    for (const r of [...list, ...idle]) if (got(r).id) (groups[got(r).id] ||= []).push(r);
    const merges = Object.keys(groups).filter((id) => new Set(groups[id].map((r) => communityKey(r.title))).size > 1); // 片名鍵不同、編號相同才算合併
    // 合併／分開（管理員逐筆核可）。合併：同一個編號、片名鍵不同 → 資料少的併到資料多的；同名對到多個編號的先不併（要先分開）
    const moves = await auditMoves().catch(() => ({ fw: {} as Record<string, string>, alias: {} as Record<string, string> }));
    const size = (r: Row) => r.diary + r.gifts + r.favs + (r.pub ? 1 : 0);
    type Move = { kind: "merge" | "split" | "unsplit" | "retag" | "unmerge"; fid: string; nf?: string; from: string; to: string; label: string; sub: string };
    const cand: Move[] = [];
    for (const id of merges) {
      const rows = groups[id].filter((r) => !got(r).multi && moves.fw[r.k] === undefined).sort((a, b) => size(b) - size(a) || (b.cc || 0) - (a.cc || 0) || a.title.length - b.title.length); // 資料一樣多（都沒有）：放映影城多的當主要的，再來才是片名短的
      const official = /^(tt\d{6,10}|tm\d{1,9})$/.test(id) ? id : "";
      for (const r of rows.slice(1)) if (r.k !== rows[0].k) cand.push({ kind: "merge", fid: official, from: r.k, to: rows[0].k, label: `《${r.title}》併入《${rows[0].title}》`, sub: `${id}｜${use(r)}` });
    }
    // 分開：同名對到多個編號，而且紀錄上真的有記著那個編號的 → 那幾筆搬到「片名〔年份〕」底下（沒有編號的留在原本那一部）
    for (const r of multi) for (const fid of got(r).multi || []) {
      const n = (r.fids || {})[fid] || 0, y = (got(r).years || {})[fid] || 0;
      if (!y || moves.alias[fid] !== undefined || /〔\d{4}〕$/.test(r.k)) continue; // 已經是分出去的那一邊（片名鍵〔年份〕）不再分
      const rest = (got(r).multi || []).filter((f) => f !== fid);
      if (rest.some((f) => moves.alias[f] !== undefined)) continue; // 同名的另一部已經分出去了：兩部已經分開，不用再分一次
      // 兩種分法結果都是「兩部分開」，差別在哪一部留在原本的片名底下：標題直接寫誰留下、誰另外放，小字寫會不會搬資料
      const sy0 = rest.length === 1 ? (got(r).years || {})[rest[0]] || 0 : 0;
      cand.push({ kind: "split", fid, from: r.k, to: `${r.k}〔${y}〕`, label: sy0 ? `《${r.title}》分成兩個討論區：原本的給 ${sy0} 年那部，${y} 年那部另開《${r.title}〔${y}〕》` : `《${r.title}》分開：${y} 年那部另開《${r.title}〔${y}〕》`, sub: n ? `會搬資料：${y} 年那部現有的 ${n} 筆搬到新開的那一個｜${fid}` : `不搬資料：${y} 年那部目前 0 筆，以後有人寫才放到新開的那一個｜${fid}` });
      if (!n) continue;
      // 另一種處理：這幾筆其實是同名的另一部（寫入時認錯片）→ 資料留在原處，只把編號改記成那一部
      for (const other of (got(r).multi || []).filter((f) => f !== fid)) {
        const oy = (got(r).years || {})[other] || 0;
        cand.push({ kind: "retag", fid, nf: other, from: r.k, to: r.k, label: `《${r.title}》這 ${n} 筆留在原處，改記成${oy ? ` ${oy} 年` : "另一"}那一部`, sub: `${fid} → ${other}｜不搬資料，只改紀錄上的編號` });
      }
    }
    // 復原分開：已經分出去的（片名鍵〔年份〕）整批搬回原本的片名，拿掉那條例外；認得出同名的另一部時，編號一起改記成那一部
    const undo: Move[] = [];
    for (const f of Object.keys(moves.alias)) {
      const to = moves.alias[f], m = /^(.+)〔(\d{4})〕$/.exec(to);
      if (!m) continue;
      const row = list.find((r) => r.k === to), baseTitle0 = row ? row.title.replace(/〔\d{4}〕$/, "") : m[1];
      const idb = (await auditIdents([baseTitle0]).catch(() => ({} as Awaited<ReturnType<typeof auditIdents>>)))[baseTitle0] || { id: "", src: "" };
      const others = (idb.multi || (idb.id ? [idb.id] : [])).filter((x) => x !== f && /^(tt\d{6,10}|tm\d{1,9})$/.test(x));
      const nested = /〔\d{4}〕$/.test(m[1]); // 分出去的那一邊又被分了一次（不該有）：搬回最原本的片名，編號不動
      const nf = !nested && others.length === 1 ? others[0] : "";
      if (nested) m[1] = to.replace(/(〔\d{4}〕)+$/, "");
      undo.push({ kind: "unsplit", fid: f, nf, from: to, to: m[1], label: `復原分開：《${to}》全部搬回《${m[1]}》`, sub: nf ? `拿掉例外 ${f}，這幾筆的編號改記成 ${nf}` : `拿掉例外 ${f}；編號不動` });
    }
    // 復原合併：只有合併時留了紀錄的才列（照紀錄把當時搬過去的搬回原本的片名；之後才寫在合併後那邊的不動）
    const unmerge: Move[] = merged.map((g) => ({ kind: "unmerge" as const, fid: g.fid, from: g.to, to: g.from, label: `復原合併：《${g.from}》從《${g.to}》分回來`, sub: `${new Date(g.at).toLocaleDateString("zh-TW")} 合併的${g.both ? `｜有 ${g.both} 筆片單當時兩邊都有，已經併成一筆，分不回去` : ""}` }));
    // 紀錄上的編號跟現在認定不同（不是同名多部的情況）：可能是認錯片，或片子後來改認了
    const odd = list.filter((r) => got(r).id && !got(r).multi && Object.keys(r.fids || {}).some((f) => f !== got(r).id));
    const ask = async (mv: Move) => {
      try {
        const d = await sy.adm("users", { op: "film-move", kind: mv.kind, fid: mv.fid, from: mv.from, to: mv.to, ...(mv.nf ? { nf: mv.nf } : {}) });
        this.movePlan = { kind: mv.kind, fid: mv.fid, nf: mv.nf, from: mv.from, to: mv.to, label: mv.label, entries: d.entries || 0, gifts: d.gifts || 0, both: d.both || 0, favs: d.favs || 0, votes: d.votes || 0, notes: d.notes || 0 };
      } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    const mp = this.movePlan;
    // 還沒帶正式編號、但現在認得出是哪一部的舊紀錄：進這一頁就先問伺服器會補幾筆（只算不寫），有才顯示「補上」
    const fidMap = list.filter((r) => got(r).id && !r.pub && !got(r).multi && r.diary + r.gifts + r.favs > (r.idn || 0)).map((r) => ({ k: r.k, fid: got(r).id }));
    let fill: { entries: number; gifts: number; favs: number; list: { k: string; title: string; e: number; g: number; f: number }[] } | null = null;
    if (fidMap.length) try { const d = await sy.adm("users", { op: "fid-apply", map: fidMap }); if (d.entries + d.gifts + d.favs) fill = { entries: d.entries, gifts: d.gifts, favs: d.favs, list: Array.isArray(d.list) ? d.list : [] }; } catch {}
    const bare = Math.max(0, sum((r) => r.diary + r.gifts + r.favs) - idn - tmp);
    const text = [
      `盤點：${list.length} 部片（帳號同步資料 ${users} 份）`,
      `片單 ${sum((r) => r.diary)} 筆、特典 ${sum((r) => r.gifts)} 件、收藏 ${sum((r) => r.favs)} 筆`,
      ["管理員", "上映中", "即將上映", "歷年", "官網戲院", "片庫", "沒有編號"].filter((s) => by[s]).map((s) => `${s} ${by[s]}`).join("、"),
      `紀錄上已帶編號 ${idn} 筆、暫時編號 ${tmp} 筆、還沒有編號 ${bare} 筆`,
      "", `暫時編號超過 30 天（${stale.length}）`, ...stale.map((r) => `- ${r.title}｜${use(r)}`),
      "", `沒有編號（${none.length}）`, ...none.map((r) => `- ${r.title}${r.fest ? "（影展）" : ""}｜${use(r)}`),
      "", `同名對到多個編號（${multi.length}）`, ...multi.map((r) => `- ${r.title}｜${(got(r).multi || []).join("、")}｜${use(r)}`),
      "", `同一個編號、片名不同（${merges.length} 組）`, ...merges.map((id) => `- ${id}：${groups[id].map((r) => `${r.title}（${use(r)}）`).join(" ＋ ")}`),
      "", `每個片名認定的編號（${list.length - none.length}）`, ...list.filter((r) => got(r).id).sort((a, b) => a.title.localeCompare(b.title, "zh-Hant")).map((r) => `- ${r.title} → ${got(r).id}（${got(r).src}）｜${use(r)}`),
    ].join("\n");
    // 連映場：待指定（資料流程列的）＋管理員指定過、現在還在演的
    const cbTodo = comboTodo();
    const cbAdm = await combosAdmin().catch(() => ({} as Record<string, ComboPart[]>));
    const cbSet = (await loadMovies().catch(() => [] as TwMovie[])).filter((m) => cbAdm[communityKey(m.title)]).map((m) => ({ t: m.title, cb: cbAdm[communityKey(m.title)] }));
    return (
      <Page title="電影編號盤點" subtitle="管理員專區" onBack={() => this.back()}>
        {failed ? <Note kind="warn" text={failed} /> : null}
        <Section hint="只統計片名和筆數，不看是誰的。編號來源依序是：管理員認定、上映中、即將上映、歷年、官網戲院、片庫。">
          <Item kv title="有使用者資料的片" right={`${list.length} 部`} chevron={false} />
          {["管理員", "上映中", "即將上映", "歷年", "官網戲院", "片庫", "沒有編號"].filter((s) => by[s]).map((s) => <Item kv title={s === "沒有編號" ? s : `${s}認定`} right={`${by[s]} 部`} chevron={false} />)}
          <Item kv title="同名對到多個編號" right={`${multi.length} 部`} chevron={false} />
        </Section>
        <Section hint="新的評分、貼文、片單、特典、收藏會同時記下電影編號；查不到編號的先記暫時編號，之後查到會換成正式的。">
          <Item kv title="紀錄上已帶編號" right={`${idn} 筆`} chevron={false} />
          <Item kv title="暫時編號" right={`${tmp} 筆`} chevron={false} />
          {bare ? <Item kv title="還沒有編號" right={`${bare} 筆`} chevron={false} /> : null}
        </Section>
        <Section><div class="nt-form"><Button label="複製盤點結果" kind="secondary" onTap={async () => { Pasteboard.copy(text); await this.ui.toast("已複製"); }} /></div></Section>
        {/* 連映場：片名看起來是連映、但還認不出排的是哪幾部的（等管理員指定），和已經指定過的 */}
        {cbTodo.length || cbSet.length ? (
          <Section title={`連映場${cbTodo.length ? `（${cbTodo.length} 個待指定）` : ""}`} hint="片名把每一部都寫出來、TMDB 也找得到的會自動認定；其餘在這裡指定排的是哪幾部（照放映順序）。">
            {cbTodo.map((t) => <Item title={t} right="待指定" onTap={() => this.openComboSet(t)} />)}
            {cbSet.map((x) => <Item title={x.t} subtitle={comboTitle(x.cb)} onTap={() => this.openComboSet(x.t)} />)}
          </Section>
        ) : null}
        {/* 舊紀錄補編號：進頁面時已經先算好（只算不寫）。有得補才出現；只補還沒有正式編號的，片名和其他欄位不動 */}
        {fill ? (
          <Section title={`可以補上編號（${fill.entries + fill.gifts + fill.favs} 筆）`} hint="這些紀錄寫入時還查不到是哪一部，現在認得出來了。只多記一個編號，片名和其他內容不動。">
            {fill.list.slice().sort((a, b) => b.e + b.g + b.f - (a.e + a.g + a.f)).slice(0, 80).map((x) => <Item title={x.title} right={[x.e ? `片單 ${x.e}` : "", x.g ? `特典 ${x.g}` : "", x.f ? `收藏 ${x.f}` : ""].filter(Boolean).join("・")} chevron={false} />).join("")}
            <div class="nt-form">
              <Button label="補上編號" onTap={async () => {
                try { const r = await sy.adm("users", { op: "fid-apply", map: fidMap, go: true }); await this.ui.toast(`已補上：片單 ${r.entries}、特典 ${r.gifts}、收藏 ${r.favs}`); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
              }} />
            </div>
          </Section>
        ) : null}
        {/* 第 4 階段：合併／分開。逐筆核可；先看會搬幾筆，確定了才搬。搬過的可以再按一次（把後來才寫到舊位置的也搬過去） */}
        {mp ? (
          <Section title={mp.kind === "retag" ? "確定要改記嗎" : "確定要搬嗎"} hint={mp.kind === "retag" ? "不搬資料，只改這幾筆紀錄上的電影編號；做之前請確認今天的備份已經存好。" : "搬了不能自動復原；做之前請確認今天的備份已經存好。同一個人兩邊都有紀錄時留比較新的那一筆。"}>
            <Note kind="warn" text={mp.kind === "retag"
              ? `${mp.label}（${mp.fid} → ${mp.nf}）：片單 ${mp.entries} 筆、特典 ${mp.gifts} 件、收藏 ${mp.favs} 筆、評分 ${mp.votes} 筆。`
              : mp.kind === "unmerge" ? `${mp.label}：片單 ${mp.entries} 筆、特典 ${mp.gifts} 件、收藏 ${mp.favs} 筆、評分 ${mp.votes} 筆、貼文 ${mp.notes} 則搬回去。${mp.both ? `另外 ${mp.both} 筆片單當時兩邊都有、已經併成一筆，留在合併後那邊。` : ""}合併之後才寫的不動。`
              : `${mp.label}：片單 ${mp.entries} 筆（其中 ${mp.both} 筆兩邊都有）、特典 ${mp.gifts} 件、收藏 ${mp.favs} 筆、評分 ${mp.votes} 筆、貼文 ${mp.notes} 則。${mp.kind === "unsplit" ? (mp.nf ? `搬回去之後，這幾筆的編號改記成 ${mp.nf}。` : "編號不動。") : ""}`} />
            <div class="nt-form">
              <Button label={mp.kind === "retag" ? "確定改記" : "確定搬移"} onTap={async () => {
                this.movePlan = null;
                try { await sy.adm("users", { op: "film-move", kind: mp.kind, fid: mp.fid, from: mp.from, to: mp.to, ...(mp.nf ? { nf: mp.nf } : {}), go: true }); noteMove(mp.kind, mp.fid, mp.from, mp.to); this.diaryMem = null; this.feedMem = this.postsMem = null; await this.ui.toast(mp.kind === "retag" ? "已改記" : "已搬移"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
              }} />
              <Button label="取消" kind="secondary" onTap={() => { this.movePlan = null; }} />
            </div>
          </Section>
        ) : null}
        {!mp && cand.length ? <Section title={`可以合併／分開（${cand.length}）`} hint="點一筆先看會搬幾筆，不會馬上搬。">{cand.map((mv) => <Item title={mv.label} subtitle={mv.sub} onTap={() => ask(mv)} />)}</Section> : null}
        {!mp && Object.keys(moves.fw).length ? <Section title={`已經合併的（${Object.keys(moves.fw).length}）`} hint="點一筆可以再搬一次：把後來才寫到舊位置的資料也搬過去。">{Object.keys(moves.fw).map((k) => <Item title={`${k} → ${moves.fw[k]}`} onTap={() => ask({ kind: "merge", fid: "", from: k, to: moves.fw[k], label: `${k} 併入 ${moves.fw[k]}（再搬一次）`, sub: "" })} />)}</Section> : null}
        {Object.keys(moves.alias).length ? <Section title={`存放位置的例外（${Object.keys(moves.alias).length}）`}>{Object.keys(moves.alias).map((f) => <Item kv title={f} right={moves.alias[f]} chevron={false} />)}</Section> : null}
        {!mp && undo.length ? <Section title={`復原分開（${undo.length}）`} hint="分錯了才用：把分出去的那一邊整批搬回原本的片名。點一筆先看會搬幾筆，不會馬上搬。">{undo.map((mv) => <Item title={mv.label} subtitle={mv.sub} onTap={() => ask(mv)} />)}</Section> : null}
        {!mp && unmerge.length ? <Section title={`復原合併（${unmerge.length}）`} hint="併錯了才用：照合併時的紀錄，把當時搬過去的搬回原本的片名。點一筆先看會搬幾筆，不會馬上搬。">{unmerge.map((mv) => <Item title={mv.label} subtitle={mv.sub} onTap={() => ask(mv)} />)}</Section> : null}
        {odd.length ? <Section title={`紀錄上的編號跟現在認定不同（${odd.length}）`}>{odd.map((r) => <Item title={r.title} subtitle={`現在認定 ${got(r).id}｜紀錄上 ${Object.keys(r.fids || {}).map((f) => `${f}×${(r.fids || {})[f]}`).join("、")}`} onTap={() => this.openTitle(r.title)} />)}</Section> : null}
        {stale.length ? <Section title={`暫時編號超過 30 天（${stale.length}）`}>{stale.map((r) => <Item title={r.title} subtitle={use(r)} onTap={() => this.openTitle(r.title)} />)}</Section> : null}
        {none.length ? <Section title={`沒有編號（${none.length}）`}>{none.map((r) => <Item title={r.title} subtitle={(r.fest ? "影展片｜" : "") + use(r)} onTap={() => this.openTitle(r.title)} />)}</Section> : null}
        {multi.length ? <Section title={`同名對到多個編號（${multi.length}）`}>{multi.map((r) => <Item title={r.title} subtitle={`${(got(r).multi || []).join("、")}\n${use(r)}`} onTap={() => this.openTitle(r.title)} />)}</Section> : null}
      </Page>
    );
  }
  async adminUsersView(): Promise<string> {
    const sy = this.sync();
    type U = { name: string; color: string; pub: boolean; hidden: boolean; films: number; reports: Record<string, number> };
    const WHY: Record<string, string> = { name: "暱稱不當", fake: "冒名", abuse: "不當行為", avatar: "頭像不當" };
    let list: U[] = [], users = 0, failed = "";
    const q = this.adminUserQ.trim();
    try { const r = await sy.adm("users", q ? { op: "find", q } : { op: this.adminUserAll ? "all" : "list" }); list = r.list || []; users = r.users || 0; } catch (e) { failed = String((e as Error)?.message || e); }
    const act = (body: Record<string, unknown>, done: string) => async () => { try { await sy.adm("users", body); await this.ui.toast(done); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } };
    return (
      <Page title="帳號管理" subtitle="管理員專區" onBack={() => this.back()}>
        <Search mag value={this.adminUserQ} placeholder="用暱稱找帳號" onInput={(t) => { this.adminUserQ = t; }} />
        {q ? null : <Chips tabs><Chip label="有狀況的" muted={this.adminUserAll} onTap={() => { this.adminUserAll = false; }} /><Chip label="全部帳號" muted={!this.adminUserAll} onTap={() => { this.adminUserAll = true; }} /></Chips>}
        {failed ? <Note kind="warn" text={failed} /> : (
          <Section title={q ? `符合「${q}」的帳號（${list.length}）` : this.adminUserAll ? `全部帳號（${users}）${users > list.length ? `，列出最新的 ${list.length} 個` : ""}` : `被檢舉或被停用的帳號（${list.length}）`} hint={q ? "" : `目前共有 ${users} 個帳號設了暱稱。停用：個人頁別人看不到、貼文變成匿名，對方的片單不會被刪。`}>
            {list.length ? <div class="nt-list">{list.map((u) => {
              const why = Object.keys(u.reports || {}).map((w) => `${WHY[w] || w} ${u.reports[w]}`).join("、");
              return (
                <div class="nt">
                  <div class="nt-head">{this.avatar(u)}<span class="en-title">{esc(u.name)}</span><span class={"nt-score" + (u.hidden ? " bad" : "")}>{u.hidden ? "已停用" : u.pub ? "公開" : "不公開"}</span></div>
                  <div class="nt-meta">{u.films} 部片{why ? `｜檢舉：${why}` : ""}</div>
                  <div class="nt-acts">
                    <button onTap={() => this.go(() => this.profileView(u.name), "讀取個人頁…")}>看個人頁</button>
                    <button onTap={act({ op: "hide", name: u.name, on: !u.hidden }, u.hidden ? "已恢復" : "已停用")}>{u.hidden ? "恢復" : "停用"}</button>
                    {why ? <button onTap={act({ op: "clear", name: u.name }, "已清掉檢舉")}>沒問題</button> : null}
                    <button class="danger" onTap={() => this.go(() => this.adminRenameView(u.name))}>改暱稱</button>
                  </div>
                </div>
              );
            })}</div> : <Note text={q ? "找不到。" : this.adminUserAll ? "還沒有帳號設暱稱。" : "目前沒有被檢舉或被停用的帳號。"} />}
          </Section>
        )}
      </Page>
    );
  }
  adminRenameView(name: string): string {
    const sy = this.sync();
    return (
      <Page title="強制改暱稱" onBack={() => this.back()}>
        <Section title={`把「${name}」改成`} hint="暱稱不雅或冒名時用。對方之後 14 天內不能自己改回來。">
          <div class="nt-form">
            <input class="field" name="n" maxlength="16" autocomplete="off" placeholder="新的暱稱，例如：使用者1234" />
            <Button label="改掉" kind="danger" onTap={async (v) => {
              try { await sy.adm("users", { op: "rename", name, to: String(v.n || "").trim() }); await this.ui.toast("已改暱稱"); this.back(); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
            }} />
          </div>
        </Section>
      </Page>
    );
  }

  // ── 通知頁（網頁版最下面的頁籤）：有人推、噓、回覆你的貼文，或追蹤你 ──
  /** 還沒看的通知數：頁籤上的紅點，加到主畫面的「片刻」圖示上也會有數字（裝置支援才有；看過就清掉） */
  setUnread(n: number): void {
    this.unread = n;
    this.paintBell();
  }
  /** 這台收到、還沒看過的推播有幾則（開機、從背景切回來時數一次） */
  async peekLog(): Promise<void> {
    const p = this.push();
    if (!p || !p.log) return;
    const seen = this.settings.noticeSeen || 0, inn = signedIn();
    const list: { at: number; tag: string }[] = await p.log().catch(() => []);
    this.devUnread = list.filter((e) => e.at > seen && !(inn && SOCIAL_TAG.test(e.tag))).length;
    this.paintBell();
  }
  /** 未讀數變了：畫面上的鈴鐺、首頁頁籤的紅點、主畫面圖示上的數字一起更新（不重畫整頁） */
  paintBell(): void {
    if (!IS_WEB) return;
    const n = this.unread + this.devUnread;
    try {
      const G = globalThis as any, nav = G.navigator;
      G.document.querySelectorAll(".bell").forEach((b: any) => { const i = b.querySelector(".bell-n"); if (!i) return; /* 同樣外型的其他按鈕（社群頁的放大鏡）不動 */ b.setAttribute("aria-label", n ? `通知，${n} 則未讀` : "通知"); i.textContent = n > 99 ? "99+" : String(n); i.classList.toggle("off", !n); });
      if (n > 0 && nav.setAppBadge) nav.setAppBadge(n).catch(() => undefined); else if (!n && nav.clearAppBadge) nav.clearAppBadge().catch(() => undefined);
    } catch (_) {}
  }
  /** 首頁右上角的鈴鐺：沒看過的通知有幾則就寫幾則（超過 99 寫 99+） */
  bell(): string {
    if (!IS_WEB || (!this.sync() && !this.push())) return "";
    const n = this.unread + this.devUnread;
    return <button class="bell" aria-label={n ? `通知，${n} 則未讀` : "通知"} onTap={() => this.openNotice()}>{BELL}<b class={"bell-n" + (n ? "" : " off")}>{n > 99 ? "99+" : String(n)}</b></button>;
  }
  noticeFrom = 0; // 這次打開通知頁之前，上次看到哪裡（比它新的推播標成「新的」）
  noticeFresh: string[] = []; // 這次打開通知頁時還沒看過的社群通知（頁面重畫時伺服器已經當成看過了，自己記著）
  openNotice(): void {
    this.noticeFrom = this.settings.noticeSeen || 0;
    this.noticeFresh = [];
    this.go(() => this.noticeView(), "讀取通知…");
  }
  /** 搜尋片友：另外開一頁（社群頁右上角的放大鏡、個人頁的加好友鈕） */
  openPeople(): void { this.go(() => this.peopleView(), "讀取中…"); }
  /** 動態裡的一則貼文：頭像、暱稱、多久前 → 貼文 → 電影小卡（海報、片名、哪天怎麼看的、分數）→ 讚、留言。
   *  有貼文的：讚就是那則貼文的推、留言就是它底下的回覆（跟討論區同一份）；只有分數的：只能按讚 */
  /** 動態的卡片：只評分的紀錄合併（多人看同一部片 → 一張；同一個人同一天評了幾部 → 一張），其餘照原本的卡片；
   *  為你推薦：「你已經看完新動態了」分隔線、第 5 張後面插一排「你可能想追蹤」 */
  feedCards(r: NonNullable<App["feedMem"]>, thumb: ((k: string) => { src: string; url?: string; pending?: boolean } | undefined) | null): string {
    type Card = { key: string; es: DiaryEntry[]; kind: "one" | "film" | "user"; old: boolean };
    const mini = (e: DiaryEntry) => !e.x && !(e.ph && e.ph.length) && !(e.w || []).some((x) => x.me);
    const day = (at: number) => new Date(at + 8 * 3600e3).toISOString().slice(0, 10);
    const cards: Card[] = [];
    const sections = r.tab === "rec" ? [r.list.filter((e) => !e.old), r.list.filter((e) => e.old)] : [r.list];
    sections.forEach((list, si) => {
      // 先合併「多人看同一部片」（比較有社群感），剩下的再合併「同一個人同一天評了幾部」；合併的卡片放在第一筆原本的位置
      const groupOf = new Map<DiaryEntry, Card>();
      for (const e of list) {
        if (groupOf.has(e) || !mini(e) || e.mine) continue;
        const es = list.filter((x) => !groupOf.has(x) && mini(x) && !x.mine && x.k === e.k).filter((x, i, a) => a.findIndex((y) => y.by!.name === x.by!.name) === i);
        if (es.length < 2) continue;
        const c: Card = { key: "f:" + e.k, es, kind: "film", old: si > 0 };
        es.forEach((x) => groupOf.set(x, c));
      }
      for (const e of list) {
        if (groupOf.has(e) || !mini(e)) continue;
        const es = list.filter((x) => !groupOf.has(x) && mini(x) && x.by!.name === e.by!.name && day(x.at) === day(e.at));
        if (es.length < 2) continue;
        const c: Card = { key: "u:" + e.by!.name + ":" + day(e.at), es, kind: "user", old: si > 0 };
        es.forEach((x) => groupOf.set(x, c));
      }
      const done = new Set<Card>();
      for (const e of list) {
        const g = groupOf.get(e);
        if (g) { if (!done.has(g)) { done.add(g); cards.push(g); } continue; }
        cards.push({ key: "e:" + e.by!.name + ":" + e.k, es: [e], kind: "one", old: si > 0 });
      }
    });
    const th = (k: string) => (thumb ? thumb(k) : undefined);
    const html: string[] = [];
    const firstOld = cards.findIndex((c) => c.old);
    cards.forEach((c, i) => {
      if (i === firstOld) html.push(<div class="feed-div"><span>{firstOld === 0 ? "沒有新的動態，以下是之前的" : "你已經看完新動態了"}</span></div>);
      const open = this.feedOpen.indexOf(c.key) >= 0;
      if (c.kind === "one") html.push(mini(c.es[0]) ? this.feedMini(c.es[0]) : this.feedRow(c.es[0], th(c.es[0].k)));
      else if (open) html.push(<div class="feed-grp-open">{c.es.map((e) => this.feedRow(e, th(e.k))).join("")}<button class="po-more" onTap={() => { this.feedOpen = this.feedOpen.filter((x) => x !== c.key); }}>收合</button></div>);
      else html.push(this.feedGroup(c.kind as "film" | "user", c.es, th, () => { this.feedOpen = [...this.feedOpen, c.key]; }));
      if (r.tab === "rec" && i === Math.min(4, cards.length - 1)) html.push(this.feedSug(r));
    });
    return html.join("");
  }
  /** 只評分的一筆（沒寫心得、沒附照片）：縮成一列 */
  feedMini(e: DiaryEntry): string {
    const by = e.by!, lk = e.lk;
    const a = agoLabel(e.at), ago = /^\d+ (分鐘|小時|天)$/.test(a) ? `${a}前` : a;
    return (
      <article class="po po-mini">
        {e.why ? <div class="po-why">推薦・{esc(e.why)}</div> : null}
        <div class="pm-row">
          <button class="po-av" aria-label={`${by.name} 的個人頁`} onTap={() => this.go(() => this.profileView(by.name), "讀取個人頁…")}>{this.avatar(by)}</button>
          <button class="pm-body" aria-label={`《${e.title}》`} onTap={() => this.openTitle(e.title, e.fid)}>
            <span class="pm-l1"><b>{esc(by.name)}</b>{e.s ? " 評了" : " 看了"}<em>・{esc(ago)}</em></span>
            <span class="pm-l2">{esc(e.title)}</span>
          </button>
          {e.s ? <span class={"nt-score " + ratingTier("imdb", e.s)}>{e.s} 分</span> : null}
          {lk && !e.mine ? (
            <span class={"po-vote pm-vote" + (lk.my === 1 ? " up" : "")}>
              <button class="po-v u" aria-label="推" aria-pressed={lk.my === 1 ? "true" : "false"} onTap={() => this.feedVote(e, 1)}>{ARROW_UP}<b aria-label={`推減噓：${lk.n}`}>{lk.n}</b></button>
            </span>
          ) : null}
        </div>
      </article>
    );
  }
  /** 合併的卡片：film = 好幾個人看了同一部片；user = 同一個人同一天評了幾部 */
  feedGroup(kind: "film" | "user", es: DiaryEntry[], th: (k: string) => { src: string; url?: string; pending?: boolean } | undefined, expand: () => void): string {
    const e0 = es[0], latest = Math.max(...es.map((e) => e.at));
    const a = agoLabel(latest), ago = /^\d+ (分鐘|小時|天)$/.test(a) ? `${a}前` : a;
    const fallback = "if(this.dataset.url&&this.src!==this.dataset.url){this.src=this.dataset.url}else{this.remove()}";
    const poster = (e: DiaryEntry) => { const t = th(e.k); return <span class="po-poster">{t && t.pending && !t.src ? <span class="thumb none" /> : <GenPoster cls="thumb" title={e.title}>{t && t.src ? <img src={t.src} data-url={t.url && t.url !== t.src ? t.url : undefined} alt="" loading="lazy" onerror={fallback} /> : null}</GenPoster>}</span>; };
    if (kind === "film") {
      const names = es.map((e) => e.by!.name);
      const head = names.length > 2 ? `${names.slice(0, 2).join("、")} 等 ${names.length} 人看了` : `${names.join("、")} 看了`;
      return (
        <article class="po po-grp">
          <div class="po-hd"><span class="pg-faces">{es.slice(0, 3).map((e) => this.avatar(e.by!)).join("")}</span><div class="po-who"><b class="pg-head">{esc(head)}</b><em>{esc(ago)}</em></div></div>
          <button class="po-film" aria-label={`《${e0.title}》`} onTap={() => this.openTitle(e0.title, e0.fid)}>{poster(e0)}<span class="po-fi"><b>{esc(e0.title)}</b></span></button>
          <div class="pg-list">{es.map((e) => <button class="pg-it" onTap={() => this.go(() => this.profileView(e.by!.name), "讀取個人頁…")}>{this.avatar(e.by!)}<span>{esc(e.by!.name)}</span>{e.s ? <b class={"nt-score " + ratingTier("imdb", e.s)}>{e.s} 分</b> : <em>看過</em>}</button>).join("")}</div>
          <button class="pg-more" onTap={expand}>分開看・推噓</button>
        </article>
      );
    }
    const by = e0.by!;
    return (
      <article class="po po-grp">
        <div class="po-hd">
          <button class="po-av" aria-label={`${by.name} 的個人頁`} onTap={() => this.go(() => this.profileView(by.name), "讀取個人頁…")}>{this.avatar(by)}</button>
          <div class="po-who"><b class="pg-head">{esc(by.name)} 評了 {es.length} 部</b><em>{esc(ago)}</em></div>
        </div>
        <div class="pg-films">{es.map((e) => <button class="pg-film" aria-label={`《${e.title}》`} onTap={() => this.openTitle(e.title, e.fid)}>{poster(e)}<span class="pg-t">{esc(e.title)}</span>{e.s ? <b class={"nt-score " + ratingTier("imdb", e.s)}>{e.s} 分</b> : <em>看過</em>}</button>).join("")}</div>
        <button class="pg-more" onTap={expand}>分開看・推噓</button>
      </article>
    );
  }
  /** 你可能想追蹤：一排可以左右滑的片友（可以關掉，記在設定裡） */
  feedSug(r: NonNullable<App["feedMem"]>): string {
    const list = (r.sug || []).filter((u) => this.sugDone[u.name] !== "hide");
    if (!list.length || this.settings.feedSugOff) return "";
    const follow = async (u: FeedSug) => {
      try { const x = await social<{ requested: boolean }>("follow", { name: u.name, on: true }); this.sugDone = { ...this.sugDone, [u.name]: x.requested ? "requested" : "following" }; this.meMem = null; await this.askNickname(); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    return (
      <section class="fsug" aria-label="你可能想追蹤">
        <div class="fsug-hd"><b>你可能想追蹤</b><button class="nb-x" aria-label="不要再顯示" onTap={async () => { this.settings.feedSugOff = true; saveSettings(this.settings); await this.ui.toast("不再顯示，可以在設定頁的帳號打開"); }}><i class="xi" aria-hidden="true" /></button></div>
        <div class="fsug-row">{list.map((u) => {
          const st = this.sugDone[u.name];
          return (
            <div class="fsug-card">
              <button class="fsug-who" onTap={() => this.go(() => this.profileView(u.name), "讀取個人頁…")}>{this.avatar(u, true)}<b>{esc(u.name)}</b><em>{u.same ? `看過 ${u.same} 部同樣的片` : `記了 ${u.n} 部片`}</em></button>
              <button class={"fsug-go" + (st ? " done" : "")} onTap={st ? () => {} : () => follow(u)}>{st === "requested" ? "已送出要求" : st ? "追蹤中" : "追蹤"}</button>
            </div>
          );
        }).join("")}</div>
      </section>
    );
  }
  /** 自己的貼文別人看到的是不是匿名：沒登入、沒取暱稱、不公開帳號、被停用，或這一筆設成只有自己看得到 */
  mineAnon(priv?: number | boolean): boolean {
    const me = signedIn() ? (this.meNow() || { user: null }).user : null;
    return !me || !me.pub || !!me.hidden || !!priv;
  }
  /** 動態上的一筆、單則貼文頁：共用的貼文卡（postCardU） */
  feedRow(e: DiaryEntry, thumb?: { src: string; url?: string; pending?: boolean }): string {
    const by = e.by!, lk = e.lk;
    const toNotes = () => { this.cardMenu = ""; this.fcDraft = ""; this.fcTo = 0; this.fcOpen = []; this.fcEntry = e; this.fcAnim = true; };
    const shown = !e.sp || this.noteShown.indexOf(-e.at) >= 0;
    const tagged = (e.w || []).some((x) => x.me) && !e.mine;
    const untag = async () => {
      try { await social("entry-untag", { name: by.name, m: e.k }); e.w = (e.w || []).filter((x) => !x.me); await this.ui.toast("已把你從這則貼文拿掉"); } catch (err) { await this.ui.toast(String((err as Error)?.message || err)); }
    };
    const who = lk && lk.who ? lk.who.slice(0, 2) : [];
    const anon = !!e.mine && this.mineAnon(e.priv);
    const asNote = { id: (lk && lk.id) || 0, x: e.x || "", sp: 0, s: e.s, at: e.at, by: e.by, mine: e.mine } as ReviewNote;
    return this.postCardU({
      mark: `f:${e.k}:${by.name}`, why: e.why,
      by, f1: !!e.f1, mine: !!e.mine, anon, at: e.at, ed: !!(e.ed && e.x), sp: !!(e.sp && e.x), s: e.s,
      film: { title: e.title, fid: e.fid, thumb },
      meta: this.viewMeta(e, { bare: true, untag: tagged ? untag : undefined }),
      body: e.x ? this.postBody(e.x, shown, () => { this.noteShown = [...this.noteShown, -e.at]; }, { onTap: lk && lk.id ? toNotes : undefined }) : "",
      photos: e.ph && e.ph.length && shown ? this.photoGrid(e.ph, !!e.mine) : "",
      vote: lk ? { n: lk.n, my: lk.my, off: !!e.mine, up: () => this.feedVote(e, 1), down: () => this.feedVote(e, -1) } : undefined,
      talk: lk && lk.id ? { n: lk.c || 0, onTap: toNotes } : undefined,
      // 有貼文的分享貼文；只打了分數、沒寫貼文的也可以分享（圖卡上是海報、片名、誰打了幾分）
      share: lk && IS_WEB && !e.sp && ((lk.id && e.x) || (!e.x && e.s)) ? this.postShare(e.title, asNote, { anon }) : "",
      menu: e.x && lk && lk.id ? this.postMenuItems({ title: e.title, id: lk.id, x: e.x, mine: !!e.mine, sp: !!e.sp, by: e.mine ? undefined : by }) : "",
      tail: (who.length ? <div class="po-lk">{who.map((n) => <b>{esc(n)}</b>).join("、")} 推了</div> : "")
        + (lk && lk.c1 ? <button class="po-cm" onTap={toNotes}><b>{esc(lk.c1.name || "有人")}</b>{esc(lk.c1.x)}</button> : "")
        + (lk && (lk.c || 0) > (lk.c1 ? 1 : 0) ? <button class="po-all" onTap={toNotes}>查看全部 {lk.c} 則留言</button> : ""),
    });
  }
  /** 單獨一則貼文（分享連結、「標記你一起看」的通知點進來）：跟其他地方同一張貼文卡，可以推噓、留言、把自己的標記拿掉 */
  postMem: { key: string; e: DiaryEntry | null; fail?: boolean } | null = null;
  async postPageView(name: string, k: string, title: string, note = 0): Promise<string> {
    const key = name + "\n" + k + "\n" + note;
    if (!this.postMem || this.postMem.key !== key || this.postMem.fail) {
      const r = await socialCall("post", { name, m: k, title, ...(note ? { note } : {}) }).catch(() => null);
      const got = r && r.status === 200 && r.data ? ((r.data as { entry?: DiaryEntry }).entry || null) : null;
      this.postMem = { key, e: got, fail: !got && !(r && (r.status === 200 || (r.status >= 400 && r.status < 500 && r.status !== 429))) }; // 連不上跟「刪掉了、沒公開」分開說
    }
    const e = this.postMem.e;
    const thumb = e ? await this.diaryThumbs([e]) : null;
    const sheet = e && this.fcEntry === e ? await this.feedSheet(e) : null;
    const own = !!(e && (e as DiaryEntry & { mine?: number }).mine);
    const film = (e && e.title) || title;
    const fid = film ? fidKnown(film) : "";
    if (film) this.pageRoute = `${fid ? `i=${fid}` : `m=${encodeURIComponent(film)}`}&n=1&pu=${encodeURIComponent(name)}${note ? `&ni=${note}` : ""}`;
    const toDisc = (focus: boolean) => () => { this.fcEntry = null; this.noteReset(); if (focus && e && e.x) this.noteFocus = { x: e.x, id: e.lk ? e.lk.id : 0, at: Date.now() }; this.go(() => this.notesView(film), "讀取貼文…"); };
    const more = e ? (e.pn || 0) - 1 : 0;
    return (
      <Page title="貼文" onBack={() => { this.fcEntry = null; this.back(); }}>
        <div class="disc">
        {e ? <div class="po-list one">{this.feedRow(e, thumb ? thumb(e.k) : undefined)}</div> : (
          <>
            {this.postMem.fail ? <div class="group"><div class="disc-st"><span>貼文暫時讀不到</span><button class="cm-rbtn" onTap={() => undefined}>再試一次</button></div></div> : <div class="group"><div class="disc-st col"><span>這則貼文看不到了</span><small>可能已刪除，或對方沒有公開。</small></div></div>}
            {film ? <button class="btn secondary disc-btn" onTap={toDisc(false)}>看這部片的討論區</button> : null}
          </>
        )}
        {e ? (
          <div class="group disc-rows">
            {/* 同一個人在這部片發了不只一則：這一頁只有其中一則，其他幾則在討論區 */}
            {more > 0 ? <button class="item tap disc-row" onTap={toDisc(true)}><div class="body"><div class="title">{own ? "你在這部片" : `${esc(e.by ? e.by.name : name)} 在這部片`}還有 {more} 則貼文</div></div><i class="cv r" aria-hidden="true" /></button> : null}
            <button class="item tap disc-row" onTap={toDisc(false)}><div class="body"><div class="title">看《{esc(film)}》的討論區</div></div><i class="cv r" aria-hidden="true" /></button>
          </div>
        ) : null}
        </div>
        {sheet}
        {this.cardDlgs()}
      </Page>
    );
  }
  /** 貼文的照片：1 張整排、2 張並排、3～4 張兩排；點了看大圖（別人的可以檢舉） */
  photoGrid(urls: string[], mine: boolean, small = false): string {
    const list = urls.slice(0, POST_IMGS);
    return (
      <div class={"ph n" + list.length + (small ? " sm-g" : "")}>
        {list.map((u, i) => <button aria-label={`看照片（第 ${i + 1} 張，共 ${list.length} 張）`} onTap={() => this.go(() => this.photoView(list, i, mine))}><img src={u} alt="" loading="lazy" onerror="this.parentNode.remove()" /></button>)}
      </div>
    );
  }
  photoView(urls: string[], at: number, mine: boolean): string {
    const u = urls[at];
    const report = async () => {
      try { await social("upload-report", { url: u }); await this.ui.toast("已送出檢舉，會有人來看"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    return (
      <Page title="照片" subtitle={urls.length > 1 ? `${at + 1} / ${urls.length}` : undefined} noTabs onBack={() => this.back()}>
        <div class="ph-big"><img src={u} alt="" /></div>
        {urls.length > 1 ? (
          <div class="ph-nav">
            <button class={at > 0 ? "" : "off"} onTap={() => { if (at > 0) this.stack[this.stack.length - 1] = () => this.photoView(urls, at - 1, mine); }}>上一張</button>
            <button class={at < urls.length - 1 ? "" : "off"} onTap={() => { if (at < urls.length - 1) this.stack[this.stack.length - 1] = () => this.photoView(urls, at + 1, mine); }}>下一張</button>
          </div>
        ) : null}
        {mine ? null : <Section><Item title="檢舉這張照片" subtitle="不適當或拍到正片畫面" chevron={false} onTap={report} /></Section>}
      </Page>
    );
  }
  // ── 共用元件：確認框、分數十格、貼文卡（討論區、動態、個人頁／貼文清單、單則貼文頁、我的紀錄同一種）──
  noteDelAsk: { id: number; sheet: boolean; title: string; kids?: number /* 底下有幾則別人的留言（0 = 沒有；不知道就不給） */; x?: string /* 不知道編號時用內容找 */ } | null = null; // 正在問「刪除這則貼文／留言？」的那一則（sheet = 從留言面板按的；title = 哪一部片，換到別部片就不再問）
  /** 共用的確認框（使用者定的，2026-12）：刪除、取消評分這類會讓東西不見的動作一律先問。兩個選項左右並排，左邊固定「先不要」，會刪東西的在右邊、紅字 */
  askDlg(o: { title: string; text: string; ok: string; onOk: () => void | Promise<void>; onCancel: () => void }): string {
    return this.dialog({ title: o.title, lines: [o.text], ok: o.ok, cancel: "先不要", danger: true, onOk: o.onOk, onCancel: o.onCancel });
  }
  /** 刪貼文、刪留言前先問一次 */
  noteDelDlg(reply: boolean, del: (id: number) => Promise<void>): string {
    const a = this.noteDelAsk;
    if (!a) return "";
    return this.delDlg(reply, () => { this.noteDelAsk = null; }, async () => { this.noteDelAsk = null; await del(a.id); }, a.kids);
  }
  /** 「刪除這則貼文／留言？」的確認框：討論區、留言面板、編輯頁、每一張貼文卡共用同一段話和按鈕順序。kids = 0（確定底下沒有留言）時不寫「別人的留言會留著」 */
  delDlg(reply: boolean, onCancel: () => void, onOk: () => void | Promise<void>, kids?: number): string {
    return this.askDlg({
      title: reply ? "刪除這則留言？" : "刪除這則貼文？",
      text: reply ? "刪掉後不能復原。" : `照片和推噓會一起消失，不能復原。${kids === 0 ? "" : "別人的留言會留著。"}`,
      ok: "刪除", onCancel, onOk,
    });
  }
  /** 「取消評分？」的確認框（評分卡、我的紀錄共用）：照實寫會一起不見的東西。
   *  posts 自己在這部片的貼文數、tags 選了幾個心得標籤、keep 看過那一列會不會留著（有記哪一天、在哪裡看、記了特典才會；null = 沒登入，沒有「看過」）、gifts 特典件數 */
  unrateDlg(o: { posts: number; tags: number; keep: boolean | null; gifts: number; onOk: () => void | Promise<void>; onCancel: () => void }): string {
    const lines = [
      o.posts ? `你這部片的 ${o.posts} 則貼文（連同照片、推噓）和心得標籤會一起刪掉，不能復原。別人的留言會留著。` : o.tags ? "你選的心得標籤會一起拿掉。" : "",
      o.keep === null ? (o.posts || o.tags ? "" : "分數拿掉之後，可以再評一次。") : o.keep ? "看過的紀錄會留著。" : o.gifts ? `這部片會留在看過裡（沒有日期），特典 ${o.gifts} 件會留著。` : "這部片會從看過裡消失。",
    ].filter(Boolean);
    return this.askDlg({ title: "取消評分？", text: lines.join(""), ok: "取消評分", onOk: o.onOk, onCancel: o.onCancel });
  }
  /** 分數十格（評分卡、我的紀錄、記一筆、編輯貼文共用）：一排 1～10，下面一行「1 不推薦・10 必看」。再點一次同一格沒有事發生（取消評分是另外一顆明寫的按鈕） */
  scoreCells(s: number, onPick: (n: number, v?: Record<string, string>) => unknown): string {
    return (
      <>
        <div class="cm-pick" role="group" aria-label="分數">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <button class={"cm-num" + (s === n ? " on" : "")} aria-label={`${n} 分`} aria-pressed={s === n ? "true" : "false"} onTap={(v: Record<string, string>) => (s === n ? undefined : onPick(n, v))}>{n}</button>)}
        </div>
        <div class="cm-ends">1 不推薦・10 必看</div>
      </>
    );
  }
  /** 改分數的提醒（四個改分數的地方同一句）：一部片只有一個分數，自己在這部片的每一則貼文都會顯示新分數。沒有貼文、沒改就不出現 */
  scoreWarnText(had: number, s: number, posts: number): string { return had && s && s !== had && posts ? `你這部片的 ${posts} 則貼文也會顯示 ${s} 分。` : ""; }
  /** 觀影那一行（貼文卡共用）：「12/19・台北信義威秀影城・跟 小美」。只畫伺服器給的，不從別處補。names 可以點的（還互相追蹤）才是按鈕 */
  viewMeta(en: { seen?: string; loc?: string; how?: string[]; w?: { name: string; go?: number; me?: number }[]; wn?: number } | null | undefined, o: { bare?: boolean /* 沒有日期、地點、片友時要不要寫「看過」 */; untag?: () => unknown; pre?: (v?: Record<string, string>) => void } = {}): string {
    if (!en) return "";
    const day = en.seen && /^\d{4}-/.test(en.seen) ? this.dayShort(en.seen) : "";
    const place = placeLabel(en);
    const w = en.w || [], n = en.wn || 0;
    const who = w.length
      ? <>跟 {w.map((u) => (u.go ? <button onTap={(v: Record<string, string>) => { if (o.pre) o.pre(v); this.go(() => this.profileView(u.name), "讀取個人頁…"); }}>{esc(u.name)}</button> : <b>{esc(u.name)}</b>)).join("、")}{n ? ` 及其他 ${n} 位片友` : ""}</>
      : n ? `跟 ${n} 位片友` : "";
    const parts = [day ? esc(day) : "", place ? esc(place) : "", who].filter(Boolean);
    if (!parts.length && o.bare && en.seen === "?") parts.push("看過");
    if (!parts.length) return "";
    return <div class="po-with">{parts.join("・")}{o.untag ? <button class="po-untag" onTap={o.untag}>拿掉我</button> : null}</div>;
  }
  cardMenu = ""; // 哪一張貼文卡的「⋯」選單是開的（每個地方的每一則各有一個記號）
  /** 自己的那則貼文：不知道編號（個人頁上的一筆只有內容）時，讀這部片的貼文、用內容找回來 */
  async noteOf(title: string, o: { id?: number; x?: string; mine?: boolean; name?: string }): Promise<ReviewNote | null> {
    let lost = false; // 這次沒讀到（連線中斷…）：找不到時不能說「已經不在了」，刪除時會被當成已經刪掉
    const list = await loadNotes(title).catch(() => { lost = true; return notesCached(title) || null; });
    const all = list ? list.notes.filter((n) => !n.del) : [];
    const hit = (o.id ? all.find((n) => n.id === o.id) : undefined) || (o.x ? all.filter((n) => !n.r && n.x === o.x && (o.mine ? !!n.mine : !o.name || (!!n.by && n.by.name === o.name))).sort((a, b) => b.at - a.at)[0] : undefined) || null;
    if (!hit && !o.mine && o.name && o.x) {
      // 不公開帳號的貼文在討論區是匿名的，用名字對不到：同樣內容的匿名貼文剛好只有一則才算（有好幾則就不猜，免得推到別人的）
      const anon = all.filter((n) => !n.r && !n.mine && !n.by && n.x === o.x);
      if (anon.length === 1) return anon[0];
    }
    if (!hit && lost) throw new Error("討論區暫時讀不到，請再試一次");
    return hit;
  }
  /** 動了某一則貼文（改有雷、刪除）之後：各處讀過的那幾份都重讀 */
  postsDirty(): void { this.feedMem = this.postsMem = null; this.postMem = null; this.pfLast = null; this.fcEntry = null; }
  /** 貼文卡「⋯」裡的項目。自己的：編輯／標成有雷（取消有雷）／刪除；別人的：檢舉／封鎖某某。五個地方同一套 */
  postMenuItems(o: { title: string; id?: number; x: string; mine: boolean; sp: boolean; by?: { name: string }; reported?: boolean; kids?: number; pre?: (v?: Record<string, string>) => void }): string {
    const shut = (v?: Record<string, string>) => { if (o.pre) o.pre(v); this.cardMenu = ""; };
    const find = async (): Promise<ReviewNote | null> => {
      let n: ReviewNote | null = null;
      try { n = await this.noteOf(o.title, { id: o.id, x: o.x, mine: o.mine, name: o.by ? o.by.name : "" }); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); return null; }
      if (!n) await this.ui.toast("這則貼文已經不在了。");
      return n;
    };
    const ic = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const flag = ic('<path d="M5.5 21V4M5.5 4.5h11l-2 4 2 4h-11" />');
    if (o.mine)
      return (
        <>
          {signedIn() ? <button onTap={async (v: Record<string, string>) => { shut(v); const n = await find(); if (n) await this.openPostEdit(o.title, n); }}>{ic('<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />')}編輯</button> : null}
          <button onTap={async (v: Record<string, string>) => {
            shut(v);
            const n = await find(); if (!n) return;
            try { await spoilNote(o.title, n.id, !n.sp); this.postsDirty(); await this.ui.toast(n.sp ? "已取消有雷" : "已標成有雷，別人要點一下才看得到"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
          }}>{ic('<path d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0 1 12 6c5 0 8.5 4.5 9.5 6-.4.7-1.3 1.9-2.6 3.1M6.3 7.800C4.400 9.100 3.100 10.900 2.500 12c1 1.500 4.500 6 9.500 6 1.300 0 2.500-.3 3.600-.800M9.900 9.900a3 3 0 0 0 4.200 4.200" />')}{o.sp ? "取消有雷" : "標成有雷"}</button>
          {o.sp ? <span>有雷的貼文不能分享。</span> : null}
          <button class="danger" onTap={(v: Record<string, string>) => { shut(v); this.noteDelAsk = { id: o.id || 0, sheet: false, title: o.title, kids: o.kids, x: o.x }; }}>{ic('<path d="M4.5 7h15M9.5 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10 11v5M14 11v5" />')}刪除</button>
        </>
      );
    return (
      <>
        {o.reported ? <span>{flag}已經檢舉過了</span> : <button onTap={async (v: Record<string, string>) => { shut(v); const n = await find(); if (n) this.go(() => this.reportView(o.title, n)); }}>{flag}檢舉</button>}
        {o.by && signedIn() ? <button class="danger" onTap={(v: Record<string, string>) => { shut(v); this.blockAsk = o.by!.name; }}>{lucide("ban", 20)}封鎖 {esc(o.by.name)}</button> : null}
      </>
    );
  }
  /** 貼文卡用到的確認框（刪除這則貼文、封鎖某某）：放了貼文卡的頁面都要接上這個。刪掉後留在原頁 */
  cardDlgs(title?: string): string {
    const a = this.noteDelAsk;
    const del = a && !a.sheet && (!title || a.title === title) ? this.delDlg(false, () => { this.noteDelAsk = null; }, async () => {
      this.noteDelAsk = null;
      try {
        const n = await this.noteOf(a.title, { id: a.id, x: a.x, mine: true });
        if (!n) { await this.ui.toast("這則貼文已經不在了。"); return; }
        await deleteNote(a.title, n.id);
        this.postsDirty();
        await this.myDiary(true).catch(() => []);
        await this.ui.toast("已刪除");
      } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    }, a.kids) : "";
    return del + this.blockDlg();
  }
  /** 統一的貼文卡（使用者定的，2026-12）：討論區、動態、個人頁／貼文清單、單則貼文頁、我的紀錄都畫這一張。
   *  頭像＋名字＋時間（右邊：有雷、分數、「⋯」）→ 片名那一列（不是這部片的頁面才有）→ 觀影那一行 → 內文（照格式）→ 照片 → 推噓｜留言｜分享。
   *  名字、觀影那一行、照片都是「伺服器有給才畫」：這裡不從別處補，誰看得到什麼跟原本一樣 */
  postCardU(o: {
    mark: string; // 這一張的記號（「⋯」開合用）
    cls?: string; jump?: string; why?: string;
    f1?: boolean; // 首位片友：這部片的第一則貼文
    by?: { name: string; color: string; emoji?: string; ph?: string; mb?: number; bg?: string } | null; // 看得到是誰（沒有 = 匿名）
    mine?: boolean; // 自己的
    anon?: boolean; // 自己的，但別人看到的是匿名（不公開帳號、只有自己看得到、沒登入發的）
    lock?: boolean; // 自己的，這一筆設成只有自己看得到
    at: number; ed?: boolean; f?: boolean /* 追蹤中 */;
    sp?: boolean; s?: number;
    film?: { title: string; fid?: string; thumb?: { src: string; url?: string; pending?: boolean }; onTap?: () => unknown /* 不給就是開電影頁 */ };
    meta?: string; // 觀影那一行（viewMeta 畫好的）
    body?: string; // 內文（已經照格式畫好，或是蓋板）
    photos?: string;
    warn?: string;
    vote?: { n?: number /* 不知道就不寫數字 */; my?: number; off?: boolean; up: (v: Record<string, string>) => unknown; down: (v: Record<string, string>) => unknown };
    talk?: { n?: number; onTap: (v: Record<string, string>) => unknown };
    share?: string; // 分享鈕（含它的選單）
    menu?: string; // 「⋯」裡的項目（沒有就不畫「⋯」）
    pre?: (v?: Record<string, string>) => void;
    tail?: string; // 接在最下面的（誰推了、第一則留言、查看全部留言）
  }): string {
    const me = o.mine ? (this.meNow() || { user: null }).user : null;
    const by = o.by || (me ? me : null);
    const name = by ? by.name : o.mine ? "我" : "匿名";
    const canGo = !!o.by && !(o.mine && o.anon);
    const toProfile = by && (canGo || o.mine) ? (v: Record<string, string>) => { if (o.pre) o.pre(v); this.go(() => (o.mine ? this.diaryView() : this.profileView(by.name)), "讀取個人頁…"); } : undefined;
    const a = agoLabel(o.at), ago = /^\d+ (分鐘|小時|天)$/.test(a) ? `${a}前` : a;
    const sub = [ago, o.ed ? "已編輯" : "", o.f ? "追蹤中" : "", o.lock ? "只有自己看得到" : o.mine && o.anon ? "別人看到：匿名" : ""].filter(Boolean).join("・");
    const open = this.cardMenu === o.mark;
    const film = o.film;
    const fallback = "if(this.dataset.url&&this.src!==this.dataset.url){this.src=this.dataset.url}else{this.remove()}";
    return (
      <article class={"po" + (o.cls ? " " + o.cls : "")} data-jump={o.jump}>
        {o.why ? <div class="po-why">推薦・{esc(o.why)}</div> : null}
        <div class="po-hd">
          {by ? (toProfile ? <button class="po-av" aria-label={`${by.name} 的個人頁`} onTap={toProfile}>{this.avatar(by)}</button> : <span class="po-av">{this.avatar(by)}</span>) : <span class="po-av"><span class="av anon" aria-hidden="true">{o.mine ? "我" : "匿"}</span></span>}
          <div class="po-who">{toProfile ? <button class="po-name" onTap={toProfile}>{this.nameMark(name, by)}</button> : <span class={"po-name" + (by || o.mine ? "" : " dim")}>{this.nameMark(name, by)}</span>}<em>{o.f1 ? <b class="po-f1">首位片友</b> : null}{o.lock ? <i class="ic-em" aria-hidden="true">{lucide("lock", 12)}</i> : null}{esc(sub)}</em></div>
          {o.sp ? <span class="nt-sp">有雷</span> : null}
          {o.s ? <span class={"nt-score " + ratingTier("imdb", o.s)}>{o.s} 分</span> : null}
          {o.menu ? <button class={"po-ib po-dots" + (open ? " on" : "")} aria-label="更多" aria-expanded={open ? "true" : "false"} onTap={(v: Record<string, string>) => { if (o.pre) o.pre(v); this.cardMenu = open ? "" : o.mark; }}><svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button> : null}
        </div>
        {open && o.menu ? <div class="po-menu">{o.menu}</div> : null}
        {film ? (
          <button class="po-film" aria-label={film.onTap ? `《${film.title}》，開我的紀錄` : `《${film.title}》，開電影頁`} onTap={(v: Record<string, string>) => { if (o.pre) o.pre(v); return film.onTap ? film.onTap() : this.openTitle(film.title, film.fid); }}>
            <span class="po-poster">
              {film.thumb && film.thumb.pending && !film.thumb.src ? <span class="thumb none" /> : (
                <GenPoster cls="thumb" title={film.title}>
                  {film.thumb && film.thumb.src ? <img src={film.thumb.src} data-url={film.thumb.url && film.thumb.url !== film.thumb.src ? film.thumb.url : undefined} alt="" loading="lazy" onerror={fallback} /> : null}
                </GenPoster>
              )}
            </span>
            <span class="po-fi"><b>{esc(film.title)}</b></span>
            <i class="cv r" aria-hidden="true" />
          </button>
        ) : null}
        {o.meta || null}
        {o.body || null}
        {o.photos || null}
        {o.warn ? <div class="th-warn">{esc(o.warn)}</div> : null}
        {o.vote || o.talk || o.share ? (
          <div class="po-acts">
            {o.vote ? (o.vote.off ? <span class="po-vote off" aria-label={o.vote.n != null ? `推減噓：${o.vote.n}` : "推噓"}><span class="po-v u">{ARROW_UP}{o.vote.n != null ? <b>{o.vote.n}</b> : null}</span><i aria-hidden="true" /><span class="po-v d">{ARROW_DOWN}</span></span> : (
              <span class={"po-vote" + (o.vote.my === 1 ? " up" : o.vote.my === -1 ? " down" : "")}>
                <button class="po-v u" aria-label="推" aria-pressed={o.vote.my === 1 ? "true" : "false"} onTap={o.vote.up}>{ARROW_UP}{o.vote.n != null ? <b aria-label={`推減噓：${o.vote.n}`}>{o.vote.n}</b> : null}</button>
                <i aria-hidden="true" />
                <button class="po-v d" aria-label="噓" aria-pressed={o.vote.my === -1 ? "true" : "false"} onTap={o.vote.down}>{ARROW_DOWN}</button>
              </span>
            )) : null}
            {o.talk ? <button class="po-pill" aria-label={o.talk.n != null ? `留言，目前 ${o.talk.n} 則` : "看留言"} onTap={o.talk.onTap}>{BUBBLE}{o.talk.n ? <b>{o.talk.n}</b> : null}</button> : null}
            <span class="po-sp" />
            {o.share || null}
          </div>
        ) : null}
        {o.tail || null}
      </article>
    );
  }
  /** 貼文卡的內文：照格式顯示；有雷（或被噓到摺疊）的先蓋住，點一下才顯示。各處同一句 */
  postBody(x: string, shown: boolean, show: (v: Record<string, string>) => unknown, o: { sunk?: boolean; onTap?: (v: Record<string, string>) => unknown } = {}): string {
    if (!x) return "";
    if (!shown) return <button class="nt-cover" onTap={show}>{o.sunk ? "被噓到摺疊了，點一下顯示" : "有雷，點一下顯示"}</button>;
    return o.onTap ? <div class="po-tx" role="button" aria-label="看留言" onTap={o.onTap}>{this.noteBody(x)}</div> : <div class="po-tx">{this.noteBody(x)}</div>;
  }
  /** 貼文卡的分享鈕（小飛機）：點一下先問「傳文字和連結／分享圖卡」，長按複製連結 */
  postShare(title: string, n: ReviewNote, o: { pre?: (v?: Record<string, string>) => void; anon?: boolean } = {}): string {
    return <><button class="po-ib" aria-label="分享（長按複製連結）" onTap={(v: Record<string, string>) => { if (o.pre) o.pre(v); this.cardMenu = ""; this.shareNoteAsk(title, n, undefined, o.anon); }} onLongPress={async () => { Pasteboard.copy(this.noteLink(title, n)); await this.ui.toast("已複製連結"); }}>{PLANE}</button>{this.shareNoteDlg(title, n)}</>;
  }
  /** 貼文卡上按推（1）／噓（-1）：再點一次同一個就收回。清單上沒有「我按過哪一個」時，先讀這部片的貼文才知道要送什麼 */
  /** name = 這則是誰的（別人寫一樣的內容時才不會推錯）；known = 畫面上已經看得到我按過哪一個。還看不到時按到已經按過的那一個：只點亮，不收回 */
  async cardVote(title: string, id: number, dir: number, x: string, name: string, known: boolean): Promise<{ p: number; my: number } | null> {
    try {
      const n = await this.noteOf(title, { id, x, name });
      if (n && !known && n.my === dir) return { p: n.p || 0, my: dir };
      if (!n) { await this.ui.toast("這則貼文已經不在了。"); return null; }
      const v = n.my === dir ? 0 : dir;
      const r = await voteNote(title, n.id, v);
      const now = r.notes.find((y) => y.id === n.id);
      return { p: now ? now.p || 0 : (n.p || 0) + v - (n.my || 0), my: v };
    } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); return null; }
  }
  fcDraft = ""; // 留言頁：輸入框打到一半的字
  fcErr = ""; // 留言頁：剛剛沒送成功的原因（字留在框裡，寫在輸入框上面）
  fcPh: string[] = []; // 留言頁：要附的照片（最多 1 張）
  fcUp = 0; // 留言頁：還在上傳的照片數
  fcGen = 0; // 留言頁：送出過幾次（用來把輸入框清空，見下面）
  fcTo = 0; // 留言頁：正在回覆哪一則（0 = 直接留言給這則貼文）
  fcOpen: number[] = []; // 留言頁：展開了回覆的那幾則留言
  fcEntry: DiaryEntry | null = null; // 留言面板開著的是哪一則貼文（null = 沒開）
  fcAnim = false; // 留言面板剛打開（這一次畫要放滑上來的動畫）
  /** 動態貼文的留言面板（像 IG 的留言，從下面滑上來的半頁，蓋在動態上面；不是另外一頁）：上面是那則貼文，下面一則一則留言，留言的回覆收在它底下（點了展開），最下面直接打字留言。
   *  留言就是討論區裡那則貼文的回覆、愛心就是推，兩邊是同一份 */
  async feedSheet(e: DiaryEntry): Promise<string> {
    const lk = e.lk, by = e.by!;
    let list = notesCached(e.title), failed = "";
    try { list = await loadNotes(e.title); } catch (err) { if (!list) failed = String((err as Error)?.message || err); }
    const notes = list ? list.notes : [];
    const root = lk && lk.id ? notes.find((n) => n.id === lk.id) : undefined;
    const gone = (n: ReviewNote) => !!n.del || (!!n.hidden && !n.mine);
    const kidsOf: Record<number, ReviewNote[]> = {};
    for (const n of notes) if (n.r) (kidsOf[n.r] ||= []).push(n);
    const byOld = (x: ReviewNote, y: ReviewNote) => x.at - y.at || x.id - y.id;
    /** 一則留言底下所有的回覆（回覆的回覆也攤平成同一層），照時間由舊到新 */
    const under = (id: number): ReviewNote[] => (kidsOf[id] || []).reduce((all, k) => all.concat([k], under(k.id)), [] as ReviewNote[]);
    const tops = root ? (kidsOf[root.id] || []).slice().sort(byOld) : [];
    const threads = tops.map((n) => ({ n, kids: under(n.id).filter((k) => !gone(k)).sort(byOld) })).filter((t) => !gone(t.n) || t.kids.length);
    // 動態上那一則的數字跟著更新（讚、留言數、第一則留言）
    if (root && lk) {
      const live = threads.reduce((all, t) => all.concat(gone(t.n) ? [] : [t.n], t.kids), [] as ReviewNote[]);
      const first = live.slice().sort(byOld).find((n) => !n.sp && n.x && !n.bk);
      lk.n = root.p || 0; lk.my = root.my || 0; lk.c = live.length;
      if (first) lk.c1 = { name: first.by ? first.by.name : "", x: Array.from(notePlain(first.x)).slice(0, 60).join("") }; else delete lk.c1;
    }
    const keep = (v?: Record<string, string>) => { if (v && typeof v.cx === "string") this.fcDraft = v.cx; };
    const say = async (job: Promise<unknown>, done: string) => { try { await job; if (done) await this.ui.toast(done); return true; } catch (err) { await this.ui.toast(String((err as Error)?.message || err)); return false; } };
    const nameOf = (n: ReviewNote) => (n.by ? n.by.name : n.mine ? "我" : "匿名");
    const to = this.fcTo ? notes.find((n) => n.id === this.fcTo && !gone(n)) : undefined;
    const send = async (v?: Record<string, string>) => {
      keep(v);
      const text = noteTidy(this.fcDraft);
      if (!root) return;
      if (this.fcUp) return void (await this.ui.toast("照片還在上傳，等一下再送出"));
      if (!text) return void (await this.ui.toast(this.fcPh.length ? "放照片要寫一點文字" : "先寫一句再送出"));
      if (Array.from(text).length > noteMax()) return void (await this.ui.toast(`留言最多 ${noteMax()} 個字`));
      const top = to ? threads.find((t) => t.n.id === to.id || t.kids.some((k) => k.id === to.id)) : undefined;
      const parent = to ? to.id : root.id, ph = this.fcPh.slice();
      let sent: { notes: ReviewNote[] } | null = null;
      // 沒送成功：字留在框裡，上面寫一行原因（不是跳一下就消失的提示）
      this.fcErr = "";
      const ok = await addNote(e.title, text, noteLooksSpoiler(notePlain(text)), parent).then((r) => { sent = r; return true; }, (err) => {
        const m = String((err as Error)?.message || err);
        this.fcErr = /稍後再試|fetch|network|load failed|timeout/i.test(m) ? "沒送成功：連線中斷。再按一次送出。" : `沒送成功：${m.replace(/[。.]$/, "")}。`;
        return false;
      });
      if (ok) {
        // 留言附的照片：掛到剛送出的那一則上（用內容和回覆的對象找回它的編號）
        const mine = ph.length && sent ? (sent as { notes: ReviewNote[] }).notes.filter((n) => n.mine && n.r === parent && !n.del && n.x === text).sort((p, q) => q.at - p.at || q.id - p.id)[0] : null;
        if (ph.length) { if (mine) { await dataReady(); await say(social("post-imgs", { m: dataKey(e.title), title: e.title, id: mine.id, urls: ph }).then(() => { mine.im = ph; const c = notesCached(e.title), hit = c ? c.notes.find((n) => n.id === mine.id) : null; if (hit) hit.im = ph; }), ""); } else await this.ui.toast("留言送出了，但照片沒有附上去"); }
        this.fcPh = [];
        this.fcDraft = ""; this.fcTo = 0; this.fcGen++; if (top && this.fcOpen.indexOf(top.n.id) < 0) this.fcOpen = [...this.fcOpen, top.n.id]; await this.askNickname();
      }
    };
    const addPhoto = async (v?: Record<string, string>) => {
      keep(v);
      await this.uploadPostPhotos(1 - this.fcPh.length - this.fcUp, (url) => { if (!this.fcPh.length) this.fcPh = [url]; }, (n) => { this.fcUp = Math.max(0, this.fcUp + n); });
    };
    const ago = (at: number) => { const a = agoLabel(at); return /^\d+ (分鐘|小時|天)$/.test(a) ? `${a}前` : a; };
    // 留言可以做成圖卡分享（上面帶著那則貼文）：留言和貼文都沒標有雷、沒被隱藏，留言的人有公開的暱稱或是自己
    const canShare = (n: ReviewNote) => IS_WEB && !!root && !root.sp && !gone(root) && !n.sp && !!n.x && !!(n.mine || n.by);
    const row = (n: ReviewNote, small: boolean): string => {
      if (gone(n)) return <div class="fc gone"><span class="fc-x dim">{n.del ? "這則留言已經刪除" : "這則留言已被隱藏"}</span></div>;
      if (n.bk && !n.mine && this.noteShown.indexOf(n.id) < 0) return <div class="fc gone"><button class="fc-x dim" onTap={(v: Record<string, string>) => { keep(v); this.noteShown = [...this.noteShown, n.id]; }}>已封鎖的片友的留言・<u>顯示</u></button></div>;
      const who = nameOf(n), p = n.p || 0;
      const vote = (dir: number) => async (v: Record<string, string>) => { keep(v); await say(voteNote(e.title, n.id, n.my === dir ? 0 : dir), ""); };
      const open = !n.sp || this.noteShown.indexOf(n.id) >= 0;
      const toProfile = n.by ? (v: Record<string, string>) => { keep(v); this.go(() => this.profileView(n.by!.name), "讀取個人頁…"); } : undefined;
      const tag = n.oa ? "發文者" : n.r1 ? "第一則留言" : "";
      return (
        <div class={"fc" + (small ? " kid" : "") + (this.fcTo === n.id ? " to" : "")}>
          {n.by ? <button class="fc-av" aria-label={`${who} 的個人頁`} onTap={toProfile}>{this.avatar(n.by)}</button> : <span class="fc-av"><span class="av anon" aria-hidden="true">{n.mine ? "我" : "匿"}</span></span>}
          <div class="fc-b">
            <div class="fc-h">{toProfile ? <button class="fc-name" onTap={toProfile}>{this.nameMark(who, n.by)}</button> : <span class="fc-name dim">{esc(who)}</span>}{tag ? <b class={"fc-tag" + (n.oa ? " oa" : "")}>{tag}</b> : null}<em>{esc(ago(n.at))}{n.ed ? "・已編輯" : ""}</em></div>
            {open ? <><div class="fc-x">{this.noteBody(n.x)}</div>{n.im && n.im.length ? this.photoGrid(n.im, !!n.mine, true) : null}</> : <button class="nt-cover" onTap={(v: Record<string, string>) => { keep(v); this.noteShown = [...this.noteShown, n.id]; }}>有雷，點一下顯示</button>}
            {n.ou ? <div class="fc-ou"><i class="ic-em" aria-hidden="true">{ARROW_UP}</i>發文者推了</div> : null}
            <div class="fc-ops">
              <button onTap={(v: Record<string, string>) => { keep(v); this.fcTo = n.id; if (n.by && this.fcDraft.indexOf("@" + n.by.name) < 0) this.fcDraft = `@${n.by.name} ` + this.fcDraft; }}>回覆</button>
              {canShare(n) ? <><button onTap={(v: Record<string, string>) => { keep(v); this.cardMenu = ""; this.shareNoteAsk(e.title, n, root); }}>分享</button>{this.shareNoteDlg(e.title, n)}</> : null}
              <button class={"fc-dots" + (this.cardMenu === `c:${n.id}` ? " on" : "")} aria-label="更多" aria-expanded={this.cardMenu === `c:${n.id}` ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); this.cardMenu = this.cardMenu === `c:${n.id}` ? "" : `c:${n.id}`; }}><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button>
            </div>
            {this.cardMenu === `c:${n.id}` ? (
              <div class="po-menu fc-menu">
                {n.mine ? <button class="danger" onTap={(v: Record<string, string>) => { keep(v); this.cardMenu = ""; this.noteDelAsk = { id: n.id, sheet: true, title: e.title }; }}>{lucide("trash-2", 20)}刪除</button>
                  : <button onTap={(v: Record<string, string>) => { keep(v); this.cardMenu = ""; this.go(() => this.reportView(e.title, n, true)); }}>{lucide("flag", 20)}檢舉</button>}
                {!n.mine && n.by && signedIn() ? <button class="danger" onTap={(v: Record<string, string>) => { keep(v); this.cardMenu = ""; this.blockAsk = n.by!.name; }}>{lucide("ban", 20)}封鎖 {esc(n.by.name)}</button> : null}
              </div>
            ) : null}
          </div>
          <span class={"fc-vote" + (n.mine ? " off" : n.my === 1 ? " up" : n.my === -1 ? " down" : "")}>
            {n.mine ? <span class="fc-v">{ARROW_UP}</span> : <button class="fc-v u" aria-label="推" aria-pressed={n.my === 1 ? "true" : "false"} onTap={vote(1)}>{ARROW_UP}</button>}
            <b aria-label={`推減噓：${p}`}>{p}</b>
            {n.mine ? <span class="fc-v">{ARROW_DOWN}</span> : <button class="fc-v d" aria-label="噓" aria-pressed={n.my === -1 ? "true" : "false"} onTap={vote(-1)}>{ARROW_DOWN}</button>}
          </span>
        </div>
      );
    };
    const shownX = !e.sp || this.noteShown.indexOf(-e.at) >= 0;
    const close = (v?: Record<string, string>) => { keep(v); this.fcEntry = null; this.fcTo = 0; this.noteDelAsk = null; this.fcErr = ""; this.cardMenu = ""; };
    // 上面那則貼文：自己的、別人看到是匿名的，畫自己的暱稱和頭像，後面說一聲
    const anonE = !!(e as DiaryEntry & { anon?: boolean }).anon, meU = anonE && by.name === "我" ? (this.meNow() || { user: null }).user : null;
    const rootIm = root && !gone(root) && root.im && root.im.length ? root.im : e.ph && e.ph.length ? e.ph : null;
    const anim = this.fcAnim; this.fcAnim = false; // 滑上來的動畫只在剛打開時放一次（之後按讚、展開回覆重畫時不要再滑）
    const area = <textarea name="cx" rows="1" oninput="window.__at&&__at(this)" maxlength={String(noteMax())} placeholder={to ? `回覆 ${nameOf(to)}…` : `留言給 ${by.name}…`}>{esc(this.fcDraft)}</textarea>;
    return (
      <>
      <div class="sh-bg" role="button" aria-label="關閉留言" onTap={close} />
      <div class={"sh" + (anim ? " in" : "")} role="dialog" aria-label="留言">
        <button class="sh-grab" aria-label="關閉留言" onTap={close}><i aria-hidden="true" /></button>
        <div class="sh-hd fc-hd"><b class="t-tail"><span>{esc(e.title)}</span><i>・留言</i></b>{(e as DiaryEntry & { here?: boolean }).here ? null : <button class="fc-go" onTap={(v: Record<string, string>) => { keep(v); this.noteReset(); this.noteFocus = { x: e.x, at: Date.now() }; this.go(() => this.notesView(e.title), "讀取貼文…"); }}>討論區<i class="cv r" aria-hidden="true" /></button>}<button class="fc-close" aria-label="關閉留言" onTap={close}><i class="xi" aria-hidden="true" /></button></div>
        <div class="sh-body">
        <div class="fc-post">
          <div class="po-hd">
            <span class="po-av">{meU ? this.avatar(meU) : anonE ? <span class="av anon" aria-hidden="true">{by.name === "我" ? "我" : "匿"}</span> : this.avatar(by)}</span>
            <div class="po-who"><span class="po-name">{this.nameMark(meU ? meU.name : by.name, meU || by)}</span><em>{root && root.f1 ? <b class="po-f1">首位片友</b> : null}{esc(ago(e.at))}{e.ed && e.x ? "・已編輯" : ""}{e.s ? `・${e.s} 分` : ""}{anonE && by.name === "我" ? "・別人看到：匿名" : ""}</em></div>
          </div>
          {shownX ? <><div class="po-tx">{this.noteBody(e.x)}</div>{rootIm ? this.photoGrid(rootIm, !!e.mine || by.name === "我", true) : null}</> : <button class="nt-cover" onTap={(v: Record<string, string>) => { keep(v); this.noteShown = [...this.noteShown, -e.at]; }}>有雷，點一下顯示</button>}
        </div>
        <div data-busy="1">
        {failed ? <div class="disc-st"><span>留言暫時讀不到</span><button class="cm-rbtn" onTap={(v: Record<string, string>) => { keep(v); dropNotesCache(e.title); }}>再試一次</button></div> : !root ? <div class="fc-empty">這則貼文已經不在了。</div> : (
          <div class="fc-list">
            {threads.length ? threads.map((t) => {
              const openKids = this.fcOpen.indexOf(t.n.id) >= 0;
              return (
                <div class="fc-th">
                  {row(t.n, false)}
                  {t.kids.length ? (openKids
                    ? <div class="fc-kids">{t.kids.map((k) => row(k, true))}<button class="fc-more" onTap={(v: Record<string, string>) => { keep(v); this.fcOpen = this.fcOpen.filter((x) => x !== t.n.id); }}><i aria-hidden="true" />隱藏回覆</button></div>
                    : <div class="fc-kids"><button class="fc-more" onTap={(v: Record<string, string>) => { keep(v); this.fcOpen = [...this.fcOpen, t.n.id]; }}><i aria-hidden="true" />查看 {t.kids.length} 則回覆</button></div>) : null}
                </div>
              );
            }) : <div class="fc-empty">還沒有人留言。</div>}
          </div>
        )}
        </div>
        </div>
        {root ? (
          <div class="fc-bar">
            {this.fcErr ? <div class="fc-note err" role="alert">{esc(this.fcErr)}</div> : !signedIn() ? <div class="fc-note">沒登入的留言顯示「匿名」，最多 {noteMax()} 字。</div> : null}
            {to ? <div class="fc-to">回覆 {esc(nameOf(to))}<button aria-label="取消回覆" onTap={(v: Record<string, string>) => { keep(v); this.fcTo = 0; }}><i class="xi" aria-hidden="true" /></button></div> : null}
            {/* 送出後要把輸入框清空：畫面更新時「內容沒變的輸入框」會保留使用者打的字，所以每送出一次就換一種外框，讓它整個重畫 */}
            <div class="cmp fc-cmp">
              {this.fcGen % 2 ? <div class="fc-ta">{area}</div> : <span class="fc-ta">{area}</span>}
              {this.fcPh.length || this.fcUp ? (
                <div class="cmp-ph">
                  {this.fcPh.map((u) => <span class="pw-th"><img src={u} alt="" /><button aria-label="拿掉這張照片" onTap={(v: Record<string, string>) => { keep(v); this.fcPh = []; }}><i class="xi" aria-hidden="true" /></button></span>)}
                  {this.fcUp ? <span class="pw-th busy">上傳中…</span> : null}
                </div>
              ) : null}
              {this.cmpBar({ photo: signedIn() && !this.fcPh.length && !this.fcUp ? addPhoto : undefined, send: <button class="fc-send" onTap={send}>送出</button> })}
            </div>
          </div>
        ) : null}
      </div>
      {this.noteDelAsk && this.noteDelAsk.sheet && this.noteDelAsk.title === e.title ? this.noteDelDlg(true, async (id) => { if (this.fcTo === id) this.fcTo = 0; await say(deleteNote(e.title, id), "已刪除"); }) : null}
      </>
    );
  }
  feedMem: { list: DiaryEntry[]; more: boolean; following: number; tab: "rec" | "fol"; rest?: FeedRef[]; sug?: FeedSug[] } | null = null; // 動態：讀過的先留著（按讚、從別頁返回不用整份重讀；點社群頁籤時重讀）
  meEntry: "seg" | "av" = "av"; // 社群頁進自己片單的入口：右上角頭像（av）／切換的「我」（seg）
  feedTab: "rec" | "fol" | "me" = "rec"; // 社群：為你推薦（照分數排）／追蹤中（照時間排）／我（自己的個人頁和片單，跟「我的片單」同一份）
  feedOpen: string[] = []; // 合併起來的卡片（同一部片多人、同一個人一天評了幾部）：哪幾張展開了
  sugDone: Record<string, string> = {}; // 你可能想追蹤：按過追蹤的（following／requested）
  /** 推（1）／噓（-1），再點一次同一個就收回。有貼文的 = 推噓那則貼文（跟討論區同一個數字）；只有分數的 = 這筆紀錄自己的推噓 */
  async feedVote(e: DiaryEntry, dir: number): Promise<void> {
    const lk = e.lk;
    if (!lk || !e.by) return;
    const v = lk.my === dir ? 0 : dir;
    try {
      if (lk.id) { const r = await social<{ notes?: { id: number; p?: number }[] }>("note-vote", { m: e.k, title: e.title, id: lk.id, v }); const n = (r.notes || []).find((x) => x.id === lk.id); lk.n = n ? n.p || 0 : lk.n + v - (lk.my || 0); }
      else lk.n = (await social<{ n: number }>("entry-like", { name: e.by.name, m: e.k, v })).n;
      lk.my = v;
      // 「誰推了」那一行：自己有公開個人頁的話，跟著加上／拿掉
      const me = this.meMem && this.meMem.data.user;
      if (me && me.name) { const rest = (lk.who || []).filter((n) => n !== me.name); lk.who = v === 1 && me.pub ? [me.name, ...rest].slice(0, 2) : rest; }
    } catch (err) { await this.ui.toast(String((err as Error)?.message || err)); }
  }
  /** 社群頁籤：動態（追蹤對象最近看了什麼）、找人 */
  async activityView(): Promise<string> {
    const sy = this.sync();
    if (!sy || !sy.on())
      return (
        <Page title="社群">
          <Section hint="登入後可以追蹤別人、看他們最近看了什麼。">
            <Item icon="👤" title={LOGIN()} subtitle="登入後才有動態" accent onTap={() => sy && sy.login()} />
          </Section>
        </Page>
      );
    { const p = this.push(); if (this.pushJob) await Promise.race([this.pushJob, sleep(1500)]); this.pushSt = p ? await p.refresh().catch(() => "") : ""; }
    const segMe = this.meEntry === "seg";
    if (!segMe && this.feedTab === "me") this.feedTab = "rec";
    const seg = <div class="feed-seg"><Seg active={this.feedTab} items={[{ id: "rec", label: "為你推薦" }, { id: "fol", label: "追蹤中" }, ...(segMe ? [{ id: "me", label: "我" }] : [])]} onPick={(id: string) => { this.feedTab = id === "fol" ? "fol" : id === "me" ? "me" : "rec"; this.feedOpen = []; this.fcEntry = null; if (id === "me") { this.diaryMem = null; this.diaryUndated = false; } }} /></div>;
    // 右上角：搜尋片友＋自己的頭像（點了進我的片單）。還沒讀過自己的資料就讀一次（最多等 0.9 秒，讀好再補畫）
    if (!segMe && !this.meNow()) {
      const job = social<{ user: Profile | null; counts: SocialCounts; admin?: boolean; unread?: number }>("me").then((d) => { this.meMem = { at: Date.now(), data: d }; this.meKeep(d.user, d.admin); }, () => undefined);
      await Promise.race([job, sleep(900)]); this.late.push(job);
    }
    const head = { left: <button class="bell" aria-label="記一筆" onTap={() => this.openPicker()}><i class="plus" aria-hidden="true" /></button>, right: <><button class="bell" aria-label="搜尋片友" onTap={() => this.openPeople()}>{MAG}</button></> };
    if (this.feedTab === "me")
      return (
        <Page title="社群" left={head.left} right={head.right}>
          {this.pushNudge()}
          <div data-busy="1">{seg}{await this.diaryView(true)}</div>
        </Page>
      );
    {
      if (this.feedMem && this.feedMem.tab !== this.feedTab) this.feedMem = null;
      if (!this.feedMem) {
        const tab = this.feedTab;
        if (tab === "rec") await dataReady();
        // 為你推薦：帶上這台收藏的片（片名鍵），伺服器拿來判斷「跟你有關」，不存
        const body = tab === "rec" ? { tab, fav: (this.settings.favMovies || []).map((f) => dataKey(f.title)).slice(0, 200), ...(this.settings.feedSugOff ? { nosug: 1 } : {}) } : {};
        const d = await social<{ list: DiaryEntry[]; more?: boolean; following: number; rest?: FeedRef[]; sug?: FeedSug[] }>("feed", body).catch(() => null);
        if (d) this.feedMem = { tab, list: (d.list || []).filter((e) => e.by), more: !!d.more, following: d.following, rest: d.rest, sug: d.sug };
      }
      const r = this.feedMem;
      const thumb = r && r.list.length ? await this.diaryThumbs(r.list) : null;
      if (this.fcEntry && !(r && r.list.indexOf(this.fcEntry) >= 0)) this.fcEntry = null; // 動態重讀過：那則貼文不是同一筆了，面板收起來
      const sheet = this.fcEntry ? await this.feedSheet(this.fcEntry) : null;
      const more = async () => {
        const last = r && r.list[r.list.length - 1];
        if (!r || !last) return;
        try {
          if (r.tab === "rec") { const d = await social<{ list: DiaryEntry[]; more?: boolean; rest?: FeedRef[] }>("feed", { tab: "rec", ids: r.rest || [] }); r.list = r.list.concat((d.list || []).filter((e) => e.by)); r.rest = d.rest || []; r.more = r.rest.length > 0; }
          else { const d = await social<{ list: DiaryEntry[]; more?: boolean }>("feed", { before: last.at }); r.list = r.list.concat((d.list || []).filter((e) => e.by)); r.more = !!d.more; }
        } catch (err) { await this.ui.toast(String((err as Error)?.message || err)); }
      };
      return (
        <Page title="社群" left={head.left} right={head.right}>
          {this.pushNudge()}
          <div data-busy="1" class="disc">
          {seg}
          {/* 不看有雷的：只在這一頁有效，不記在設定裡 */}
          {r && r.list.length ? this.filtBar([{ id: "fd.clean", text: "不看有雷的", on: this.feedClean, toggle: true, onTap: () => { this.filt = ""; this.feedClean = !this.feedClean; } }]) : null}
          {!r ? <Section><Note kind="warn" text="動態暫時讀不到" /></Section> : r.list.length ? (
            <div class="po-list">{this.feedClean && r.list.every((e) => e.sp && e.x) ? <div class="group"><div class="disc-st"><span>這個篩選下沒有貼文。</span><button class="cm-rbtn" onTap={() => { this.feedClean = false; }}>看全部</button></div></div> : this.feedCards(this.feedClean ? { ...r, list: r.list.filter((e) => !(e.sp && e.x)) } : r, thumb)}{r.more ? <button class="po-more" onTap={more}>載入更多</button> : null}</div>
          ) : (
            <>
              <Section>
                <Note text={r.tab === "rec" ? (r.following ? "最近還沒有新的紀錄和貼文。" : "最近還沒有公開的貼文。追蹤片友之後，他們的紀錄也會出現在這裡。") : r.following ? "你追蹤的人最近還沒有新的紀錄。" : "還沒有追蹤任何人。追蹤之後，他們評分、發貼文、記看過的片會出現在這裡。"} />
                <Item icon="🔍" title="搜尋片友" subtitle="看看誰公開了個人頁" onTap={() => this.openPeople()} />
              </Section>
              {r.tab === "rec" ? this.feedSug(r) : null}
            </>
          )}
          {r && r.list.length ? <p class="hint">{r.tab === "rec" ? "依你追蹤的人、看過和收藏的片排序；也會推薦公開帳號的貼文。只會出現對方公開的紀錄。" : "依時間排序。只會出現對方公開的紀錄。"}</p> : null}
          </div>
          {sheet}
          {this.cardDlgs()}
        </Page>
      );
    }
  }

  // ── 記一筆（使用者定的，2026-12）：分數、這次看過、貼文、特典四塊都選填，填哪幾塊存哪幾塊。這一頁只管新增；已經記的在「我的紀錄」改 ──
  postDraft: PostDraft | null = null; // 編輯貼文正在改的那一則、記一筆正在寫的那一筆
  postUp = 0; // 還有幾張照片在上傳
  postBusy = false;
  postQ = ""; // 選片的搜尋字
  placeQ = ""; // 選地點的搜尋字
  placeTab = "c"; // 選地點：c 影城／s 串流
  streamIcons: Record<string, string> | null = null; // 串流平台的圖示（TMDB 的平台圖）
  recFoc = false; // 記一筆：剛點了「＋ 寫貼文」，畫好後游標放進框裡
  recMenu = false; // 記一筆：「不是新的一次？」的小選單開著
  recPriv = false; // 記一筆：「誰看得到」的面板開著
  recUnrate = false; // 記一筆：正在問「取消評分？」
  recMine: { d: PostDraft; r?: RecMine; err?: boolean; job?: Promise<unknown>; dm?: unknown; gm?: unknown } | null = null; // 記一筆：這部片原本的紀錄
  /** 開「記一筆」。title 是哪一部片（一定要先選好；沒有片名的走 openPicker）；from 從哪裡進來，決定標題和哪幾塊先打開 */
  openPost(title: string, o: { from?: PostDraft["from"]; seen?: string; loc?: string; release?: string; plan?: WatchPlan; pops?: number } = {}): void {
    const from = o.from || "post";
    if (from === "post") { // 從「寫貼文」進來：這部片剛好有一篇草稿就直接帶入
      const mine = this.postDrafts().filter((x) => x.title === title && x.x.trim());
      if (mine.length === 1) return this.openDraft(mine[0], { from, pops: o.pops });
    }
    const d: PostDraft = { ...BLANK_DRAFT(), title, release: o.release, from, plan: o.plan, pops: o.pops || 0,
      seen: /^\d{4}-\d\d-\d\d$/.test(o.seen || "") ? o.seen! : "", loc: o.loc || "",
      op: { v: from !== "post", p: from === "plus" || from === "card" || from === "post", g: from === "plus" || from === "card" } };
    this.recStart(d);
    this.go(() => this.postView(d), "讀取中…");
  }
  recStart(d: PostDraft): void { d.base = this.postSig(d); this.postSpoilAsk = ""; this.postLeaveAsk = false; this.recMenu = this.recPriv = this.recUnrate = false; this.recMine = null; this.postWhyAt = 0; }
  /** 接著寫一篇草稿（四種舊草稿都認得：mode new 又看了一次／last 補最近那一次／note 只發心得／沒有）。replace = 換掉現在這一頁，不是再疊一頁 */
  openDraft(x: PostDraft, o: { from?: PostDraft["from"]; pops?: number; replace?: boolean } = {}): void {
    const d: PostDraft = { ...BLANK_DRAFT(), ...x, w: x.w.slice(), ph: x.ph.slice(), gifts: (x.gifts || []).map((g) => ({ ...g })), sent: x.sent || "", sentId: x.sentId || 0, from: o.from || "draft", pops: o.pops || 0 };
    if (d.mode === "new" || d.mode === "last") d.tv = d.mode;
    // 「只發心得」的草稿不動觀影紀錄；但裡面填過的日期、地點、片友不能不見：先收著，點「記這次看過」就帶回來
    if (d.mode === "note" && (d.seen || d.loc || d.w.length)) { d.hold = { seen: d.seen, loc: d.loc, w: d.w }; d.seen = ""; d.loc = ""; d.w = []; }
    delete d.mode;
    d.op = { v: !!(d.seen || d.loc || d.w.length), p: !!(d.x.trim() || d.ph.length) || o.from === "post", g: !!d.gifts.length };
    this.recStart(d);
    if (o.replace) { this.leaveAsk = ""; this.stack[this.stack.length - 1] = () => this.postView(d); }
    else this.go(() => this.postView(d), "讀取中…");
  }
  /** 從討論區、電影頁的「草稿：…接著寫」進來：直接開最新的那一篇 */
  openPostDraft(title: string): void {
    const x = this.postDrafts().find((y) => y.title === title && y.x.trim());
    if (x) this.openDraft(x); else this.openPost(title);
  }
  postLeaveAsk = false; // 記一筆、編輯貼文按返回：正在問要不要存
  /** 現在的內容（比對有沒有動過用）。分數只看有沒有改：原本的分數是背景讀回來的 */
  /** 有還沒存的內容的頁面（記一筆、觀影表單）：連同從它打開的子頁，都先不換新版（web/shim.ts 的 pageBusy） */
  holds: { page: View; on: () => boolean }[] = [];
  holdFor(on: () => boolean): void { const page = this.stack[this.stack.length - 1]; this.holds = [...this.holds.filter((h) => h.page !== page && this.stack.indexOf(h.page) >= 0), { page, on }]; }
  postSig(d: PostDraft): string { return JSON.stringify([d.title, d.s !== d.had ? d.s : "", d.x.trim(), d.sp, d.loc, d.seen, d.w, d.ph, d.tv || "", d.priv, d.gifts.map((g) => g.b)]); }
  /** 存起來的草稿（只存在這台裝置，最新的在前面，最多 POST_DRAFTS 篇）；舊版只存一篇（post-draft.json），第一次讀的時候搬進來 */
  postDrafts(): PostDraft[] {
    const ok = (d: any) => d && typeof d.title === "string" && typeof d.x === "string" && Array.isArray(d.w) && Array.isArray(d.ph);
    let list: PostDraft[] = [];
    try { const a = JSON.parse(platform().cacheGet("post-drafts.json") || "[]"); if (Array.isArray(a)) list = a.filter(ok); } catch (_) {}
    try {
      const o = JSON.parse(platform().cacheGet("post-draft.json") || "null");
      if (ok(o)) {
        const { again, saved, ...rest } = o;
        list = [{ ...rest, mode: again ? "new" : undefined, did: "d" + Date.now().toString(36), at: Date.now() }, ...list].slice(0, POST_DRAFTS);
        this.postDraftsSet(list);
      }
      if (o !== null) platform().cacheSet("post-draft.json", "");
    } catch (_) {}
    return list;
  }
  postDraftsSet(list: PostDraft[]): void { try { platform().cacheSet("post-drafts.json", JSON.stringify(list.map(({ base, foc, from, pops, plan, op, fail, ...d }) => d))); } catch (_) {} } // sent／sentId、try… 留著：已經發出去的那段字，接著寫時不會再發一次
  /** 把這一筆存成草稿（從草稿接著寫的更新那一篇，其餘存成新的、放最前面）；已經存好的那幾塊不放進去。回傳是不是滿了、拿掉了最舊的 */
  postDraftStash(d: PostDraft): boolean {
    const all = this.postDrafts().filter((x) => x.did !== d.did);
    const full = all.length >= POST_DRAFTS, ok = d.ok || {};
    const { ok: _ok, ...rest } = d;
    const left: PostDraft = { ...rest, gifts: d.gifts.filter((g) => !g.ok), ...(ok.v ? { seen: "", loc: "", w: [], tv: undefined, tryV: undefined, tryE: undefined } : {}), ...(ok.priv ? { priv: undefined } : {}), did: d.did || "d" + Date.now().toString(36), at: Date.now() };
    if (left.hold && !left.seen && !left.loc && !left.w.length) { left.mode = "note"; Object.assign(left, left.hold); } // 收著沒用到的那一組：照原本的樣子存回去
    delete left.hold;
    this.postDraftsSet([left, ...all].slice(0, POST_DRAFTS));
    return full;
  }
  postDraftDel(did?: string): void { if (did) this.postDraftsSet(this.postDrafts().filter((x) => x.did !== did)); }
  /** 草稿清單上的一行字：有文字寫文字，沒有就寫填了什麼 */
  draftLine(x: PostDraft): string {
    const t = notePlain(x.x).slice(0, 60);
    return t || [x.s && x.s !== x.had ? `${x.s} 分` : "", /^\d{4}-/.test(x.seen) ? `${this.dayShort(x.seen)} 看過` : "", x.gifts && x.gifts.length ? `特典 ${x.gifts.length} 件` : "", x.ph.length ? `照片 ${x.ph.length} 張` : ""].filter(Boolean).join("・") || "（還沒有文字）";
  }
  draftDelAsk = ""; // 草稿清單：正在問「刪除這篇草稿？」的那一篇（did）
  /** 草稿清單：title = 只列這部片的；pick = 點了哪一篇要做什麼 */
  async postDraftsView(pick: (x: PostDraft) => void, title?: string): Promise<string> {
    const all = this.postDrafts(), list = title ? all.filter((x) => x.title === title) : all;
    const when = (t?: number) => { if (!t) return ""; const d = new Date(t + 8 * 3600e3).toISOString(); return `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))} ${d.slice(11, 16)} 存的`; };
    const ask = this.draftDelAsk ? list.find((x) => x.did === this.draftDelAsk) || null : null; // 正在問要不要刪的那一篇
    return (
      <Page title="草稿" subtitle={list.length ? `${list.length} 篇・只存在這台裝置` : undefined} noTabs onBack={() => this.back()}>
        <Section>
          {list.map((x) => <Item title={x.title ? `《${x.title}》${x.s ? `・${x.s} 分` : ""}` : "還沒選電影"} subtitle={`${this.draftLine(x)}\n${when(x.at)}`} onTap={() => pick(x)} action={{ label: "刪除", hint: "刪除這篇草稿", onTap: () => { this.draftDelAsk = x.did || ""; } }} />)}
          {!list.length ? <Note text="還沒有草稿。寫到一半離開「記一筆」時，可以存成草稿。" /> : null}
        </Section>
        {list.length ? <p class="hint">最多存 {POST_DRAFTS} 篇；再存新的，最舊的那篇會被拿掉。</p> : null}
        {ask ? this.askDlg({
          title: "刪除這篇草稿？", text: `${ask.title ? `《${ask.title}》` : ""}這篇還沒發的內容會消失，不能復原。`, ok: "刪除",
          onCancel: () => { this.draftDelAsk = ""; },
          onOk: () => { this.draftDelAsk = ""; this.postDraftDel(ask.did); if (this.postDraft && this.postDraft.did === ask.did) this.postDraft.did = undefined; },
        }) : null}
      </Page>
    );
  }
  /** 編輯自己的一則貼文：開發文頁，帶入原本的文字、有沒有雷、照片；存的時候改在原本那一則上（留言、推噓都留著） */
  async openPostEdit(title: string, n: { id: number; x: string; sp?: number; im?: string[] }): Promise<void> {
    await dataReady();
    const k = dataKey(title), c = communityCached(title);
    const old = await this.myEntry(k);
    const had = old && old.s ? old.s : c ? c.mine || 0 : 0, ph = (n.im || []).slice();
    this.postDraft = { ...BLANK_DRAFT(), title, s: had, had, x: n.x, sent: "", sentId: 0, sp: !!n.sp, loc: locOf(old), seen: old ? old.seen : "", w: ((old && old.w) || []).map((u) => u.name), ph, editId: n.id, x0: n.x, sp0: !!n.sp, ph0: ph.slice() };
    this.postDraft.base = this.postSig(this.postDraft);
    this.postSpoilAsk = ""; this.postLeaveAsk = false; this.postDelSure = false;
    this.go(() => this.postEditView(), "讀取中…");
  }
  postWhyAt = 0; // 記一筆、編輯貼文：按了變淡的按鈕（捲到缺的那一欄、閃一下）的時間
  /** 編輯自己的一則貼文（使用者定的，2026-12）：左上角返回、右上角固定「儲存」（沒改、還不能存時變淡），缺什麼寫在那一欄正下方。
   *  只改這一則的內文、照片、有沒有雷和這部片的分數；觀影紀錄、特典在「我的紀錄」改 */
  async postEditView(): Promise<string> {
    const d = this.postDraft!;
    const keep = (v?: Record<string, string>) => { if (v && typeof v.px === "string") d.x = v.px; };
    const max = noteMax();
    await dataReady();
    const fk = dataKey(d.title);
    const mine = ((await Promise.race([loadNotes(d.title).catch(() => null), sleep(3000).then(() => null)])) || notesCached(d.title) || { notes: [] as ReviewNote[] }).notes.filter((n) => n.mine && !n.r && !n.del);
    const self = mine.find((n) => n.id === d.editId);
    const kids = (id: number, all: ReviewNote[]): number => all.filter((n) => n.r === id && !n.del).reduce((s, c) => s + 1 + kids(c.id, all), 0);
    const kidN = self ? kids(self.id, (notesCached(d.title) || { notes: [] as ReviewNote[] }).notes) : undefined;
    const thumb = await this.diaryThumbs([{ k: fk, title: d.title } as DiaryEntry]);
    const dirty = () => !!this.postUp || this.postSig(d) !== d.base;
    const other = d.s !== d.had || d.sp !== d.sp0 || d.ph.join("\n") !== (d.ph0 || []).join("\n"); // 內文以外有沒有改
    const empty = !noteTidy(d.x);
    const canSave = !empty && dirty();
    const save = async (v?: Record<string, string>) => {
      keep(v);
      if (this.postBusy) return;
      const x = noteTidy(d.x);
      // 還不能存：捲到缺的那一欄、閃一下（原因就寫在那一欄下面）
      if (!x) { this.postWhyAt = Date.now(); return; }
      if (!dirty()) { await this.ui.toast("沒有改任何地方。"); return; }
      if (!d.s) { await this.ui.toast("先給這部片一個分數"); return; }
      if (Array.from(x).length > max) { await this.ui.toast(`貼文最多 ${max} 個字`); return; }
      if (this.postUp) { await this.ui.toast("照片還在上傳，等一下再儲存"); return; }
      if (!d.sp && noteLooksSpoiler(x) && x !== d.x0 && this.postSpoilAsk !== x) { this.postSpoilAsk = x; await this.ui.toast("這段看起來可能有雷：要標記就點「有雷」，不用的話再按一次儲存"); return; }
      this.postBusy = true;
      let scored = false;
      try {
        const k = dataKey(d.title);
        if (x !== d.x0 || d.sp !== d.sp0) { await editNote(d.title, d.editId!, x, d.sp); d.x0 = x; d.sp0 = d.sp; }
        if (d.ph.join("\n") !== (d.ph0 || []).join("\n")) { await social("post-imgs", { m: k, title: d.title, id: d.editId, urls: d.ph }); d.ph0 = d.ph.slice(); dropNotesCache(d.title); }
        if (d.s !== d.had) { await communityVote(d.title, d.s); d.had = d.s; scored = true; dropNotesCache(d.title); await this.myDiary(true).catch(() => []); }
        this.postDraft = null; this.postsDirty();
        this.back();
        await this.ui.toast("已儲存");
      } catch (err) {
        const msg = String((err as Error)?.message || err);
        await this.ui.toast(scored ? `${msg}（分數已經改了）` : msg);
      } finally { this.postBusy = false; }
    };
    const leave = (v?: Record<string, string>) => { keep(v); if (dirty()) { this.postLeaveAsk = true; return; } this.postDraft = null; this.back(); };
    const addPhotos = async (v?: Record<string, string>) => {
      keep(v);
      await this.uploadPostPhotos(POST_IMGS - d.ph.length - this.postUp, (url) => { if (d.ph.indexOf(url) < 0 && d.ph.length < POST_IMGS) d.ph = [...d.ph, url]; }, (n) => { this.postUp = Math.max(0, this.postUp + n); });
    };
    const delPost = async () => {
      if (this.postBusy) return;
      this.postBusy = true;
      try {
        await deleteNote(d.title, d.editId!);
        this.postDelSure = false; this.postDraft = null; this.postsDirty();
        await this.myDiary(true).catch(() => []);
        this.back();
        await this.ui.toast("已刪除");
      } catch (err) { await this.ui.toast(String((err as Error)?.message || err)); }
      finally { this.postBusy = false; }
    };
    const warn = this.scoreWarnText(d.had, d.s, mine.length);
    const flash = this.postWhyAt && Date.now() - this.postWhyAt < 1500;
    // 打字的時候畫面不重畫：右上角的「儲存」和下面那行紅字跟著輸入框的內容切換
    const live = "window.__at&&__at(this);var p=this.closest('.page'),b=p.querySelector('.bar-save'),h=p.querySelector('.pe-why'),e=!this.value.trim();if(b)b.classList.toggle('off',e||(this.value===this.dataset.x0&&!b.dataset.other));if(h)h.hidden=!e;this.closest('.nw-box').classList.toggle('lg-red',e)";
    return (
      <div class="page nw pe">
        <header class="bar">
          <button class="back" onTap={leave}><i class="cv l bk" aria-hidden="true"></i>返回</button>
          <div class="bar-title"><div class="t">編輯貼文</div></div>
          <button class={"bar-save" + (canSave ? "" : " off")} data-other={other ? "1" : undefined} onTap={save}>儲存</button>
        </header>
        <div class="cmp nw-cmp">
          <main class="content nw-body">
            <div class="nw-film pe-film">
              <span class="en-poster">{this.posterBox(d.title, thumb(fk))}</span>
              <span class="nw-film-b"><b>{esc(d.title)}</b></span>
            </div>
            <h2 class="sec-title pe-lab">分數</h2>
            <div class="group pe-score">
              {this.scoreCells(d.s, (n, v) => { keep(v); d.s = n; })}
              {warn ? <p class="cm-warn" role="status">{esc(warn)}</p> : null}
            </div>
            <h2 class="sec-title pe-lab">內文</h2>
            <div class={"nw-box" + (empty ? " lg-red" : "")}>
              <textarea class="fb-area cmp-ta nw-ta" name="px" data-x0={d.x0 || ""} oninput={live} maxlength={String(max)} placeholder="寫下你的心得…" aria-label="內文">{esc(d.x)}</textarea>
              {d.ph.length || this.postUp ? (
                <div class="cmp-ph">
                  {d.ph.map((u) => <span class="pw-th"><img src={u} alt="" /><button aria-label="拿掉這張照片" onTap={(v: Record<string, string>) => { keep(v); d.ph = d.ph.filter((z) => z !== u); }}><i class="xi" aria-hidden="true" /></button></span>)}
                  {this.postUp ? <span class="pw-th busy">上傳中…</span> : null}
                </div>
              ) : null}
              {d.ph.length + this.postUp < POST_IMGS ? (
                <label class="nw-addph" aria-label="加照片">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="m5 17.5 4.5-4.5 3.5 3.5 2.5-2.5 3.5 3.5" /></svg>
                  <input type="file" accept="image/*" multiple aria-label="加照片" onFile={addPhotos} />
                </label>
              ) : null}
            </div>
            <p class={"hint why pe-why" + (flash ? " flash" : "")} hidden={empty ? undefined : "hidden"} data-jump={flash ? `pe-${this.postWhyAt}` : undefined} role="alert">還沒寫內容，沒辦法儲存。想刪掉這則貼文，按最下面的「刪除這則貼文」。</p>
            <div class="nw-chips">
              <button class={"nw-chip nw-fix nw-spo" + (d.sp ? " on" : "")} aria-pressed={d.sp ? "true" : "false"} aria-label="有雷：別人要點一下才看得到內容" onTap={(v: Record<string, string>) => { keep(v); d.sp = !d.sp; }}>有雷</button>
            </div>
            <p class="hint">{self ? `${this.dayShort(self.at)} 發的。` : ""}改了之後留言和推噓都會留著，貼文上會標「已編輯」。最多 {max} 個字、{NOTE_LINES} 行；照片最多 {POST_IMGS} 張。</p>
            <p class="hint">這裡只改這則貼文和分數；哪一天看、在哪裡看、特典到「我的紀錄」改。</p>
            <button class="btn danger nw-del" onTap={(v?: Record<string, string>) => { keep(v); this.postDelSure = true; }}>刪除這則貼文</button>
          </main>
          <div class="nw-foot">{this.cmpBar({ photo: d.ph.length + this.postUp < POST_IMGS ? addPhotos : undefined })}</div>
        </div>
        {this.postDelSure ? this.delDlg(false, () => { this.postDelSure = false; }, delPost, kidN) : null}
        {this.postLeaveAsk ? (
          <div class="dlg-wrap">
            <div class="dlg-bg" onTap={() => { this.postLeaveAsk = false; }}></div>
            <div class="dlg" role="alertdialog" aria-modal="true" aria-label="要儲存嗎？">
              <div class="dlg-tx"><b>要儲存嗎？</b><p>{empty ? "內文是空的，沒辦法儲存。現在離開的話，這次改的不會存。" : "現在離開的話，這次改的不會存。"}</p></div>
              <div class="dlg-col">
                {empty ? null : <button type="button" class="ok" onTap={async () => { this.postLeaveAsk = false; await save(); }}>儲存</button>}
                <button type="button" class="danger" onTap={() => { this.postLeaveAsk = false; this.postDraft = null; this.back(); }}>不存了</button>
                <button type="button" onTap={() => { this.postLeaveAsk = false; }}>繼續修改</button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }
  postDelSure = false; // 編輯貼文：正在問「刪除這則貼文？」
  postSpoilAsk = ""; // 已經提醒過「可能有雷」的那段字（再按一次就照送）
  /** 這部片原本的紀錄。讀不到就丟錯（不能當成「沒記過」：會多記一次、把原本的設定蓋掉） */
  async recRead(title: string, force = false): Promise<RecMine> {
    await dataReady();
    const k = dataKey(title), acct = signedIn();
    if (force) dropNotesCache(title);
    let e: DiaryEntry | null = null;
    if (acct) {
      e = (await this.myDiary(force)).find((x) => x.k === k) || null;
      if (!e && this.diaryMore) { // 片單只拿得到最近 100 筆：更早的單獨問這一筆
        const r = await social<{ list: DiaryEntry[]; one?: number }>("mine", { m: k, one: 1 });
        e = r.one ? (r.list || []).find((x) => x.k === k) || null : null;
        if (e && this.diaryMem && !this.diaryMem.list.some((x) => x.k === k)) this.diaryMem.list.push(e);
      }
    }
    const [notes, gifts, c, me] = await Promise.all([
      Promise.race([loadNotes(title).catch(() => null), sleep(3000).then(() => null)]).then((x) => x || notesCached(title) || null),
      acct ? this.myGifts(force).catch(() => [] as Gift[]) : Promise.resolve([] as Gift[]),
      acct ? Promise.resolve(communityCached(title)) : force ? communityStats(title) : Promise.resolve(communityCached(title)).then((x) => x || communityStats(title)),
      !acct ? Promise.resolve(null) : this.meNow() || social<{ user: Profile | null; counts: SocialCounts; admin?: boolean }>("me").then((d) => { this.meMem = { at: Date.now(), data: d }; return this.meNow(); }, () => null),
    ]);
    if (acct && !me) throw new Error("暫時連不上，請稍後再試"); // 不知道帳號公不公開，就不能寫「誰看得到」
    const mine = notes ? notes.notes.filter((n) => n.mine && !n.r && !n.del).length : 0;
    const posts = Math.max(mine, notes ? 0 : e ? e.pn || (e.x ? 1 : 0) : 0), u = me ? me.user : null;
    return { e, had: e && e.s ? e.s : c ? c.mine || 0 : 0, gifts: gifts.filter((g) => g.k === k).length, posts, full: posts >= NOTES_PER_FILM, tags: c && c.myTags ? c.myTags.length : 0, pub: !u || !!u.pub, named: !!(u && u.name) };
  }
  /** 上一次送的（改某一次、刪某一次）其實存進去了沒有：看重讀的紀錄 */
  seenFixed(t: SeenFix, vs: Viewing[]): boolean {
    const n = (x: SeenOne) => vs.filter((v) => this.sameView(v, x)).length;
    return n(t.from) < t.nf && (!t.to || n(t.to) > t.nt);
  }
  seenFix(vs: Viewing[], from: SeenOne, to: SeenOne | undefined, label: string): SeenFix {
    const n = (x: SeenOne) => vs.filter((v) => this.sameView(v, x)).length;
    return { from, to, nf: n(from), nt: to ? n(to) : 0, label };
  }
  /** 一次觀影是不是同一筆：日期、地點、片友都一樣 */
  sameView(v: Viewing, x: { seen: string; loc: string; w: string[] }): boolean { const t = (y: string) => y.replace(/\s+/g, " ").replace(/^(.\|) /, "$1").trim(); return v.seen === (x.seen || "?") && t(v.loc || "") === (/^h\|/.test(x.loc) ? "" : t(x.loc)) && v.w.map((u) => u.name).sort().join("\n") === x.w.slice().sort().join("\n"); }
  /** 這次看過要記到哪裡：第一次、新的一次、同一天已經記過（補在那一次）、只標過看過沒有日期（補上）、使用者指定的那一次。
   *  補在舊的那一次時，沒填的照原本的（body 只有改了的欄位，空的不會蓋掉） */
  recAim(d: PostDraft, e: DiaryEntry | null): { kind: "first" | "new" | "same" | "bare" | "pick"; vi: number | "new"; seen: string; loc: string; locLabel: string; w: string[]; body: Record<string, unknown> | null } {
    const vs = viewingsOf(e), day = /^\d{4}-/.test(d.seen);
    let kind: "first" | "new" | "same" | "bare" | "pick" = vs.length ? "new" : "first", i = -1;
    if (vs.length && d.tv !== "new") {
      const tv = d.tv;
      if (tv === "last") { kind = "pick"; i = Math.max(0, day ? vs.findIndex((v) => v.seen === d.seen) : 0); } // 存草稿之後又記了更近的一次：日期對得上的那一次才是當時要補的
      else if (tv) { i = vs.findIndex((v) => v.seen === tv.seen && (v.loc || "") === tv.loc); if (i >= 0) kind = "pick"; }
      if (i < 0 && vs.length === 1 && !/^\d{4}-/.test(vs[0].seen) && !vs[0].loc && !vs[0].w.length && !(e!.how || []).length) { kind = "bare"; i = 0; }
      if (i < 0 && day) {
        const at = vs.findIndex((v) => v.seen === d.seen);
        if (at >= 0 && !(d.loc && vs[at].loc && vs[at].loc !== d.loc)) { kind = "same"; i = at; } // 同一天、但影城不一樣：那是另一場，不去蓋掉原本的
      }
    }
    if (i < 0) return { kind, vi: kind === "first" ? 0 : "new", seen: d.seen, loc: d.loc, locLabel: d.loc ? locText(d.loc) : "", w: d.w, body: d.seen ? { seen: d.seen, ...locBody(d.loc), w: d.w } : null };
    const v = vs[i], w0 = v.w.map((u) => u.name), loc0 = v.loc || (i === 0 && e ? locOf(e) : ""), body: Record<string, unknown> = {};
    if (d.seen && d.seen !== v.seen) body.seen = d.seen;
    if (d.loc && d.loc !== loc0) Object.assign(body, locBody(d.loc));
    if (d.w.length && d.w.slice().sort().join("\n") !== w0.slice().sort().join("\n")) body.w = d.w;
    return { kind, vi: i, seen: d.seen || v.seen, loc: d.loc || loc0, locLabel: d.loc ? locText(d.loc) : i === 0 && e ? placeLabel(e) : v.loc ? locText(v.loc) : "", w: d.w.length ? d.w : w0, body: Object.keys(body).length ? body : null };
  }
  /** 日期的四顆膠囊（記一筆、觀影表單、電影頁評分卡共用）：今天／昨天／選日期／不記得日期。再點一次亮著的就取消 */
  dayChips(seen: string, on: (seen: string) => unknown, pre: (v?: Record<string, string>) => void = () => undefined): string {
    const has = /^\d{4}-/.test(seen), today = todayTPE(), yday = new Date(Date.parse(today + "T00:00:00Z") - 86400e3).toISOString().slice(0, 10), other = has && seen !== today && seen !== yday;
    const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
    const chip = (v: string, label: string) => <button class={"cm-tag" + (seen === v ? " on" : "")} aria-pressed={seen === v ? "true" : "false"} onTap={(f: Record<string, string>) => { pre(f); return on(seen === v ? "" : v); }}>{label}</button>;
    return (
      <>
        {chip(today, "今天" + (seen === today ? `・${md(today)}` : ""))}
        {chip(yday, "昨天" + (seen === yday ? `・${md(yday)}` : ""))}
        <label class={"cm-tag pw-date" + (other ? " on" : "")}>
          {other ? `${seen.slice(0, 4) !== today.slice(0, 4) ? seen.slice(0, 4) + "/" : ""}${md(seen)}（${"日一二三四五六"[new Date(seen + "T00:00:00Z").getUTCDay()]}）` : "選日期"}
          <input name="pd" type="date" max={today} value={has ? seen : ""} aria-label="選觀影日期" onclick={DATE_OPEN} onkeydown={DATE_KEY} onInput={(f: Record<string, string>) => { pre(f); const d = String(f.pd || ""); if (d !== seen && (d || has)) return on(d); }} />
        </label>
        {chip("?", "不記得日期")}
      </>
    );
  }
  /** 最近去過的影城、最近一起看過的片友（各兩個）：從自己的紀錄挑，不另外問伺服器 */
  recRecent(): { places: string[]; mates: string[] } {
    const places: string[] = [], mates: string[] = [], list = this.diaryMem ? this.diaryMem.list : [];
    const vs = list.flatMap((e) => viewingsOf(e)).filter((v) => /^\d{4}-/.test(v.seen)).sort((a, b) => (a.seen < b.seen ? 1 : -1));
    for (const v of vs) if (v.loc && /^c\|/.test(v.loc) && places.indexOf(v.loc) < 0) places.push(v.loc);
    const still: Record<string, 1> = {}; // 還互相追蹤的才列（伺服器只收互相追蹤的）
    for (const e of list) for (const u of e.w || []) if (u.go) still[u.name] = 1;
    for (const v of vs) for (const u of v.w) if (still[u.name] && mates.indexOf(u.name) < 0) mates.push(u.name);
    return { places: places.slice(0, 2), mates: mates.slice(0, 2) };
  }
  /** 沒登入的人在記一筆按「用 Google 登入」：會離開這一頁，寫到一半的先存成草稿 */
  recLogin(d?: PostDraft): void { if (d && this.postSig(d) !== d.base) this.postDraftStash(d); const sy = this.sync(); if (sy) sy.login(); }
  async postView(d: PostDraft): Promise<string> {
    this.postDraft = d;
    const acct = signedIn(), max = noteMax();
    await dataReady();
    const k = dataKey(d.title), ok = d.ok || (d.ok = {}), op = d.op || (d.op = {});
    // ── 原本的紀錄：先畫頁面，讀好再補上；看過、特典在別頁改過就重讀 ──
    let rm = this.recMine;
    if (!rm || rm.d !== d || (!rm.job && !rm.err && (rm.dm !== this.diaryMem || rm.gm !== this.giftMem))) {
      const old = rm && rm.d === d ? rm.r : undefined;
      const me: NonNullable<App["recMine"]> = { d, r: old };
      rm = this.recMine = me;
      const job = this.recRead(d.title).then((r) => { me.r = r; }, () => { me.err = true; }).then(() => { me.job = undefined; me.dm = this.diaryMem; me.gm = this.giftMem; }) as Promise<unknown>;
      me.job = job;
    }
    if (rm.job) { await Promise.race([rm.job, sleep(500)]); if (rm.job) this.late = [...(this.late || []), rm.job]; }
    const m = rm.r, wait = !m && !rm.err, lost = !m && !!rm.err;
    if (m && !ok.s) { if (d.s === d.had) d.s = m.had; d.had = m.had; } // 沒動過分數就照現在的（草稿可能是好幾天前存的）
    const e = m ? m.e : null, views = viewingsOf(e), posts = m ? m.posts : 0;
    const aim = this.recAim(d, e);
    if (lost) aim.vi = "new"; // 讀不到原本的：只能新增，不能動到原本那幾次
    // ── 每一塊有沒有東西要存 ──
    const vOn = acct && !ok.v && !!aim.body, sOn = d.s !== d.had && !ok.s;
    const privNow = !!(e && e.priv), priv = d.priv === undefined ? privNow : d.priv;
    const left = acct ? d.gifts.filter((g) => !g.ok) : [];
    const sentX = !!d.sent && noteTidy(d.x) === d.sent; // 這段字已經發出去了
    const full = !!(m && m.full) && !sentX;
    const x0 = full ? "" : noteTidy(d.x), hasX = !!x0 && !sentX, phLeft = sentX && !!d.ph.length && !ok.p;
    const row = !!(e || ok.v || ok.s); // 看過裡已經有這部片
    const privOn = acct && !ok.priv && !lost && priv !== privNow && (row || vOn || (sOn && d.s > 0) || left.length > 0 || hasX);
    const needD = acct && !ok.v && !aim.seen && (!!d.loc || !!d.w.length), needX = !full && !sentX && !!d.ph.length;
    const over = vOn && aim.kind === "new" && views.length >= VIEWS_MAX; // 伺服器一部片最多記這麼多次
    const noS = !d.s && !lost; // 有貼文時一定要有分數（伺服器的規定）
    const anon = !acct || !m || !m.pub || !m.named || priv;
    const md = (s: string) => this.dayShort(s) || s;
    const nth = aim.kind === "new" ? `第 ${views.length + 1} 次` : "";
    const aud = priv ? "只有自己看得到" : m && !m.named ? "" /* 還沒取暱稱：沒有個人頁，寫公開會誤會 */ : m && !m.pub ? "不公開帳號" : "公開";
    /** 「這次會存」的每一項；t = 有沒有寫貼文（打字時不重畫，兩種都先寫好，由 CSS 切換） */
    const partsOf = (t: boolean): string[] => {
      const out: string[] = [], post = t && !full, aside = !post && acct && !!m;
      if (sOn) out.push(d.s ? `${d.s} 分` : "取消評分");
      if (vOn) {
        const re = aim.kind === "same" || aim.kind === "pick" ? (aim.body as { seen?: string }).seen : undefined; // 補在舊的那一次、又改了日期
        const in0 = [aim.kind === "bare" ? "補在沒有日期的那一次" : nth, re === undefined ? "" : /^\d{4}-/.test(re) ? `日期改成 ${md(re)}` : "日期拿掉", aside ? aud : ""].filter(Boolean).join("，"), day0 = /^\d{4}-/.test(aim.seen);
        out.push((aim.kind === "same" || aim.kind === "pick" ? `補在 ${this.viewDay(views[aim.vi as number].seen)}那一次` : day0 ? `${md(aim.seen)} 這次看過` : "看過（沒有日期）") + (in0 ? `（${in0}）` : ""));
      }
      if (post) out.push(phLeft ? `貼文的照片 ${d.ph.length} 張` : `貼文 1 則（${anon ? "以匿名出現在討論區" : "公開"}）`);
      if (left.length) out.push(`特典 ${left.length} 件`);
      if (!out.length) return privOn ? [priv ? "改成只有自己看得到" : m && m.pub ? "改成公開" : "改成追蹤你的片友看得到"] : [];
      if (acct && m && !row && !vOn && (d.s || left.length)) out.push(!d.s && left.length && /^\d{4}-/.test(String(left[0].b.d || "")) ? `記進看過（${md(String(left[0].b.d))}）` : "記進看過（沒有日期）");
      if (aside && !vOn && (sOn && d.s > 0 || left.length)) { if (aud) out.push(aud); }
      else if (privOn && post) out.push(priv ? "只有自己看得到" : "看過改成公開");
      if (post && acct && views.length && !vOn && !ok.v) out.push("不動觀影紀錄");
      return out;
    };
    const lacks = (t: boolean): number => [t && noS && !full, needD, over, !t && needX].filter(Boolean).length;
    const canOf = (t: boolean): boolean => !wait && !this.postUp && !lacks(t) && partsOf(t).length > 0;
    const tNow = hasX || phLeft;
    const flash = !!this.postWhyAt && Date.now() - this.postWhyAt < 1500;
    // 打字時會跟著變的字：兩種都畫好（nx 還沒寫字、wx 寫了字），輸入框有沒有字由 ui.ts 的 recX 換 .hx
    const two = (a: string, b: string): string => (sentX || full ? (tNow ? b : a) : a === b ? a : <><span class="nx">{a}</span><span class="wx">{b}</span></>);
    let jumped = false;
    const why = (id: string, text: string, only?: "wx" | "nx"): string => {
      const go = flash && !jumped && (!only || (only === "wx") === tNow);
      if (go) jumped = true;
      const p = <p class={"hint why" + (flash ? " flash" : "")} data-jump={go ? `rec-${id}-${this.postWhyAt}` : undefined} role="alert">{esc(text)}</p>;
      return only && !sentX && !full ? <div class={only}>{p}</div> : p;
    };
    const fail = d.fail, redo = `再按一次右上角的「${tNow ? "發佈" : "儲存"}」，會從這裡接著存。`;
    const failWhy = (at: string): string => (fail && fail.at === at ? why(at, fail.pre ? fail.msg : /網址|連結|聯絡方式|發過了/.test(fail.msg) ? `${fail.msg.replace(/。$/, "")}。改掉以後，按右上角的「${tNow ? "發佈" : "儲存"}」再試一次。` : `${fail.msg.replace(/。$/, "")}。${redo}`) : "");
    const redIf = (b: boolean, extra = "") => (b ? " lg-red" : "") + extra;
    // ── 動作 ──
    const keep = (v?: Record<string, string>) => { if (v && typeof v.px === "string") d.x = v.px; if (d.fail && d.fail.pre) d.fail = undefined; };
    const keepDay = (v?: Record<string, string>) => { keep(v); if (v && /^\d{4}-\d\d-\d\d$/.test(v.pd || "") && v.pd !== aim.seen && !ok.v) d.seen = v.pd; }; // 剛選完日期馬上按儲存：用畫面上的值
    const save = async (v?: Record<string, string>, sure = false) => {
      if (this.postBusy || wait) return;
      keepDay(v);
      const x = full ? "" : noteTidy(d.x), post = !!x && !(d.sent && x === d.sent), now = this.recAim(d, e);
      if ((post && noS) || (!ok.v && acct && !now.seen && (d.loc || d.w.length)) || (!x && needX) || (!ok.v && acct && now.kind === "new" && !!now.body && views.length >= VIEWS_MAX)) { this.postWhyAt = Date.now(); return; }
      if (!partsOf(post || phLeft).length && !now.body) { await this.ui.toast("還沒有要存的東西，四樣可以只填一樣。"); return; }
      if (this.postUp) { await this.ui.toast("照片還在上傳，等一下再送出"); return; }
      if (post && Array.from(x).length > max) { await this.ui.toast(`貼文最多 ${max} 個字`); return; }
      // 送出前先用跟伺服器同一套規則看一次網址、聯絡方式：貼文是最後才送的，免得分數、看過都存了才被擋
      const bad = post && noteHasContact(x) ? "p" : !ok.v && /^o\|/.test(d.loc) && noteHasContact(d.loc.slice(2)) ? "v" : "";
      if (bad) { d.fail = { at: bad as "p" | "v", msg: `不能放網址或聯絡方式。改掉以後，再按一次「${post ? "發佈" : "儲存"}」。`, pre: true }; this.postWhyAt = Date.now(); return; }
      if (post && !d.sp && noteLooksSpoiler(x) && this.postSpoilAsk !== x) { this.postSpoilAsk = x; await this.ui.toast("這段看起來可能有雷：要標記就點「有雷」，不用的話再按一次「發佈」"); return; }
      if (sOn && !d.s && !sure) { this.recUnrate = true; return; }
      await this.recSend(d);
    };
    const leave = (v?: Record<string, string>) => { keepDay(v); if (this.postUp || this.postSig(d) !== d.base) { this.postLeaveAsk = true; return; } this.postDraft = null; this.back(); };
    const quit = () => { this.postLeaveAsk = false; this.postDraft = null; for (let i = 0; i <= (d.pops || 0); i++) this.back(); };
    const stash = async () => {
      const f = this.postDraftStash(d), again = !!d.did;
      quit();
      await this.ui.toast(again ? "草稿已更新" : f ? `已存成草稿；草稿最多 ${POST_DRAFTS} 篇，最舊的那篇拿掉了` : "已存成草稿，下次按「＋」可以接著寫");
    };
    const depth = this.stack.length;
    const addPhotos = (v?: Record<string, string>) => {
      keep(v);
      this.uploadPostPhotos(POST_IMGS - d.ph.length - this.postUp, (url) => { if (d.ph.indexOf(url) < 0 && d.ph.length < POST_IMGS) d.ph = [...d.ph, url]; }, (n) => { this.postUp = Math.max(0, this.postUp + n); }, () => this.postDraft === d && this.stack.length === depth).catch(() => undefined); // 在背景傳、不等它：等的話畫面要全部傳完才會重畫，看不到「上傳中…」
    };
    const mine = (v?: Record<string, string>) => { keepDay(v); this.go(() => this.entryView(d.title), "讀取中…"); };
    const locked = !!(ok.v || ok.s || ok.priv || d.sent || d.gifts.some((g) => g.ok)); // 已經存了一部分：不能再換片
    const swap = (v?: Record<string, string>) => {
      keepDay(v); this.postQ = "";
      this.go(() => this.postFilmView({ title: "換一部電影", pick: async (r) => {
        const had = d.gifts.length;
        if (d.s === d.had) d.s = 0; // 沒動過的分數是上一部片的：換成新的那一部原本的分數
        else if (!d.s) d.s = 0;
        d.had = 0; d.title = r.title; d.release = r.release; d.gifts = []; d.priv = d.priv || undefined /* 選過「只有自己看得到」的留著，不可以無聲變成公開 */; d.plan = undefined /* 不是提醒的那一場了：那一場的提醒留著 */; d.tv = d.tv === "new" ? "new" : undefined; d.fail = undefined; d.tryV = d.tryX = d.tryE = undefined; d.tried = undefined; d.sent = ""; d.sentId = 0;
        this.recMine = null; this.back();
        if (had) await this.ui.toast("特典是上一部片的圖，要重新記");
      } }), "讀取中…");
    };
    // ── 畫面 ──
    const thumb = await this.diaryThumbs([{ k, title: d.title } as DiaryEntry]);
    const infoJob = this.postFilmInfo(d.title, d.release).catch(() => null);
    const info = await Promise.race([infoJob, sleep(400).then(() => undefined)]);
    if (info === undefined) this.late = [...(this.late || []), infoJob];
    const meta = this.filmMeta(d.title, info || null, d.release);
    const hadLine = m ? [m.had ? `${m.had} 分` : "", views.length ? `看過 ${views.length} 次${views.length === 1 && !/^\d{4}-/.test(views[0].seen) ? "（沒有日期）" : ""}` : "", posts ? `貼文 ${posts} 則` : "", m.gifts ? `特典 ${m.gifts} 件` : ""].filter(Boolean).join("・") : "";
    const go = (label: string) => <span class="lg-go">{label}<i class="cv r ar" aria-hidden="true" /></span>;
    const doneTag = <span class="lg-done">已存好</span>;
    const doneRow = (text: string) => <div class="group"><div class="item"><div class="body"><div class="title">{esc(text)}</div></div>{doneTag}</div></div>;
    const add = (label: string, sub: string, tap: (v?: Record<string, string>) => unknown, aria = label) => <button class="item tap lg-add" aria-label={aria} onTap={tap}><span class="ico lu-i">{lucide("plus", 20)}</span><div class="body"><div class="title">{label}</div>{sub ? <div class="sub">{esc(sub)}</div> : null}</div><i class="cv r chev" aria-hidden="true" /></button>;
    const drafts = !d.did && this.postSig(d) === d.base ? this.postDrafts().filter((y) => y.title === d.title) : [];
    const didAt = d.did && d.at ? this.dayShort(d.at) : "";
    const strip = d.did ? (
      <div class="lg-strip"><span>已帶入{didAt ? ` ${didAt} ` : ""}的草稿</span><button onTap={(v: Record<string, string>) => {
        keepDay(v); if (this.postSig(d) !== d.base) this.postDraftStash(d);
        const n: PostDraft = { ...BLANK_DRAFT(), title: d.title, release: d.release, from: d.from, pops: d.pops, op: { v: d.from !== "post", p: true, g: d.from !== "post" } };
        this.recStart(n); this.stack[this.stack.length - 1] = () => this.postView(n);
      }}>不用這篇</button></div>
    ) : drafts.length ? (
      <div class="lg-strip"><span>這部片有 {drafts.length} 篇草稿</span><button onTap={(v: Record<string, string>) => {
        keep(v);
        if (drafts.length === 1) this.openDraft(drafts[0], { pops: d.pops, replace: true });
        else this.go(() => this.postDraftsView((y) => { this.back(); this.openDraft(y, { pops: d.pops, replace: true }); }, d.title));
      }}>接著寫</button></div>
    ) : null;
    // 分數
    const postWay = d.from === "post";
    const sTitle = noS ? two(postWay ? "分數（發貼文要先評分）" : "分數（選填）", "分數（發貼文要先評分）") : two(postWay ? "分數" : "分數（選填）", "分數");
    const sRed = noS && !full && !sentX, warn = d.s ? this.scoreWarnText(d.had, d.s, posts) : d.had && !lost ? `取消評分會${posts ? `一起刪掉你這部片的 ${posts} 則貼文（連同照片、推噓）` : "把這部片的分數拿掉"}。` : "";
    const scoreSec = ok.s ? <section class="sec"><h2 class="sec-title">分數</h2>{doneRow(ok.s)}</section> : (
      <section class="sec lg-score">
        <div class="sec-head"><h2 class="sec-title">{sTitle}</h2>{d.s && !lost ? <button class="sec-act" aria-label="不給分" onTap={(v: Record<string, string>) => { keep(v); d.s = 0; }}>不給分</button> : null}</div>
        <div class={"group lg-pad pe-score" + redIf(!!(fail && fail.at === "s") || (sRed && postWay), sRed ? " needx" : "")}>
          {this.scoreCells(d.s, (n, v) => { keep(v); d.s = n; })}
          {warn ? <p class={"cm-warn" + (d.s ? "" : " red")} role="status">{esc(warn)}</p> : null}
        </div>
        {sRed ? why("s0", "發貼文要先評分，點一格就可以。", postWay ? undefined : "wx") : null}
        {failWhy("s")}
      </section>
    );
    // 這次看過
    const rc = this.recRecent();
    const few = (list: string[], cur: string[]) => [...cur, ...list.filter((y) => cur.indexOf(y) < 0)].slice(0, Math.max(2, cur.length));
    const chip = (label: string, on: boolean, tap: (v?: Record<string, string>) => unknown, aria?: string) => <button class={"cm-tag" + (on ? " on" : "")} aria-label={aria} aria-pressed={on ? "true" : "false"} onTap={tap}><span>{esc(label)}</span></button>;
    const isH = /^h\|/.test(aim.loc) || (!d.loc && !!aim.locLabel && !aim.loc);
    const places = few(rc.places, aim.loc && !isH ? [aim.loc] : []);
    const mates = few(rc.mates, aim.w);
    const pickPlace = (v?: Record<string, string>) => { keepDay(v); this.placeQ = ""; this.placeTab = /^(s\||h\|stream)/.test(aim.loc) ? "s" : "c"; this.placeCur = aim.loc; this.placeSet = (loc: string) => { d.loc = loc; }; this.go(() => this.postPlaceView()); };
    const pickMates = (v?: Record<string, string>) => { keepDay(v); this.withSel = { w: aim.w.slice() }; this.withDone = (w: string[]) => { d.w = w; }; this.go(() => this.postWithView(), "讀取片友…"); };
    const nthLine = (() => {
      if (!views.length) return null;
      const link = (label: string, tap: () => unknown) => <button class="lg-link" onTap={(v: Record<string, string>) => { keepDay(v); return tap(); }}>{label}</button>;
      const fresh = () => { d.tv = "new"; };
      const last = views.find((y) => /^\d{4}-/.test(y.seen));
      if (aim.kind === "bare") return <div class="lg-nth">你標過看過，但沒有日期。{d.seen === "?" ? "" : "這次會補上日期。"}　{link("其實又看了一次？", fresh)}</div>;
      if (aim.kind === "same") return <div class="lg-nth">{aim.body ? `${md(aim.seen)} 已經記過，會補在那一次上。` : `${md(aim.seen)} 已經記過了。選影城或片友，會補在那一次上。`}　{link("其實又看了一次？", fresh)}</div>;
      if (aim.kind === "pick") return <div class="lg-nth">會補在 {this.viewDay(views[aim.vi as number].seen)}那一次上，沒改的照原本的。　{link("記成新的一次", () => { d.tv = "new"; d.seen = d.loc = ""; d.w = []; })}</div>;
      return (
        <div class="lg-nth">你看過 {views.length} 次{last ? `（最近 ${md(last.seen)}）` : ""}。這次會記成第 {views.length + 1} 次。　<span class="lg-mwrap">{link("不是新的一次？", () => { this.recMenu = !this.recMenu; })}
          {this.recMenu ? (
            <>
              <span class="fp-bg" onTap={() => { this.recMenu = false; }} />
              <span class="fp-m lg-menu" role="menu">{views.map((y, i) => <button class="fp-o" role="menuitem" onTap={(v: Record<string, string>) => { keep(v); this.recMenu = false; d.tv = { seen: y.seen, loc: y.loc || "" }; d.seen = d.loc = ""; d.w = []; }}>補在 {this.viewDay(y.seen)}那一次{views.filter((z) => z.seen === y.seen).length > 1 && y.loc ? <small>{esc(locText(y.loc))}</small> : null}</button>)}</span>
            </>
          ) : null}
        </span></div>
      );
    })();
    const planLine = d.plan ? `${planWhen(d.plan).day ? md(planWhen(d.plan).day) : ""} ${d.plan.c}` : aim.seen ? `${/^\d{4}-/.test(aim.seen) ? md(aim.seen) : ""} ${aim.locLabel}`.trim() : "";
    const seenSec = !acct ? (
      <section class="sec"><h2 class="sec-title">這次看過、特典</h2>
        <div class="group">
          <div class="lg-login"><span>{d.plan && planLine ? `登入後才會記下 ${planLine}這一場。` : "登入後可以記哪一天看、在哪裡看、跟誰一起看。"}</span><button class="lg-pillbtn" onTap={(v: Record<string, string>) => { keep(v); this.recLogin(d); }}>{LOGIN()}</button></div>
          <div class="lg-login"><span>登入後可以記特典。</span></div>
        </div>
      </section>
    ) : ok.v ? <section class="sec"><h2 class="sec-title">這次看過</h2>{doneRow(ok.v)}</section>
      : op.v || aim.seen && (d.seen || d.tv) || d.loc || d.w.length ? (
      <section class="sec lg-seen"><h2 class="sec-title">這次看過（選填）</h2>
        <div class={"group lg-pad lg-vis" + redIf(needD || !!(fail && fail.at === "v"))}>
          {nthLine}
          <div class="lg-row"><div class="lg-lab">哪一天看的</div><div class="lg-chips" role="group" aria-label="哪一天看的">{this.dayChips(aim.kind === "pick" ? aim.seen : d.seen, (y) => { d.seen = y; }, keep)}</div></div>
          {d.seen || d.loc || d.w.length || aim.kind === "pick" ? (
            <>
              <div class="lg-row"><div class="lg-lab">在哪裡看</div><div class="lg-chips few1" role="group" aria-label="在哪裡看">
                {places.map((l) => chip(locText(l), l === aim.loc, (v) => { keepDay(v); d.loc = d.loc === l ? "" : l; }))}
                {isH ? chip(aim.locLabel || locText(aim.loc), true, pickPlace) : null}
                {chip(places.length || isH ? "其他…" : "選影城或平台…", false, pickPlace, "在哪裡看：選其他地方")}
              </div></div>
              <div class="lg-row"><div class="lg-lab">跟誰一起看</div><div class="lg-chips few1" role="group" aria-label="跟誰一起看">
                {mates.map((n) => chip(n, aim.w.indexOf(n) >= 0, (v) => {
                  keepDay(v);
                  const w = aim.w.indexOf(n) >= 0 ? aim.w.filter((y) => y !== n) : [...aim.w, n];
                  if (w.length > 8) return this.ui.toast("一次最多標 8 位片友");
                  if (!w.length && !d.w.length) return this.ui.toast("已經記的片友，到「我的紀錄」拿掉");
                  d.w = w;
                }))}
                {chip(mates.length ? "其他…" : "選片友…", false, pickMates, "跟誰一起看：選其他片友")}
              </div></div>
            </>
          ) : null}
        </div>
        {!(d.seen || d.loc || d.w.length || aim.kind === "pick") ? <p class="hint">選了日期，可以再記影城和一起看的片友。</p> : null}
        {needD ? why("d", `選了${d.loc ? /^c\|/.test(d.loc) ? "影城" : "地點" : "片友"}，還沒選哪一天看的。選一天，或選「不記得日期」。`) : null}
        {over ? why("20", `這部片已經記滿 ${VIEWS_MAX} 次。可以按「不是新的一次？」補在舊的那一次，或把日期取消。`) : null}
        {failWhy("v")}
      </section>
    ) : <section class="sec"><div class="group">{add("記這次看過", d.hold ? `草稿裡填過${[/^\d{4}-/.test(d.hold.seen) ? md(d.hold.seen) : "", d.hold.loc ? locText(d.hold.loc) : ""].filter(Boolean).map((y) => " " + y).join("・") || "片友"}，點一下帶回來` : "不記就不動觀影紀錄", (v) => { keep(v); op.v = true; if (d.hold) { Object.assign(d, d.hold); d.hold = undefined; } })}</div></section>;
    // 貼文
    const photoStrip = (fix: boolean) => (d.ph.length || this.postUp ? (
      <div class="cmp-ph">
        {d.ph.map((u) => <span class="pw-th"><img src={u} alt="" />{fix ? null : <button aria-label="拿掉這張照片" onTap={(v: Record<string, string>) => { keep(v); d.ph = d.ph.filter((z) => z !== u); }}><i class="xi" aria-hidden="true" /></button>}</span>)}
        {this.postUp ? <span class="pw-th busy">上傳中…</span> : null}
      </div>
    ) : null);
    const focus = postWay && !d.foc; d.foc = true; const focNow = this.recFoc; this.recFoc = false; // 從「寫貼文」進來、剛點開貼文那一塊：游標直接放進框裡（只有剛打開那一次）
    const pTitle = postWay ? "貼文" : two(noS && !full ? "貼文（選填，要先評分）" : "貼文（選填）", "貼文");
    const postSec = full ? (
      <section class="sec"><h2 class="sec-title">貼文</h2><div class="group"><button class="item tap" onTap={mine}><div class="body"><div class="sub full lg-full">這部片已經發滿 {NOTES_PER_FILM} 則貼文，可以編輯或刪掉舊的。{d.x.trim() ? "寫好的字可以先存成草稿。" : ""}</div></div>{go("我的紀錄")}</button></div></section>
    ) : sentX ? (
      <section class="sec"><h2 class="sec-title">貼文</h2>
        <div class={"group lg-pad" + redIf(!!(fail && fail.at === "p"))}><div class="lg-sent"><span>{esc(notePlain(d.x))}</span>{doneTag}</div>{phLeft ? photoStrip(false) : null}</div>
        {phLeft ? failWhy("p") || <p class="hint">貼文已經發出去了，照片還沒附上。</p> : null}
      </section>
    ) : op.p || d.x.trim() || d.ph.length || this.postUp ? (
      <section class="sec"><h2 class="sec-title">{pTitle}</h2>
        <div class={"nw-box" + redIf(!!(fail && fail.at === "p"), needX ? " neednx" : "")}>
          <textarea class="fb-area cmp-ta nw-ta lg-ta" name="px" oninput="window.__at&&__at(this)" maxlength={String(max)} placeholder="寫下你的心得…" aria-label="貼文" autofocus={focus ? true : undefined} data-foc={focNow ? "1" : undefined}>{esc(d.x)}</textarea>
          {photoStrip(false)}
          <div class="lg-tf">
            <button class={"nw-chip nw-fix nw-spo" + (d.sp ? " on" : "")} aria-pressed={d.sp ? "true" : "false"} aria-label="有雷：別人要點一下才看得到內容" onTap={(v: Record<string, string>) => { keep(v); d.sp = !d.sp; }}>有雷</button>
            <span class="cnt"><b>{String(Array.from(d.x).length)}</b>／{max}</span>
            {acct && d.ph.length + this.postUp < POST_IMGS ? (
              <label class="nw-addph" aria-label="加照片">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="m5 17.5 4.5-4.5 3.5 3.5 2.5-2.5 3.5 3.5" /></svg>
                <input type="file" accept="image/*" multiple aria-label="加照片" onFile={addPhotos} />
              </label>
            ) : null}
          </div>
        </div>
        {needX ? why("x", "放照片要寫一點文字。", "nx") : null}
        {d.ph.length || this.postUp ? <p class="hint">請放自己拍的照片，不要拍正片畫面。</p> : null}
        {failWhy("p")}
      </section>
    ) : <section class="sec"><div class="group">{add("寫貼文", "", (v) => { keep(v); op.p = true; this.recFoc = true; })}</div></section>;
    // 特典
    const giftNew = (v?: Record<string, string>) => {
      keepDay(v);
      const at = this.recAim(d, e);
      this.openGiftForm(d.title, { seen: at.seen, cinema: /^c\|/.test(at.loc) ? at.loc.slice(2) : "", noSeen: row || !!at.body || d.s > 0, join: (g) => { d.gifts = [...d.gifts, g]; op.g = true; } });
    };
    const giftSec = !acct ? null : (
      <section class="sec">{op.g || d.gifts.length ? <h2 class="sec-title">{d.gifts.length ? "特典" : "特典（選填）"}</h2> : null}
        <div class={"group" + redIf(!!(fail && fail.at === "g"))}>
          {d.gifts.map((g) => (
            <div class="item">{g.src ? <img class="lg-gth" src={g.src} alt="" /> : <span class="lg-gth" aria-hidden="true">{lucide("gift", 20)}</span>}
              <div class="body"><div class="title">{esc(g.label)}</div>{g.sub ? <div class="sub">{esc(g.sub)}</div> : null}</div>
              {g.ok ? doneTag : <button class="lg-rm" aria-label={`拿掉${g.label}`} onTap={(v: Record<string, string>) => { keep(v); d.gifts = d.gifts.filter((y) => y !== g); }}>拿掉</button>}
            </div>
          ))}
          {add(d.gifts.length ? "再記一件" : "記特典", "", giftNew)}
        </div>
        {failWhy("g")}
      </section>
    );
    // 誰看得到
    const who: [string, string] = !acct ? ["沒登入", "分數和貼文以「匿名」送出，只記在這台裝置"]
      : wait ? ["讀取中…", ""]
      : lost ? ["照原本的設定", "讀到原本的紀錄後才能更改"]
      : priv ? ["只有自己看得到", "個人頁和動態不顯示這部片；貼文仍會出現在討論區，名字顯示「匿名」"]
      : !m!.named ? ["還沒取暱稱", "存好後會請你取一個；取好之前，貼文會出現在討論區，名字顯示「匿名」"]
      : m!.pub ? ["公開", "個人頁和討論區都顯示你的暱稱"]
      : ["不公開帳號", "看過和特典只有追蹤你的片友看得到；貼文仍會出現在討論區，名字顯示「匿名」"];
    const canPriv = acct && !!m && !ok.priv;
    const giftFirst = priv && !row && !!left.length && !vOn && !(sOn && d.s > 0);
    const whoSec = (
      <section class="sec"><h2 class="sec-title">誰看得到</h2>
        <div class={"group" + redIf(!!(fail && fail.at === "priv"))}>
          {canPriv ? <button class="item tap" onTap={(v: Record<string, string>) => { keepDay(v); this.recPriv = true; }}><div class="body"><div class="title">{who[0]}</div><div class="sub full">{who[1]}</div></div>{go("更改")}</button>
            : <div class="item"><div class="body"><div class="title">{who[0]}</div>{who[1] ? <div class="sub full">{who[1]}</div> : null}</div>{ok.priv ? doneTag : null}</div>}
        </div>
        {giftFirst ? <p class="hint">這部片會先以「只有自己看得到」記進看過，再存特典，中間不會公開。</p> : null}
        {failWhy("priv")}
      </section>
    );
    const sheet = this.recPriv && canPriv ? (
      <>
        <div class="sh-bg" role="button" aria-label="關閉" onTap={() => { this.recPriv = false; }} />
        <div class="sh fl in" role="dialog" aria-label="誰看得到">
          <button class="sh-grab" aria-label="關閉" onTap={() => { this.recPriv = false; }}><i aria-hidden="true" /></button>
          <div class="sh-hd"><b>誰看得到</b><button class="sh-r" onTap={() => { this.recPriv = false; }}>取消</button></div>
          <div class="sh-body lg-who">
            <div class="group">
              {([[false, !m!.named ? "還沒取暱稱" : m!.pub ? "公開" : "不公開帳號", !m!.named ? "存好後會請你取一個；取好之前，貼文會出現在討論區，名字顯示「匿名」。" : m!.pub ? "個人頁和討論區都顯示你的暱稱。" : "看過和特典只有追蹤你的片友看得到；貼文仍會出現在討論區，名字顯示「匿名」。"], [true, "只有自己看得到", "個人頁和動態不顯示這部片；貼文仍會出現在討論區，名字顯示「匿名」。"]] as [boolean, string, string][]).map(([v, t, s]) => (
                <button class="item tap" role="radio" aria-checked={priv === v ? "true" : "false"} onTap={() => { d.priv = v === privNow ? undefined : v; this.recPriv = false; }}><span class={"ck" + (priv === v ? " on" : "")} /><div class="body"><div class="title">{t}</div><div class="sub full">{s}</div></div></button>
              ))}
            </div>
            <p class="hint">只管這部片。按右上的「{tNow ? "發佈" : "儲存"}」才會改。</p>
          </div>
        </div>
      </>
    ) : null;
    // 最下面那一條
    const okList = [ok.s, ok.v, d.gifts.some((g) => g.ok) ? `特典 ${d.gifts.filter((g) => g.ok).length} 件` : "", ok.priv ? "誰看得到" : "", d.sent && sentX ? "貼文" : ""].filter(Boolean) as string[];
    const sumOf = (t: boolean): string => {
      const n = lacks(t), list = partsOf(t), b = (lab: string, tx: string) => <><b>{lab}</b>{esc(tx)}</>;
      if (wait) return "讀到你原本的紀錄後就能儲存。";
      if (n) return `還有 ${n} 個地方要補，補好就能${t ? "發佈" : "儲存"}。`;
      if (okList.length) return list.length ? <>{b("已存好：", okList.join("・"))}　{b(t ? "還沒發：" : "還沒存：", list.join("・"))}</> : b("已存好：", okList.join("・"));
      return list.length ? b("這次會存：", list.join("・")) : postWay && !d.s ? "先評分，再寫下你的心得。" : "還沒有要存的東西，四樣可以只填一樣。";
    };
    const STEP: Record<string, string> = { v: "這次看過", s: "分數", priv: "誰看得到", g: "特典", p: sentX ? "貼文的照片" : "貼文" };
    const failCard = fail && !fail.pre ? (
      <div class="lg-fail" role="alert">
        {okList.length ? <p><span class="ok">已存：</span>{esc(okList.join("、"))}</p> : null}
        <p><span class="bad">沒存成功：</span>{esc(`${STEP[fail.at]}（${fail.msg.replace(/。$/, "")}）`)}</p>
      </div>
    ) : null;
    const btn = (t: boolean) => <span class={"lg-sv" + (canOf(t) ? "" : " off")}>{t ? "發佈" : "儲存"}</span>;
    const leaveAsk = (() => {
      if (!this.postLeaveAsk) return null;
      const shut = () => { this.postLeaveAsk = false; }, again = !!d.did;
      const hasT = !!d.x.trim() && !sentX, did = okList.filter((y) => y !== "貼文");
      const title = hasT ? again ? "要更新這篇草稿嗎？" : "要存成草稿嗎？" : phLeft ? "照片還沒附上" : "要儲存嗎？";
      const text = okList.length
        ? hasT ? `${did.join("、")}已經存好。還沒發出去的貼文要存成草稿嗎？` : phLeft ? "貼文已經發出去了，照片還沒附上。現在離開的話，照片不會補上。" : `${okList.join("、")}已經存好；還沒存的現在離開就不會存。`
        : hasT ? again ? "不更新的話，草稿維持上次存的樣子。" : "現在離開的話，這則貼文不會發出去。草稿只存在這台裝置，下次按「＋」可以接著寫。"
        : lacks(false) ? "還有地方沒填好，沒辦法儲存。現在離開的話，這次填的不會存。" : "現在離開的話，這次填的不會存。";
      const canSave = !hasT && canOf(phLeft);
      return (
        <div class="dlg-wrap">
          <div class="dlg-bg" onTap={shut}></div>
          <div class="dlg" role="alertdialog" aria-modal="true" aria-label={title}>
            <div class="dlg-tx"><b>{title}</b><p>{esc(text)}</p></div>
            <div class="dlg-col">
              {hasT ? <button type="button" class="ok" onTap={stash}>{again ? "更新草稿" : "存成草稿"}</button> : canSave ? <button type="button" class="ok" onTap={async () => { shut(); await save(); }}>儲存</button> : null}
              <button type="button" class="danger" onTap={quit}>不存了</button>
              <button type="button" onTap={shut}>繼續修改</button>
            </div>
          </div>
        </div>
      );
    })();
    if ((d.from === "plus" || d.from === "card") && acct) this.recordTip();
    this.holdFor(() => this.postUp > 0 || (this.postDraft === d && this.postSig(d) !== d.base));
    return (
      <div class={"page nw rec" + (tNow ? " hx" : "")} >
        <header class="bar">
          <button class="back" onTap={leave}><i class="cv l bk" aria-hidden="true"></i>返回</button>
          <div class="bar-title"><div class="t">{d.from === "post" ? "寫貼文" : d.from === "watch" || d.from === "again" ? (d.from === "again" ? "再記一次" : "記看過") : "記一筆"}</div></div>
          <span class="bar-right"><button class="bar-save" onTap={(v: Record<string, string>) => save(v)}>{two(btn(false), btn(true))}</button></span>
        </header>
        <div class="cmp nw-cmp">
          <main class="content nw-body">
            {failCard}
            <div class="group">
              <div class="item lg-film">
                <span class="en-poster p44">{this.posterBox(d.title, thumb(k))}</span>
                <div class="body"><div class="title">{esc(d.title)}</div>{meta ? <div class="sub">{esc(meta)}</div> : null}{((tip) => (tip ? <div class="sub mon-h">{tip}</div> : null))(d.editId || d.priv ? "" : this.monthHint(d.title))}</div>
                {locked ? null : <button class="lg-go" onTap={swap}>換一部<i class="cv r ar" aria-hidden="true" /></button>}
              </div>
              {wait ? <div class="item"><div class="body"><div class="sub">讀取中…</div></div></div>
                : lost ? <div class="item"><div class="body"><div class="title lg-lost">暫時讀不到你原本的紀錄</div></div><button class="lg-pillbtn" onTap={(v: Record<string, string>) => { keepDay(v); this.recMine = null; }}>再試一次</button></div>
                : hadLine && acct ? <button class="item tap lg-had" onTap={mine}><div class="body"><div class="title">你記過這部片</div><div class="sub full">{esc(hadLine)}</div></div>{go("我的紀錄")}</button> : null}
            </div>
            {strip}
            {scoreSec}
            {seenSec}
            {postSec}
            {giftSec}
            {whoSec}
          </main>
          <div class="lg-bot"><p class="lg-sum" aria-live="polite">{two(sumOf(false), sumOf(true))}</p><p class="lg-ing">儲存中…</p></div>
          <div class="nw-foot">{this.cmpBar({ photo: acct && d.ph.length + this.postUp < POST_IMGS ? addPhotos : undefined })}</div>
        </div>
        {sheet}
        {this.recUnrate ? this.unrateDlg({ posts, tags: m ? m.tags : 0, keep: acct ? views.length > 0 || vOn : null, gifts: m ? m.gifts : 0, onOk: () => { this.recUnrate = false; return save(undefined, true); }, onCancel: () => { this.recUnrate = false; } }) : null}
        {leaveAsk}
      </div>
    );
  }
  /** 「補在 12/19 那一次」的日期部分：沒有日期的寫「沒有日期的」 */
  viewDay(seen: string): string { return /^\d{4}-/.test(seen) ? `${this.dayShort(seen)} ` : "沒有日期的"; }
  /** 片子列的第二行：年份・類別・片長（記一筆、我的紀錄、連映面板同一種寫法） */
  filmMeta(title: string, info: { release: string; runtime: number; genres: string[] } | null, release = ""): string {
    const rel = info ? info.release : release;
    return [/^\d{4}/.test(rel) ? rel.slice(0, 4) : "", info ? info.genres.slice(0, 2).join("、") : "", runtimeLabel(title, rel, info ? info.runtime : 0)].filter(Boolean).join("・");
  }
  /** 送出中：整頁變淡、不能點，寫「儲存中…」。畫面要等動作做完才會重畫，所以直接改畫面上的標記 */
  busyMark(on: boolean): void { try { const p = (globalThis as any).document.querySelector("#root .page"); if (p) p.classList.toggle("lg-busy", on); } catch (_) {} }
  /** 上一次送出沒有收到回應的那幾樣：重讀一次，看是不是其實已經存進去了（存進去的就標成存好，不再送第二次）。讀不到就丟錯 */
  async recCheck(d: PostDraft): Promise<RecMine | null> {
    const pend = d.gifts.filter((g) => g.ids && !g.ok);
    if (!d.tried && !d.tryV && !d.tryX && !d.tryE && !pend.length) return null;
    const ok = d.ok || (d.ok = {}), k = dataKey(d.title);
    const r = await this.recRead(d.title, true);
    /** 其實存進去了：這塊算存好。但失敗之後使用者又改過日期、地點、片友的話，改的部分還沒存，改成補在剛存進去的那一次 */
    const put = (t: SeenOne, label: string) => {
      const more = (d.seen && d.seen !== t.seen) || (d.loc && d.loc !== t.loc) || (d.w.length && d.w.slice().sort().join("\n") !== t.w.slice().sort().join("\n"));
      if (more) { d.tv = { seen: t.seen || "?", loc: /^h\|/.test(t.loc) ? "" : t.loc }; d.tryV = undefined; } else ok.v = label;
    };
    if (d.tryV && !ok.v && viewingsOf(r.e).filter((v) => this.sameView(v, d.tryV!)).length > d.tryV.n) put(d.tryV, /^\d{4}-/.test(d.tryV.seen) ? `${this.dayShort(d.tryV.seen)} 這次看過` : "看過（沒有日期）");
    if (d.tryE && !ok.v && this.seenFixed(d.tryE, viewingsOf(r.e))) { if (d.tryE.tv === JSON.stringify(d.tv)) put(d.tryE.to!, d.tryE.label); d.tryE = undefined; }
    if (pend.length) {
      const list = await this.myGifts(true);
      for (const g of pend) {
        const b = g.b as { imgs: string[]; kind: string; name: string; cinema: string; d: string };
        const hit = list.filter((y) => y.k === k && g.ids!.indexOf(y.id) < 0 && y.kind === b.kind && (y.name || "") === b.name.trim() && (y.cinema || "") === b.cinema.trim() && (y.d || "") === b.d);
        if (b.imgs.length ? b.imgs.every((p) => hit.some((y) => y.img === p)) : hit.some((y) => !y.img)) g.ok = 1;
        else if (b.imgs.length) b.imgs = b.imgs.filter((p) => !hit.some((y) => y.img === p)); // 只存進去幾張：剩下的再送
      }
    }
    if (d.tryX && !d.sent) {
      const n = (await loadNotes(d.title)).notes.find((y) => y.mine && !y.r && !y.del && y.x === d.tryX!.x && d.tryX!.ids.indexOf(y.id) < 0);
      if (n) { d.sent = n.x; d.sentId = n.id; }
    }
    return r;
  }
  /** 送出：這次看過（連同誰看得到）→ 分數 →（沒有看過時）誰看得到 → 特典 → 貼文 → 照片。一步失敗就停；存好的記在 d.ok，再按一次從沒存好的接著存 */
  async recSend(d: PostDraft): Promise<void> {
    const ok = d.ok || (d.ok = {}), k = dataKey(d.title), acct = signedIn(), title = d.title;
    let at = "v" as "v" | "s" | "priv" | "g" | "p";
    const now = (): string => at;
    this.postBusy = true; d.fail = undefined; this.recMenu = false; this.busyMark(true);
    const entry = async (body: Record<string, unknown>): Promise<DiaryEntry | null> => {
      const r = await social<{ entry: DiaryEntry | null }>("entry", { m: k, title, ...body });
      const list = (this.diaryMem ? this.diaryMem.list : []).filter((y) => y.k !== k);
      this.diaryMem = { at: Date.now(), list: r.entry ? [r.entry, ...list] : list };
      delete this.diaryMiss[k];
      return r.entry;
    };
    try {
      await dataReady();
      let m = await this.recCheck(d);
      if (!m) m = (this.recMine && this.recMine.d === d && this.recMine.r) || (await this.recRead(title, true).catch(() => null)); // 剛才讀不到的：送出前再試一次
      const lost = !m; // 還是讀不到：只能新增，不動「誰看得到」
      if (lost && d.priv !== undefined) throw new Error("讀不到這部片原本的紀錄，不能確定誰看得到"); // 選過「誰看得到」的不可以當作沒選，免得變成公開
      let e = m ? m.e : null;
      const priv = d.priv !== undefined && !lost && d.priv !== !!(e && e.priv) ? d.priv : undefined;
      if (priv !== undefined) ok.priv = undefined; // 照剛讀到的為準：之前存過、又改了主意的要再送
      /** 存「誰看得到」，並確認真的改成了 */
      const setPriv = async (more: Record<string, unknown> = {}) => { at = "priv"; e = await entry({ ...more, priv }); if (!e || !!e.priv !== priv) throw new Error("誰看得到沒有改成"); ok.priv = 1; };
      // 要發貼文：先記下已經有哪幾則，回應沒收到時才分得出哪一則是剛發的（以前發過一樣的字，不可以認成這一則）
      const x = m && m.full && !d.sent ? "" : noteTidy(d.x);
      if (x && x !== d.sent && !d.sentId && !d.tryX) { at = "p"; d.tryX = { x, ids: (await loadNotes(title)).notes.filter((n) => n.mine).map((n) => n.id) }; at = "v"; }
      // 1. 這次看過
      if (acct && !ok.v) {
        const aim = this.recAim(d, e);
        if (d.tryE && !viewingsOf(e).some((v) => this.sameView(v, d.tryE!.from))) { d.tryE = undefined; d.tv = undefined; throw new Error("要補的那一次剛剛改過或刪掉了，請看一下「這次看過」再存"); }
        if (aim.body) {
          const vi = lost ? "new" : aim.vi;
          if (vi === "new" || aim.kind === "first") d.tryV = { seen: d.seen, loc: d.loc, w: d.w, n: viewingsOf(e).filter((v) => this.sameView(v, d)).length };
          const label = aim.kind === "same" || aim.kind === "pick" ? `補在 ${this.viewDay(viewingsOf(e)[aim.vi as number].seen)}那一次` : /^\d{4}-/.test(aim.seen) ? `${this.dayShort(aim.seen)} 這次看過` : "看過（沒有日期）";
          if (typeof vi === "number" && aim.kind !== "first") { const vs = viewingsOf(e), v = vs[vi]; d.tryE = this.seenFix(vs, { seen: v.seen, loc: v.loc || "", w: v.w.map((u) => u.name) }, { seen: aim.seen, loc: aim.loc, w: aim.w }, label); d.tryE.tv = JSON.stringify(d.tv); }
          e = await entry({ ...aim.body, ...(priv === undefined ? {} : { priv }), vi });
          ok.v = label; if (priv !== undefined) ok.priv = 1;
        }
      }
      // 只改了「誰看得到」又已經有這部片：先改好，後面的分數、貼文才不會用舊的設定公開
      if (acct && priv !== undefined && !ok.priv && e) await setPriv();
      // 2. 分數
      if (d.s !== d.had) {
        at = "s";
        await communityVote(title, d.s);
        ok.s = d.s ? `${d.s} 分` : "取消評分"; d.had = d.s; dropNotesCache(title);
        if (acct && priv !== undefined && !ok.priv && d.s) await setPriv();
      }
      // 3. 特典。這部片還沒有紀錄、又選了只有自己看得到：先用「只有自己看得到」記進看過，再存特典（伺服器會自動加的那一列是公開的）
      const gifts = acct ? d.gifts.filter((g) => !g.ok) : [];
      if (gifts.length && priv && !ok.priv) { const day = String(gifts[0].b.d || ""); await setPriv({ seen: /^\d{4}-/.test(day) ? day : "?", vi: 0 }); }
      const added: Gift["id"][] = []; // 這一次剛存進去的（同樣內容記兩件時，才分得出哪一件是哪一件）
      for (const g of gifts) {
        at = "g";
        if (!g.ids) g.ids = (await this.myGifts()).filter((y) => y.k === k).map((y) => y.id).concat(added);
        const r = await social<{ added?: boolean; gifts: Gift[] }>("gift-add", { ...g.b, m: k, title });
        g.ok = 1; added.push(...(r.gifts || []).map((y) => y.id));
        if (r.added) this.diaryMem = null;
      }
      if (gifts.length) { this.giftMem = null; this.meMem = null; }
      // 4. 貼文：唯一收不回來的，放最後。選過「誰看得到」而還沒確認存好的，不發
      if (acct && x && priv !== undefined && !ok.priv) await setPriv();
      at = "p";
      if (x && x !== d.sent) {
        if (d.sentId) { await editNote(title, d.sentId, x, d.sp); d.sent = x; } // 上一次其實發出去了、之後又改過字：改那一則，不會變成兩則
        else {
          const had = d.tryX ? d.tryX.ids : [];
          if (d.tryX) d.tryX.x = x;
          const r = await addNote(title, x, d.sp);
          const n = r.notes.filter((y) => y.mine && !y.r && !y.del && y.x === x && had.indexOf(y.id) < 0).sort((p, q) => q.at - p.at)[0];
          d.sent = x; d.sentId = n ? n.id : 0;
        }
      }
      // 5. 照片
      if (x && d.ph.length && !ok.p) {
        if (!d.sentId) { const n = await this.noteOf(title, { x, mine: true }); d.sentId = n && !(d.tryX && d.tryX.ids.indexOf(n.id) >= 0) ? n.id : 0; } // 以前發過的那一則不算，免得照片換到舊貼文上
        if (!d.sentId) throw new Error("照片沒有附上去");
        await social("post-imgs", { m: k, title, id: d.sentId, urls: d.ph });
        dropNotesCache(title);
      }
      if (x) ok.p = 1;
      // 存好了
      if (x && !d.sp && IS_WEB) this.noteJustSent = { k, x }; // 到討論區時問一次要不要做成圖卡
      if (d.plan && (acct ? ok.v : ok.s || ok.p) && !comboOf(d.plan.t)) { d.plan.off = 1; this.planPick = null; saveSettings(this.settings); }
      const rest = !x && !!noteTidy(d.x) && noteTidy(d.x) !== d.sent; // 這部片的貼文滿了、沒發出去的字：留成草稿
      if (rest) this.postDraftStash({ ...d, s: d.had, gifts: [], ok: { v: "1", priv: 1 }, tryX: undefined, tried: undefined });
      else this.postDraftDel(d.did);
      this.postDraft = null; this.postsDirty(); this.recMine = null;
      if (this.planPick) this.planPick.at = 0;
      if (ok.s || x) await this.myDiary(true).catch(() => []);
      const n = d.gifts.filter((g) => g.ok).length;
      const done = [ok.s, ok.v, n ? `特典 ${n} 件` : "", !ok.s && !ok.v && !n && ok.priv ? (d.priv ? "只有自己看得到" : "誰看得到") : ""].filter(Boolean).join("・");
      for (let i = 0; i <= (d.pops || 0); i++) this.back();
      if (acct && x) this.badgeCheck();
      if (x) await this.ui.toastAct("已發佈", "看貼文", () => { this.noteReset(); this.noteFocus = { x, at: Date.now() }; this.go(() => this.notesView(title), "讀取貼文…"); });
      else await this.ui.toast(`已存好：${done}${rest ? "。沒發的貼文留在草稿" : ""}`);
      await this.askNickname().catch(() => undefined);
    } catch (err) {
      const why = String((err as Error)?.message || err);
      d.tried = true;
      d.fail = { at, msg: /failed to fetch|load failed|networkerror|network connection/i.test(why) ? "連不上網路" : why };
      this.feedMem = this.postsMem = null;
      const r = await this.recCheck(d).catch(() => null); // 沒收到回應的，看是不是其實存進去了
      const rm = this.recMine;
      if (r && rm && rm.d === d) { rm.r = r; rm.dm = this.diaryMem; rm.gm = this.giftMem; }
      if (now() === "priv" && r && r.e && d.priv === !!r.e.priv) ok.priv = 1;
      if ((at === "v" && ok.v) || (now() === "priv" && ok.priv) || (at === "g" && d.gifts.every((g) => g.ok)) || (at === "p" && d.sent && !d.ph.length)) d.fail = { at, msg: "" };
      this.toTop = true;
    } finally { this.postBusy = false; this.busyMark(false); }
    if (d.fail && !(d.fail as { msg: string }).msg) { d.fail = undefined; return this.recSend(d); } // 其實已經存進去了：接著存後面的
  }
  postCatJob: { q: string; job: Promise<CatalogCandidate[]> } | null = null; // 選片：同一個字在所有電影（TMDB）裡找到的
  postInfoMem: Record<string, Promise<{ release: string; runtime: number; genres: string[] }>> = {};
  /** 記一筆選的這部片是哪一部：跟 openTitle 同一套找法（片單上記的電影編號 → 現在認定成那個編號的片；沒有編號才用片名找），
   *  回傳那一部的上映日、片長、類別。都照這個認定去查，結果就跟點進電影頁看到的一樣 */
  postFilmInfo(title: string, release?: string): Promise<{ release: string; runtime: number; genres: string[] }> {
    return (this.postInfoMem[title + "|" + (release || "")] ||= (async () => {
      const day = (v: unknown) => String(v || "").slice(0, 10);
      const yr = (v: unknown) => Number(String(v || "").slice(0, 4)) || 0;
      await dataReady();
      const k = dataKey(title, release);
      const fid = ((await this.myEntry(k)) || { fid: "" }).fid || "";
      const tw = /^tt\d+$/.test(fid) ? await twFilmOfImdb(fid).catch(() => null) : null;
      let rel = "", rt = 0, name = title;
      if (tw) { name = tw.kind === "now" ? tw.m.title : tw.kind === "soon" ? tw.u.title : tw.x.name; rel = day(tw.kind === "now" ? tw.m.release : tw.kind === "soon" ? tw.u.release : tw.x.release); rt = tw.kind === "now" ? tw.m.runtime || 0 : 0; }
      else {
        const row = (await favMovieRows({ ...this.settings, favMovies: [{ key: communityKey(title), title, at: 0 }] }).catch(() => [] as FavRow[]))[0];
        const t = row ? row.target : null;
        if (t && t.kind === "movie") { rel = day(t.m.release); rt = t.m.runtime || 0; }
        else if (t && t.kind === "soon") rel = day(t.u.release);
        else if (t && t.kind === "box") rel = day(t.x.release);
        else if (t && t.kind === "fest") rt = t.film.mins || 0;
        else {
          // 目前哪裡都沒有場次：跟 favMovieView 同一個順序——片庫建過檔的那一部，再來是歷年票房裡的那一部
          await catalogKnow([title]).catch(() => undefined);
          const cf = catalogHit(title);
          if (cf) { rel = cf.y ? String(cf.y) : ""; rt = cf.rt || 0; }
          else { const x = await favMovieBox({ key: communityKey(title), title, at: 0, ...(fid ? { fid } : {}) }).catch(() => null); if (x) { name = x.name; rel = day(x.release); } }
        }
        // 從搜尋結果挑的那一筆自己帶著上映日：找到的不是那一年的（同名的另一部）就照挑的那一筆
        if (release && (!rel || Math.abs(yr(rel) - yr(release)) > 1)) { rel = day(release); rt = 0; }
      }
      const [genres, mins] = await Promise.all([
        movieGenres(name, rel || undefined).catch(() => [] as string[]),
        rt ? Promise.resolve(rt) : Promise.race([filmRuntime(name, rel || undefined).catch(() => 0), sleep(4000).then(() => 0)]),
      ]);
      const ro = runtimeOver(name, rel || undefined); // 從 IMDb 認定的片：片長只認管理員填的
      return { release: rel, runtime: ro ? ro.rt : mins, genres };
    })());
  }
  /** 選一部電影：社群頁、首頁、電影頁左上角的「＋」（選完開記一筆）、「我的特典」的「記特典」（gift）、記一筆的「換一部」（pick）共用這一頁。
   *  沒打字時依序列：看完了嗎（行程裡演完、還沒記的場次）、草稿、最近看過 */
  async postFilmView(o: { title?: string; gift?: boolean; pick?: (r: { title: string; release?: string }) => unknown; from?: PostDraft["from"]; seen?: string; loc?: string; plan?: WatchPlan } = {}): Promise<string> {
    const q = this.postQ.trim(), acct = signedIn(), main = !o.gift && !o.pick;
    type Row = { title: string; sub: string; release?: string; cat?: CatalogCandidate; key: string; job: () => Promise<string>; e?: DiaryEntry };
    const plansJob = main && !q && !o.plan ? this.plansTodo() : Promise.resolve([] as WatchPlan[]);
    const diaryJob = acct ? this.myDiary().then((l) => l, () => null) : Promise.resolve([] as DiaryEntry[]);
    const diary = await Promise.race([diaryJob, sleep(this.rerendering ? 0 : 400).then(() => undefined)]); // undefined 還在讀、null 讀不到
    if (diary === undefined) this.late = [...(this.late || []), diaryJob];
    const plans = await Promise.race([plansJob, sleep(this.rerendering ? 0 : 400).then(() => undefined)]);
    if (plans === undefined) this.late = [...(this.late || []), plansJob];
    const list = diary || [];
    const sumOf = (e: DiaryEntry): string => {
      const vs = viewingsOf(e), n = Math.max(vs.length, e.vn || 0);
      return [e.s ? `${e.s} 分` : "未評分", n === 1 && !/^\d{4}-/.test(e.seen) ? "沒有日期" : n ? `看過 ${n} 次` : "沒有日期"].join("・");
    };
    const seenRow = (e: DiaryEntry): Row => ({ title: e.title, sub: sumOf(e), key: "e|" + e.k, job: () => catalogKnow([e.title]).catch(() => undefined).then(() => posterLight(e.title)), e });
    const groups: { title: string; rows: Row[] }[] = [];
    const listed: Record<string, 1> = {};
    const push = (title: string, rows: Row[]) => { const r = rows.filter((x) => { const k = x.cat ? "" : communityKey(x.title); if (!x.title || (k && listed[k])) return false; if (k) listed[k] = 1; return true; }); if (r.length) groups.push({ title, rows: r }); };
    let catWait = false; // 所有電影（TMDB）那一份還在查
    if (!q) push("最近看過", list.slice(0, 20).map(seenRow));
    else {
      const key = q.toLowerCase().replace(/\s+/g, "");
      push("看過的片", list.filter((e) => e.title.toLowerCase().replace(/\s+/g, "").indexOf(key) >= 0).map(seenRow));
      const hits = await globalSearch(q, []).catch(() => null);
      if (hits) {
        push("現正上映、即將上映", [
          ...hits.now.map((m) => ({ title: m.title, sub: (nowTag(m) || { text: "上映中" }).text, release: m.release, key: "now|" + m.slug, job: this.posterJobOf.movie(m) })),
          ...hits.soon.map((x) => ({ title: x.title, sub: x.lines.filter(Boolean)[0] || "即將上映", key: "soon|" + x.key, job: this.posterJobOf.soon(x) })),
        ]);
        push("歷年電影", hits.year.map((x) => ({ title: x.name, sub: x.release ? `${x.release.slice(0, 4)} 年上映` : "歷年電影", release: x.release, key: "year|" + x.name + "|" + x.release, job: this.posterJobOf.box(x) })));
      }
      // 所有電影（TMDB）：場次、票房資料裡沒有的片也找得到，跟首頁的搜尋同一份。停手 0.7 秒才去查（省查詢額度），查好再補上
      if (Array.from(q).length >= 2) {
        if (!this.postCatJob || this.postCatJob.q !== q) this.postCatJob = { q, job: sleep(700).then(() => (this.postQ.trim() === q ? catalogFind(q) : [])).catch(() => [] as CatalogCandidate[]) };
        const job = this.postCatJob.job;
        const got = await Promise.race([job, sleep(0).then(() => null)]);
        if (!got) { this.late = [...(this.late || []), job]; catWait = true; }
        // 台灣資料裡已經列出來的同一部（片名相同、年份對得上）不重複列；同名但年份差很多的是另一部片，照列（副標有年份）
        const twY: Record<string, number[]> = {};
        const thisYear = Number(todayTPE().slice(0, 4));
        if (hits) {
          for (const m of hits.now) (twY[communityKey(m.title)] ||= []).push(Number((m.release || "").slice(0, 4)) || thisYear);
          for (const e of hits.soon) (twY[communityKey(e.title)] ||= []).push(thisYear);
          for (const x of hits.year) (twY[communityKey(x.name)] ||= []).push(Number(String(x.release || "").slice(0, 4)) || 0);
        }
        push("所有電影", (got || []).filter((c) => { const name = c.t || c.o; return name && !(twY[communityKey(name)] || []).some((y) => y && ((c.y && Math.abs(y - c.y) <= 1) || (c.ty && Math.abs(y - c.ty) <= 1))); })
          .map((c) => ({ title: c.t || c.o, sub: [c.y ? `${c.y} 年` : "", c.o && c.o !== c.t ? c.o : ""].filter(Boolean).join("・") || "所有電影", cat: c, key: "cat|" + c.id, job: () => Promise.resolve(c.p ? "https://image.tmdb.org/t/p/w154" + c.p : "") })));
      }
    }
    // 一次最多列 40 部，各組照順序分
    let room = 40;
    for (const g of groups) { g.rows = g.rows.slice(0, room); room -= g.rows.length; }
    const drafts = main && !q && !o.plan ? this.postDrafts() : [];
    const top = [...(plans || []).map((x) => ({ key: "p|" + x.t + x.s, job: () => posterLight(((comboOf(x.t) || [])[0] || { t: x.t }).t || x.t) }))];
    const thumb = await this.listThumbs([...top, ...groups.flatMap((g) => g.rows.map((r) => ({ key: r.key, job: r.job })))], 250);
    const pick = async (r0: Row) => {
      let r: { title: string; release?: string } = { title: r0.title, release: r0.release };
      if (r0.cat) {
        // TMDB 的那一筆：先認定是哪一部（台灣資料裡有同一部就用那一部的片名、上映日；沒有才建檔），跟從首頁點開同一套
        try {
          const got = await this.catalogResolve(r0.cat);
          const day = (v: unknown) => String(v || "").slice(0, 10) || undefined;
          r = got.tw ? (got.tw.kind === "now" ? { title: got.tw.m.title, release: day(got.tw.m.release) } : got.tw.kind === "soon" ? { title: got.tw.u.title, release: day(got.tw.u.release) } : { title: got.tw.x.name, release: day(got.tw.x.release) })
            : got.same ? { title: got.same } : { title: got.film!.title };
        } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); return; }
      }
      const use = (x: { title: string; release?: string }): unknown => {
        if (o.pick) return o.pick(x);
        if (o.gift) return this.openGiftForm(x.title, { release: x.release });
        return this.openPost(x.title, { from: o.from || "plus", release: x.release, seen: o.seen, loc: o.loc, plan: o.plan, pops: 1 });
      };
      if (comboIs(r.title) && comboOf(r.title)) { this.comboAsk = { t: r.title, use }; return; } // 連映場是幾部片的組合：選其中一部
      return use(r);
    };
    const draftRow = (x: PostDraft) => <button class="item tap" onTap={() => this.openDraft(x, { pops: 1 })}><div class="body"><div class="title">{x.title ? esc(x.title) : "還沒選電影"}</div><div class="lg-sub1">{esc(this.draftLine(x))}</div></div><span class="lg-date">{x.at ? this.dayShort(x.at) : ""}</span><i class="cv r chev" aria-hidden="true" /></button>;
    const n = groups.reduce((s, g) => s + g.rows.length, 0);
    return (
      <Page title={o.gift ? "記特典" : o.title || "選一部電影"} subtitle={o.gift ? "選一部電影" : undefined} noTabs onBack={() => this.back()}>
        <Search mag value={this.postQ} placeholder="搜尋片名" onInput={(t) => { this.postQ = t; }} />
        {plans && plans.length ? (
          <Section title="看完了嗎">{plans.map((x) => (
            <div class="item"><span class="en-poster p44">{this.posterBox(x.t, thumb("p|" + x.t + x.s))}</span>
              <div class="body"><div class="title">{esc(this.planName(x))}</div><div class="sub full">{esc(`${planWhen(x).label}\n${x.c}`)}</div></div>
              <button class="lg-pillbtn go" onTap={() => this.planSeen(x, 1)}>記下這一場</button></div>
          ))}</Section>
        ) : null}
        {drafts.length ? (
          <Section title="草稿">
            {drafts.slice(0, 2).map(draftRow)}
            {drafts.length > 2 ? <Item title={`全部草稿（${drafts.length}）`} accent onTap={() => this.go(() => this.postDraftsView((x) => this.openDraft(x, { pops: 2 })))} /> : null}
          </Section>
        ) : null}
        {groups.map((g) => (
          <Section title={g.title}>{g.rows.map((r) => (
            <button class="item tap" onTap={() => pick(r)}><span class="en-poster p32">{this.posterBox(r.title, thumb(r.key))}</span><div class="body"><div class="title">{esc(r.title)}</div><div class="sub">{esc(r.sub)}</div></div><i class="cv r chev" aria-hidden="true" /></button>
          ))}</Section>
        ))}
        {q ? (catWait ? <p class="hint">讀取中…</p> : n ? null : <p class="hint">找不到這部片，換個關鍵字試試。</p>)
          : !acct ? <Section title="最近看過"><div class="lg-login"><span>登入後這裡會列出你看過的片。</span><button class="lg-pillbtn" onTap={() => this.recLogin()}>{LOGIN()}</button></div></Section>
          : diary === undefined ? <Section title="最近看過"><Note text="讀取中…" /></Section>
          : diary === null ? <p class="hint">暫時讀不到你看過的片，可以直接輸入片名找。</p>
          : n ? null : <p class="hint">輸入片名來找。</p>}
        {this.comboSheet()}
      </Page>
    );
  }
  /** 開選片頁（「＋」） */
  openPicker(o: Parameters<App["postFilmView"]>[0] = {}): void { this.postQ = ""; this.comboAsk = null; this.go(() => this.postFilmView(o), "讀取中…"); }
  // ── 連映場：分數、貼文、觀影都是一部一部記的，先問要記哪一部 ──
  comboAsk: { t: string; plan?: WatchPlan; pops?: number; use?: (r: { title: string; release?: string }) => unknown } | null = null;
  comboAnim = true;
  /** 連映場的其中一部在片刻裡是哪一部：照電影編號找，找不到才用連映內容上寫的片名 */
  async comboPartFilm(p: ComboPart): Promise<{ title: string; release?: string }> {
    const tw = await twFilmOfImdb(p.id).catch(() => null);
    const day = (v: unknown) => String(v || "").slice(0, 10) || undefined;
    return tw ? (tw.kind === "now" ? { title: tw.m.title, release: day(tw.m.release) } : tw.kind === "soon" ? { title: tw.u.title, release: day(tw.u.release) } : { title: tw.x.name, release: day(tw.x.release) }) : { title: p.t || p.name, release: p.year ? String(p.year) : undefined };
  }
  comboPicked: { t: string; list: { p: ComboPart; title: string; release?: string; meta: string; done: boolean }[]; dm: unknown } | null = null;
  /** 「這一場是連映，要記哪一部？」：首頁提醒卡、選片頁按「記下這一場」跳出來；記完一部回來可以接著記另一部 */
  comboSheet(): string {
    const a = this.comboAsk;
    if (!a) return "";
    const parts = comboOf(a.t), w = a.plan ? planWhen(a.plan) : null;
    if (!parts) return "";
    if (!this.comboPicked || this.comboPicked.t !== a.t || this.comboPicked.dm !== this.diaryMem) {
      const job = Promise.all(parts.map(async (p) => { const f = await this.comboPartFilm(p); return { p, ...f, meta: [p.year ? String(p.year) : "", (await movieGenres(f.title, f.release).catch(() => [] as string[])).slice(0, 2).join("、"), p.rt ? `${p.rt} 分鐘` : ""].filter(Boolean).join("・"), done: !!w && (await this.viewedOn(f.title, w.day)) }; }))
        .then((list) => { this.comboPicked = { t: a.t, list, dm: this.diaryMem }; }).catch(() => undefined);
      this.late = [...(this.late || []), job];
    }
    const rows = this.comboPicked && this.comboPicked.t === a.t ? this.comboPicked.list : parts.map((p) => ({ p, title: p.t || p.name, release: undefined as string | undefined, meta: [p.year ? String(p.year) : "", p.rt ? `${p.rt} 分鐘` : ""].filter(Boolean).join("・"), done: false }));
    const close = () => { this.comboAsk = null; this.comboAnim = true; };
    const anim = this.comboAnim; this.comboAnim = false;
    const any = rows.some((r) => r.done);
    return (
      <>
        <div class="sh-bg" role="button" aria-label="關閉" onTap={close} />
        <div class={"sh fl" + (anim ? " in" : "")} role="dialog" aria-label="這一場是連映，要記哪一部？">
          <button class="sh-grab" aria-label="關閉" onTap={close}><i aria-hidden="true" /></button>
          <div class="sh-hd"><b>{a.plan ? "這一場是連映，要記哪一部？" : "這是連映場，要記哪一部？"}</b><button class="sh-r" onTap={() => { if (any && a.plan) { a.plan.off = 1; this.planPick = null; saveSettings(this.settings); } close(); }}>{any ? "記完了" : "取消"}</button></div>
          <div class="sh-body lg-combo">
            <div class="group">{rows.map((r) => (
              <button class="cb-row" onTap={async () => {
                const f = this.comboPicked && this.comboPicked.t === a.t ? { title: r.title, release: r.release } : await this.comboPartFilm(r.p);
                if (a.use) { close(); return a.use(f); }
                this.openPost(f.title, { from: "card", seen: w ? w.day : "", loc: a.plan ? this.planLoc(a.plan) : "", release: f.release, plan: a.plan });
              }}>
                {r.p.p ? <img src={`https://image.tmdb.org/t/p/w154${r.p.p}`} alt="" onerror="this.style.visibility='hidden'" /> : <span class="cb-np" />}
                <span class="cb-b"><b>{esc(r.title)}</b>{r.meta ? <small>{esc(r.meta)}</small> : null}</span>
                {r.done ? <span class="lg-done">已記下</span> : null}
                <i class="cv r ar" aria-hidden="true" />
              </button>
            ))}</div>
            <p class="hint">分數、貼文是一部一部記的。{w && a.plan ? `記完一部回到這裡，可以接著記另一部；${this.dayShort(w.day)}、${a.plan.c}會幫你帶好。` : ""}</p>
          </div>
        </div>
      </>
    );
  }
  /** 選在哪裡看（影城、串流平台，或自己填）：記一筆、觀影表單、電影頁評分卡共用 */
  async postPlaceView(): Promise<string> {
    const cur = this.placeCur;
    if (!this.cinemas.length) this.cinemas = await loadCinemas().catch(() => [] as Cinema[]);
    const q = this.placeQ.trim(), key = q.toLowerCase().replace(/\s+/g, "");
    const set = async (loc: string) => { this.placeCur = loc; await this.placeSet(loc); this.back(); };
    const hit = (name: string) => name.toLowerCase().replace(/\s+/g, "").indexOf(key) >= 0;
    const favs = this.settings.favorites.map((id) => this.cinemas.find((c) => c.id === id)).filter(Boolean) as Cinema[];
    const cin = q ? this.cinemas.filter((c) => hit(c.name) || hit(c.city + c.district)).slice(0, 30) : favs;
    const cRow = (c: Cinema) => <Item title={c.name} subtitle={c.city + (c.district || "")} check={cur === "c|" + c.name} chevron={false} onTap={() => set("c|" + c.name)} />;
    const exact = cin.some((c) => c.name === q);
    // 串流平台的圖示：TMDB 的平台圖（伺服器查好的）；沒有的用色塊
    if (!this.streamIcons) this.streamIcons = await social<{ map: Record<string, string> }>("streams").then((r) => r.map || {}).catch(() => null);
    const icons = this.streamIcons || {};
    const mark = (n: string): string => {
      const k = STREAM_MARK[n], p = icons[n];
      const tile = k ? <i class={"sm" + (k.t.length > 3 ? " s" : "")} style={`background:${k.bg};color:${k.fg}`} aria-hidden="true">{k.t}</i> : "";
      const src = p && /^\/[\w.-]+$/.test(p) ? "https://image.tmdb.org/t/p/w92" + p : STREAM_ICON[n] || "";
      return src ? <span class="sm-w">{tile}<img src={src} alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" /></span> : tile;
    };
    const tab = this.placeTab;
    return (
      <Page title="在哪裡看" noTabs onBack={() => this.back()}>
        <Seg active={tab} items={[{ id: "c", label: "影城" }, { id: "s", label: "串流" }]} onPick={(id) => { this.placeTab = id; }} />
        {tab === "c" ? <Search mag value={this.placeQ} placeholder="搜尋影城，或直接輸入地點" onInput={(t) => { this.placeQ = t; }} /> : null}
        {cur && (tab === "s" || !q) ? <Section><Item title="不記地點" subtitle={`目前：${locText(cur)}`} chevron={false} onTap={() => set("")} /></Section> : null}
        {tab === "s" ? (
          <Section><Item icon="📺" title="串流（不指定平台）" check={cur === "h|stream"} chevron={false} onTap={() => set("h|stream")} />{STREAMS.map((n) => <Item icon={mark(n)} title={n} check={cur === "s|" + n} chevron={false} onTap={() => set("s|" + n)} />)}</Section>
        ) : <>
          {!q ? <Section>
            <Item icon="🎦" title="電影院（不指定哪一間）" check={cur === "h|cinema"} chevron={false} onTap={() => set("h|cinema")} />
            <Item icon="🎟️" title="二輪電影院" check={cur === "h|second"} chevron={false} onTap={() => set("h|second")} />
          </Section> : null}
          {cin.length ? <Section title={q ? "電影院" : "收藏的影城"}>{cin.map(cRow)}</Section> : !q ? <Section><Note text="輸入影城名稱、品牌或地區來找（例如：信義、秀泰、台南）。" /></Section> : null}
          {q && !exact && Array.from(q).length <= 30 ? <Section title="其他"><Item icon="📍" title={`用「${q}」`} subtitle="清單上沒有的地方（影展、朋友家…）" chevron={false} onTap={() => set("o|" + q)} /></Section> : null}
        </>}
      </Page>
    );
  }
  /** 選跟誰一起看（只能選互相追蹤的片友） */
  async postWithView(): Promise<string> {
    const d = this.withSel;
    const done = async () => { await this.withDone(d.w.slice()); this.back(); };
    const r = await social<{ list: { name: string; color: string; emoji?: string; ph?: string }[] }>("mutuals").catch(() => null);
    const list = r ? r.list : [];
    const flip = (name: string) => async () => {
      if (d.w.indexOf(name) >= 0) d.w = d.w.filter((x) => x !== name);
      else if (d.w.length >= 8) await this.ui.toast("一次最多標 8 位片友");
      else d.w = [...d.w, name];
    };
    return (
      <Page title="跟誰一起看" subtitle={d.w.length ? `已選 ${d.w.length} 位` : undefined} noTabs onBack={done} right={<button class="bar-save" onTap={done}>完成</button>}>
        {!r ? <Section><Note kind="warn" text="片友名單暫時讀不到" /></Section> : list.length ? (
          <Section hint="只能標互相追蹤的片友。被標的人會收到通知，也可以自己把標記拿掉。">
            {list.map((u) => <div class="item tap" role="checkbox" aria-checked={d.w.indexOf(u.name) >= 0 ? "true" : "false"} onTap={flip(u.name)}><span class={"ck" + (d.w.indexOf(u.name) >= 0 ? " on" : "")} />{this.avatar(u)}<div class="body"><div class="title">{esc(u.name)}</div></div></div>)}
          </Section>
        ) : (
          <Section><Note text="還沒有互相追蹤的片友。你追蹤對方、對方也追蹤你，才能標記一起看。" /></Section>
        )}
      </Page>
    );
  }
  async peopleView(): Promise<string> {
    {
      const r = await social<{ list: { name: string; color: string; films: number; following: boolean }[] }>("people", { q: this.peopleQ.trim() }).catch(() => null);
      return (
        <Page title="搜尋片友" onBack={() => this.back()}>
          <Search mag value={this.peopleQ} placeholder="輸入暱稱" onInput={(t) => { this.peopleQ = t; }} />
          <div data-busy="1"><Section title={this.peopleQ.trim() ? "符合的帳號" : "最近有新紀錄的人"} hint="只會列出公開個人頁的帳號。">
            {!r ? <Note kind="warn" text="暫時讀不到" /> : r.list.length ? r.list.map((u) => this.userItem(u)) : <Note text={this.peopleQ.trim() ? "找不到這個暱稱（對方可能沒有公開個人頁）。" : "目前還沒有人公開個人頁。"} />}
          </Section></div>
          {this.unfDlg()}
        </Page>
      );
    }
  }
  /** 點一則社群通知要開哪一頁（通知頁點那一則、點推播都用這個） */
  actOpen(a: Activity): (() => void) | undefined {
    const names = a.who.map((w) => w.name);
    if (a.kind === "tag" && names.length && a.k) return () => { this.postMem = null; this.fcEntry = null; this.go(() => this.postPageView(names[0], a.k!, a.title || ""), "讀取貼文…"); };
    if (a.kind === "follow" || a.kind === "request" || a.kind === "accepted" || a.kind === "tag") return names.length ? () => this.go(() => this.profileView(names[0]), "讀取個人頁…") : undefined;
    if (a.kind === "invite") return () => this.go(() => this.inviteView(), "讀取中…");
    if (a.kind === "like") return () => { this.openTitle(a.title || "").catch(() => undefined); };
    return () => { this.noteReset(); this.fcEntry = null; if (a.px || a.note) this.noteFocus = { x: a.px || "", id: a.note, at: Date.now(), head: true, sheet: a.kind === "reply" || a.kind === "mention" }; this.go(() => this.notesView(a.title || ""), "讀取貼文…"); };
  }
  /** 點一則這台收過的推播（通知頁點那一則、直接點推播都用這個）：照通知本來會開的頁面開。
   *  收藏電影的通知開那部片；其他的（回饋、公告…）照通知帶的連結開 */
  async openDevNote(e: { tag: string; url: string }): Promise<void> {
    const kind = e.tag.split(":")[0], key = e.tag.slice(kind.length + 1);
    if (kind === "week") { this.movieMode = "soon"; return this.switchTab("movies"); }
    if (kind === "flist") { this.movieMode = "fest"; this.movieQuery = ""; return this.switchTab("movies"); } // 搜尋字四個分類共用：從通知進來要看的是片單，不留著上次搜的字
    if (kind === "cweek") return this.switchTab("cinemas"); // 收藏影城本週新片：開影城分頁（收藏的影城在最上面）
    const tab = (/[?&]tab=(\w+)/.exec(e.url || "") || [])[1];
    if (tab === "activity" && !signedIn()) return void (await this.ui.toast("登入後才看得到這則通知的內容"));
    if (tab) return this.openLink(tab, e.url);
    const q = String(e.url || "").replace(/^[^?]*/, "");
    if (/[?&](m|i|u|p|c|f|pe)=/.test(q)) return this.openShared(q); // 公告帶的連結（某部片、某個人…）
    const favs = this.settings.favMovies || [];
    const fav = favs.find((f) => f.key === key);
    if (!fav) return void (await this.ui.toast(kind === "test" ? "這是測試通知" : /[?&]fav=/.test(e.url || "") ? "這部片已經不在收藏裡了" : "這則通知沒有對應的頁面"));
    const row = (await favMovieRows(this.settings).catch(() => [] as FavRow[])).find((r) => r.fav.key === key);
    if (row) this.openFavRow(row); else this.go(() => this.favMovieView(fav), `讀取《${fav.title}》…`);
  }
  /** 點推播通知（App 開著時由背景程式轉過來；沒開時從網址進來）：跟在通知頁點那一則一樣 */
  async openPush(url: string, tag: string): Promise<void> {
    const q = String(url || "").replace(/^[^?]*/, "").replace(/#.*$/, "");
    if (tag && !SOCIAL_TAG.test(tag) && !/[?&]tab=/.test(q)) return this.openDevNote({ tag, url: q });
    const tab = (/[?&]tab=(\w+)/.exec(q) || [])[1];
    if (tab) return this.openLink(tab, q);
    if (/[?&](m|i|u|p|c|f|pe)=/.test(q)) return this.openShared(q);
    if (/[?&]fav=1/.test(q)) { this.favMovOpen = true; this.switchTab("home"); }
  }
  /** 通知頁的一則社群通知：誰做了什麼（fresh = 還沒看過，底色不同） */
  actRow(a: Activity, fresh: boolean): string {
      const names = a.who.map((w) => w.name);
      const rest = a.n - names.length;
      // 「A、B 和另外 2 人」；都沒有公開個人頁就是「有人」「3 個人」
      const whoText = names.length ? names.join("、") + (rest > 0 ? ` 和另外 ${rest} 人` : "") : a.n > 1 ? `${a.n} 個人` : "有人";
      // 第一行：誰做了什麼；第二行：那則貼文／回覆的內容（次要顏色）
      const what = a.kind === "up" ? `推了你在《${a.title}》的貼文`
        : a.kind === "down" ? `噓了你在《${a.title}》的貼文`
        : a.kind === "like" ? `推了你《${a.title}》的紀錄`
        : a.kind === "tag" ? `標記你一起看《${a.title}》`
        : a.kind === "reply" ? `在《${a.title}》回覆你`
        : a.kind === "mention" ? `在《${a.title}》提到你`
        : a.kind === "post" ? `發了《${a.title}》的貼文`
        : a.kind === "request" ? "想追蹤你"
        : a.kind === "accepted" ? "接受了你的追蹤要求"
        : a.kind === "invite" ? `從你的邀請加入，是第 ${a.seat || 1} 位`
        : a.returned ? "也回追你了" : "開始追蹤你";
      const cut = (t?: string) => (t ? `${t}${Array.from(t).length >= 40 ? "…" : ""}` : "");
      const quote = a.kind === "up" || a.kind === "down" ? cut(a.px) : a.kind === "reply" || a.kind === "mention" || a.kind === "post" ? a.x || "" : "";
      const answer = (ok: boolean) => async () => {
        try { await social("follow-answer", { name: names[0], ok }); this.meMem = null; await this.ui.toast(ok ? `已同意，${names[0]} 開始追蹤你了` : "已拒絕"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
      };
      const open = this.actOpen(a);
      const first = a.who[0];
      const mark = a.kind === "up" ? "▲" : a.kind === "down" ? "▼" : a.kind === "like" ? "▲" : a.kind === "tag" ? "@" : a.kind === "reply" ? "↩" : a.kind === "mention" ? "@" : a.kind === "post" ? "✎" : a.kind === "accepted" ? "✓" : a.kind === "request" ? "?" : "＋";
      return (
        <div class={"ac" + (fresh ? " fresh" : "") + (a.kind === "request" ? " req" : "")}>
          <button class="ac-main" onTap={open}>
            <span class="ac-av">
              {first ? this.avatar(first) : <span class="av anon" aria-hidden="true">{a.kind === "down" ? "？" : "匿"}</span>}
              {a.who[1] ? <span class="ac-av2">{this.avatar(a.who[1])}</span> : null}
              <i class={"ac-mark " + a.kind} aria-hidden="true">{mark}</i>
            </span>
            <span class="ac-text">{a.kind === "down" ? <b>{a.n > 1 ? `${a.n} 個人` : "有人"}</b> : <b>{esc(whoText)}</b>} {a.kind === "request" || a.kind === "accepted" || a.kind === "follow" || a.kind === "invite" ? <span class="ac-nb">{esc(what)}</span> : esc(what)}<em>・{esc(agoLabel(a.at))}</em>{quote ? <span class="ac-quote">{esc(quote)}</span> : null}</span>
          </button>
          {a.kind === "follow" && names.length === 1 && !a.back ? <button class="ac-btn go" onTap={async () => {
            try { const r = await social<{ requested: boolean }>("follow", { name: names[0], on: true }); this.meMem = null; await this.ui.toast(r.requested ? "對方是不公開帳號，已送出追蹤要求" : `已追蹤 ${names[0]}`); await this.askNickname(); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
          }}>回追</button> : a.kind === "follow" && a.back ? <span class="ac-state">互相追蹤</span> : null}
          {a.kind === "request" && names.length === 1 ? <div class="ac-acts"><button class="ac-btn go" onTap={answer(true)}>接受</button><button class="ac-btn" aria-label={`拒絕 ${names[0]} 的追蹤要求`} onTap={answer(false)}>拒絕</button></div> : null}
        </div>
      );
  }
  /** 通知頁（首頁右上角的鈴鐺）：社群通知（誰推、回覆、提到、追蹤我；存在伺服器）和這台收過的推播（收藏的電影、影展、公告、回饋的回覆；存在裝置上）排成同一份，新的在前 */
  async noticeView(): Promise<string> {
    const sy = this.sync(), p = this.push(), inn = !!(sy && sy.on());
    if (p) { if (this.pushJob) await Promise.race([this.pushJob, sleep(1500)]); this.pushSt = await p.refresh().catch(() => ""); }
    let acts: Activity[] = [], failed = "";
    if (inn) { try { acts = (await social<{ list: Activity[] }>("activity")).list || []; this.unread = 0; if (this.meMem) this.meMem.data = { ...this.meMem.data, unread: 0 } as any; } catch (e) { failed = String((e as Error)?.message || e); } }
    const actKey = (a: Activity) => `${a.kind}:${a.at}`;
    for (const a of acts) if (a.fresh && this.noticeFresh.indexOf(actKey(a)) < 0) this.noticeFresh.push(actKey(a));
    type Log = { at: number; title: string; body: string; tag: string; url: string };
    let log: Log[] = p && p.log ? await p.log().catch(() => []) : [];
    // 意見回饋的通知：那筆回覆後來被收回、或整則回饋被刪了，這則通知講的事就不存在了，從紀錄拿掉（讀不到自己的回饋時先不動）
    if (log.some((e) => e.tag.startsWith("fb:"))) {
      const mine = await loadMyFeedback(true).catch(() => null);
      if (mine) {
        const gone = log.filter((e) => {
          if (!e.tag.startsWith("fb:")) return false;
          const f = mine.find((x) => x.id === e.tag.slice(3));
          return !f || !feedbackLog(f).some((st) => (st.text ? Array.from(st.text).slice(0, 100).join("") === e.body : !/^你的意見回饋：/.test(e.title) || e.body === "處理狀態更新了，點進來看。"));
        });
        if (gone.length) { log = log.filter((e) => gone.indexOf(e) < 0); if (p.dropLog) await p.dropLog(gone.map((e) => e.at)).catch(() => undefined); }
      }
    }
    const kept = log.length; // 這台存著幾則（含下面不重複列的）
    if (inn) log = log.filter((e) => !SOCIAL_TAG.test(e.tag)); // 社群的推播：上面伺服器那一份已經有了
    // 進來就算看過：鈴鐺上的數字歸零
    if (this.devUnread || (log[0] && log[0].at > (this.settings.noticeSeen || 0))) { this.settings.noticeSeen = Date.now(); saveSettings(this.settings); }
    this.devUnread = 0; this.paintBell();
    const favs = this.settings.favMovies || [];
    const open = (e: Log) => this.openDevNote(e);
    const favOf = (e: Log) => favs.find((f) => f.key === e.tag.slice(e.tag.indexOf(":") + 1));
    // 縮圖跟收藏清單、電影頁同一張（以前直接用收藏當下記的那張：之後電影頁換了海報，通知還是舊的）
    const thumb = await this.listThumbs([...new Set(log.map(favOf).filter((f): f is FavMovie => !!f))].map((f) => ({ key: "nf|" + f.key, job: this.favPosterJob(f) })), 200);
    const devRow = (e: Log, fresh: boolean) => {
      const fav = favOf(e), po = fav ? thumb("nf|" + fav.key) : undefined;
      const icon = e.tag.startsWith("week") || e.tag.startsWith("cweek") ? "🗓" : e.tag.startsWith("flist") ? "🎪" : e.tag.startsWith("fb:") ? "💬" : e.tag.startsWith("news") ? "📣" : e.tag.startsWith("admin:") ? "🛠" : SOCIAL_TAG.test(e.tag) ? "👥" : "🔔";
      return (
        <div class={"ac" + (fresh ? " fresh" : "")}>
          <button class="ac-main" onTap={() => open(e)}>
            <span class="ac-av">{po && po.src ? <img class="ac-po" src={po.src} alt="" loading="lazy" /> : <span class="av anon" aria-hidden="true">{emojiIcon(icon, 20) || icon}</span>}</span>
            <span class="ac-text"><b>{esc(e.title)}</b><em>・{esc(agoLabel(e.at))}</em>{e.body ? <span class="ac-quote">{esc(e.body)}</span> : null}</span>
          </button>
        </div>
      );
    };
    const rows = [
      ...acts.map((a) => { const fresh = this.noticeFresh.indexOf(actKey(a)) >= 0; return { at: a.at, fresh, html: this.actRow(a, fresh) }; }),
      ...log.map((e) => { const fresh = e.at > this.noticeFrom; return { at: e.at, fresh, html: devRow(e, fresh) }; }),
    ].sort((x, y) => y.at - x.at);
    const week = Date.now() - 7 * 86400e3;
    const fresh = rows.filter((r) => r.fresh), recent = rows.filter((r) => !r.fresh && r.at >= week), older = rows.filter((r) => !r.fresh && r.at < week);
    const part = (title: string, list: typeof rows) => (list.length ? <Section title={title}><div class="ac-list">{list.map((r) => r.html)}</div></Section> : null);
    const st = this.pushSt;
    return (
      <Page title="通知" onBack={() => this.back()}>
        {this.pushNudge(true)}
        <div data-busy="1">
        {sy && !inn ? <Section><Item icon="👤" title={LOGIN()} subtitle="有人推、回覆你的貼文或追蹤你時，會列在這裡" accent onTap={() => sy.login()} /></Section> : null}
        {failed ? <Section><Note kind="warn" text={failed} /></Section> : null}
        {rows.length ? <>{part("新的", fresh)}{part("過去 7 天", recent)}{part("更早", older)}</> : failed ? null : <Section><Note text="還沒有通知。有人推、回覆你的貼文或追蹤你，或是收藏的電影有新消息，都會出現在這裡。" /></Section>}
        <Section hint="噓只顯示人數，不顯示是誰。電影、影展、公告這類推播只留這台裝置最近 30 天收到的（最多 50 則），存在裝置上。">
          {p ? <Item icon={st === "on" ? "🔔" : "🔕"} title="通知設定" right={st === "on" ? "已開啟" : p.lost && p.lost() ? "● 失效" : "未開啟"} onTap={() => this.go(() => this.notifyView())} /> : null}
          {kept ? <Item icon="🗑" title="清除這台的推播紀錄" chevron={false} onTap={async () => { await p.clearLog(); await this.ui.toast("已清除"); }} /> : null}
        </Section>
        </div>
      </Page>
    );
  }

  // ── 意見回饋（使用者）──
  fbCat = ""; // 回饋頁選的分類
  fbDraft = ""; // 回饋頁打到一半的內容
  fbForce = false; // 剛進回饋頁：跟伺服器要最新的（之後在這一頁裡點來點去不用每次重讀）
  /** 意見回饋頁：上面選分類、寫內容送出；下面是自己送過的，每一則有處理狀態和站長的回覆 */
  async feedbackView(): Promise<string> {
    let list: Feedback[] = [], failed = "";
    try { list = feedbackSent() ? await loadMyFeedback(this.fbForce) : []; this.fbForce = false; } catch (e) { failed = String((e as Error)?.message || e); }
    if (list.some((f) => feedbackLog(f).length)) feedbackMarkSeen(); // 看過了：設定頁的「新回覆」記號拿掉
    const cat = FEEDBACK_CATS.find((c) => c.id === this.fbCat) || null;
    const keep = (v?: Record<string, string>) => { if (v && typeof v.t === "string") this.fbDraft = v.t; };
    const submit = async (v?: Record<string, string>): Promise<boolean> => {
      keep(v);
      const text = this.fbDraft.trim();
      if (!cat) { await this.ui.toast("先選一個分類"); return false; }
      if (Array.from(text).length < 5) { await this.ui.toast("內容再多寫一點（至少 5 個字）"); return false; }
      try {
        await sendFeedback(cat.id, text, IS_WEB ? this.feedbackPlat() : "scriptable", APP_VERSION);
        this.fbDraft = ""; this.fbCat = "";
        await this.ui.toast("已送出，謝謝你的回饋");
        return true;
      } catch (e) {
        await this.ui.toast(String((e as Error)?.message || e));
        return false;
      }
    };
    // 按返回：寫了字還沒送，先問要不要送出
    const leave = (v?: Record<string, string>) => { keep(v); if (this.fbDraft.trim()) { this.leaveAsk = "fb"; return; } this.back(); };
    return (
      <Page title="意見回饋" onBack={leave}>
        {this.leaveDlg("fb", { title: "要送出這則回饋嗎？", text: "現在離開的話，寫好的內容不會留著。", ok: "送出", onOk: async (v) => { if (await submit(v)) this.back(); }, no: "不送了", onNo: () => { this.fbDraft = ""; this.fbCat = ""; this.back(); }, stay: "繼續寫" })}
        <Section title="寫給站長" hint={`不用留聯絡方式：處理進度和站長的回覆會一筆一筆顯示在這一頁下面（${signedIn() ? "登入同一個帳號的裝置都看得到" : "這台裝置才看得到；登入後換裝置也看得到"}）。${signedIn() ? "站長會看到你的暱稱。" : ""}請不要寫個人資料。`}>
          <div class="nt-form">
            <div class="fb-cats">
              {FEEDBACK_CATS.map((c) => <button class={"cm-tag" + (c.id === this.fbCat ? " on" : "")} aria-pressed={c.id === this.fbCat ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); this.fbCat = c.id; }}>{esc(c.label)}</button>)}
            </div>
            <textarea class="fb-area" name="t" maxlength={String(FEEDBACK_MAX)} placeholder={cat ? cat.hint : "先選上面的分類，再寫內容"}>{esc(this.fbDraft)}</textarea>
            <Button label="送出" onTap={async (v?: Record<string, string>) => { await submit(v); }} />
          </div>
        </Section>
        <Section title={`我的回饋（${list.length}）`}>
          {failed ? <Note kind="warn" text={failed} /> : null}
          {list.length ? <div class="nt-list">{list.map((f) => this.feedbackRow(f))}</div> : failed ? null : <Note text="還沒有送過回饋。" />}
        </Section>
      </Page>
    );
  }
  /** 一則回饋：分類、現在的狀態、內容，下面是處理紀錄（像貨運進度：送出 → 站長每處理一次多一筆，最新的在最下面）。使用者那一頁和管理員那一頁共用 */
  feedbackRow(f: Feedback, onTap?: () => void, undo?: (at: number) => void, undoAsk = 0): string {
    const log = feedbackLog(f);
    const body = (
      <>
        <div class="nt-head">
          <span class="fb-tag">{esc(feedbackCat(f.cat))}</span>
          <span class={"fb-tag " + f.status}>{esc(FEEDBACK_STATUS[f.status] || f.status)}</span>
          <span class="nt-date">{esc(noteDate(f.at))}{f.plat ? `｜${f.plat} ${f.ver || ""}` : ""}</span>
          {onTap ? <span class="nt-rep">處理 ›</span> : null}
        </div>
        {/* 管理員那一頁：是誰送的（有登入的帶暱稱；沒登入的認不出是誰） */}
        {f.in !== undefined ? <div class="fb-who">{f.who ? <b>{esc(f.who)}</b> : f.in ? "有登入，還沒取暱稱" : "沒有登入"}</div> : null}
        <div class="fb-text">{esc(f.text)}</div>
        {log.length ? (
          <div class="fb-log">
            <div class="fb-step"><div class="fb-sh"><i class="fb-dot"></i><time>{esc(feedbackTime(f.at))}</time><span>送出回饋</span></div></div>
            {log.map((e, n) => (
              <div class={"fb-step " + e.status + (n === log.length - 1 ? " last" : "")}>
                <div class="fb-sh"><i class="fb-dot"></i><time>{esc(feedbackTime(e.at))}</time><b>{esc(FEEDBACK_STATUS[e.status] || e.status)}</b>{undo ? <button class="fb-undo" onTap={() => undo(e.at)}>{undoAsk === e.at ? "確定收回" : "收回"}</button> : null}</div>
                {e.text ? <div class="fb-say">{esc(e.text)}</div> : null}
              </div>
            ))}
          </div>
        ) : null}
      </>
    );
    return onTap ? <div class="nt" role="button" onTap={onTap}>{body}</div> : <div class="nt">{body}</div>;
  }

  // ── 管理員專區：意見回饋、管理員名單 ──
  adminFbTab = "open"; // open 還沒處理完的／all 全部
  adminFbFor = ""; // 從通知直接開的是哪一則（只在第一次畫的時候帶入它現在的狀態，之後不蓋掉管理員正在選的）
  adminFbStatus = ""; // 處理某一則時選的狀態
  adminFbReply: string | null = null; // 處理某一則時打到一半的回覆
  adminFbUndo = 0; // 按了哪一筆紀錄的「收回」（再按一次才真的收回）
  async adminFeedbackView(): Promise<string> {
    const sy = this.sync();
    let list: Feedback[] = [], open = 0, failed = "";
    try { const r = await sy.adm("fb", { op: "list" }); list = r.list || []; open = r.open || 0; } catch (e) { failed = String((e as Error)?.message || e); }
    const shown = this.adminFbTab === "open" ? list.filter((f) => f.status === "new" || f.status === "doing") : list;
    return (
      <Page title="意見回饋" subtitle="管理員專區" onBack={() => this.back()}>
        <Chips tabs>
          <Chip label={`待處理（${open}）`} muted={this.adminFbTab !== "open"} onTap={() => { this.adminFbTab = "open"; }} />
          <Chip label={`全部（${list.length}）`} muted={this.adminFbTab !== "all"} onTap={() => { this.adminFbTab = "all"; }} />
        </Chips>
        {failed ? <Note kind="warn" text={failed} /> : (
          <Section hint="點一則進去新增處理紀錄（改狀態、回覆）。使用者會在他的「設定 → 意見回饋」看到每一筆的時間、狀態和回覆。">
            {shown.length ? <div class="nt-list">{shown.map((f) => this.feedbackRow(f, () => { this.adminFbStatus = f.status; this.adminFbReply = null; this.adminFbUndo = 0; this.go(() => this.adminFeedbackItemView(f)); }))}</div> : <Note text={this.adminFbTab === "open" ? "目前沒有待處理的回饋。" : "還沒有人送回饋。"} />}
          </Section>
        )}
      </Page>
    );
  }
  adminFeedbackItemView(f: Feedback): string {
    const sy = this.sync();
    const reply = this.adminFbReply || "";
    const keep = (v?: Record<string, string>) => { if (v && typeof v.r === "string") this.adminFbReply = v.r; };
    const run = async (body: Record<string, unknown>, ok: string) => {
      try { const r = await sy.adm("fb", { op: "update", id: f.id, ...body }); const p = r && r.push; await this.ui.toast(ok + (p ? (p.sent ? `，已通知對方（${p.sent} 台）` : "，對方沒開通知，打開 App 才會看到") : "")); this.back(); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    return (
      <Page title="處理回饋" onBack={() => this.back()}>
        <Section title="使用者寫的和處理紀錄">
          <div class="nt-list">{this.feedbackRow(f, undefined, async (at) => { if (this.adminFbUndo !== at) { this.adminFbUndo = at; return; } this.adminFbUndo = 0; await run({ unlog: at }, "已收回"); }, this.adminFbUndo)}</div>
        </Section>
        <Section title="新增一筆紀錄" hint="每按一次多一筆（時間、狀態、回覆），使用者在他的「設定 → 意見回饋」看得到，有開通知的還會收到推播。回覆可以留空（只改狀態）；狀態不變、只寫回覆也可以。寫錯了按那一筆旁邊的「收回」（按兩次）。">
          <div class="fb-st">
            {Object.keys(FEEDBACK_STATUS).map((s) => <button class={"cm-tag" + (s === this.adminFbStatus ? " on" : "")} aria-pressed={s === this.adminFbStatus ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); this.adminFbStatus = s; }}>{esc(FEEDBACK_STATUS[s])}</button>)}
          </div>
          <div class="nt-form">
            <textarea class="fb-area" name="r" maxlength={String(FEEDBACK_MAX)} placeholder="寫給這位使用者的回覆（可以留空）">{esc(reply)}</textarea>
            <Button label="新增這筆紀錄" onTap={async (v) => {
              keep(v);
              if (!String(this.adminFbReply || "").trim() && this.adminFbStatus === f.status) { await this.ui.toast("狀態沒有變，也沒有寫回覆"); return; }
              await run({ status: this.adminFbStatus, reply: String(this.adminFbReply || "") }, "已新增");
            }} />
            <Button label="刪除這則回饋" kind="danger" onTap={async () => {
              try { await sy.adm("fb", { op: "delete", id: f.id }); await this.ui.toast("已刪除"); this.back(); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
            }} />
          </div>
        </Section>
      </Page>
    );
  }
  /** 管理員名單：站長本人（根管理員）存在伺服器的加密設定裡，這裡改不到；其他管理員可以在這裡新增、移除 */
  /** 管理員：某一種收藏最多人收藏的前 30 個（只有名稱和幾個帳號，不顯示是誰） */
  adminFavTopView(kind: "cinemas" | "movies" | "people" | "issuers", g: { users: number; total: number; top: { id: string; label: string; n: number }[] }, synced: number): string {
    const [, label, unit] = FAV_STATS.find((x) => x[0] === kind)!;
    const name = (x: { id: string; label: string }) => (kind === "cinemas" ? this.cinemas.find((c) => c.id === x.id)?.name || x.label : x.label);
    return (
      <Page title={`收藏${label}`} subtitle="用量" onBack={() => this.back()}>
        <Section title={`最多人收藏的${label}（前 ${g.top.length}）`} hint={`同步過設定的 ${synced} 個帳號裡，${g.users} 個有收藏${label}，一共 ${g.total} ${unit}。只有名稱和人數，不顯示是誰收藏的。${kind === "cinemas" ? "信義威秀、誠品電影院、光點華山、光點台北是預設就收藏的。" : ""}`}>
          {g.top.map((x, i) => <Item kv title={`${i + 1}. ${name(x)}`} right={`${x.n} 人`} chevron={false} />)}
        </Section>
      </Page>
    );
  }
  /** 管理員：用量。最近 14 天每天幾台裝置、各類請求幾次（伺服器自己數的約略值；日期是 UTC，跟 Cloudflare 每日額度同一個算法） */
  async adminUsageView(): Promise<string> {
    const sy = this.sync();
    type Day = { day: string; devices: number; accounts?: number; n: Record<string, number> };
    type Totals = { accounts: number; sessions: number; named: number; pub: number; diary: number; subs: number; linked: number; fav?: { synced: number } & Record<"cinemas" | "movies" | "people" | "issuers", { users: number; total: number; top: { id: string; label: string; n: number }[] }>; size?: { bytes: number; entries: number; follows: number; reqs: number; activity: number; notes: number; feedback: number } };
    type CfDay = { app: number; ratings: number; other: number; dobj: number; rr?: number; rw?: number; rrA?: number; rwA?: number }; // rr／rw＝資料庫讀、寫了幾列（查不到就沒有），rrA／rwA＝其中網頁版這一支的
    type CfLimit = { req: number; dobj: number; rr: number; rw: number };
    let days: Day[] = [], today = "", failed = "", totals: Totals | null = null, cf: Record<string, CfDay> | null = null, cfLimit: CfLimit | null = null, cfAlert: number[] = [60, 80];
    type RStats = { movies: number; votes: number; noteMovies: number; notes: number };
    let rstats: RStats | null = null;
    const [uResult, rResult] = await Promise.allSettled([sy.adm("usage", {}), sy.admin({ op: "stats" })]);
    if (uResult.status === "fulfilled") { const r = uResult.value; days = r.days || []; today = r.today || ""; totals = r.totals || null; cf = r.cf || null; cfLimit = r.cfLimit || null; if (Array.isArray(r.cfAlert) && r.cfAlert.length === 2) cfAlert = r.cfAlert; } else failed = String((uResult.reason as Error)?.message || uResult.reason);
    if (rResult.status === "fulfilled" && rResult.value && rResult.value.stats) rstats = rResult.value.stats;
    const LIMIT = (cfLimit && cfLimit.req) || 100000; // 各項額度由伺服器給（web/push.js 的 CF_LIMITS，跟用量提醒同一份）；舊版伺服器沒給時只有請求數這一項
    const NAMES: [string, string][] = [["fetch", "查場次"], ["social", "社群／貼文"], ["sync", "同步／登入"], ["push", "通知"], ["version", "檢查更新"], ["page", "頁面"], ["feedback", "回饋"], ["ics", "行事曆網址"], ["api", "其他"]];
    const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",");
    const pick = (d: Day, list: [string, string][]) => list.filter(([k]) => d.n[k]).map(([k, label]) => `${label} ${num(d.n[k])}`).join("、");
    // 使用者做了什麼
    // 功能用了幾次、幾台裝置、幾個登入的帳號（年度回顧、分享個人頁、分享片刻）
    const evs = (d: Day) => ([["mcard", "打開電影圖卡"], ["mshare", "分享電影圖卡"], ["year", "打開年度回顧"], ["yshare", "分享年度回顧"], ["pshare", "分享自己的個人頁"], ["oshare", "分享別人的個人頁"], ["ashare", "分享片刻給朋友"], ["ivopen", "打開邀請朋友"], ["ivshare", "分享邀請連結"], ["ivcard", "打開邀請圖卡"], ["ivlink", "打開邀請連結"], ["mbopen", "打開會員頁"], ["mbcard", "分享會員卡"], ["mtheme", "換主題色"], ["mover", "觀影總覽"], ["mticket", "存典藏紀念票"], ["nshare", "分享貼文圖卡"], ["nowchain", "依連鎖找場次"], ["nowpick", "指定影城找場次"], ["nowshare", "分享找場次結果"], ["nowlink", "打開找場次結果的連結"], ["nowfilm", "挑電影找場次"], ["nowpickshare", "挑場次分享"], ["spage", "從搜尋頁打開片刻"], ["block", "封鎖片友"], ["bell", "開片友發文通知"], ["badge", "打開徽章頁"], ["month", "打開每月主題"], ["duo", "下載雙片票"], ["five", "存前五部連票"], ["pticket", "存海報票"], ["railweek", "首頁說明卡：想看本週新片"], ["railhot", "首頁說明卡：想看熱映中"], ["railoff", "首頁說明卡：直接找場次"], ["railx", "首頁說明卡：按掉"]] as [string, string][]).filter(([k]) => d.n["ev-" + k]).map(([k, label]) => `${label} ${num(d.n["ev-" + k])} 次（${num(d.n[`ev-${k}-d`] || 0)} 台、${num(d.n[`ev-${k}-u`] || 0)} 帳號）`);
    const ins = (d: Day) => ([["plink", "個人頁連結"], ["ylink", "年度回顧 QR Code"], ["nlink", "貼文圖卡 QR Code"]] as [string, string][]).filter(([k]) => d.n["ev-" + k]).map(([k, label]) => `${label} ${num(d.n["ev-" + k])} 次（${num(d.n[`ev-${k}-d`] || 0)} 台、${num(d.n[`ev-${k}-u`] || 0)} 帳號）`);
    // 有在用收藏的：那一天打開片刻的裝置裡，有收藏各種東西的各幾台、幾個登入的帳號
    const favs = (d: Day) => ([["favc", "影城"], ["favm", "電影"], ["favp", "影人"], ["favi", "發行商"]] as [string, string][]).filter(([k]) => d.n[`ev-${k}-d`] || d.n[`ev-${k}-u`]).map(([k, label]) => `${label} ${num(d.n[`ev-${k}-d`] || 0)} 台（${num(d.n[`ev-${k}-u`] || 0)} 帳號）`).join("、");
    // 瀏覽器暫存存不下過（空間滿了、整批清掉重存）的裝置：分 iPhone／Android／電腦，跟「打開方式」的台數對照看比例
    const fulls = (d: Day) => ([["g", "Android App"], ["i", "iPhone"], ["a", "Android"], ["p", "電腦"]] as [string, string][]).filter(([k]) => d.n[`ev-lsfull-${k}-d`]).map(([k, label]) => `${label} ${num(d.n[`ev-lsfull-${k}-d`])} 台`).join("、");
    // 從哪裡打開：那一天打開片刻的裝置，主畫面（加到主畫面的 App）和瀏覽器各幾台，分 iPhone／Android／電腦
    const opens = (d: Day) => (["app", "web"] as const).map((m) => { const ps = ([["g", "Android App"], ["i", "iPhone"], ["a", "Android"], ["p", "電腦"]] as [string, string][]).map(([k, label]) => [label, d.n[`ev-o${k}-${m}-d`] || 0] as [string, number]); const all = ps.reduce((x, [, n]) => x + n, 0); return all ? `${m === "app" ? "主畫面" : "瀏覽器"} ${num(all)} 台（${ps.filter(([, n]) => n).map(([l, n]) => `${l} ${num(n)}`).join("・")}）` : ""; }).filter(Boolean);
    const accts = (d: Day) => pick(d, [["login", "登入"], ["logout", "登出"], ["wipe", "刪除帳號"], ["sess-gone", "登入失效"]]);
    const acts = (d: Day) => pick(d, [["act-vote", "評分"], ["act-note", "貼文／回覆"], ["act-updown", "推噓"], ["act-follow", "追蹤"], ["act-invite", "邀請加入"], ["act-import", "匯入（批）"], ["act-report", "檢舉"]]);
    // 伺服器那邊的狀況
    const pushes = (d: Day) => pick(d, [["push-fav", "收藏"], ["push-social", "社群"], ["push-admin", "管理員"]]);
    // 轉發的請求都在查什麼（含用暫存的；手機自己暫存、沒送到伺服器的不算）
    const kinds = (d: Day) => pick(d, [["fk-tw-c", "場次通影城"], ["fk-tw-m", "場次通電影"], ["fk-tw-o", "場次通其他"], ["fk-atm", "開眼"], ["fk-site", "影城官網"], ["fk-tmdb", "TMDB"], ["fk-imdb", "IMDb"], ["fk-rt", "爛番茄"], ["fk-other", "其他"]]);
    const outs = (d: Day) => [pick(d, [["fh-tw", "場次通"], ["fh-atm", "開眼"], ["fh-tmdb", "TMDB"], ["fh-rate", "評分網站"], ["fh-other", "其他"]]), d.n["fetch-fail"] ? `失敗 ${num(d.n["fetch-fail"])}` : ""].filter(Boolean).join("、");
    // 每一天的明細：左邊是項目名稱、右邊是數字，一項一列（沒有數字的不列）
    const kv = (label: string, v: string | string[]) => { const a = (Array.isArray(v) ? v : [v]).filter(Boolean); return a.length ? `<dt>${label}</dt><dd>${a.map((x) => `<div>${esc(x)}</div>`).join("")}</dd>` : ""; };
    // 今天各小時的請求數（資料是 UTC 的鐘點，換成台灣時間；一天從早上 8 點開始）
    const hours = (d: Day) => {
      const hs = Array.from({ length: 24 }, (_, i) => { const utc = i, tpe = (utc + 8) % 24; return { tpe, n: d.n["h" + String(utc).padStart(2, "0")] || 0 }; });
      const max = Math.max(1, ...hs.map((x) => x.n));
      if (!hs.some((x) => x.n)) return "";
      const peak = hs.reduce((a, b) => (b.n > a.n ? b : a));
      return (
        <>
          <div class="us-hours" aria-hidden="true">{hs.map((x) => <i style={`height:${Math.max(4, Math.round((x.n / max) * 100))}%`} class={x.n === peak.n && x.n ? "peak" : ""} />)}</div>
          <div class="us-hax"><span>8 點</span><span>14 點</span><span>20 點</span><span>2 點</span><span>7 點</span></div>
          <div class="us-sub2">各小時的請求數，最多的是 {peak.tpe} 點（{num(peak.n)} 個）</div>
        </>
      );
    };
    const selfOf = (d: Day) => NAMES.reduce((a, [k]) => a + (d.n[k] || 0), 0); // 伺服器自己數的（會漏，只當分類的比例看）
    // Cloudflare 官方的（帳單照這份；兩支伺服器合起來算每天的上限）。沒設金鑰時退回自己數的
    const cfOf = (d: Day) => (cf && cf[d.day] ? cf[d.day] : null);
    const totalOf = (d: Day) => { const c = cfOf(d); return c ? c.app + c.ratings + c.other : selfOf(d); };
    // 那一天的四項用量各佔免費額度的幾 %（官方數字；查不到的那一項不列）。顏色的門檻跟用量提醒一樣（cfAlert：提醒、緊急）
    const pctOf = (n: number, lim: number) => Math.round((n / lim) * 1000) / 10;
    const tier = (pct: number) => (pct >= cfAlert[1] ? "bad" : pct >= cfAlert[0] ? "warn" : "");
    const quotas = (c: CfDay | null) => (!c || !cfLimit ? [] : ([["伺服器請求", "個", c.app + c.ratings + c.other, cfLimit.req], ["資料庫請求", "個", c.dobj, cfLimit.dobj], ["資料庫讀取", "列", c.rr, cfLimit.rr], ["資料庫寫入", "列", c.rw, cfLimit.rw]] as [string, string, number | undefined, number][]).filter((x) => typeof x[2] === "number" && x[3] > 0).map(([label, unit, n, lim]) => ({ label, unit, n: n as number, lim, pct: pctOf(n as number, lim) })));
    const dbLines = (d: Day) => { const c = cfOf(d), own: Record<string, number | undefined> = c ? { 資料庫讀取: c.rrA, 資料庫寫入: c.rwA } : {}; return quotas(c).slice(1).map((q) => `${q.label.slice(3)} ${num(q.n)} ${q.unit}｜${q.pct}%${own[q.label] !== undefined ? `（網頁版 ${num(own[q.label]!)}）` : ""}`); };
    // 每一天的明細（畫面和「複製全部」共用同一份）
    const facts = (d: Day): [string, string | string[]][] => {
      const total = totalOf(d);
      const hit = d.n["fetch-hit"] || 0, f = d.n.fetch || 0;
      const parts = NAMES.filter(([k]) => d.n[k]).map(([k, label]) => `${label} ${num(d.n[k])}`).join("、");
      return [
        ["官方統計", cfOf(d) ? [`App 伺服器 ${num(cfOf(d)!.app)}、評分伺服器 ${num(cfOf(d)!.ratings)}${cfOf(d)!.other ? `、其他 ${num(cfOf(d)!.other)}` : ""}`, `下面的分類是伺服器自己數的 ${num(selfOf(d))} 個，約佔 ${total ? Math.round((selfOf(d) / total) * 100) : 0}%，只當比例看`] : ""],
        ["資料庫", dbLines(d)],
        ["裝置", d.devices ? `約 ${num(d.devices)} 台，平均每台 ${num(total / d.devices)} 個請求` : "還沒有資料"],
        ["登入帳號", d.accounts ? `${num(d.accounts)} 個打開過` : ""],
        ["請求", [parts, f ? `查場次有 ${Math.round((hit / f) * 100)}% 直接用暫存` : "", d.n.blocked ? `打太快被擋 ${num(d.n.blocked)}` : ""]],
        ["帳號", accts(d)],
        ["互動", acts(d)],
        ["打開方式", opens(d)],
        ["有收藏", favs(d)],
        ["暫存存不下", fulls(d)],
        ["分享", evs(d).length ? evs(d) : d.day === today ? "今天還沒有人用（年度回顧、分享）" : ""],
        ["點進來", ins(d)],
        ["送出通知", pushes(d)],
        ["查場次種類", kinds(d)],
        ["對外抓取", outs(d)],
      ];
    };
    // 複製全部：純文字，直接貼給別人看（各小時照台灣時間 8 點起排）
    const copyAll = async () => {
      const out: string[] = [`片刻用量（最近 ${days.length} 天，複製於 ${new Date().toLocaleString("zh-TW", { timeZone: "Asia/Taipei", hour12: false })}）`];
      if (totals) out.push("", "【帳號總數】", `登入過 Google 的帳號 ${num(totals.accounts)} 個`, `目前登入中的裝置 ${num(totals.sessions)} 台`, `取了暱稱 ${num(totals.named)} 個（公開 ${num(totals.pub)}）`, `有片單 ${num(totals.diary)} 個`, `開了通知的裝置 ${num(totals.subs)} 台（有登入 ${num(totals.linked)}）`);
      if (totals && totals.fav) { out.push("", `【收藏】（同步過設定的 ${num(totals.fav.synced)} 個帳號）`); for (const [k, label, unit] of FAV_STATS) { const g = totals.fav[k]; out.push(`收藏${label} ${num(g.users)} 個帳號｜共 ${num(g.total)} ${unit}`); } }
      if (totals && totals.size) { const z = totals.size; out.push("", "【資料量】", `儲存空間 ${z.bytes} bytes（${(z.bytes / 5368709120 * 100).toFixed(3)}% of 5 GB）`, `片單紀錄 ${num(z.entries)} 筆（有貼文 ${num(z.notes)}）`, `追蹤關係 ${num(z.follows)} 筆（等待同意 ${num(z.reqs)}）`, `通知紀錄 ${num(z.activity)} 筆`, `意見回饋 ${num(z.feedback)} 則`); }
      if (rstats) out.push("", "【評分伺服器】", `有評分的片 ${num(rstats.movies)} 部`, `評分總人次 ${num(rstats.votes)} 次`, `有貼文的片 ${num(rstats.noteMovies)} 部`, `貼文總數 ${num(rstats.notes)} 則`);
      out.push("", `【每天】（日期是世界標準時間，百分比對每日上限 ${num(LIMIT)} 個請求）`);
      for (const d of days) {
        const total = totalOf(d);
        out.push("", `${d.day}${d.day === today ? "（今天，還沒過完）" : ""}：${num(total)} 個請求｜${Math.round((total / LIMIT) * 1000) / 10}%`);
        for (const [k, v] of facts(d)) { const a = (Array.isArray(v) ? v : [v]).filter(Boolean); if (a.length) out.push(`${k}：${a.join("；")}`); }
        const hs = Array.from({ length: 24 }, (_, i) => d.n["h" + String(i).padStart(2, "0")] || 0); // 第 i 格是 UTC i 點＝台灣 i+8 點
        if (hs.some(Boolean)) out.push(`各小時（台灣 8 點起）：${hs.join(",")}`);
      }
      Pasteboard.copy(out.join("\n"));
      await this.ui.toast("已複製全部用量數據");
    };
    const row = (d: Day) => {
      const total = totalOf(d);
      const pct = Math.round((total / LIMIT) * 1000) / 10;
      return (
        <div class="us-day">
          <div class="us-top"><b>{esc(d.day.slice(5).replace("-", "/"))}{d.day === today ? "（今天）" : ""}</b><span>{num(total)} 個請求｜{pct}%</span></div>
          <div class="us-bar"><i style={`width:${Math.min(100, Math.max(1, pct))}%`} class={tier(pct)} /></div>
          <dl class="us-kv">{facts(d).map(([k, v]) => kv(k, v)).join("")}</dl>
          {hours(d)}
        </div>
      );
    };
    return (
      <Page title="用量" subtitle="最近 14 天" onBack={() => this.back()}>
        {days.length || totals ? <div class="us-copy"><Button label="複製全部用量數據" kind="secondary" onTap={copyAll} /></div> : null}
        {quotas(cf && today ? cf[today] || null : null).length ? (
          <Section title="今天的免費額度" hint={`Cloudflare 免費方案每天的額度：${quotas(cf![today]).map((q) => `${q.label} ${q.lim % 10000 ? `${num(q.lim)} ` : `${num(q.lim / 10000)} 萬`}${q.unit}`).join("、")}，台灣時間早上 8 點重算。任何一項超過 ${cfAlert[0]}% 會通知管理員，超過 ${cfAlert[1]}% 再通知一次；夜間超過的早上補發。`}>
            {/* 這張卡片每一列只到進度條為止：進度條下面的外距、卡片多的下內距收掉，框內上下留白才會一樣（上 4＋12、下 12＋4） */}
            <div class="us-days quota">
              {quotas(cf![today]).map((q) => (
                <div class="us-day">
                  <div class="us-top"><b>{q.label}</b><span style={tier(q.pct) ? `color:var(--${tier(q.pct) === "bad" ? "red" : "orange"}-t)` : ""}>{num(q.n)} {q.unit}｜{q.pct}%</span></div>
                  <div class="us-bar"><i style={`width:${Math.min(100, Math.max(1, q.pct))}%`} class={tier(q.pct)} /></div>
                </div>
              ))}
            </div>
          </Section>
        ) : null}
        {totals ? (
          <Section title="帳號總數" hint="登入過的帳號：目前登入中、同步過設定、取過暱稱或有片單的帳號合起來算（登出後又沒留任何資料的不算）。「每天有幾個登入的帳號打開」列在下面每一天裡，從這一版上線開始數。">
            <Item kv title="登入過 Google 的帳號" right={`${num(totals.accounts)} 個`} onTap={() => this.go(() => this.adminUsageDetailView("accounts"), "讀取中…")} />
            <Item kv title="目前登入中的裝置" right={`${num(totals.sessions)} 台`} onTap={() => this.go(() => this.adminUsageDetailView("sessions"), "讀取中…")} />
            <Item kv title="取了暱稱" right={`${num(totals.named)} 個（公開 ${num(totals.pub)}）`} onTap={() => { this.adminUserAll = true; this.adminUserQ = ""; this.go(() => this.adminUsersView(), "讀取中…"); }} />
            <Item kv title="有片單" right={`${num(totals.diary)} 個`} onTap={() => this.go(() => this.adminUsageDetailView("diary"), "讀取中…")} />
            <Item kv title="開了通知的裝置" right={`${num(totals.subs)} 台（有登入 ${num(totals.linked)}）`} onTap={() => this.go(() => this.adminUsageDetailView("subs"), "讀取中…")} />
          </Section>
        ) : null}
        {totals && totals.fav ? (
          <Section title="收藏" hint={`只算有登入、同步過設定的 ${num(totals.fav.synced)} 個帳號：沒登入的人收藏只存在他的手機裡，伺服器沒有內容。點進去看最多人收藏的。沒登入的也算進去的「幾台裝置有在用收藏」，列在下面每一天裡（從這一版開始數）。影城有 4 間是預設就收藏的，所以數字會偏高。`}>
            {FAV_STATS.map(([k, label, unit]) => { const g = totals!.fav![k]; return <Item kv title={`收藏${label}`} right={`${num(g.users)} 個帳號｜共 ${num(g.total)} ${unit}`} chevron={g.top.length > 0} onTap={g.top.length ? () => this.go(() => this.adminFavTopView(k, g, totals!.fav!.synced)) : undefined} />; })}
          </Section>
        ) : null}
        {totals && totals.size ? (
          <Section title="資料量" hint="儲存空間的免費額度是 5 GB（所有帳號、片單、追蹤、通知都算在這裡；各部片的評分和貼文存在另一支伺服器，量很小）。">
            <Item kv title="儲存空間" right={`${totals.size.bytes >= 1048576 ? (totals.size.bytes / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(totals.size.bytes / 1024)) + " KB"}（${(totals.size.bytes / 5368709120 * 100).toFixed(2)}%）`} chevron={false} />
            <Item kv title="片單紀錄" right={`${num(totals.size.entries)} 筆（有貼文 ${num(totals.size.notes)}）`} chevron={false} />
            <Item kv title="追蹤關係" right={`${num(totals.size.follows)} 筆（等待同意 ${num(totals.size.reqs)}）`} chevron={false} />
            <Item kv title="通知紀錄" right={`${num(totals.size.activity)} 筆`} chevron={false} />
            <Item kv title="意見回饋" right={`${num(totals.size.feedback)} 則`} chevron={false} />
          </Section>
        ) : null}
        {rstats ? (
          <Section title="評分（評分伺服器）" hint="各部片的評分和貼文存在另一支伺服器（movie-ratings），資料量很小，跟上面的 5 GB 分開算。一台裝置對一部片只能投一票。">
            <Item kv title="有評分的片" right={`${num(rstats.movies)} 部`} chevron={false} />
            <Item kv title="評分總人次" right={`${num(rstats.votes)} 次${rstats.movies ? `（平均每部 ${(rstats.votes / rstats.movies).toFixed(1)} 人）` : ""}`} chevron={false} />
            <Item kv title="有貼文的片" right={`${num(rstats.noteMovies)} 部`} chevron={false} />
            <Item kv title="貼文總數" right={`${num(rstats.notes)} 則`} chevron={false} />
          </Section>
        ) : null}
        {failed ? <Section><Note kind="warn" text={failed} /></Section> : !days.length ? <Section><Note text="還沒有資料。這個統計從上線那一刻開始數，過幾分鐘再來看。" /></Section> : (
          <Section hint={cf ? "請求數和百分比是 Cloudflare 官方的數字（帳單照這份），兩支伺服器（網頁版、評分伺服器）合起來跟免費方案的每日 100,000 個請求比。日期用世界標準時間：每天台灣時間早上 8 點換日，額度也是那時候重算。分類、各小時是伺服器自己數的，會少算，只當比例看。裝置數靠每天隨機更換的匿名代號估算。" : "百分比是跟 Cloudflare 免費方案的每日 100,000 個請求比（只算網頁版這一支，評分伺服器另外算，量很小）。日期用世界標準時間：每天台灣時間早上 8 點換日，額度也是那時候重算。數字是約略值，會比 Cloudflare 後台略少。裝置數靠每天隨機更換的匿名代號估算，不含還沒更新到新版的人。"}>
            <div class="us-days">{days.map(row)}</div>
          </Section>
        )}
      </Page>
    );
  }
  bonusOlder = false; // 場次上面的海報特典：舊版有沒有展開（預設收合）
  /** 這一天所在那一週的海報特典文章入口：先只放最新的那一版（版本號最大的；文章沒標版本的存成 0），舊版收在「舊版 ▸」裡；那一週還沒有文章就不顯示 */
  async bonusRow(date: string): Promise<string> {
    const { w, posts } = await bonusFor(date).catch(() => ({ w: 0, posts: [] }));
    if (!posts.length) return "";
    const all = posts.slice().sort((a, b) => b.v - a.v);
    const p = all[0], old = all.slice(1);
    return (
      <div class="bn">
        <div class="bn-top">
          <button class="bn-new" aria-label={`前往第 ${w} 週海報特典文章${p.v ? `最新版（第 ${p.v} 版）` : ""}（Threads）`} onTap={() => Safari.open(p.url)}>
            {lucide("link", 15, "lead")}第 {w} 週<span class="lg">海報</span>特典{p.v ? <em><span class="lg">最新・</span>第 {p.v} 版</em> : null} ›
          </button>
          {old.length ? <button class="bn-more" aria-expanded={this.bonusOlder ? "true" : "false"} onTap={() => { this.bonusOlder = !this.bonusOlder; }}>{this.bonusOlder ? "收合 ▴" : `舊版 ${old.length} ▸`}</button> : null}
        </div>
        {old.length && this.bonusOlder ? (
          <div class="bn-old">
            {old.map((x) => <button aria-label={`前往第 ${w} 週海報特典文章${x.v ? `第 ${x.v} 版` : ""}（Threads）`} onTap={() => Safari.open(x.url)}>{x.v ? `第 ${x.v} 版` : "文章 ›"}</button>)}
          </div>
        ) : null}
      </div>
    );
  }
  /** 把選的照片縮成長邊 1280 的 JPEG（重新畫一次，拍攝地點等資訊不會帶上去） */
  async shrinkPhoto(buf: ArrayBuffer): Promise<string> {
    const G = globalThis as any, src = G.URL.createObjectURL(new G.Blob([buf]));
    try {
      const img: any = await new Promise((ok, bad) => { const im = new G.Image(); im.onload = () => ok(im); im.onerror = () => bad(new Error("讀不到這張照片")); im.src = src; });
      const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = G.document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.85);
    } finally { G.URL.revokeObjectURL(src); }
  }
  adminUpKind = ""; // 使用者上傳的照片：看哪一類（全部／gift 特典照片／post 貼文圖片／reply 留言圖片／avatar 大頭貼）
  /** 管理員專區：特典配圖。列出大家最近記的特典（可以用片名找），點一筆幫它換圖 */
  adminGiftQ = "";
  async adminGiftsView(): Promise<string> {
    const q = this.adminGiftQ.trim();
    const r = await social<{ list: (Gift & { uname: string })[] }>("gift-admin-list", { q });
    const kindOf = (g: Gift) => !g.img ? "沒配圖" : /^https:\/\/i\.ibb\.co\//.test(g.img) ? "上傳的照片" : "TMDB 的圖";
    return (
      <Page title="特典配圖" subtitle="管理員專區" onBack={() => this.back()}>
        <Search mag value={this.adminGiftQ} placeholder="用片名找" onInput={(t) => { this.adminGiftQ = t; }} />
        <Section title={q ? `找到 ${r.list.length} 筆` : `最近 ${r.list.length} 筆`} hint={r.list.length ? "點一筆幫它換圖：可以選那部片在 TMDB 上的圖、上傳照片，或改成不配圖。" : undefined}>
          {r.list.length ? <div class="gl-list">{r.list.map((g) => {
            const src = giftImg(g.img, "w185");
            return (
              <button class="gl" onTap={() => this.go(() => this.adminGiftImgView(g), "讀取圖片…")} aria-label={`${g.title}，${giftLabel(g)}，${kindOf(g)}`}>
                {src ? <img src={src} alt="" loading="lazy" /> : <span class="gl-none" aria-hidden="true">{lucide(giftIcon(g.kind), 24)}</span>}
                <span class="gl-txt"><b>{esc(g.title)}</b><span>{esc(giftLabel(g))}</span><em>{esc([g.uname || "（沒有暱稱）", kindOf(g)].join("・"))}</em></span>
                <i aria-hidden="true">›</i>
              </button>
            );
          }).join("")}</div> : <Empty icon="🎁" text={q ? "找不到這部片的特典紀錄" : "還沒有人記錄特典"} />}
        </Section>
      </Page>
    );
  }
  /** 管理員幫一筆特典換圖：那部片在 TMDB 上的海報與背景圖、上傳照片、或不配圖。點了就換 */
  async adminGiftImgView(g: Gift & { uname: string }): Promise<string> {
    const imdb = await filmImdbId(g.title).catch(() => "");
    let wall: WallPoster[] = [], err = "";
    if (imdb) { try { wall = (await giftWallInfo(imdb)).list; } catch (e) { err = String((e as Error)?.message || e); } }
    const set = async (img: string) => {
      try { await social("gift-admin-img", { id: g.id, img, imdb }); g.img = img; this.giftMem = null; await this.ui.toast(img ? "已換圖" : "已改成不配圖"); this.back(); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    const cur = giftImg(g.img, "w342");
    return (
      <Page title="換圖" subtitle="管理員專區" onBack={() => this.back()}>
        <Section title="現在的圖">
          <div class="gl-list"><div class="gl">
            {cur ? <img src={cur} alt="" /> : <span class="gl-none" aria-hidden="true">{lucide(giftIcon(g.kind), 24)}</span>}
            <span class="gl-txt"><b>{esc(g.title)}</b><span>{esc(giftLabel(g))}</span><em>{esc([g.uname || "（沒有暱稱）", g.img ? "" : "沒配圖"].filter(Boolean).join("・"))}</em></span>
          </div></div>
        </Section>
        <Section title="換成" hint={err || (!imdb ? "認不出這部片是資料庫裡的哪一部，沒辦法列出 TMDB 的圖；可以上傳照片。" : !wall.length ? "這部片在 TMDB 上還沒有圖；可以上傳照片。" : "點一張就會換上去。上傳的照片會算在這筆特典主人的名下，不分享給別人。")}>
          <div class="gw">
            <label class="gw-up">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.5" r="3.5" /></svg>
              上傳照片<small>拍照或從相簿選</small>
              <input type="file" accept="image/*" aria-label="上傳照片" onFile={async () => {
                const G = globalThis as any, f: { data: ArrayBuffer } | undefined = (G.__files || [])[0]; G.__files = null;
                if (!f) return;
                try { await this.ui.toast("上傳中…"); const up = await social<{ url: string }>("gift-upload", { img: await this.shrinkPhoto(f.data), m: "", share: false }); await set(up.url); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
              }} />
            </label>
            {wall.map((x) => <button class={"gw-i" + (x.b ? " bg" : "") + (x.p === g.img ? " on" : "")} onTap={() => set(x.p)} aria-label={x.b ? "換成這張背景圖" : "換成這張海報"}><img src={giftImg(x.p, x.b ? "w500" : "w342")} alt="" loading="lazy" /></button>).join("")}
          </div>
        </Section>
        {g.img ? <Section><Item danger icon="🚫" title="改成不配圖" chevron={false} onTap={() => set("")} /></Section> : null}
      </Page>
    );
  }
  /** 管理員換圖：選一張照片 → 跟使用者上傳一樣先縮成長邊 1280 的 JPEG（拍攝資訊不會帶上去）→ 上傳 → 把舊的那張換成它。
   *  用到舊圖的特典都改用新圖，照片還是算原本上傳的人的 */
  async adminSwap(id: number): Promise<void> {
    const G = globalThis as any;
    const f: { name: string; data: ArrayBuffer } | undefined = (G.__files || [])[0];
    G.__files = null;
    if (!f) return;
    await this.ui.toast("上傳中…");
    const up = await social<{ url: string }>("gift-upload", { img: await this.shrinkPhoto(f.data), m: "", share: false });
    const d = await social<{ removed?: boolean }>("upload-swap", { id, url: up.url });
    this.adminTodo = null;
    await this.ui.toast(d.removed ? "已換圖，舊的那張也刪了" : "已換圖；舊的那張在 ImgBB 上沒刪成功，請點刪除頁");
  }
  /** 管理員專區：使用者上傳的特典照片（存在 ImgBB）。看到不適當的就「拿掉」：用到這張的特典改成不配圖，ImgBB 上的檔案一併刪掉；自動刪除沒成功的（rm = 2）到「刪除頁」手動刪 */
  async adminUploadsView(): Promise<string> {
    const r = await social<{ list: { id: number; url: string; del: string; gone: number; rm?: number; wiped?: number; at: number; name: string; used: number; posted?: number; face?: number; kind?: string; share?: number; rep?: number }[]; fails?: { at: number; st: number; msg: string; kb: number }[] }>("upload-list", { kind: this.adminUpKind });
    const ago = (t: number) => ((a) => /^\d+ (分鐘|小時|天)$/.test(a) ? `${a}前` : a)(agoLabel(t));
    const goneN = r.list.filter((x) => x.gone && x.rm !== 2).length;
    return (
      <Page title="使用者上傳的照片" subtitle="管理員專區" onBack={() => this.back()}>
        <Chips tabs>{[["", "全部"], ["gift", "特典"], ["post", "貼文"], ["reply", "留言"], ["avatar", "大頭貼"]].map(([id, label]) => <Chip label={label} muted={this.adminUpKind !== id} onTap={() => { this.adminUpKind = id; }} />)}</Chips>
        <Section title={`最近 ${r.list.length} 張`} hint="換圖：選一張品質比較好的照片換掉這一張，用到它的特典都會改用新圖，照片還是算原本上傳的人的。拿掉：用到這張的特典改成不配圖、貼文上不再顯示，之後也不能再用，ImgBB 上的檔案會一併刪掉。使用者刪除帳號時，他上傳的照片也會自動這樣處理。自動刪除沒成功的會排在最上面標「要手動刪」：點「刪除頁」到 ImgBB 確認刪除，再按「刪好了」。已拿掉的可以按「刪除紀錄」從這裡清掉。">
          {r.list.length ? r.list.map((x) => (
            <div class="item up-row">
              <img class="up-th" src={x.url} alt="" loading="lazy" />
              <div class="up-tx">
                <b>{esc(x.wiped ? "（帳號已刪除）" : x.name || "（沒有暱稱）")}{x.rep && !x.gone ? <em class="up-rep">被檢舉 {x.rep} 次</em> : null}{x.rm === 2 ? <em class="up-rep">要手動刪</em> : null}</b>
                <span>{esc(((a) => /^\d+ (分鐘|小時|天)$/.test(a) ? `${a}前` : a)(agoLabel(x.at)))}・{x.gone ? "已拿掉" + (x.rm === 1 ? "・ImgBB 上已刪除" : x.rm === 2 ? "・ImgBB 上還在" : "") : (x.kind === "avatar" ? (x.face ? "大頭貼・使用中" : "大頭貼・沒在用（傳了沒儲存）") : x.kind === "reply" ? (x.posted ? "留言圖片・留言在用" : "留言圖片・沒有留言在用") : x.kind === "post" ? (x.posted ? "貼文圖片・貼文在用" : "貼文圖片・沒有貼文在用") + (x.used ? `・${x.used} 筆特典在用` : "") : (x.used ? `${x.used} 筆特典在用` : "沒有特典在用") + (x.share ? "・分享中" : ""))}</span>
                <span class="up-act">
                  <button type="button" onTap={() => Safari.open(x.url)}>看大圖</button>
                  {x.del && x.rm !== 1 ? <button type="button" onTap={() => Safari.open(x.del)}>刪除頁 ›</button> : null}
                  {x.rm === 2 ? <button type="button" onTap={async () => { try { await social("upload-rm-done", { id: x.id }); this.adminTodo = null; await this.ui.toast("已標成刪好了"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } }}>刪好了</button> : null}
                  {x.rep && !x.gone ? <button type="button" onTap={async () => { try { await social("upload-keep", { id: x.id }); this.adminTodo = null; await this.ui.toast("已標成沒問題"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } }}>沒問題</button> : null}
                  {x.gone ? <button type="button" class="up-drop" onTap={async () => { try { await social("upload-forget", { id: x.id }); this.adminTodo = null; await this.ui.toast("已刪除這筆紀錄"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } }}>刪除紀錄</button> : null}
                  {x.gone ? null : <label>換圖<input type="file" accept="image/*" aria-label="換成另一張照片" onFile={async () => { try { await this.adminSwap(x.id); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } }} /></label>}
                  {x.gone ? null : <button type="button" class="up-drop" onTap={async () => { try { const d = await social<{ removed?: boolean }>("upload-drop", { id: x.id }); this.adminTodo = null; await this.ui.toast(d.removed ? "已拿掉，ImgBB 上也刪了" : "已拿掉；ImgBB 上沒刪成功，請點刪除頁"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } }}>拿掉</button>}
                </span>
              </div>
            </div>
          )).join("") : <Note text="還沒有人上傳照片。" />}
        </Section>
        {goneN ? (
          <Section hint="只刪紀錄，不影響還在用的照片；標「要手動刪」的會留著，處理完再刪。">
            <Item danger full icon="🧹" title={Date.now() - this.upForgetAsk < 8000 ? `確定清掉 ${goneN} 筆` : `清掉已拿掉的紀錄（${goneN} 筆）`} chevron={false} onTap={async () => {
              if (Date.now() - this.upForgetAsk >= 8000) { this.upForgetAsk = Date.now(); return; }
              this.upForgetAsk = 0;
              try { for (let i = 0; i < 40; i++) { const d = await social<{ n: number; left: number }>("upload-forget", { all: 1 }); if (!d.left || !d.n) break; } this.adminTodo = null; await this.ui.toast("已清掉"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
            }} />
          </Section>
        ) : null}
        {r.fails && r.fails.length ? (
          <Section title="最近上傳失敗" hint="ImgBB 回的原因（原文），用來查為什麼傳不上去。">
            {r.fails.map((f) => <div class="item up-row"><div class="up-tx"><b>{esc(`${ago(f.at)}・${f.st || "連線失敗"}・${f.kb}KB`)}</b><span>{esc(f.msg)}</span></div></div>).join("")}
          </Section>
        ) : null}
      </Page>
    );
  }
  async adminBonusView(): Promise<string> {
    let list: { y: number; w: number; v: number; url: string }[] = [], failed = "";
    try { list = await bonusPosts(true); } catch (e) { failed = String((e as Error)?.message || e); }
    // 以前照短連結存的：請伺服器補展開成文章網址，有改到就重讀一次
    if (list.some((p) => /threads\.com\/(share|t)\//.test(p.url))) {
      try { const r = await social<{ fixed?: number }>("bonus-fix", {}); if (r && r.fixed) list = await bonusPosts(true); } catch (_) {}
    }
    const now = isoWeek(todayTPE());
    const nextV = Math.floor(Math.max(0, ...list.filter((p) => p.y === now.y && p.w === now.w).map((p) => p.v))) + 1;
    const weeks: { y: number; w: number; posts: typeof list }[] = [];
    for (const p of list) { const g = weeks.find((x) => x.y === p.y && x.w === p.w); if (g) g.posts.push(p); else weeks.push({ y: p.y, w: p.w, posts: [p] }); }
    return (
      <Page title="海報特典" onBack={() => this.back()}>
        {failed ? <Note kind="warn" text={failed} /> : null}
        <Section title="新增文章連結" hint={`只放連結，文章內容留在原作者的 Threads。貼上後會自動去掉追蹤碼，只留到文章代號；分享用的短連結（threads.com/share/…）會展開成文章網址。週次照週一到週日算（今天是 ${now.y} 年第 ${now.w} 週）；版本可以填小數（2.5），文章沒標版本就清空不填；同一週同一版再貼一次會蓋掉舊的。`}>
          <div class="nt-form">
            <input class="field" name="url" type="url" autocomplete="off" autocapitalize="off" placeholder="Threads 文章連結（分享 → 複製連結）" oninput="var m=this.value.match(/https:\/\/(?:www\.|m\.)?threads\.(?:com|net)\/(@[\w.]+\/post\/[\w-]+)/i);if(m){var c='https://www.threads.com/'+m[1];if(this.value!==c&&this.value.length>c.length)this.value=c}" />
            <div class="bn-in">
              <label>年<input class="field" name="y" inputmode="numeric" value={String(now.y)} /></label>
              <label>週<input class="field" name="w" inputmode="numeric" value={String(now.w)} /></label>
              <label>版<input class="field" name="v" inputmode="decimal" placeholder="可不填" value={String(nextV)} /></label>
            </div>
            <Button label="新增" onTap={async (v) => {
              const url = String(v.url || "").trim();
              if (!url) { await this.ui.toast("先貼上文章連結"); return; }
              try { const r = await social<{ url?: string; short?: boolean }>("bonus-set", { url, y: Number(v.y), w: Number(v.w), v: Number(String(v.v || "").trim() || 0) }); await this.ui.toast(r && r.short ? "已新增，但短連結展不開，先照原樣存" : r && r.url && r.url !== url ? "已新增（已換成乾淨連結）" : "已新增"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
            }} />
          </div>
        </Section>
        {weeks.map((g) => (
          <Section title={`${g.y} 年第 ${g.w} 週`}>
            {g.posts.map((p) => <Item icon="🔗" title={p.v ? `第 ${p.v} 版` : "沒標版本"} subtitle={p.url.replace(/^https:\/\/www\./, "")} chevron={false} onTap={() => Safari.open(p.url)} action={{ label: "刪除", hint: `刪除第 ${g.w} 週${p.v ? `第 ${p.v} 版` : "沒標版本"}的連結`, onTap: async () => { try { await social("bonus-del", { y: p.y, w: p.w, v: p.v }); await this.ui.toast("已刪除"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } } }} />)}
          </Section>
        ))}
        {!weeks.length && !failed ? <Section><Empty icon="🎁" text="還沒有貼過文章連結" /></Section> : null}
      </Page>
    );
  }
  async adminListView(): Promise<string> {
    const sy = this.sync();
    let root: string[] = [], extra: string[] = [], failed = "";
    try { const r = await sy.adm("admins", { op: "list" }); root = r.root || []; extra = r.extra || []; } catch (e) { failed = String((e as Error)?.message || e); }
    const change = (op: string, email: string, done: string) => async () => {
      try { await sy.adm("admins", { op, email }); await this.ui.toast(done); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    return (
      <Page title="管理員名單" onBack={() => this.back()}>
        {failed ? <Note kind="warn" text={failed} /> : (
          <>
            <Section title="站長" hint="存在伺服器的加密設定裡，任何人都讀不出來、這裡也改不到（避免被誤刪而進不來）。要換的話到 Cloudflare 後台改。">
              {root.map((e) => <Item icon="👑" title={e} chevron={false} />)}
            </Section>
            <Section title={`其他管理員（${extra.length}）`} hint="新增後，對方要登出再用那個 Google 帳號重新登入一次才會生效。移除後立刻失效。">
              {extra.map((e) => <Item icon="👤" title={e} chevron={false} action={{ label: "移除", hint: "移除這位管理員", onTap: change("remove", e, "已移除") }} />)}
              <div class="nt-form">
                <input class="field" name="e" type="email" autocomplete="off" autocapitalize="off" placeholder="要新增的 Google 帳號（email）" />
                <Button label="新增管理員" onTap={async (v) => { const e = String(v.e || "").trim(); if (!e) { await this.ui.toast("先填 email"); return; } await change("add", e, "已新增")(); }} />
              </div>
            </Section>
          </>
        )}
      </Page>
    );
  }
  async syncView(): Promise<string> {
    const sy = this.sync();
    if (sy && !sy.on()) this.syncWho = null;
    if (sy && sy.on() && sy.ways().length && !(this.syncWho && this.syncWho.ways)) this.syncWho = (await Promise.race([sy.who(), sleep(2500).then(() => null)])) || this.syncWho; // App 版：連結了哪幾種登入方式
    return (
      <Page title="帳號同步" onBack={() => this.back()}>
        {this.syncSection()}
      </Page>
    );
  }
  adminTab = "flagged"; // 貼文管理看哪一份：flagged 被檢舉的／recent 最近的
  /** 管理員專區：貼文的人工審核。「待複查」是被檢舉過或被自動隱藏的；「最近的貼文」是全部看得到的（新的在前），可以主動巡。
   *  每則可以隱藏、還原（之後不再被自動隱藏）、刪除。只有管理員名單裡的 Google 帳號進得來，伺服器每個動作都會再驗一次 */
  async adminNotesView(): Promise<string> {
    const sy = this.sync();
    const WHY: Record<string, string> = { spoiler: "劇透", abuse: "不當內容", spam: "廣告" };
    type Row = { m: string; id: number; x: string; sp?: number; s?: number; at: number; r?: number; by?: string; hidden?: number; keep?: number; why?: Record<string, number> };
    let rows: Row[] = [], total = 0, failed = "";
    try {
      if (this.adminTab === "recent") { const r = await sy.admin({ op: "recent" }); rows = r.recent || []; total = r.total || rows.length; }
      else {
        const r = await sy.admin({ op: "flagged" });
        for (const k of Object.keys(r.flagged || {})) for (const n of r.flagged[k]) rows.push({ m: k, ...n });
        rows.sort((a, b) => (a.keep ? 1 : 0) - (b.keep ? 1 : 0) || b.at - a.at); // 還沒處理的在前
        total = rows.length;
      }
    } catch (e) { failed = String((e as Error)?.message || e); }
    const act = (op: string, n: Row, done: string) => async () => {
      try { await sy.admin({ op, m: n.m, id: n.id }); await this.ui.toast(done); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    // 點內文：到那部片的討論區，捲到那一則（留言就打開它所在那則貼文的留言面板）。被隱藏的在討論區看不到，只會開到討論區
    const open = (n: Row) => () => { this.noteReset(); this.noteFocus = { x: n.x, at: Date.now(), head: true, sheet: !!n.r }; this.go(() => this.notesView(n.m), "讀取貼文…"); };
    const row = (n: Row) => {
      const why = Object.keys(n.why || {}).map((w) => `${WHY[w] || w} ${n.why![w]}`).join("、");
      const state = n.hidden ? "已隱藏" : n.keep ? "已還原" : "顯示中";
      return (
        <div class="nt">
          <div class="nt-head">
            <span class={"nt-score" + (n.hidden ? " bad" : n.keep ? " good" : "")}>{state}</span>
            {n.sp ? <span class="nt-sp">可能有雷</span> : null}
            <span class="nt-date">{esc(noteDate(n.at))}{n.s ? `｜${n.s} 分` : ""}</span>
          </div>
          <button type="button" class="nt-open" aria-label="到討論區看這一則" onTap={open(n)}>
            <div class="nt-text">{esc(n.x)}</div>
            <div class="nt-meta">{esc([n.by || "沒登入的訪客", n.m + (n.r ? "・留言" : "")].join("｜"))}{why ? `｜檢舉：${why}` : ""}</div>
          </button>
          <div class="nt-acts">
            {n.hidden ? <button onTap={act("restore", n, "已還原，之後不會再被自動隱藏")}>還原</button> : <button onTap={act("hide", n, "已隱藏")}>隱藏</button>}
            {!n.hidden && !n.keep && why ? <button onTap={act("restore", n, "已標成沒問題，之後不會再被自動隱藏")}>沒問題</button> : null}
            <button class="danger" onTap={act("delete", n, "已刪除")}>刪除</button>
          </div>
        </div>
      );
    };
    return (
      <Page title="貼文管理" onBack={() => this.back()}>
        <Chips tabs>
          <Chip label="待複查" muted={this.adminTab !== "flagged"} onTap={() => { this.adminTab = "flagged"; }} />
          <Chip label="最近的貼文" muted={this.adminTab !== "recent"} onTap={() => { this.adminTab = "recent"; }} />
        </Chips>
        {failed ? <Note kind="warn" text={failed} /> : (
          <Section title={this.adminTab === "recent" ? `最近的貼文（${total}）` : `被檢舉或被隱藏的（${total}）`} hint={this.adminTab === "recent" ? "所有看得到的貼文，新的在前（最多列 200 則）。" : "隱藏：別人看不到，作者自己看得到提示。還原／沒問題：恢復顯示，之後不再被自動隱藏。刪除：直接拿掉，救不回來。"}>
            {rows.length ? <div class="nt-list">{rows.map(row)}</div> : <Note text={this.adminTab === "recent" ? "還沒有人發文。" : "目前沒有要複查的貼文。"} />}
          </Section>
        )}
      </Page>
    );
  }
  /** 管理金鑰登入：進不了 Google 登入的裝置（例如公司網路擋了 Google）用這條路拿到管理員權限。
   *  金鑰只存在伺服器的密鑰 ADMIN_KEY 裡，沒設就沒有這條路；每次用都會在用量頁記一筆 */
  async adminKeyLogin(): Promise<void> {
    const sy = this.sync();
    const ask = (globalThis as any).prompt;
    const key = typeof ask === "function" ? ask("輸入管理金鑰") : "";
    if (!key) return;
    try {
      const ok = await sy.adminKey(String(key).trim());
      if (!ok) return void (await this.ui.toast("金鑰不對，或這台伺服器沒有開放管理金鑰"));
      // 跟 Google 登入一樣用重新整理回到設定頁：重畫一次就會帶出管理員專區（這段是在啟動時觸發的，不在點擊的重繪流程裡）
      try { const G = globalThis as any; G.sessionStorage.setItem("ms:reload-tab", "settings"); G.location.reload(); return; } catch (_) {}
      this.syncWho = { admin: true };
      this.meMem = null; this.hasProfile = null; this.syncNote = "";
      await this.ui.toast("已用管理金鑰登入");
    } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
  }
  linkErr = ""; // 登入、連結沒有成功的原因（顯示在按鈕下面）
  unlinkAsk = false;
  linkBackTo = false; // 網頁版：剛從 Apple／Google 連結回來，要開「同步與登出」
  /** 連結好另一種登入：把那一種原本同步的設定併進來 */
  async linkDone(r: { ways: LoginWays; data?: unknown }): Promise<void> {
    const sy = this.sync();
    if (r.data) { this.syncMute = true; this.settings = syncMerge(this.settings, r.data as Partial<SyncData>); saveSettings(this.settings); this.syncMute = false; await sy.push(syncPick(this.settings)); }
    if (this.syncWho) this.syncWho = { ...this.syncWho, ways: r.ways };
  }
  /** 登入頁：Apple、Google 兩顆一樣大的按鈕 */
  loginView(): string {
    const sy = this.sync();
    if (!sy || sy.on()) return <Page title="登入" onBack={() => this.back()}><Section><Item icon="✅" title="已經登入了" chevron={false} /></Section></Page>;
    const go = (p: "apple" | "google") => async () => {
      this.linkErr = "";
      const r: string = await sy.loginWith(p);
      if (r === "fail") this.linkErr = "登入沒有完成，請再試一次。";
    };
    const APPLE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
    const GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
    return (
      <Page title="登入" onBack={() => this.back()}>
        <Section hint="登入即表示同意服務條款（設定 → 關於片刻）。不登入也能照常使用。">
          <div class="si">
            <p>收藏、評分、看過的片會存在帳號裡，換手機也在。</p>
            <button type="button" class="si-b ap" onTap={go("apple")}><i class="ic-em">{APPLE}</i><span>用 Apple 登入</span></button>
            <button type="button" class="si-b" onTap={go("google")}><i class="ic-em">{GOOGLE}</i><span>用 Google 登入</span></button>
            {this.linkErr ? <p class="si-e">{esc(this.linkErr)}</p> : null}
          </div>
        </Section>
        <p class="hint">以前用 Google 登入過的，請選 Google，才會是同一個帳號。登入後可以在「同步與登出」連結另一種。</p>
      </Page>
    );
  }
  /** 帳號同步頁的「登入方式」：連結另一種登入，之後用哪一種都進同一個帳號 */
  waysSection(): string {
    const sy = this.sync(), w = this.syncWho && this.syncWho.ways;
    if (!sy || !w || !sy.ways().length) return "";
    const other = w.main === "apple" ? "google" : "apple", NAME = { apple: "Apple", google: "Google" }, linked = !!w[other];
    const link = async () => {
      this.linkErr = "";
      try {
        const r = await sy.link(other);
        if (!r) return;
        await this.linkDone(r);
        await this.ui.toast(`已連結 ${NAME[other]} 登入`);
      } catch (e) { this.linkErr = String((e as Error)?.message || e); }
    };
    return (
      <>
        <Section title="登入方式" hint={this.linkErr ? `${this.linkErr.replace(/。$/, "")}。` : linked ? "用哪一種登入都是這個帳號。" : `連結後，用 ${NAME[other]} 登入也會進這個帳號。`}>
          <Item title={NAME[w.main]} right="已連結" chevron={false} />
          {linked ? <Item title={NAME[other]} right="取消連結" onTap={() => { this.linkErr = ""; this.unlinkAsk = true; }} /> : <Item title={`連結 ${NAME[other]} 登入`} accent onTap={link} />}
        </Section>
        {this.unlinkAsk ? this.askDlg({
          title: `取消連結 ${NAME[other]}？`, text: `之後用 ${NAME[other]} 登入會是另一個新的帳號。你的紀錄都留在這個帳號，用 ${NAME[w.main]} 登入就看得到。`, ok: "取消連結",
          onCancel: () => { this.unlinkAsk = false; },
          onOk: async () => { this.unlinkAsk = false; try { this.syncWho = { ...this.syncWho!, ways: await sy.unlink() }; await this.ui.toast("已取消連結"); } catch (e) { this.linkErr = String((e as Error)?.message || e); } },
        }) : null}
      </>
    );
  }
  syncSection(): string {
    const sy = this.sync();
    if (!sy) return "";
    if (!sy.on())
      return (
        <Section hint={this.syncNote || "登入後，收藏影城、收藏電影、收藏發行商和各項設定會存到你的帳號，在別的裝置或瀏覽器登入同一個帳號就會帶過來。伺服器只存帳號的識別碼（經過雜湊）和設定；你的 email 只留在這台裝置上顯示用，伺服器不存。不登入也能照常使用。"}>
          <Item icon="🔄" title={LOGIN() + "來同步"} subtitle="例如讓主畫面的 App 和 Safari 用同一份收藏" accent onTap={() => sy.login()} />
        </Section>
      );
    const email = String((sy.email && sy.email()) || "");
    const syncNow = async () => {
      const r = await sy.pull();
      if (r && r.data && r.at > sy.at()) { this.syncMute = true; this.settings = syncApply(this.settings, r.data as Partial<SyncData>); saveSettings(this.settings); this.syncMute = false; sy.setAt(r.at); this.pushSync(); await this.ui.toast("已帶入帳號裡比較新的設定"); }
      else await this.ui.toast((await sy.push(syncPick(this.settings))) ? "已同步" : "同步失敗，請稍後再試");
    };
    const logout = async () => { this.meKeep(null); await sy.logout(); forgetMyVotes(); this.syncWho = null; this.diaryMem = null; this.meMem = null; this.hasProfile = null; this.syncNote = ""; this.setUnread(0); this.pushSync(); await this.ui.toast("已登出"); };
    // 兩種刪除都先跳確認視窗（一分鐘沒按就當沒問過）
    const ask = Date.now() - this.syncAsk.at < 60e3 ? this.syncAsk.what : "";
    const close = () => { this.syncAsk = { what: "", at: 0 }; };
    const wipeMine = async () => {
      close();
      try { await this.wipeSocial(); await this.ui.toast("已刪除"); this.back(); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    const wipeAll = async () => {
      close();
      await this.wipeSocial().catch(() => undefined); await sy.wipe(); this.syncWho = null; this.syncNote = ""; this.pushSync(); await this.ui.toast("已刪除並登出");
    };
    const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 8"/></svg>';
    const ERASE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 12a1.5 1.5 0 0 0 1.5 1.4h6.2a1.5 1.5 0 0 0 1.5-1.4l.9-12M10 11v5.5M14 11v5.5"/></svg>';
    const LIST_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5h11M4 12h7M4 17.5h6M15 14.5l5 5M20 14.5l-5 5"/></svg>';
    return (
      <div>
      <Section hint={this.syncNote || "收藏和設定有變動會自動同步。登出後這台的收藏會留著，只是不再同步；通知要在每台裝置各自開啟。"}>
        <div class="sy-top">
          <span class="sy-ok">{CHECK}</span>
          <div class="sy-b"><b>已登入，自動同步中</b>{email ? <span>{esc(email)}</span> : null}</div>
        </div>
        <div class="sy-acts">
          <button class="pf-btn" onTap={syncNow}>立即同步</button>
          <button class="pf-btn" onTap={logout}>登出</button>
        </div>
      </Section>
      {this.waysSection()}
      <Section title="刪除資料" hint="刪掉後不能復原。">
        {this.hasProfile !== false ? (
          <div class="item tap sy-del" role="button" onTap={() => { this.syncAsk = { what: "mine", at: Date.now() }; }}>
            <span class="sy-ic">{LIST_X}</span>
            <div class="body"><div class="title">只刪除看過的片和個人檔案</div><div class="sy-sub">看過的片、貼文、用帳號評的分、特典和上傳的照片、暱稱、追蹤關係會刪掉。不會登出，收藏和設定照常同步。</div></div>
            </div>
        ) : null}
        <div class="item tap sy-del" role="button" onTap={() => { this.syncAsk = { what: "all", at: Date.now() }; }}>
          <span class="sy-ic">{ERASE}</span>
          <div class="body"><div class="title">刪除帳號裡的資料並登出</div><div class="sy-sub">伺服器上的設定、看過的片、特典和上傳的照片、暱稱和你用帳號評的分都會刪掉，所有裝置都會登出。這台的收藏會留著。</div></div>
        </div>
      </Section>
      {ask === "mine" ? this.dialog({
        title: "刪除看過的片和個人檔案？",
        lines: ["看過的片、貼文、用這個帳號評的分會刪掉", "特典紀錄和你上傳的照片會刪掉", "暱稱、追蹤關係、邀請紀錄和會員資格會刪掉", "不會登出，收藏和設定照常同步", "刪掉後不能復原"],
        ok: "確定刪除", danger: true, cancel: "先不要", onCancel: close, onOk: wipeMine,
      }) : null}
      {ask === "all" ? this.dialog({
        title: "刪除帳號資料並登出？",
        lines: ["伺服器上同步的收藏和設定會刪掉", "看過的片、貼文、評分、特典和上傳的照片、暱稱會刪掉", "邀請紀錄和會員資格會刪掉", "所有裝置都會登出", "這台的收藏會留著", "刪掉後不能復原"],
        ok: "刪除並登出", danger: true, cancel: "先不要", onCancel: close, onOk: wipeAll,
      }) : null}
      </div>
    );
  }
  syncAsk: { what: "" | "mine" | "all"; at: number } = { what: "", at: 0 }; // 同步頁：正在問哪一種刪除（跳出的確認視窗）
  pubAsk = 0; // 按了「公開個人頁」的時間：一分鐘內顯示確認（同 notifyOffAsk）
  notifyOffAsk = 0; // 按了「關閉通知」的時間：一分鐘內顯示「確定要關嗎」（過了就當沒按，免得下次進來還停在確認）
  notifyOpen = false; // 設定頁「算哪些影城」的選項有沒有展開
  /** 網頁版的通知介面（web/shim.ts 的 __push）；Scriptable 版沒有 */
  push(): any { return IS_WEB ? (globalThis as any).__push : null; }
  /** 收藏或通知種類變了：把最新的清單同步給通知伺服器（沒開通知時什麼都不做） */
  pushSync(): void {
    const p = this.push();
    if (p) this.pushJob = p.sync(notifyPayload(this.settings)).catch(() => null);
  }
  pushJob: Promise<unknown> | null = null; // 正在跟通知伺服器同步（包含訂閱過期時的自動補訂）：要顯示通知狀態的頁面先等它一下，免得補訂好了還顯示「失效」
  /** 設定頁的「收藏電影通知」：依裝置的狀況顯示開啟按鈕、各種通知的開關，或說明為什麼不能用 */
  /** 設定頁的一列：點進去才是完整的通知設定 */
  async notifyLink(): Promise<string> {
    const p = this.push();
    if (!p) return "";
    if (this.pushJob) await Promise.race([this.pushJob, sleep(1500)]);
    const state: string = await p.refresh().catch(() => "unsupported");
    const prefs = notifyPrefs(this.settings);
    const on = NOTIFY_KINDS.filter((k) => prefs[k.id] && (k.group !== "admin" || !!(this.meMem && this.meMem.data.admin))).map((k) => k.label.replace(/時$/, ""));
    const note = state === "on" ? (on.length ? (on.length > 3 ? `${on.slice(0, 3).join("、")}等 ${on.length} 種` : on.join("、")) : "每一種通知都關著") : state === "needs-install" ? "要先把「片刻」加到主畫面" : state === "unsupported" ? "這個瀏覽器不支援" : state === "denied" ? "系統設定裡沒有允許通知" : p.lost && p.lost() ? "這台的通知失效了，點進來重新開啟" : "開放場次、上映、快下檔、影展開始時通知你";
    return (
      <>
      <Item icon={state === "on" ? "🔔" : "🔕"} title="通知設定" subtitle={note} right={state === "on" ? "已開啟" : p.lost && p.lost() ? "● 失效" : "未開啟"} onTap={() => this.go(() => this.notifyView())} />
      </>
    );
  }
  /** 收藏的一部片：依它現在的狀態開對的頁面（有場次的電影頁、即將上映、影展片、票房資訊） */
  openFavRow(r: FavRow, date = "") {
    const t = r.target;
    if (date) this.movieFor = "";
    if (t.kind === "movie") this.go(() => this.movieView(t.m, date), `讀取《${t.m.title}》的放映影城…`);
    else if (t.kind === "soon") this.go(() => this.soonMovieView(t.u), `讀取《${t.u.title}》…`);
    else if (t.kind === "fest") this.go(() => this.festivalFilmView(t.f, t.film));
    else if (t.kind === "box") this.go(() => this.boxMovieView(t.x), `讀取《${t.x.name}》…`);
    else this.go(() => this.favMovieView(r.fav), `讀取《${r.fav.title}》…`);
  }
  endAsk = false; // 通知設定：正在填「剩下幾間以下」
  async notifyView(): Promise<string> {
    const p = this.push();
    return (
      <Page title="通知設定" onBack={() => { this.endAsk = false; this.back(); }}>
        {await this.notifySection()}
      </Page>
    );
  }
  async notifySection(): Promise<string> {
    const p = this.push();
    if (!p) return "";
    const state: string = await p.refresh().catch(() => "unsupported");
    const prefs = notifyPrefs(this.settings);
    const n = (this.settings.favMovies || []).length;
    if (state === "needs-install")
      return (
        <Section title="通知" hint="iPhone 和 iPad 要先把「片刻」加到主畫面，從主畫面的圖示開啟後，才能開啟通知（這是 iOS 的規定）。">
          <Item icon="🔔" title="先加到主畫面" subtitle="收藏電影開放場次、上映、快下檔時通知你" onTap={() => this.go(() => this.installView())} />
        </Section>
      );
    if (state === "unsupported")
      return (
        <Section title="通知">
          {(globalThis as any).__shell ? <Item icon="🔕" title="這台裝置現在不能開通知" subtitle="請更新 App 後再試一次" chevron={false} /> : <Item icon="🔕" title="這個瀏覽器不支援通知" subtitle="可以改用 Safari（iPhone 要加到主畫面）、Chrome 或 Edge" chevron={false} />}
        </Section>
      );
    if (state === "denied")
      return (
        <Section title="通知" hint="到手機或瀏覽器的設定，把「片刻」的「通知」改成允許，再回來這裡開啟。">
          <Item icon="🔕" title="通知被關掉了" subtitle="系統設定裡沒有允許「片刻」發通知" chevron={false} />
        </Section>
      );
    if (state !== "on")
      return (
        <Section title="通知" hint="開啟後，你收藏的片名會存在我們的伺服器上，用來判斷什麼時候通知你；有登入的話，也會記下這台裝置登入的帳號，有人回覆、追蹤你時才通知得到。隨時可以關閉，關閉時伺服器上的資料會一起刪掉。">
          <Item icon="🔔" title="開啟通知" subtitle={signedIn() ? "有人回覆、提到或追蹤你時；收藏的電影開放場次、上映、快下檔時" : n ? `目前收藏了 ${n} 部：開放場次、上映、快下檔、影展開始時通知` : "開放場次、上映、快下檔、影展開始時通知。先開著，之後收藏的片都會算進去"} chevron={false} />
          <button class="btn primary" data-perm="notify" onTap={async () => {
            try {
              const st = await p.enable(notifyPayload(this.settings));
              await this.ui.toast(st === "on" ? "通知已開啟" : st === "denied" ? "沒有取得通知的權限" : "沒有開啟通知");
            } catch (e) { await this.ui.toast(String((e as Error)?.message || "開啟失敗，請稍後再試")); }
          }}>開啟通知</button>
        </Section>
      );
    const set = (patch: Partial<NotifyPrefs>) => { this.settings.notify = { ...prefs, ...patch }; saveSettings(this.settings); this.pushSync(); };
    const toggle = (id: NotifyKind) => {
      // 特殊廳第一次打開：先預設 IMAX，使用者再自己調
      if (id === "fmt" && !prefs.fmt && !(prefs.fmts || []).length) return set({ fmt: true, fmts: ["IMAX"] });
      set({ [id]: !prefs[id] });
    };
    const fmts = prefs.fmts || [], preDays = prefs.preDays || 3;
    const noteOf = (k: { id: NotifyKind; note: string }) =>
      k.id === "end" ? endNote : k.id === "pre" ? `上映前 ${preDays} 天提醒一次` : k.id === "fmt" ? (fmts.length ? `${fmts.join("、")} 開始有場次` : k.note) : k.id === "favc" ? `${k.note}；目前收藏 ${this.settings.favorites.length} 間` : k.note;
    const row = (k: (typeof NOTIFY_KINDS)[number]) => <Item sw={!!prefs[k.id]} title={k.label} subtitle={noteOf(k)} chevron={false} onTap={() => toggle(k.id)} />;
    const kind = (id: NotifyKind) => row(NOTIFY_KINDS.find((k) => k.id === id)!);
    // 快下檔的細項：剩下幾間以下、算哪些影城（全台／指定縣市，可複選／收藏影城）
    const max = prefs.endMax || 3;
    const pick = notifyEndPick(prefs);
    const picked = pick.cities;
    const pickSet = (fav: boolean, cs: string[]) => set({ endFav: fav, endCities: cs, endScope: undefined });
    if (!this.cinemas.length) this.cinemas = await loadCinemas().catch(() => [] as Cinema[]);
    const cities = Array.from(new Set(this.cinemas.map((c) => c.city))).sort((a, b) => (CITY_ORDER.indexOf(a) + 1 || 99) - (CITY_ORDER.indexOf(b) + 1 || 99));
    const endNote = `${pick.fav && !picked.length ? "你收藏的影城裡" : notifyEndScope(prefs) + "合計"}，還在放映的影城從比較多變成剩下 ${max} 間以下`;
    return (
      <>
        {/* 一種通知一個開關；細項（幾天前、哪些廳、快下檔的條件）直接接在那個開關下面，開著才出現 */}
        <Section title="社群" hint={signedIn() ? "" : "要先登入，這兩種才會發。"}>
          {kind("reply")}
          {kind("follow")}
        </Section>
        <Section title="待看清單">
          <Item sw={prefs.watch !== false} title="待看的片也通知" subtitle="下面這些收藏電影的通知，待看清單裡的片也照樣發；兩邊都有的片只通知一次" chevron={false} onTap={() => set({ watch: prefs.watch === false })} />
        </Section>
        <Section title="收藏的電影：上映">
          {kind("open")}
          {kind("pre")}
          {prefs.pre ? (
            <div class="item pre-row">
              <div class="body"><div class="title">幾天前提醒</div></div>
              <Seg active={String(preDays)} items={NOTIFY_PRE_STEPS.map((n) => ({ id: String(n), label: `${n} 天`, aria: `上映前 ${n} 天提醒` }))} onPick={(id) => set({ preDays: Number(id) })} />
            </div>
          ) : null}
          {kind("rel")}
          {kind("rate")}
        </Section>
        <Section title="收藏的電影：場次" hint="特殊廳只看連鎖影城今天和明天的場次。">
          {kind("favc")}
          {kind("fmt")}
          {prefs.fmt ? (
            <Chips scroll>
              {FORMATS.map((f) => <Chip label={f} muted={fmts.indexOf(f) < 0} onTap={() => set({ fmts: fmts.indexOf(f) < 0 ? [...fmts, f] : fmts.filter((z) => z !== f) })} />)}
            </Chips>
          ) : null}
          {kind("end")}
          {prefs.end ? <>
            <Item kv title="剩下幾間以下" right={`${max} 間以下 ✎`} chevron={false} onTap={() => { this.endAsk = true; }} />
            {this.endAsk ? (
              // 填數字的視窗：跟其他確認視窗同一個樣式（不用瀏覽器內建的輸入框）
              <div class="dlg-wrap">
                <div class="dlg-bg" onTap={() => { this.endAsk = false; }}></div>
                <div class="dlg" role="dialog" aria-modal="true" aria-label="剩下幾間以下時通知">
                  <div class="dlg-tx"><b>剩下幾間以下時通知？</b><p>放映的影城從比較多變成剩下這個數字以下時通知你，可以填 1 到 30。</p>
                    <input class="field dlg-in" name="em" type="number" inputmode="numeric" min="1" max="30" value={String(max)} aria-label="剩下幾間以下" />
                  </div>
                  <div class="dlg-act">
                    <button type="button" onTap={() => { this.endAsk = false; }}>取消</button>
                    <button type="button" class="ok" onTap={async (v: Record<string, string>) => {
                      const n = Math.round(Number(String((v && v.em) || "").replace(/[０-９]/g, (c) => String(c.charCodeAt(0) - 0xff10)).trim()));
                      if (!(n >= 1 && n <= 30)) return void (await this.ui.toast("請填 1 到 30 的數字"));
                      this.endAsk = false; set({ endMax: n });
                    }}>儲存</button>
                  </div>
                </div>
              </div>
            ) : null}
            <Item kv title="算哪些影城" right={`${notifyEndScope(prefs)} ${this.notifyOpen ? "▾" : "▸"}`} chevron={false} onTap={() => { this.notifyOpen = !this.notifyOpen; }} />
            {this.notifyOpen ? (
              <Chips scroll>
            <Chip label="全台" muted={pick.fav || picked.length > 0} onTap={() => pickSet(false, [])} />
                <Chip label="收藏影城" sub={`${this.settings.favorites.length} 間`} muted={!pick.fav} onTap={() => pickSet(!pick.fav, picked)} />
                {cities.map((c) => <Chip label={c} muted={picked.indexOf(c) < 0} onTap={() => pickSet(pick.fav, picked.indexOf(c) < 0 ? [...picked, c] : picked.filter((z) => z !== c))} />)}
              </Chips>
            ) : null}
          </> : null}
        </Section>
        <Section title="影展">
          {kind("fest")}
          {kind("flist")}
        </Section>
        <Section title="每週新片" hint="每週四早上 9 點以後一則，不用收藏電影也會發。">
          {kind("week")}
          {kind("cweek")}
        </Section>
        <Section title="片刻">
          {kind("news")}
          {this.meMem && this.meMem.data.admin ? kind("admin") : null}
        </Section>
        <Section hint={`已開啟${n ? `，目前收藏了 ${n} 部` : "；還沒有收藏的電影，到電影頁點愛心收藏"}。晚上 11 點到早上 8 點不發通知，留到早上 8 點以後再送（有人回覆、追蹤你除外）。你收藏的片名存在我們的伺服器上，只用來判斷什麼時候通知；關閉通知時會一起刪掉。`}>
          <Item icon="📨" title="傳一則測試通知" subtitle="確認這台裝置收得到" chevron={false} onTap={async () => { await this.ui.toast((await p.test()) ? "已送出，幾秒內應該會收到" : "送不出去，請關閉通知後重新開啟"); }} />
          {Date.now() - this.notifyOffAsk < 60e3 ? (
            <div class="nt-form">
              <Note kind="warn" text="確定要關閉通知嗎？關閉後不會再收到任何通知（包含有人回覆、追蹤你），伺服器上跟通知有關的資料也會刪掉。之後想要可以再開，各種通知的開關要重新確認一次。" />
              <Button label="確定關閉" kind="danger" onTap={async () => { this.notifyOffAsk = 0; await p.disable(); this.pushSt = "off"; await this.ui.toast("通知已關閉"); }} />
              <Button label="不要關，保留通知" kind="secondary" onTap={() => { this.notifyOffAsk = 0; }} />
            </div>
          ) : <Item icon="🔕" title="關閉通知" subtitle="停止通知，並刪除伺服器上的資料" chevron={false} onTap={() => { this.notifyOffAsk = Date.now(); }} />}
        </Section>
      </>
    );
  }
  /** 有沒有還沒看過的更新內容（設定分頁和那一列的小紅點） */
  logUnread(): boolean { return !!CHANGELOG_LATEST && this.settings.seenLog !== CHANGELOG_LATEST && this.logFreshText() !== null; }
  /** 記成「更新內容都看過了」：除了最新一段的 id 和項數，也記下那一段每一項的指紋，之後用內容（不是位置）判斷哪幾項是新的 */
  logMarkSeen() {
    this.settings.seenLog = CHANGELOG_LATEST;
    this.settings.seenLogItems = CHANGELOG.length ? CHANGELOG[0].items.map((it) => logHash(it.text)) : [];
    saveSettings(this.settings);
  }
  /** 第一則還沒看過的更新（首頁那一條顯示它）；全部看過回傳 null */
  logFreshText(): string | null {
    const f = this.logNewItems();
    for (const e of CHANGELOG) { const idx = f[e.id]; if (idx && idx.length) return e.items[idx[0]].text; }
    return null;
  }
  /** 更新內容：依日期分段、新的在上。進來就算看過，紅點消失；不會主動跳出來打擾 */
  logFresh: Record<string, number[]> = {}; // 這次點進更新內容時，哪一段的哪幾項是上次看過之後才多的（段的 id → 第幾項）
  logOpen: string[] = []; // 更新內容裡，哪幾段已經展開成全部列出
  /** 上次看過之後多了哪些：回傳 段的 id → 哪幾項是新的。
   *  比看過的那一段新的段：全部都是新的。看過的那一段：有記指紋的照內容比（同一天後來補的項目不管放在哪裡都認得出來）；
   *  舊的記法只有項數，照「新的放最上面」當成前面幾項是新的。舊的記法（只有日期）分不出來，就不標 */
  logNewItems(): Record<string, number[]> {
    const [seenId, seenN] = String(this.settings.seenLog || "").split("#");
    const out: Record<string, number[]> = {};
    if (!seenId) return out;
    const seenH = this.settings.seenLogItems;
    for (const e of CHANGELOG) {
      const all = e.items.map((_, i) => i);
      if (e.id > seenId) out[e.id] = all;
      else if (e.id === seenId && seenH && seenH.length) out[e.id] = all.filter((i) => seenH.indexOf(logHash(e.items[i].text)) < 0);
      else if (e.id === seenId && seenN) out[e.id] = all.slice(0, Math.max(0, e.items.length - Number(seenN)));
    }
    return out;
  }
  /** 打開更新內容：先記下哪些是新的（頁面上標出來），再算成看過 */
  openLog() {
    this.logFresh = this.logUnread() ? this.logNewItems() : {};
    this.logOpen = [];
    if (this.settings.seenLog !== CHANGELOG_LATEST || !this.settings.seenLogItems) this.logMarkSeen();
    this.go(() => this.changelogView());
  }
  /** 首頁最上面的一條：有還沒看過的更新才出現，點了看內容，× 是「知道了」 */
  logBar(): string {
    if (!this.logUnread() || !CHANGELOG.length) return "";
    const fresh = this.logNewItems();
    const n = Object.keys(fresh).reduce((a, k) => a + fresh[k].length, 0);
    return (
      <div class="newbar">
        <button class="newbar-main" onTap={() => this.openLog()}>
          <b>{n ? `片刻更新了 ${n} 項` : "片刻有更新"}</b>
          <span>{esc(this.logFreshText() || "")}</span>
        </button>
        <button class="newbar-x" aria-label="知道了，不用看" onTap={() => this.logMarkSeen()}><i class="xi" aria-hidden="true" /></button>
      </div>
    );
  }
  /** 更新內容：依日期分段、新的在上；每段分「新功能」「改進」兩組，項目多的先列幾項、其餘收起來；上次看過之後才多的標「新」 */
  changelogView(): string {
    const KEEP = 6; // 一段先列幾項
    return (
      <Page title="更新內容" subtitle={`目前版本 ${APP_VERSION}`} onBack={() => this.back()}>
        {CHANGELOG.map((e, idx) => {
          const freshI = this.logFresh[e.id] || [];
          const freshN = freshI.length ? freshI[freshI.length - 1] + 1 : 0; // 先列到最後一則新的為止
          const open = this.logOpen.indexOf(e.id) >= 0;
          const all = e.items.map((it, i) => ({ ...it, fresh: freshI.indexOf(i) >= 0 }));
          // 第一段先列幾項；更早的段先只留標題那一行
          const shown = open ? all : idx === 0 ? all.slice(0, Math.max(KEEP, freshN)) : [];
          const rest = all.length - shown.length;
          const group = (kind: string, label: string) => {
            const list = shown.filter((it) => it.kind === kind);
            return list.length ? <div class="cl-g"><div class={"cl-h " + kind}>{label}</div><ul class="cl-list">{list.map((it) => <li class={it.fresh ? "fresh" : ""}>{it.fresh ? <i class="cl-new">新</i> : null}{esc(it.text)}</li>)}</ul></div> : "";
          };
          const count = (kind: string) => all.filter((it) => it.kind === kind).length;
          const sum = [count("new") ? `新功能 ${count("new")}` : "", count("better") ? `改進 ${count("better")}` : ""].filter(Boolean).join("・");
          return (
            <section class="sec">
              <h2 class="sec-title">{esc(e.date)}<span class="cl-sum">{sum}</span></h2>
              <div class="group cl">
                {group("new", "新功能")}
                {group("better", "改進")}
                {rest > 0 ? <button class="cl-more" onTap={() => { this.logOpen = [...this.logOpen, e.id]; }}>{shown.length ? `再看 ${rest} 項 ⌄` : `展開 ${rest} 項 ⌄`}</button> : null}
              </div>
            </section>
          );
        })}
        <p class="hint">只列出比較有感的變動；修小錯、調整文字這類不會寫在這裡。</p>
      </Page>
    );
  }
  newsDraft = { id: 0, title: "", body: "", url: "/", aud: "all", inapp: true };
  newsJump = 0; // 點了發過的公告：表單在頁面最上面，捲回去讓人看到已經放好了
  newsPlan: { id: number; title: string; body: string; url: string; aud: string; total: number; inapp: boolean } | null = null; // 伺服器算好「會送給幾台」、等管理員按確定
  /** 管理員：發送站長公告。先填內容 → 可以先發給自己看 → 看會送給幾台 → 確定才發。發出去收不回來 */
  async adminNewsView(): Promise<string> {
    const sy = this.sync();
    type Log = { at: number; title: string; body: string; url: string; aud: string; total: number; sent: number; held: number; done: boolean };
    type Draft = { id: number; at: number; title: string; body: string; url: string; aud: string };
    let log: Log[] = [], drafts: Draft[] = [], failed = "", live: { id: number; title: string; until: number } | null = null;
    try { const r = await sy.adm("users", { op: "broadcast", list: true }); log = r.log || []; drafts = r.drafts || []; live = r.notice || null; } catch (e) { failed = String((e as Error)?.message || e); }
    const URLS: [string, string][] = [["/", "首頁"], ["/?tab=now", "現正上映"], ["/?tab=soon", "即將上映"], ["/?tab=past", "歷年電影"], ["/?tab=fest", "影展"], ["/?tab=social", "社群"], ["/?tab=diary", "我的個人頁"], ["/?tab=year", "年度回顧"], ["/?tab=notify", "通知設定"], ["/?tab=log", "更新內容"]];
    const AUDS: [string, string][] = [["all", "所有人"], ["in", "有登入的人"], ["out", "沒登入的人"], ["diary", "片單有內容的人"], ["empty", "登入了但片單是空的人"], ["year", "年度回顧有內容的人"], ["new", "還沒有年度回顧的人"], ["fav", "有收藏電影的人"]];
    const d = this.newsDraft, plan = this.newsPlan;
    const read = (v: Record<string, string>) => { if (v && v.title !== undefined) d.title = String(v.title).trim(); if (v && v.body !== undefined) d.body = String(v.body).trim(); };
    const name = (list: [string, string][], id: string) => (list.find((x) => x[0] === id) || ["", id])[1];
    return (
      <Page title="發送公告" subtitle="管理員專區" onBack={() => this.back()}>
        {failed ? <Note kind="warn" text={failed} /> : null}
        {plan ? (
          <Section title="確定要發嗎" hint="發出去收不回來。今天已經收過 2 則的裝置不會再收到推播。">
            <Note kind="warn" text={`推播會送給 ${plan.total} 台裝置（${name(AUDS, plan.aud)}），點了會開「${name(URLS, plan.url)}」。${plan.inapp ? "同一群人裡沒收到推播的，7 天內打開 App 會在首頁看到一張卡片。" : "不顯示在 App 裡。"}標題：${plan.title}｜內文：${plan.body}`} />
            <div class="nt-form">
              {plan.total || plan.inapp ? <Button label="確定發送" onTap={async () => {
                this.newsPlan = null;
                try { const r = await sy.adm("users", { op: "broadcast", id: plan.id, title: plan.title, body: plan.body, url: plan.url, aud: plan.aud, inapp: plan.inapp, go: true }); this.newsDraft = { id: 0, title: "", body: "", url: "/", aud: "all", inapp: true }; await this.ui.toast(r.total ? `開始發送（共 ${r.total} 台）` : "已經放到 App 裡了"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
              }} /> : null}
              <Button label="取消" kind="secondary" onTap={() => { this.newsPlan = null; }} />
            </div>
          </Section>
        ) : (
          <Section title="公告內容" hint="推播只有開了通知、而且沒關掉「站長公告」的裝置收得到。標題最多 40 字、內文最多 120 字。">
            <div class="nt-form" data-jump={this.newsJump ? `news-${this.newsJump}` : undefined}>
              <input class="field" name="title" maxlength="40" placeholder="標題" value={d.title} />
              <textarea class="field" name="body" maxlength="120" rows="3" placeholder="內文">{esc(d.body)}</textarea>
            </div>
            <div class="item kv"><div class="body"><div class="title">點了要開哪一頁</div></div><select class="sel" name="nurl" onInput={(v: any) => { read(v); if (URLS.some((x) => x[0] === v.nurl)) d.url = v.nurl; }}>{URLS.map((o) => <option value={o[0]} selected={o[0] === d.url}>{esc(o[1])}</option>)}</select></div>
            <div class="item kv"><div class="body"><div class="title">發給誰</div></div><select class="sel" name="naud" onInput={(v: any) => { read(v); if (AUDS.some((x) => x[0] === v.naud)) d.aud = v.naud; }}>{AUDS.map((o) => <option value={o[0]} selected={o[0] === d.aud}>{esc(o[1])}</option>)}</select></div>
            <Item title="也顯示在 App 裡" subtitle="沒收到推播的人，7 天內打開 App 會在首頁看到" sw={d.inapp} chevron={false} onTap={(v: any) => { read(v); d.inapp = !d.inapp; }} />
            <div class="nt-form">
              <Button label={d.id ? "儲存草稿" : "存成草稿"} kind="secondary" onTap={async (v: any) => {
                read(v);
                if (!d.title && !d.body) { await this.ui.toast("標題或內文至少要填一個"); return; }
                try { await sy.adm("users", { op: "broadcast", draft: "save", id: d.id, title: d.title, body: d.body, url: d.url, aud: d.aud }); this.newsDraft = { id: 0, title: "", body: "", url: "/", aud: "all", inapp: true }; await this.ui.toast("草稿存好了"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
              }} />
              <Button label="先發給我自己看看" kind="secondary" onTap={async (v: any) => {
                read(v);
                if (!d.title || !d.body) { await this.ui.toast("標題和內文都要填"); return; }
                try { const r = await sy.adm("users", { op: "broadcast", title: d.title, body: d.body, url: d.url, test: true }); await this.ui.toast(r.sent ? `已發到你的 ${r.sent} 台裝置` : "你的裝置都沒有開通知，收不到"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
              }} />
              <Button label="看看會送給幾台" onTap={async (v: any) => {
                read(v);
                if (!d.title || !d.body) { await this.ui.toast("標題和內文都要填"); return; }
                try { const r = await sy.adm("users", { op: "broadcast", title: d.title, body: d.body, url: d.url, aud: d.aud }); this.newsPlan = { id: d.id, title: d.title, body: d.body, url: d.url, aud: d.aud, total: r.total || 0, inapp: d.inapp }; } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
              }} />
            </div>
          </Section>
        )}
        {!plan && drafts.length ? (
          <Section title={`草稿（${drafts.length}）`} hint="點一份放回上面修改或發送；發出去的草稿會自動拿掉。">
            {drafts.map((x) => <Item title={(x.id === d.id ? "✎ " : "") + (x.title || "（還沒寫標題）")} subtitle={`開「${name(URLS, x.url)}」｜${name(AUDS, x.aud)}${x.body ? "\n" + x.body : ""}`} full chevron={false} onTap={() => { this.newsDraft = { id: x.id, title: x.title, body: x.body, url: x.url, aud: x.aud, inapp: true }; this.newsJump = Date.now(); }} action={{ label: "刪除", hint: "刪除這份草稿", onTap: async () => { try { await sy.adm("users", { op: "broadcast", draft: "del", id: x.id }); if (d.id === x.id) d.id = 0; } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } } }} />)}
          </Section>
        ) : null}
        {!plan && live ? (
          <Section title="現在顯示在 App 裡的">
            <Item title={live.title} subtitle={`顯示到 ${clockLabel(live.until)}`} chevron={false} action={{ label: "收掉", hint: "不再顯示在 App 裡", onTap: async () => { try { await sy.adm("users", { op: "broadcast", notice: "off" }); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } } }} />
          </Section>
        ) : null}
        {log.length ? (
          <Section title="發過的公告" hint={plan ? "" : "點一則把標題、內文、對象放回上面，可以修改後再發一次（不會直接送出）。"}>
            {log.map((l) => <Item onTap={plan ? undefined : () => { this.newsDraft = { id: 0, title: l.title, body: l.body, url: URLS.some((x) => x[0] === l.url) ? l.url : "/", aud: AUDS.some((x) => x[0] === l.aud) ? l.aud : "all", inapp: true }; this.newsJump = Date.now(); }} title={l.title} subtitle={`${clockLabel(l.at)}｜${name(AUDS, l.aud)}｜${l.done ? "" : "發送中，"}送出 ${l.sent} 台${l.held ? `、${l.held} 台等勿擾時段過後` : ""}${(l as any).skip ? `、${(l as any).skip} 台今天已收滿 2 則沒送` : ""}（共 ${l.total} 台）\n${l.body}`} chevron={false} />)}
          </Section>
        ) : null}
      </Page>
    );
  }
  /** 資料更新狀況：每份資料上次更新的時間和頻率。admin = 管理員看的（多了備份、失敗次數、落後的標出來） */
  async dataStatusView(admin: boolean): Promise<string> {
    let st: Awaited<ReturnType<typeof loadDataStatus>> | null = null, failed = "";
    try { st = await loadDataStatus(); } catch (e) { failed = String((e as Error)?.message || e); }
    const ago = (at: number) => { const a = agoOf(at); return /^\d+ (分鐘|小時|天)$/.test(a) ? `${a}前` : a; };
    const flows = DATA_FLOWS.filter((f) => admin || !f.admin);
    const health = (f: (typeof flows)[number]) => dataFlowHealth(f, st ? st.flows[f.id] : undefined);
    const bad = flows.filter((f) => health(f) === "late" || health(f) === "fail");
    const snap = showtimesUpdated();
    return (
      <Page title={admin ? "排程狀況" : "資料更新狀況"} subtitle={admin ? "管理員專區" : undefined} onBack={() => this.back()}>
        {failed ? <Note kind="warn" text={failed} /> : null}
        {admin && st ? <Note kind={bad.length ? "warn" : "info"} text={bad.length ? `有 ${bad.length} 個排程落後或失敗：${bad.map((f) => f.label).join("、")}` : "所有排程都正常。"} /> : null}
        <Section hint={admin ? "落後 = 超過該有的間隔還沒成功過。排程由網頁伺服器在整點啟動，跑完通常是整點過 5 到 10 分。" : "時間是伺服器上次更新完成的時間（台灣時間）。場次跑一輪大約 5 到 10 分鐘，所以新資料通常在整點過 10 分左右出現。"}>
          {flows.map((f) => {
            const x = st ? st.flows[f.id] : undefined, state = health(f);
            const when = x && x.ok ? `${clockLabel(x.ok)}（${ago(x.ok)}）` : "讀不到";
            const tag = state === "late" ? "　⚠️ 落後" : state === "fail" ? "　⚠️ 最近一次失敗" : "";
            const more = admin && x && x.last ? `\n最近一次：${clockLabel(x.last.at)} ${x.last.state === "running" ? "執行中" : x.last.state === "success" ? "成功" : x.last.state || "？"}${x.fails ? `；成功之後失敗 ${x.fails} 次` : ""}` : "";
            const open = admin && f.id === "mac" ? () => this.go(() => this.macStatusView(), "讀取中…") : undefined;
            return <Item title={f.label} subtitle={`${f.every}｜上次 ${when}${admin ? tag : ""}\n${f.what}${more}`} chevron={!!open} onTap={open} />;
          })}
        </Section>
        {!admin ? (
          <Section title="打開時才讀的" hint="這些不靠排程：你打開那一頁的時候直接向來源讀取，短時間內重複打開會用剛剛讀到的。">
            <Item title="電影頁的場次" subtitle={"打開時即時讀取，20 分鐘內不重讀"} chevron={false} />
            <Item title="電影頁的片刻評分、貼文" subtitle="打開時即時讀取" chevron={false} />
            {snap ? <Item kv title="這台手機上的場次快照" right={clockLabel(snap)} chevron={false} /> : null}
          </Section>
        ) : null}
      </Page>
    );
  }
  /** 管理員：Mac Mini 抓取狀況。一間一列（最後存到、頁數、App 今天用到的場次、狀態、Mac 那一輪怎麼說），試用中的跟開眼比，
   *  加上 Facebook 讀圖（員林）和 Mac 的紀錄。資料是資料流程每次跑完整理的（tools/mac.mjs report），這頁不去讀官網 */
  async macStatusView(): Promise<string> {
    let d: MacStatus | null = null, failed = "";
    const [got, cinemas] = await Promise.all([loadMacStatus().catch((e) => { failed = String((e as Error)?.message || e); return null; }), loadCinemas().catch(() => [] as { id: string; name: string }[])]);
    d = got;
    const page = (body: string) => <Page title="Mac Mini 抓取狀況" subtitle="管理員專區" onBack={() => this.back()}>{body}</Page>;
    if (!d) return page(<Note kind="warn" text={failed || "讀不到資料"} />);
    const ago = (at: number) => { const a = agoOf(at); return /^\d+ (分鐘|小時|天)$/.test(a) ? `${a}前` : a; };
    const nameOf = (r: MacRow) => (r.id && cinemas.find((c) => c.id === r.id)?.name) || r.name;
    const md = (day: string) => `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;
    const bad = d.rows.filter((r) => r.state === "miss" || r.state === "block" || r.state === "wrong" || r.state === "old");
    const trial = d.rows.filter((r) => r.state === "trial");
    const groups = Array.from(new Set(d.rows.filter((r) => r.state === "use").map((r) => r.g)));
    // 同一組每一列都一樣的那句（威秀那一輪幾間）放到區段說明，不要每列重複
    const shared = (rows: MacRow[]) => (rows.length > 1 && rows[0].mac && rows.every((r) => r.mac === rows[0].mac) ? rows[0].mac || "" : "");
    const row = (r: MacRow, skip = "") => {
      const cmp = r.cmp ? `\n今天官網 ${r.cmp.mine} 場、開眼 ${r.cmp.at} 場，相同 ${r.cmp.same} 場` : "";
      const note = (r.note ? `\n${r.note}` : "") + (r.mac && r.mac !== skip ? `\nMac 那一輪：${r.mac}` : "") + (r.diag ? `\n診斷：${r.diag}` : "");
      return <Item title={nameOf(r)} subtitle={`${MAC_STATE[r.state] || r.state}｜最後存到 ${r.at ? `${clockLabel(r.at)}（${ago(r.at)}）` : "沒有紀錄"}｜${r.pages} 頁｜今天 ${r.today} 場${cmp}${note}`} chevron={false} />;
    };
    const fbs = Object.entries(d.fb || {});
    return page(
      <>
        <Note kind={bad.length ? "warn" : "info"} text={`Mac 最後上傳 ${d.up ? `${clockLabel(d.up)}（${ago(d.up)}）` : "沒有紀錄"}，資料流程整理於 ${clockLabel(d.updated)}。${bad.length ? `有問題 ${bad.length} 間：${bad.map(nameOf).join("、")}。` : "沒有出問題的影城。"}`} />
        {bad.length ? <Section title="有問題" hint="沒存到：這 6 小時內 Mac 沒有傳這一間；太久沒更新：超過 26 小時，App 已經改用場次通或開眼。">{bad.map((r) => row(r))}</Section> : null}
        {trial.length ? <Section title="試用中" hint="Mac 有在讀，但還沒放進 App；有解析的會拿今天的時間跟開眼比。">{trial.map((r) => row(r))}</Section> : null}
        {trial.filter((r) => d!.daily?.[r.code]).map((r) => (
          <Section title={`${nameOf(r)}・每天的比對`} hint="每天記第一次比得到的那一輪；列出時間不同的片（片名兩邊寫法不同的會各列一次）。">
            {Object.entries(d!.daily![r.code]).sort(([a], [b]) => (a < b ? 1 : -1)).map(([day, x]) => <Item kv title={md(day)} right={`相同 ${x.same}／官網 ${x.mine}・開眼 ${x.at}`} subtitle={x.diff.length ? x.diff.map((f) => `${f.t}：${f.m.length ? `只在官網 ${f.m.join(" ")}` : ""}${f.m.length && f.a.length ? "；" : ""}${f.a.length ? `只在開眼 ${f.a.join(" ")}` : ""}`).join("\n") : "全部一樣"} chevron={false} />)}
          </Section>
        ))}
        {fbs.map(([, f]) => (
          <Section title={`${f.name}・Facebook 讀圖`} hint="Mac 不登入開粉絲專頁，記下貼文的大圖，資料流程交給 Claude 讀；試用期間只跟開眼比，不放進 App。">
            <Item kv title="這一輪存到的圖" right={`${f.imgs} 張`} subtitle={f.got ? `上次有圖：${clockLabel(f.got)}（${ago(f.got)}）` : "還沒有存到過"} chevron={false} />
            {f.cmp.map((c) => <Item kv title={md(c.day)} right={c.at ? `相同 ${c.same}／${c.at}` : "開眼沒有這天"} subtitle={`Facebook ${c.fb} 場${c.at ? `、開眼 ${c.at} 場` : ""}${c.onlyFb && c.onlyFb.length ? `\n只在 Facebook：${c.onlyFb.join("、")}` : ""}${c.onlyAt && c.onlyAt.length ? `\n只在開眼：${c.onlyAt.join("、")}` : ""}`} chevron={false} />)}
            {f.hist.slice().reverse().map((x) => <Item kv title={x.r} right={ago(x.at)} chevron={false} />)}
          </Section>
        ))}
        {groups.map((g) => { const rows = d!.rows.filter((r) => r.state === "use" && r.g === g), s = shared(rows); return <Section title={`使用中・${g}`} hint={s ? `Mac 那一輪：${s}。` : undefined}>{rows.map((r) => row(r, s))}</Section>; })}
        {d.log.length ? <Section title="Mac 的紀錄" hint="Mac 最後幾輪寫下的紀錄（最新的在最下面）。"><Item title="紀錄" subtitle={d.log.join("\n")} chevron={false} /></Section> : null}
      </>
    );
  }
  async aboutView(): Promise<string> {
    return (
      <Page title="關於" onBack={() => this.back()}>
        <Section hint="場次來自場次通（twshowtimes.com）、開眼電影網和各影城官網，感謝場次通的整理。電影資料與評分來自 TMDB、IMDb、爛番茄，票房來自國家影視聽中心的開放資料。實際場次以影城公告為準。">
          <Item icon="ℹ️" title="關於與資料來源" accent chevron={false} onTap={() => Safari.open(ABOUT_URL)} />
          <Item icon="🔒" title="隱私權政策" accent chevron={false} onTap={() => Safari.open(PRIVACY_URL)} />
          <Item icon="📃" title="服務條款" accent chevron={false} onTap={() => Safari.open(TERMS_URL)} />
          <Item icon="🙏" title="前往場次通" subtitle="比較各影城場次、看上映場數排行" accent chevron={false} onTap={() => Safari.open("https://twshowtimes.com/")} />
        </Section>
        {/* TMDB 的使用規定：用到它的資料就要放它的標誌和這句聲明（標誌不可以比片刻自己的顯眼） */}
        <div class="tmdb-cr">
          <a href="https://www.themoviedb.org/" target="_blank" rel="noopener"><img src={`${SITE_URL}/tmdb.svg`} alt="TMDB（The Movie Database）" width="98" height="13" /></a>
          <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
          <p>本產品使用 TMDB 的 API，但並未經 TMDB 認可或認證。</p>
        </div>
      </Page>
    );
  }
  /** 片前預留時間（廣告和預告片）：選幾分鐘，預估的散場時間會加上這一段 */
  adsView(): string {
    return (
      <Page title="片前預留時間" onBack={() => this.back()}>
        <Section hint={`預估散場時間會加上這段時間。${ADS_NOTE}`}>
          {AD_STEPS.map((n) => (
            <Item check={n === this.settings.ads} title={`${n} 分鐘`} chevron={false} onTap={() => { this.settings.ads = n; saveSettings(this.settings); this.back(); }} />
          ))}
        </Section>
      </Page>
    );
  }
  async settingsView(): Promise<string> {
    // 送過回饋的人：看看有沒有還沒看過的回覆（最多等 0.6 秒，不拖慢設定頁；沒送過的不問伺服器）
    const fbList = feedbackSent() ? await Promise.race([loadMyFeedback().catch(() => null), sleep(600).then(() => null)]) : null;
    const fbNew = fbList ? feedbackUnread(fbList) : 0;
    this.calendarName = (await currentCalendar(this.settings)).title;
    return (
      <Page title="設定" onBack={() => this.back()}>
        {await this.accountSection()}
        <Section title="收藏" hint="收藏的會出現在首頁；有新場次、上映要不要通知你，在下面的「通知設定」選。">
          <Item icon="🎦" title="收藏影城" right={this.settings.favorites.length ? `${this.settings.favorites.length} 間` : "還沒有"} onTap={() => { this.cinemaFavQuery = ""; this.go(() => this.cinemaManageView()); }} />
          <Item icon="🎞" title="收藏電影" right={(this.settings.favMovies || []).length ? `${(this.settings.favMovies || []).length} 部` : "還沒有"} onTap={() => { this.favQuery = ""; this.go(() => this.favManageView(), "讀取電影…"); }} />
          <Item icon="👤" title="收藏影人" right={(this.settings.favPeople || []).length ? `${(this.settings.favPeople || []).length} 位` : "還沒有"} onTap={() => { this.favPplQuery = ""; this.go(() => this.favPeopleView(), "讀取影人…"); }} />
          <Item icon="🏢" title="收藏發行商" right={(this.settings.favIssuers || []).length ? `${(this.settings.favIssuers || []).length} 家` : "還沒有"} onTap={() => { this.issuerQuery = ""; this.go(() => this.issuerManageView(), "讀取發行商…"); }} />
        </Section>
        <Section title="首頁">
          <Item icon="🎞" title="首頁的電影海報" right={RAIL_LABEL[this.homeRail()]} onTap={() => { this.railDraft = null; this.go(() => this.homeRailView(), "讀取中…"); }} />
        </Section>
        <Section title="通知">
          {await this.notifyLink()}
        </Section>
        {IS_WEB ? (
          <Section title="資料">
            <Item icon="📥" title="從 Letterboxd 匯入" subtitle="把 Letterboxd 上的分數、觀影紀錄、影評和待看清單搬過來" onTap={() => { if (!signedIn()) { this.go(() => this.diaryView(), "讀取中…"); return; } this.lbx = null; this.go(() => this.lbxView()); }} />
            <Item icon="📤" title="匯出我的資料" subtitle="做成 Letterboxd 的匯入檔，或一份完整備份" onTap={() => { if (!signedIn()) { this.go(() => this.diaryView(), "讀取中…"); return; } this.exp = null; this.go(() => this.exportView()); }} />
          </Section>
        ) : null}
        <Section title="加入行事曆">
          {/* 網頁版只有「產生 .ics 檔」一種寫法，沒有東西可選：不放這一列（加入行事曆的按鈕旁會說明） */}
          {IS_WEB ? null : <Item icon="📅" title="寫入的行事曆" right={this.calendarName} onTap={() => this.go(() => this.calendarView())} />}
          <Item sw={!this.settings.calPlain} icon="🏷" title="行程名稱加《》" subtitle={this.settings.calPlain ? "例：片名" : "例：《片名》"} chevron={false} onTap={() => { this.settings.calPlain = !this.settings.calPlain; saveSettings(this.settings); }} />
          <Item icon="⏱" title="片前預留時間" right={`${this.settings.ads} 分鐘`} onTap={() => this.go(() => this.adsView())} />
          <Item sw={!this.settings.afterOff} icon="🎬" title="看完後提醒記一筆" subtitle="加入行程的場次演完後，在首頁提醒你記下這一場" chevron={false} onTap={() => { this.settings.afterOff = !this.settings.afterOff; this.planPick = null; saveSettings(this.settings); }} />
        </Section>
        <Section title="開啟方式" hint={IS_WEB && (globalThis as any).navigator && (globalThis as any).navigator.standalone === true ? "外部連結用 Safari 開：試用中，需要 iOS 17 以上。" : ""}>
          <Item icon="🗺" title="導航地圖" right={MAPS_LABEL[this.settings.maps || "apple"]} chevron={false} onTap={() => {
            this.settings.maps = this.settings.maps === "google" ? "apple" : "google";
            saveSettings(this.settings);
          }} />
          {/* 只有加到主畫面的網頁版（iPhone／iPad）才有這個問題：開別的網站會蓋一層內建瀏覽器，回來要按 ✕。先做成開關讓人試，預設關 */}
          {IS_WEB && (globalThis as any).navigator && (globalThis as any).navigator.standalone === true ? (
            <Item sw={!!this.settings.safariOpen} icon="🧭" title="外部連結直接用 Safari 開" subtitle="訂票、文章開 Safari；預告開 YouTube App，沒裝的話也用 Safari" chevron={false} onTap={() => { this.settings.safariOpen = !this.settings.safariOpen; saveSettings(this.settings); }} />
          ) : null}
        </Section>
        <Section title="支援與關於">
          <Item icon="💬" title="意見回饋" subtitle={fbNew ? "站長回覆你了，點進來看" : ""} right={fbNew ? "● 新回覆" : ""} onTap={() => { this.fbCat = ""; this.fbDraft = ""; this.fbForce = true; this.go(() => this.feedbackView(), "讀取中…"); }} />
          <Item icon="📝" title="更新內容" right={this.logUnread() ? "● 新" : ""} onTap={() => this.openLog()} />
          <Item icon="🔄" title="資料更新狀況" onTap={() => this.go(() => this.dataStatusView(false), "讀取中…")} />
          <Item icon="ℹ️" title="關於片刻" onTap={() => this.go(() => this.aboutView())} />
          {IS_WEB && !this.isStandalone() ? <Item icon="📲" title="加到主畫面" onTap={() => this.go(() => this.installView())} /> : null}
          {IS_WEB ? <Item icon="📣" title="把片刻分享給朋友" onTap={() => { this.sharePick = 0; this.go(() => this.shareAppView()); }} /> : null}
        </Section>
        {await this.versionLine()}
      </Page>
    );
  }

  // ── 依縣市找影城 ──
  // 搜尋欄直接放在這一頁最上面：有打字就即時顯示符合的影城（不另開一頁），清空就回到縣市清單
  query = "";
  favAll = false; // 影城頁的收藏影城展開看全部了嗎（超過五間才會收合）
  async citiesView(): Promise<string> {
    if (!this.cinemas.length) this.cinemas = await loadCinemas(); // 重新整理後直接回到這個頁籤時，影城清單還沒讀過
    const cities = Array.from(new Set(this.cinemas.map((c) => c.city))).sort(
      (a, b) => (CITY_ORDER.indexOf(a) + 1 || 99) - (CITY_ORDER.indexOf(b) + 1 || 99)
    );
    const q = this.query.trim();
    const hits = searchCinemas(this.cinemas, q);
    // 打的是縣市（「台南」「臺南市」）：多給一個「瀏覽台南市」的入口
    const qc = q.replace(/臺/g, "台");
    const city = q ? cities.find((x) => x === qc || x.replace(/[市縣]$/, "") === qc) : undefined;
    // 搜尋框下面：有收藏就列收藏影城（超過五間先收合），沒有收藏才列最近查看的三間
    const byId = (id: string) => this.cinemas.find((c) => c.id === id);
    const favs = this.settings.favorites.map(byId).filter((c): c is Cinema => !!c);
    const recent = favs.length ? [] : (this.settings.recentCinemas || []).map(byId).filter((c): c is Cinema => !!c).slice(0, 3);
    const favShown = this.favAll || favs.length <= 5 ? favs : favs.slice(0, 5);
    const groups: [string, string[]][] = REGIONS.map((r): [string, string[]] => [r[0], cities.filter((x) => r[1].indexOf(x) >= 0)]).filter((g) => g[1].length);
    const other = cities.filter((x) => !REGIONS.some((r) => r[1].indexOf(x) >= 0));
    if (other.length) groups.push(["其他", other]);
    return (
      <Page title="找影城" subtitle={q ? `符合「${q}」的 ${hits.length} 間` : `全台 ${this.cinemas.length} 間`} onBack={() => this.back()}>
        <Search mag value={this.query} placeholder="搜尋影城、品牌或地區" onInput={(t) => { this.query = t; }} />
        {q ? (
          <Section title={`結果 ${hits.length} 間`}>
            {city ? <Item icon="📍" title={`瀏覽${city}`} subtitle={`${this.cinemas.filter((c) => c.city === city).length} 間影城`} accent onTap={() => this.go(() => this.cityView(city))} /> : null}
            {hits.length ? null : <Note text="找不到相符的影城。可以試試影城名稱（松仁）、品牌（威秀、in89）或地區（西門、板橋）。" />}
            {hits.map((c) => this.cinemaItem(c))}
          </Section>
        ) : (
          <>
            {favs.length ? (
              <Section title={`收藏影城（${favs.length}）`}>
                {favShown.map((c) => this.cinemaItem(c, favs.some((x) => x.city !== c.city) ? "city" : "district"))}
                {favs.length > 5 ? <Item title={this.favAll ? "收合" : `顯示全部 ${favs.length} 間`} accent chevron={false} onTap={() => { this.favAll = !this.favAll; }} /> : null}
              </Section>
            ) : recent.length ? <Section title="最近查看">{recent.map((c) => this.cinemaItem(c, recent.some((x) => x.city !== c.city) ? "city" : "district"))}</Section> : null}
            {/* 縣市照地區分組（北部、中部…），每一列都是「縣市＋幾間」；只有一間的縣市點了直接進那間，影城名放副標 */}
            {groups.map((g, gi) => (
              <Section title={g[0]} hint={gi === groups.length - 1 ? "影城清單來自場次通與開眼電影網，會自動更新。" : undefined}>
                {g[1].map((x) => {
                  const list = this.cinemas.filter((c) => c.city === x);
                  return list.length === 1
                    ? <Item title={x} subtitle={cinemaLabel(list[0].name)} subFav={this.settings.favorites.indexOf(list[0].id) >= 0} badge="1 間" onTap={() => this.go(() => this.cinemaView(list[0]), `讀取 ${list[0].name} 的場次…`)} />
                    : <Item title={x} badge={`${list.length} 間`} onTap={() => this.go(() => this.cityView(x))} />;
                })}
              </Section>
            ))}
          </>
        )}
      </Page>
    );
  }

  /** 一間影城的一列。where：full 副標寫縣市＋區（搜尋結果）；city 一行、右邊寫縣市＋區；district 一行、右邊只寫區（同一個縣市的清單） */
  cinemaItem(c: Cinema, where: "full" | "city" | "district" = "full"): string {
    return (
      <Item
        fav={this.settings.favorites.indexOf(c.id) >= 0}
        title={cinemaLabel(c.name)}
        subtitle={where === "full" ? `${c.city} ${c.district}` : undefined}
        right={where === "city" ? `${c.city.replace(/[市縣]$/, "")} ${c.district}`.trim() : where === "district" ? c.district : undefined}
        onTap={() => this.go(() => this.cinemaView(c), `讀取 ${c.name} 的場次…`)}
      />
    );
  }

  /** 收藏的影城排最前面，其餘照原本的順序（距離、名單順序都不動） */
  favFirst<T>(list: T[], id: (x: T) => string): T[] {
    const fav = this.settings.favorites;
    return [...list.filter((x) => fav.indexOf(id(x)) >= 0), ...list.filter((x) => fav.indexOf(id(x)) < 0)];
  }

  cityView(city: string): string {
    const list = this.favFirst(this.cinemas.filter((c) => c.city === city), (c) => c.id);
    return (
      <Page title={city} subtitle={`${list.length} 間`} onBack={() => this.back()}>
        <Section>{list.map((c) => this.cinemaItem(c, "district"))}</Section>
      </Page>
    );
  }

  // ── 設定 ──
  async calendarView(): Promise<string> {
    const cals = (await Calendar.forEvents()).filter((c) => c.allowsContentModifications);
    return (
      <Page title="寫入的行事曆" onBack={() => this.back()}>
        <Section hint="只列出可以新增行程的行事曆。">
          {cals.map((c) => (
            <Item
              title={c.title}
              right={c.title === this.calendarName ? "✓ 目前使用" : ""}
              chevron={false}
              onTap={() => {
                this.settings.calendar = c.title;
                this.calendarName = c.title;
                saveSettings(this.settings);
                this.back();
              }}
            />
          ))}
        </Section>
      </Page>
    );
  }

  cycleAds() {
    const i = AD_STEPS.indexOf(this.settings.ads);
    this.settings.ads = AD_STEPS[(i + 1) % AD_STEPS.length];
    saveSettings(this.settings);
  }

  toggleFav(c: Cinema) {
    const f = this.settings.favorites;
    const i = f.indexOf(c.id);
    if (i >= 0) f.splice(i, 1);
    else f.push(c.id);
    saveSettings(this.settings);
    this.pushSync(); // 「快下檔」的範圍選收藏影城時，名單要跟著更新
  }

  // ── 影城頁：日期和場次在同一頁（預設今天）──
  cinemaDay: Record<string, string> = {}; // 每間影城現在看哪一天
  async cinemaView(c: Cinema): Promise<string> {
    const { dates, address, notice, site } = await datesOf(c);
    const fav = this.settings.favorites.indexOf(c.id) >= 0;
    // 記到「最近查看」（已經在最前面就不用再存）
    const rec = this.settings.recentCinemas || [];
    if (rec[0] !== c.id) { this.settings.recentCinemas = [c.id, ...rec.filter((id) => id !== c.id)].slice(0, 6); saveSettings(this.settings); }
    const today = todayTPE();
    const date = dates.indexOf(this.cinemaDay[c.id]) >= 0 ? this.cinemaDay[c.id] : dates.indexOf(today) >= 0 ? today : dates[0] || "";
    this.pageRoute = `c=${encodeURIComponent(c.id)}${date && date !== today ? `&d=${date}` : ""}`;
    let failed = "";
    const r = date ? await moviesOf(c, date).catch((e) => { failed = String((e as Error)?.message || e); return null; }) : null;
    if (r) prefetchPosters(r.movies); // 背景先抓海報，進電影頁就不用等
    const isToday = date === today;
    const now = nowHM();
    const upcoming = (t: string) => !isToday || t > now || lateIsTonight(c.source, t);
    // 這天每部片都只有同一種版本（例如全部是「官方場次」）：寫在日期那一行一次就好，不要每部片重複
    const labels = r ? r.movies.reduce((a, m) => a.concat(m.versions.map((v) => v.label)), [] as string[]) : [];
    const oneLabel = labels.length && labels.every((l) => l === labels[0]) && tidyLabel(labels[0]) ? labels[0] : "";
    return (
      <Page title={cinemaLabel(c.name)} subtitle={`${c.city} ${c.district}`} ptr onBack={() => this.back()} right={<span class="bar-acts"><button class={"fav" + (fav ? " on" : "")} aria-label={fav ? "取消收藏這間影城" : "收藏這間影城"} aria-pressed={fav ? "true" : "false"} onTap={() => this.toggleFav(c)}>{lucide(fav ? "heart!" : "heart", 18)}</button>{IS_WEB ? <button class="fav share" aria-label="分享這間影城的場次" onTap={() => this.shareCinema(c, date)}>{SHARE_ICON}</button> : null}</span>}>
        {cinemaSourceWarn(c.id) ? <Note kind="warn" text={cinemaSourceWarn(c.id)} /> : null}
        {this.sharedHint && this.sharedHint.at === `c|${c.id}|${date}` ? <Note text={this.sharedHint.text} /> : null}
        {address ? <Section>{this.addressItem(c.name, address)}</Section> : null}
        {dates.length ? (
          <div class="tsel">
            <Section>
              <Chips scroll>
                {dates.map((d, i) => (
                  <>
                    {/* 中間有幾天查不到場次（12/10 之後直接是 12/15）：用一個小記號隔開，看得出不是連續的 */}
                    {i > 0 && addDays(dates[i - 1], 1) !== d ? <span class="dgap" aria-label="中間幾天還沒有場次">⋯</span> : null}
                    <Chip label={dateLabel(d).replace(/（.）.*$/, "")} sub={d === today ? "今天" : d === addDays(today, 1) ? "明天" : `週${dateLabel(d).match(/（(.)）/)?.[1] || ""}`} muted={d !== date} onTap={() => { this.cinemaDay[c.id] = d; }} />
                  </>
                ))}
              </Chips>
            </Section>
          </div>
        ) : null}
        {notice ? <Note kind="warn" text={notice} /> : null}
        {dates.length ? await this.bonusRow(date) : ""}
        <div data-busy="1">
          {!dates.length ? <Section><Empty icon="🗓" text="目前沒有公布的場次" /></Section> : failed ? <Section><Note kind="warn" text={failed} /></Section> : !r || !r.movies.length ? <Section><Empty icon="🎞" text="這天沒有可讀取的場次" /></Section> : (
            <section class="sec">
              {this.repHead(`${dateLabel(date)}・${r.movies.length} 部電影${oneLabel ? `・${tidyLabel(oneLabel)}` : ""}`, `回報${c.name}的場次有誤`, () => {
                this.showRep = { by: "film", title: c.name, scope: "", rows: r!.movies.map((m) => ({ id: m.title, name: m.title, date, url: r!.sourceUrl || c.url, versions: m.versions.map((v) => ({ label: v.label, times: [...v.times].sort(byShowtime) })) })), pick: [], why: "", text: "" };
                this.go(() => this.showReportView());
              })}
              <div class="group">
              {r.movies.map((m) => {
                const all = ([] as string[]).concat(...m.versions.map((v) => v.times));
                const left = all.filter(upcoming).length;
                const ended = isToday && left === 0;
                return (
                  <div class={"cn" + (ended ? " ended" : "")}>
                    <button class="cn-head" onTap={() => this.go(() => this.timesView(c, date, m, r))}>
                      <b>{esc(m.title)}</b>
                      <span>{esc(ended ? "今日場次已結束" : [m.runtime ? `${m.runtime} 分鐘` : "", isToday ? `今日還有 ${left} 場` : `${all.length} 場`].filter(Boolean).join("｜"))}</span>
                      <i aria-hidden="true">›</i>
                    </button>
                    {/* 今天：只列還沒開演的場次；全部演完的片不列時間 */}
                    {ended ? null : m.versions.map((v) => {
                      const times = [...v.times].sort(byShowtime).filter(upcoming);
                      return times.length ? (
                        <div class="cn-v">
                          {oneLabel ? null : <span class="cn-label">{verLabel(v.label)}</span>}
                          <div class="cn-times">
                            {times.map((t) => (
                              <button class={"tm" + (isLate(t) ? " late" : "")} onTap={() => {
                                this.runtime = m.runtime;
                                this.seat = hallOf(v.label); // 來源有標影廳就先帶入，可再修改
                                this.go(() => this.confirmView({ cinema: c, address: r.address || c.address || "", booking: r.booking, sourceUrl: r.sourceUrl, date, movie: m, version: v, time: t }));
                              }}>{t}</button>
                            ))}
                          </div>
                        </div>
                      ) : null;
                    })}
                  </div>
                );
              })}
              </div>
              <p class="hint">點時間直接選那一場；點片名看海報、評分和劇情。</p>
            </section>
          )}
        </div>
        <Section>
          {site ? <Item icon="🏠" title="影城官網（訂票）" subtitle={site.replace(/^https?:\/\//, "").replace(/\/.*$/, "")} chevron={false} accent onTap={() => Safari.open(site)} /> : null}
          {site !== c.url ? <Item icon="🌐" title={c.source === "at" ? "以瀏覽器開啟開眼時刻表" : "以瀏覽器開啟場次通時刻表"} chevron={false} accent onTap={() => Safari.open(c.url)} /> : null}
        </Section>
      </Page>
    );
  }
  /** 直接開某間影城的某一天（分享連結用）：現在日期和場次在同一頁，等於開影城頁並選好那一天 */
  moviesView(c: Cinema, date: string): Promise<string> {
    this.cinemaDay[c.id] = date;
    return this.cinemaView(c);
  }

  /** 地址列：點一下導航、長按複製 */
  addressItem(name: string, address: string, title?: string): string {
    return (
      <Item
        icon="📍"
        title={title || address}
        subtitle={title ? address + "\n點一下導航・長按複製地址" : "點一下導航・長按複製地址"}
        chevron={false}
        onTap={() => Safari.open(mapsUrl(name, address, this.settings.maps))}
        onLongPress={async () => {
          Pasteboard.copy(address);
          await this.ui.toast("已複製地址");
        }}
      />
    );
  }

  /** 讀好後要在原位補畫的資料（海報、評分、預告），每一項各自觸發一次補畫 */
  late: Promise<unknown>[] = [];
  /** 正在補畫：只用已經讀好的資料，不再等 */
  rerendering = false;

  /** 來源沒給片長時，自動查 TMDB／開眼補上（最多等 wait 毫秒，沒好就之後補畫）；回傳查到的片長 */
  /** 照電影編號查片長（已下檔、即將上映的片用）：等一下子，還沒好就先畫、讀到再補上 */
  async runtimeById(title: string, release?: string): Promise<number> {
    const job = foregroundTask(filmRuntime(title, release));
    const got = await Promise.race([job, sleep(this.rerendering ? 0 : 1200).then(() => -1)]);
    if (got === -1) { this.late.push(job); return 0; }
    return got;
  }
  async fillRuntime(m: { title: string; runtime: number; runtimeFrom?: string; slug?: string; en?: string }, wait = 2500): Promise<number> {
    if (m.runtime) return m.runtime;
    const job = foregroundTask(
      movieRuntime(m.title, m.slug, m.en)
        .then((r) => {
          if (r && !m.runtime) {
            m.runtime = r.runtime;
            m.runtimeFrom = r.from;
          }
        })
        .catch(() => {})
    );
    await Promise.race([job, sleep(this.rerendering ? 0 : wait)]);
    if (!m.runtime) this.late.push(job);
    return m.runtime;
  }

  /** 海報、預告與評分：最多等 0.4 秒就先畫頁面（有快取的會直接出現），其餘讀好後各自補上。海報網址另外快查（不等預告） */
  async extras(title: string, slug?: string, en?: string, release?: string, given?: string): Promise<Extras> {
    if (given) await posterGiven(title, given, release).catch(() => ""); // 這一筆自己帶著伺服器給的海報（清單顯示的就是它）：電影頁用同一張
    const px = foregroundTask(movieExtras(title, slug, release).catch(() => null));
    const pr = foregroundTask(movieRatings(title, en, slug, release).catch(() => null));
    const pp = foregroundTask(moviePoster(title, slug, en, release).catch(() => ""));
    // 片刻評分：剛投過票或 5 秒內讀過就直接用；失敗回傳 false（顯示讀不到）
    const pc = communityStats(title).catch(() => false as const);
    const pgj = foregroundTask(movieGenres(title, release).catch(() => [] as string[]));
    const pf = this.friendsOf(title); // 我追蹤的人在這部片的紀錄（評分卡裡的一行）
    const wait = this.rerendering ? 0 : 400;
    const quick = <T,>(p: Promise<T>) => Promise.race([p, sleep(wait).then(() => undefined)]);
    const [x, r, p, c, g, fr] = await Promise.all([quick(px), quick(pr), quick(pp), quick(pc), quick(pgj), quick(pf)]);
    const loading = x === undefined || r === undefined || p === undefined;
    const late = [x === undefined ? px : null, r === undefined ? pr : null, p === undefined ? pp : null, c === undefined ? pc : null, g === undefined ? pgj : null, fr === undefined ? pf : null].filter(Boolean) as Promise<unknown>[];
    if (late.length) this.late = late;
    const po = await posterOver(title, release).catch(() => ""); // 管理員確認過的海報：蓋過自動找到的
    const noPoster = po === "-"; // 管理員說自動找到的那張不是這部片：不顯示海報
    return { x: x ? (po ? { ...x, poster: noPoster ? "" : po } : x) : null, r: r ?? null, p: noPoster ? "" : po || p || "", px, loading, c: c === undefined ? communityCached(title) || undefined : c, genres: g || [] };
  }

  noteDraft: string | null = null; // 貼文頁輸入框裡還沒送出的字（null = 用已經送出的那一則）
  noteSpoil: boolean | null = null; // 「可能有雷」有沒有勾（null = 跟已經送出的那一則一樣）
  noteAsk = ""; // 偵測到可能有雷、正在問要不要標記的那句話
  noteShown: number[] = []; // 已經點開的「可能有雷」貼文
  noteFilter = "all"; // 討論區的篩選：all 全部／follow 追蹤中
  noteClean = false; // 討論區：不看有雷的
  noteFor = ""; // 上面這幾個篩選是哪一部片的（換片就重來）
  noteQuiet = false; // 討論區：「你追蹤的人」那一列有沒有展開
  noteRules = false; // 討論區：「發文、留言的規則」有沒有展開
  feedClean = false; // 動態：不看有雷的（只在這一頁有效，不記在設定裡）
  noteSort = "hot"; // 排序：hot 熱門／new 最新／top 最多推／high 評分高到低／low 評分低到高
  /** 貼文內文：@暱稱 變成可以點的連結（點了開那個人的個人頁） */
  /** 貼文、留言的內容照格式顯示：**粗體**、*斜體*、~~刪除線~~、>!防雷!<（點了才顯示）、@暱稱；行首 > 是引用、- 是清單。
   *  其他都當一般文字（不認連結、圖片、標題）。只要一行摘要的地方用 notePlain */
  noteBody(x: string): string {
    const inline = (t: string): string => {
      const m = />!(.+?)!<|\*\*(.+?)\*\*|~~(.+?)~~|\*(.+?)\*|(@[\p{L}\p{N}_]{2,16})/u.exec(t);
      if (!m) return esc(t);
      const before = esc(t.slice(0, m.index)), after = inline(t.slice(m.index + m[0].length));
      const mid = m[1] != null ? `<span class="md-sp" role="button" tabindex="0" aria-label="防雷的內容，點一下顯示" onclick="this.classList.add('on');this.removeAttribute('aria-label');event.stopPropagation()">${inline(m[1])}</span>`
        : m[2] != null ? `<b>${inline(m[2])}</b>` : m[3] != null ? `<s>${inline(m[3])}</s>` : m[4] != null ? `<i class="md-i">${inline(m[4])}</i>`
        : <button class="at" onTap={() => this.go(() => this.profileView(m[5].slice(1)), "讀取個人頁…")}>{esc(m[5])}</button>;
      return before + mid + after;
    };
    const out: string[] = []; let list: string[] = [], quote: string[] = [], text: string[] = [];
    const flush = () => {
      if (list.length) { out.push(`<ul class="md-ul">${list.map((l) => `<li>${l}</li>`).join("")}</ul>`); list = []; }
      if (quote.length) { out.push(`<blockquote class="md-q">${quote.join("<br>")}</blockquote>`); quote = []; }
      if (text.length) { out.push(`<span class="md-p">${text.join("<br>")}</span>`); text = []; }
    };
    for (const line of String(x || "").split("\n")) {
      const li = /^-\s+(.*)$/.exec(line), q = /^>(?!!)\s?(.*)$/.exec(line);
      if (li) { if (quote.length || text.length) flush(); list.push(inline(li[1])); }
      else if (q) { if (list.length || text.length) flush(); quote.push(inline(q[1])); }
      else { if (list.length || quote.length) flush(); text.push(inline(line)); }
    }
    flush();
    return out.join("");
  }
  /** 輸入框底下那一排（發文、留言共用）：左邊「照片」、「Aa」；點 Aa 換成格式鍵（粗體、斜體、刪除線、防雷、引用、清單），再點 ✕ 換回來。
   *  格式鍵直接改輸入框裡選起來的字（加上 ** 這類記號），不經過 App 重畫，鍵盤才不會收起來。要包在 class="cmp" 的框裡、跟輸入框放一起 */
  atMem: { at: number; list: { name: string; color: string; emoji?: string; ph?: string }[] } | null = null; // 我追蹤的人（@ 選單先列這些；5 分鐘內不重讀）
  /** 輸入欄打 @ 跳出片友選單：先列追蹤中的人，打了字再找暱稱開頭相同的公開帳號。只動那一小塊畫面，不重畫整頁（輸入中的字和游標不能動） */
  atInit(): void {
    const G = globalThis as any;
    if (G.__at || !IS_WEB) return;
    type U = { name: string; color: string; emoji?: string; ph?: string; fo?: boolean };
    const OK = /^[\p{L}\p{N}_]{2,16}$/u; // 跟伺服器認 @暱稱 的規則一樣：有空白、符號的暱稱標不到，不列
    let seq = 0, timer: any = 0;
    G.__at = (t: any) => {
      const c = t.closest(".cmp"), box = c && c.querySelector(".cmp-at");
      if (!box) return;
      const my = ++seq; G.clearTimeout(timer);
      const m = signedIn() ? /(?:^|[^\p{L}\p{N}_@])@([\p{L}\p{N}_]{0,16})$/u.exec(String(t.value).slice(0, t.selectionStart || 0)) : null;
      if (!m) { box.hidden = true; box.innerHTML = ""; return; }
      const q = m[1].normalize("NFC").toLowerCase();
      const show = (list: U[]) => {
        if (my !== seq) return;
        const rows = list.filter((u) => OK.test(u.name)).slice(0, 8);
        box.hidden = !rows.length;
        box.innerHTML = rows.map((u) => `<button type="button" class="cmp-at-i" data-n="${esc(u.name)}">${this.avatar(u)}<span class="cmp-at-n">${esc(u.name)}</span>${u.fo ? '<span class="cmp-at-s">追蹤中</span>' : ""}</button>`).join("");
      };
      const mine = async (): Promise<U[]> => {
        if (!this.atMem || Date.now() - this.atMem.at > 300e3) {
          const r = await social<{ people?: U[] }>("list", { name: "", kind: "following" }).catch(() => null);
          if (r) this.atMem = { at: Date.now(), list: (r.people || []).filter((u: any) => !u.me) };
        }
        return (this.atMem ? this.atMem.list : []).filter((u) => u.name.toLowerCase().startsWith(q)).map((u) => ({ ...u, fo: true }));
      };
      void mine().then((fo) => {
        show(fo);
        if (!q || my !== seq) return;
        timer = G.setTimeout(async () => {
          const r = await social<{ list: (U & { priv?: number; following?: boolean })[] }>("people", { q }).catch(() => null);
          if (!r) return;
          const has = new Set(fo.map((u) => u.name));
          show(fo.concat(r.list.filter((u) => !u.priv && !has.has(u.name)).map((u) => ({ name: u.name, color: u.color, emoji: u.emoji, ph: u.ph, fo: !!u.following }))));
        }, 250);
      });
    };
    G.__atPick = (ev: any) => {
      const b = ev.target && ev.target.closest && ev.target.closest(".cmp-at-i"), c = b && b.closest(".cmp"), t = c && c.querySelector("textarea");
      if (!t) return;
      const at = t.selectionStart || 0, head = String(t.value).slice(0, at).replace(/@[\p{L}\p{N}_]{0,16}$/u, "@" + b.getAttribute("data-n") + " ");
      t.value = head + String(t.value).slice(at).replace(/^ /, "");
      t.focus(); try { t.setSelectionRange(head.length, head.length); } catch (_) { /* 舊瀏覽器 */ }
      t.dispatchEvent(new G.Event("input", { bubbles: true }));
    };
  }
  cmpBar(o: { photo?: unknown /* 選了照片 */; send?: string }): string {
    this.atInit();
    const wrap = (a: string, z: string, line = false) => `(function(b){var c=b.closest('.cmp'),t=c&&c.querySelector('textarea');if(!t)return;var v=t.value,s=t.selectionStart||0,e=t.selectionEnd||0,a=${JSON.stringify(a)},z=${JSON.stringify(z)};` + (line
      ? "var l=v.lastIndexOf('\\n',s-1)+1;if(v.slice(l,l+a.length)===a){t.value=v.slice(0,l)+v.slice(l+a.length);s-=a.length;e-=a.length}else{t.value=v.slice(0,l)+a+v.slice(l);s+=a.length;e+=a.length}"
      : "if(s>=a.length&&v.slice(s-a.length,s)===a&&v.slice(e,e+z.length)===z){t.value=v.slice(0,s-a.length)+v.slice(s,e)+v.slice(e+z.length);s-=a.length;e-=a.length}else{t.value=v.slice(0,s)+a+v.slice(s,e)+z+v.slice(e);s+=a.length;e+=a.length}")
      + "t.focus();try{t.setSelectionRange(Math.max(0,s),Math.max(0,e))}catch(x){}t.dispatchEvent(new Event('input',{bubbles:true}))})(this)";
    const toggle = "(function(b){var c=b.closest('.cmp');if(!c)return;c.classList.toggle('fmt');var t=c.querySelector('textarea');if(t)t.focus()})(this)";
    return (
      <div class="cmp-at" hidden onmousedown="event.preventDefault()" onclick="window.__atPick&&__atPick(event)" />
    ) + (
      <div class="cmp-bar">
        <div class="cmp-main">
          {o.photo ? (
            <label class="cmp-k" aria-label="加照片">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="m5 17.5 4.5-4.5 3.5 3.5 2.5-2.5 3.5 3.5" /></svg>
              <input type="file" accept="image/*" multiple aria-label="加照片" onFile={o.photo} />
            </label>
          ) : null}
          <button type="button" class="cmp-k cmp-aa" aria-label="文字格式" onclick={toggle}>Aa</button>
        </div>
        <div class="cmp-fmt">
          <button type="button" class="cmp-k" aria-label="關閉文字格式" onclick={toggle}><i class="xi" aria-hidden="true" /></button>
          <span class="cmp-sep" />
          <button type="button" class="cmp-k" aria-label="粗體" onclick={wrap("**", "**")}><b>B</b></button>
          <button type="button" class="cmp-k" aria-label="斜體" onclick={wrap("*", "*")}><i class="md-i">i</i></button>
          <button type="button" class="cmp-k" aria-label="刪除線" onclick={wrap("~~", "~~")}><s>S</s></button>
          <button type="button" class="cmp-k cmp-w" aria-label="防雷：把選起來的字遮住" onclick={wrap(">!", "!<")}>防雷</button>
          <button type="button" class="cmp-k cmp-w" aria-label="引用" onclick={wrap("> ", "", true)}>引用</button>
          <button type="button" class="cmp-k cmp-w" aria-label="清單" onclick={wrap("- ", "", true)}>清單</button>
        </div>
        {o.send || ""}
      </div>
    );
  }
  /** 把選的照片縮小、上傳（貼文、留言共用；跟特典照片共用每天 20 張）。一張傳好就呼叫一次 got */
  async uploadPostPhotos(max: number, got: (url: string) => void, busy: (n: number) => void, on?: () => boolean /* 還在那一頁：框裡有字也重畫（同一頁重畫會留住正在打的字） */): Promise<void> {
    const redraw = async () => { if (!on || !on()) return this.redrawSoon(); for (let i = 0; i < 20 && on(); i++) { if (await this.ui.refresh(true).catch(() => false)) return; await sleep(150); } };
    const G = globalThis as any, files: { data: ArrayBuffer }[] = (G.__files || []).slice(0, Math.max(0, max)); G.__files = null;
    if (!files.length) return;
    busy(files.length);
    await redraw();
    for (const f of files) {
      try { got((await social<{ url: string }>("gift-upload", { img: await this.shrinkPhoto(f.data), m: "", share: false, kind: "post" })).url); }
      catch (err) {
        const m = String((err as Error)?.message || err);
        await this.ui.toast(/too many uploads/.test(m) ? "今天上傳太多張了（每天 20 張）" : /host|imgbb/.test(m) ? "圖床暫時不能用，請稍後再試" : /too large/.test(m) ? "照片太大" : /need|login|auth/i.test(m) ? "登入後才能放照片" : "照片上傳失敗：" + m).catch(() => undefined);
      }
      busy(-1);
      await redraw();
    }
  }
  noteReset() { this.noteDraft = null; this.noteSpoil = null; this.noteAsk = ""; this.noteShown = []; this.noteReplyTo = 0; this.noteReplyDraft = ""; this.cardMenu = ""; this.noteFocus = null; this.noteDelAsk = null; }
  /** 貼文頁：上面寫（或改）自己的一句話，下面是大家的。另開一頁，不擠在電影頁。
   *  防雷：輸入框提醒不提劇情、可以自己標「可能有雷」、偵測到劇透字眼送出前問一次；有雷的預設摺疊，點了才顯示。
   *  每則可以檢舉（劇透／不當內容／廣告），被多人檢舉的由伺服器自動摺疊或隱藏 */
  noteJustSent: { k: string; x: string } | null = null; // 剛送出的貼文：討論區最上面問一次要不要做成圖卡分享
  noteFocus: { x: string; id?: number /* 知道是哪一則就照編號找，找不到才比內容 */; at: number; head?: boolean; sheet?: boolean /* 到了直接打開那則的留言面板 */ } | null = null; // 從片單、個人頁點某一則貼文進來：到討論區後捲到那一則並標亮（用內容對）
  noteReplyTo = 0; // 正在回覆哪一則（0 = 沒有）
  noteReplyDraft = ""; // 回覆打到一半的字
  /** 貼文做成限時動態圖卡（參考 IG／Threads 把留言分享到限動）：預覽、切換淺色深色、分享或存圖。
   *  QR Code 連到這部片的貼文（?m=片名&n=1）；海報跟電影頁同一張（moviePoster） */
  /** 這部片貼文的連結：盡量用 IMDb 編號（短、看得出是哪一部、QR Code 也比較簡單）；不知道編號的片才用片名 */
  /** 帶了是哪一則（n；分享留言時帶它回的那則 up）就多帶發文的人：打開直接是那位片友這部片的貼文，不用在全部貼文裡找。
   *  自己的用短代號（pc），別人的只知道暱稱（pu）；不知道是誰的（沒登入時發的）就只開這部片的貼文 */
  noteLink(title: string, n?: ReviewNote, up?: ReviewNote): string {
    const id = fidKnown(title);
    const base = id ? `${SITE_URL}/s?i=${id}&n=1` : `${SITE_URL}/s?m=${encodeURIComponent(title)}&n=1`;
    const post = up || n;
    if (!post) return base;
    const me = post.mine ? (this.meNow() || { user: null }).user : null;
    const ni = post.id ? `&ni=${post.id}` : ""; // 是哪一則（伺服器會確認是這個人發的；對不上就開他最新的一則）
    if (me && me.code) return `${base}&pc=${me.code}${ni}`;
    const name = me ? me.name : post.by ? post.by.name : "";
    return name ? `${base}&pu=${encodeURIComponent(name)}${ni}` : base;
  }
  /** 畫圖卡要的資料（頭像、分數、貼文、片名、海報、連結） */
  async noteCardSpec(title: string, n: ReviewNote, up?: ReviewNote) {
    const me = n.by ? null : await social<{ user: Profile | null }>("me").then((r) => r.user).catch(() => null);
    const by = n.by || (me && me.pub ? me : null);
    const poster = await moviePoster(title).catch(() => "");
    const rel = releaseOf(title), en = enOf(title);
    const link = this.noteLink(title, n, up), tone = await this.cardTone();
    return {
      ...(tone ? { tone } : {}),
      name: by ? by.name : "片刻觀眾", color: profileColor(by ? by.color : "gray"), ink: profileInk(by ? by.color : "gray"), emoji: by ? by.emoji || "" : "🎬", photo: by ? by.ph || "" : "",
      s: n.s || 0, text: notePlain(n.x), title, sub: [rel.slice(0, 4), en].filter(Boolean).join("・"), poster,
      link, scan: /&p[cu]=/.test(link) ? "掃描看這則貼文" : "掃描看這部片",
      // 分享的是留言：上面帶著它回的那則貼文（像 Threads 的串接），貼文太長只留前幾行
      ...(up ? { up: { name: up.by ? up.by.name : "片刻觀眾", color: profileColor(up.by ? up.by.color : "gray"), ink: profileInk(up.by ? up.by.color : "gray"), emoji: up.by ? up.by.emoji || "" : "🎬", photo: up.by ? up.by.ph || "" : "", s: up.s || 0, text: notePlain(up.x) } } : {}),
    };
  }
  /** 點紙飛機：畫好圖卡直接交給系統的分享選單（選 IG 就能發限動）。這台不能分享圖片、或畫太久系統不讓分享了，改開預覽頁 */
  /** 貼文的小飛機先問要傳什麼：聊天 App 收到「圖片＋文字」時常把文字和連結丟掉，所以分成兩種（使用者定的） */
  noteShareAsk: { k: string; title: string; n: ReviewNote; up?: ReviewNote; anon?: boolean /* 自己的、別人看到是匿名：先說一聲連結多半打不開 */ } | null = null;
  noteShareKey(title: string, n: ReviewNote): string { return [communityKey(title), n.id || 0, n.at || 0, n.mine ? "me" : (n.by && (n.by as any).name) || ""].join("|"); }
  shareNoteAsk(title: string, n: ReviewNote, up?: ReviewNote, anon?: boolean): void {
    if (!IS_WEB) { this.quickShareNote(title, n, up); return; }
    this.noteShareAsk = { k: this.noteShareKey(title, n), title, n, up, anon };
  }
  /** 只傳文字和連結（連結會帶出這部片的預覽圖） */
  async shareNoteText(title: string, n: ReviewNote, up?: ReviewNote): Promise<void> {
    const text = (n.x ? `《${title}》${up ? "留言" : "貼文"}：「${notePlain(n.x)}」` : `《${title}》${n.s} 分`) + `\n${this.noteLink(title, n, up)}`;
    await (ShareSheet as any).present([text], "已複製文字和連結，可以貼給片友"); // 開不了分享選單的裝置改成複製
    useEvent("nshare");
  }
  /** 小飛機的選單（固定在畫面上的小視窗，放在按鈕旁邊；只有被點的那一則會顯示） */
  shareNoteDlg(title: string, n: ReviewNote): string | null {
    const a = this.noteShareAsk;
    if (!a || a.k !== this.noteShareKey(title, n)) return null;
    const close = () => { this.noteShareAsk = null; };
    return (
      <div class="dlg-wrap">
        <div class="dlg-bg" onTap={close}></div>
        <div class="dlg" role="dialog" aria-modal="true" aria-label={a.up ? "分享這則留言" : "分享這則貼文"}>
          <div class="dlg-tx"><b>{a.up ? "分享這則留言" : "分享這則貼文"}</b><p>傳給片友用文字和連結；發限時動態用圖卡。{a.anon ? "別人看到的是匿名，連結多半打不開。" : ""}</p></div>
          <div class="dlg-act col">
            <button type="button" class="ok" onTap={async () => { close(); await this.shareNoteText(a.title, a.n, a.up); }}>傳文字和連結</button>
            <button type="button" onTap={async () => { close(); await this.quickShareNote(a.title, a.n, a.up); }}>分享圖卡</button>
            <button type="button" onTap={close}>取消</button>
          </div>
        </div>
      </div>
    );
  }
  async quickShareNote(title: string, n: ReviewNote, up?: ReviewNote): Promise<void> {
    const sheet = ShareSheet as any;
    if (!IS_WEB || !sheet.noteImage || !(sheet.canSendImage && sheet.canSendImage())) { this.go(() => this.noteShareView(title, n, up), "產生圖卡…"); return; }
    this.makeBegin("產生貼文圖卡");
    let spec: Awaited<ReturnType<App["noteCardSpec"]>>, url = "";
    try { spec = await this.noteCardSpec(title, n, up); url = await sheet.noteImage(spec).catch(() => ""); } finally { this.makeEnd(); }
    const r = url ? await sheet.shareImageOnly(url, "pianke-note.png", (n.x ? `《${title}》${up ? "留言" : "貼文"}：「${notePlain(n.x)}」` : `《${title}》${n.s} 分`) + `\n${spec.link}`) : "fail";
    if (r === "shared") useEvent("nshare");
    else if (r === "fail") this.go(() => this.noteShareView(title, n, up), "產生圖卡…");
  }
  async noteShareView(title: string, n: ReviewNote, up?: ReviewNote): Promise<string> {
    const sheet = ShareSheet as any;
    if (!IS_WEB || !sheet.noteImage) return <Page title="分享貼文" onBack={() => this.back()}><Section><Note text="貼文圖卡目前只有網頁版有。" /></Section></Page>;
    this.makeBegin("產生貼文圖卡");
    const kind = this.yearKind;
    let spec: Awaited<ReturnType<App["noteCardSpec"]>>, url = "";
    try { spec = await this.noteCardSpec(title, n, up); url = await sheet.noteImage(spec, kind).catch(() => ""); } finally { this.makeEnd(); }
    const file = `pianke-note.png`, canSend = !!(sheet.canSendImage && sheet.canSendImage());
    const send = (save: boolean) => async () => {
      const r = await sheet.sendImage(url, file, save, "");
      if (r !== "fail") useEvent("nshare");
      if (r === "saved") await this.ui.toast("已存成圖片檔"); else if (r === "fail") await this.ui.toast("圖片沒有產生成功，再試一次");
    };
    return (
      <Page title={up ? "分享留言" : n.x ? "分享貼文" : "分享評分"} subtitle={`《${title}》`} onBack={() => this.back()}>
        <Seg active={kind} items={[{ id: "story", label: "限時動態（9:16）" }, { id: "post", label: "貼文（4:5）" }]} onPick={(id) => { this.yearKind = id === "post" ? "post" : "story"; }} />
        {this.tonePick()}
        <Section hint="QR Code 會連到這部片的貼文。">
          {url ? <div class={"yr-pv " + kind}><img src={url} alt="貼文圖卡" /></div> : <Note kind="warn" text="圖片沒有產生成功，回上一頁再試一次。" />}
          {url ? (
            <div class="yr-btns">
              {canSend ? <Button label="分享" onTap={send(false)} /> : null}
              <Button kind={canSend ? "secondary" : undefined} label="儲存圖片" onTap={send(true)} />
            </div>
          ) : null}
        </Section>
      </Page>
    );
  }
  discFc: { key: string; map: Record<number, DiaryEntry> } = { key: "", map: {} }; // 討論區：每一則貼文給留言面板用的那一份（同一則一直是同一個物件）
  discSheetAt = 0; // 從通知進來、已經自動打開過留言面板的那一次
  /** 討論區：這部片大家的貼文，跟動態同一種卡片（頭像、分數、內文、照片、在哪裡看、推噓、留言）；留言用同一個從下面滑上來的面板。
   *  發文走「新貼文」頁（最上面那一列）。防雷：有雷的先摺起來、被噓到很低的也摺起來，點了才顯示；每則可以從「⋯」檢舉 */
  async notesView(title: string): Promise<string> {
    const dk = dataKey(title);
    let list = notesCached(title);
    let failed = "";
    try { list = await loadNotes(title); } catch (e) { if (!list) failed = String((e as Error)?.message || e); }
    const notes = list ? list.notes : [];
    const tops = notes.filter((n) => !n.r);
    const mineCount = tops.filter((n) => n.mine && !n.del).length;
    const maxMine = (list && list.max) || 5;
    /** 留言面板開著時，輸入框打到一半的字先記下來 */
    const keep = (v?: Record<string, string>) => { if (v && typeof v.cx === "string") this.fcDraft = v.cx; };
    const say = async (job: Promise<unknown>, done: string) => {
      try { await job; if (done) await this.ui.toast(done); return true; } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); return false; }
    };
    // 登入的人：這部片我追蹤的人怎麼評。有發文的在下面的清單裡；只評分沒寫的另外列一行
    const friends = signedIn() ? ((await social<{ list: DiaryEntry[] }>("friends", { m: dk }).catch(() => null)) || { list: [] }).list : [];
    const quiet = friends.filter((e) => e.by && ((!e.x && (e.s || e.seen)) || e.g));
    // 篩選、排序只在這一頁有效（不記在設定裡）：換到別部片就回到「全部・熱門」
    if (this.noteFor !== dk) { this.noteFor = dk; this.noteFilter = "all"; this.noteClean = false; this.noteSort = "hot"; this.noteQuiet = false; this.noteRules = false; }
    if (this.noteFilter === "follow" && !signedIn()) this.noteFilter = "all";
    const byNew = (x: ReviewNote, y: ReviewNote) => y.at - x.at || y.id - x.id;
    const byOld = (x: ReviewNote, y: ReviewNote) => x.at - y.at || x.id - y.id;
    const shown = tops
      .filter((n) => !n.bk || !!n.mine) // 我封鎖的片友的貼文不列
      .filter((n) => (this.noteFilter === "follow" ? !!(n.by && n.by.f) || !!n.mine : true) && (this.noteClean ? !n.sp : true))
      .sort((x, y) => (this.noteSort === "new" ? byNew(x, y) : this.noteSort === "top" ? (y.p || 0) - (x.p || 0) || byNew(x, y) : this.noteSort === "high" ? y.s - x.s || byNew(x, y) : this.noteSort === "low" ? x.s - y.s || byNew(x, y) : noteHot(y) - noteHot(x) || byNew(x, y)));
    const kidsOf: Record<number, ReviewNote[]> = {}, byId: Record<number, ReviewNote> = {};
    for (const n of notes) { byId[n.id] = n; if (n.r) (kidsOf[n.r] ||= []).push(n); }
    const gone = (n: ReviewNote) => !!n.del || (!!n.hidden && !n.mine);
    /** 一則貼文底下所有的留言（留言的回覆也算），不含已刪除、被隱藏的 */
    const under = (id: number): ReviewNote[] => (kidsOf[id] || []).reduce((all, k) => all.concat([k], under(k.id)), [] as ReviewNote[]);
    const SORTS = [{ id: "hot", label: "熱門" }, { id: "new", label: "最新" }, { id: "top", label: "最多推" }, { id: "high", label: "評分高到低" }, { id: "low", label: "評分低到高" }];
    // 要標亮的那一則（從片單、個人頁、通知點進來）。head = 只知道開頭（通知）：留言也算，標亮它所在的那則貼文
    const nf = this.noteFocus;
    // 通知帶的是拿掉格式記號後的開頭（伺服器的 plainNote 前 40 字）：原文對不上時兩邊都轉成純文字再比（開頭有粗體、防雷、換行的也找得到）
    const nfp = nf && nf.head ? notePlain(nf.x) : "";
    const hit = nf ? (nf.id ? notes.find((n) => n.id === nf.id && !n.del) : undefined) || (!nf.x ? undefined : nf.head ? notes.find((n) => !n.del && n.x.indexOf(nf.x) === 0) || (nfp ? notes.find((n) => !n.del && notePlain(n.x).indexOf(nfp) === 0) : undefined) : tops.find((n) => n.x === nf.x)) || null : null;
    let focus = hit;
    for (let i = 0; focus && focus.r && i < 30; i++) focus = byId[focus.r] || null;
    if (focus && shown.indexOf(focus) < 0) { this.noteFilter = "all"; this.noteClean = false; shown.push(focus); }
    if (focus && this.noteShown.indexOf(focus.id) < 0) this.noteShown = [...this.noteShown, focus.id];
    const total = this.postsIn(title) || 0;
    // 留言面板用的那一份（跟動態上的一筆同一種形狀）
    if (this.discFc.key !== dk) this.discFc = { key: dk, map: {} };
    const entryOf = (n: ReviewNote): DiaryEntry => {
      const e = (this.discFc.map[n.id] ||= { k: dk, title, s: 0, x: "", sp: 0, seen: "", at: n.at } as DiaryEntry);
      e.s = n.s || 0; e.x = gone(n) ? "" : n.x; e.sp = n.sp ? 1 : 0; e.ed = n.ed ? 1 : 0;
      e.by = n.by || { name: n.mine ? "我" : "匿名", color: "gray" };
      (e as DiaryEntry & { anon?: boolean; here?: boolean }).anon = !n.by; (e as DiaryEntry & { here?: boolean }).here = true;
      e.lk = { ...(e.lk || {}), id: n.id, n: n.p || 0, my: n.my || 0 };
      return e;
    };
    const openSheet = (n: ReviewNote) => (v?: Record<string, string>) => { keep(v); this.cardMenu = ""; this.fcDraft = ""; this.fcTo = 0; this.fcOpen = []; this.fcEntry = entryOf(n); this.fcAnim = true; };
    // 從回覆、提到你的通知進來：直接把那則貼文的留言面板打開（只開一次）
    if (focus && nf && nf.sheet && this.discSheetAt !== nf.at) {
      this.discSheetAt = nf.at; this.fcDraft = ""; this.fcTo = 0; this.fcEntry = entryOf(focus); this.fcAnim = true;
      const top = hit && hit.r ? under(focus.id).length && (kidsOf[focus.id] || []).find((t) => t.id === hit.id || under(t.id).some((k) => k.id === hit.id)) : null;
      this.fcOpen = top ? [top.id] : [];
    }
    /** 這一則能不能分享：沒有雷、沒刪沒藏；別人的要有公開個人頁（有暱稱才顯示 by） */
    const canShare = (n: ReviewNote) => IS_WEB && !n.sp && !n.del && !n.hidden && !!(n.mine || n.by);
    /** 一則貼文：共用的貼文卡（postCardU），下面接第一則留言、「查看全部 N 則留言」 */
    const card = (n: ReviewNote): string => {
      const kids = under(n.id).filter((k) => !gone(k)).sort(byOld);
      const isFocus = !!focus && focus.id === n.id;
      const jump = isFocus ? `${n.id}-${nf!.at}` : undefined;
      // 已刪除、或被隱藏（不是自己的）：底下還有留言才留一個空殼
      if (gone(n)) return kids.length ? (
        <article class="po" data-jump={jump}>
          <div class="th-gone">{n.del ? "這則貼文已經刪除" : "這則貼文已被隱藏"}</div>
          <div class="po-acts"><button class="po-pill" aria-label={`留言，目前 ${kids.length} 則`} onTap={openSheet(n)}>{BUBBLE}<b>{kids.length}</b></button></div>
        </article>
      ) : "";
      const p = n.p || 0;
      const sunk = p <= NOTE_FOLD_AT && !n.mine; // 被噓到很低的先摺起來
      const open = (!n.sp && !sunk) || this.noteShown.indexOf(n.id) >= 0;
      const reported = !!list && list.reported.indexOf(n.id) >= 0;
      const vote = (dir: number) => async (v: Record<string, string>) => { keep(v); await say(voteNote(title, n.id, n.my === dir ? 0 : dir), ""); };
      const first = kids.find((k) => !k.sp && k.x && !k.bk);
      const anon = !!n.mine && !n.by;
      return this.postCardU({
        mark: `d:${dk}:${n.id}`, cls: isFocus ? "focus" : "", jump,
        by: n.by || null, f1: !!n.f1, mine: !!n.mine, anon, at: n.at, ed: !!n.ed, f: !!(n.by && n.by.f), sp: !!n.sp, s: n.s,
        meta: this.viewMeta(n.en, { pre: keep }),
        body: this.postBody(n.x, open, (v) => { keep(v); this.noteShown = [...this.noteShown, n.id]; }, { sunk: sunk && !n.sp }),
        photos: open && n.im && n.im.length ? this.photoGrid(n.im, !!n.mine) : "",
        warn: n.mine && n.hidden ? "這則被多人檢舉，目前別人看不到。" : "",
        vote: { n: p, my: n.my, off: !!n.mine, up: vote(1), down: vote(-1) },
        talk: { n: kids.length, onTap: openSheet(n) },
        share: canShare(n) ? this.postShare(title, n, { pre: keep, anon }) : "",
        menu: this.postMenuItems({ title, id: n.id, x: n.x, mine: !!n.mine, sp: !!n.sp, by: n.by, reported, kids: kids.length, pre: keep }),
        pre: keep,
        tail: (first ? <button class="po-cm" onTap={openSheet(n)}><b>{esc(first.by ? first.by.name : first.mine ? "我" : "匿名")}</b>{esc(Array.from(notePlain(first.x)).slice(0, 60).join(""))}</button> : "") + (kids.length > (first ? 1 : 0) ? <button class="po-all" onTap={openSheet(n)}>查看全部 {kids.length} 則留言</button> : ""),
      });
    };
    // 留言面板：開著的是這部片的哪一則（別頁留下來的不算）
    const fc = this.fcEntry;
    if (fc && !Object.values(this.discFc.map).some((e) => e === fc)) this.fcEntry = null;
    const sheet = this.fcEntry ? await this.feedSheet(this.fcEntry) : null;
    const cards = shown.map(card).filter(Boolean);
    const replies = notes.filter((n) => n.r && !gone(n)).length;
    const fid = fidKnown(title);
    this.pageRoute = fid ? `i=${fid}&n=1` : `m=${encodeURIComponent(title)}&n=1`;
    const myDraft = (this.postDrafts().find((x) => x.title === title && x.x.trim()) || { x: "" }).x;
    const cm = communityCached(title);
    const unrated = !(cm && cm.mine) && !tops.some((n) => n.mine && !n.del);
    const filtering = this.noteFilter !== "all" || this.noteClean || this.noteSort !== "hot";
    const sortNow = SORTS.find((o) => o.id === this.noteSort) || SORTS[0];
    const retry = () => { dropNotesCache(title); };
    const lost = !!nf && !hit && !failed && !!list && Date.now() - nf.at < 60e3; // 從通知進來、那一則已經不在了
    return (
      <Page title={title} tail="・討論區" onBack={() => { this.fcEntry = null; this.filt = ""; this.back(); }}>
        <div class="disc">
        {lost ? <div class="disc-gone" role="status">這則貼文已經不在了。</div> : null}
        {(() => {
          // 剛發的貼文：問一次要不要分享到限動（離開這部片、按掉、或分享過就不再問）
          const js = this.noteJustSent;
          if (!js || js.k !== dk) return null;
          const mineNote = tops.find((n) => n.mine && n.x === js.x && !n.sp && !n.del);
          if (!mineNote) return null;
          return (
            <div class="nb pl">
              <span class="nb-t"><b>做成圖卡分享到限動？</b><br />把剛寫的貼文做成一張圖，IG、Threads 都能發</span>
              <div class="pl-btns">
                <button class="pl-b" onTap={() => { this.noteJustSent = null; this.go(() => this.noteShareView(title, mineNote), "產生圖卡…"); }}>做圖卡</button>
                <button class="pl-b dim" onTap={() => { this.noteJustSent = null; }}>不用</button>
              </div>
            </div>
          );
        })()}
        {/* 主要按鈕「寫貼文」；這部片存過草稿另外一列「接著寫」；發滿了改成一列說明 */}
        {mineCount >= maxMine ? (
          <div class="group"><button class="item tap disc-row" onTap={() => this.go(() => this.entryView(title), "讀取中…")}><div class="body"><div class="title">你在這部片已經發滿 {maxMine} 則。</div></div><span class="disc-go">我的紀錄<i class="cv r" aria-hidden="true" /></span></button></div>
        ) : (
          <>
            <button class="disc-write" onTap={() => this.openPost(title)}><span><i class="ic-em" aria-hidden="true">{lucide("notebook-pen", 18)}</i>寫貼文</span></button>
            {unrated && cards.length ? <p class="hint disc-h">還沒看？可以先在別人的貼文下留言，不用評分。</p> : null}
            {myDraft ? <div class="group"><button class="item tap disc-row" onTap={() => this.openPostDraft(title)}><div class="body"><div class="title cut">草稿：{esc(notePlain(myDraft))}</div></div><span class="disc-go">接著寫<i class="cv r" aria-hidden="true" /></span></button></div> : null}
          </>
        )}
        {tops.length ? this.filtBar([
          { id: "nt.who", text: this.noteFilter === "follow" ? "追蹤中" : "全部", on: this.noteFilter === "follow",
            menu: [
              { label: "全部", on: this.noteFilter !== "follow", onTap: () => { this.noteFilter = "all"; } },
              { label: "追蹤中", on: this.noteFilter === "follow", off: !signedIn(), onTap: () => { this.noteFilter = "follow"; } },
            ],
            note: signedIn() ? "" : "登入後可以只看追蹤中的片友。",
            act: signedIn() ? undefined : { label: LOGIN(), onTap: () => { const sy = this.sync(); if (sy) sy.login(); } } },
          { id: "nt.clean", text: "不看有雷的", on: this.noteClean, toggle: true, onTap: () => { this.filt = ""; this.noteClean = !this.noteClean; } },
          { id: "nt.sort", text: sortNow.label, on: this.noteSort !== "hot", menu: SORTS.map((o) => ({ label: o.label, on: o.id === this.noteSort, onTap: () => { this.noteSort = o.id; } })) },
        ], filtering ? () => { this.noteFilter = "all"; this.noteClean = false; this.noteSort = "hot"; } : undefined) : null}
        {quiet.length ? (
          <div class="group">
            <button class="item tap disc-row" aria-expanded={this.noteQuiet ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); this.noteQuiet = !this.noteQuiet; }}>
              <span class="disc-faces">{quiet.slice(0, 3).map((e) => this.avatar(e.by!))}</span>
              <div class="body"><div class="title">你追蹤的人</div><div class="sub">{esc(quiet.map((e) => `${e.by!.name} ${e.s ? `${e.s} 分` : "看過"}`).join("、"))}</div></div>
              <i class={"cv " + (this.noteQuiet ? "u" : "d")} aria-hidden="true" />
            </button>
            {this.noteQuiet ? <div class="cmt-quiet">{quiet.map((e) => <button aria-label={`${e.by!.name}：${[e.s ? `${e.s} 分` : "看過", e.g ? `特典 ${e.g} 件` : ""].filter(Boolean).join("、")}`} onTap={(v: Record<string, string>) => { keep(v); this.go(() => (e.g ? this.giftsView(e.by!.name) : this.profileView(e.by!.name)), e.g ? "讀取特典…" : "讀取個人頁…"); }}>{this.avatar(e.by!)}<span>{esc(e.by!.name)}</span><b>{e.s ? `${e.s} 分` : "看過"}</b>{e.g ? <i>{lucide("gift", 13, "lead")}特典 {e.g} 件</i> : null}</button>)}</div> : null}
          </div>
        ) : null}
        <div data-busy="1">
          {failed ? <div class="group"><div class="disc-st"><span>討論區暫時讀不到</span><button class="cm-rbtn" onTap={retry}>再試一次</button></div></div> : null}
          {cards.length ? <div class="po-list">{cards}</div> : failed ? null : (
            <div class="group">{!tops.length
              ? <div class="disc-st"><span>還沒有人發貼文。</span></div>
              : this.noteFilter === "follow" && !this.noteClean
                ? <div class="disc-st"><span>你追蹤的片友還沒有發這部片的貼文。</span><button class="cm-rbtn" onTap={() => { this.noteFilter = "all"; }}>看全部</button></div>
                : <div class="disc-st"><span>這個篩選下沒有貼文。</span><button class="cm-rbtn" onTap={() => { this.noteFilter = "all"; this.noteClean = false; }}>看全部</button></div>}
            </div>
          )}
          {cards.length ? <p class="disc-count">貼文 {total} 則・留言 {replies} 則</p> : null}
          <div class="group"><button class="item tap disc-row" aria-expanded={this.noteRules ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); this.noteRules = !this.noteRules; }}><div class="body"><div class="title">發文、留言的規則</div></div><i class={"cv " + (this.noteRules ? "u" : "d")} aria-hidden="true" /></button></div>
          {this.noteRules ? <p class="hint">{NOTE_RULES}被噓到 {NOTE_FOLD_AT} 以下的會自動摺疊。違規的可以從「⋯」檢舉。</p> : null}
        </div>
        </div>
        {sheet}
        {this.cardDlgs(title)}
      </Page>
    );
  }
  /** 檢舉一則貼文：選原因就送出 */
  reportView(title: string, n: ReviewNote, reply = false): string {
    return (
      <Page title={reply ? "檢舉留言" : "檢舉貼文"} onBack={() => this.back()}>
        <Section title={reply ? "要檢舉的留言" : "要檢舉的貼文"}>
          <div class="nt-list"><div class="nt"><div class="nt-text">{this.noteBody(n.x)}</div></div></div>
        </Section>
        <Section title="原因" hint="同一則被 2 個人檢舉劇透會自動摺疊，被 3 個人檢舉會自動隱藏。檢舉是匿名的。">
          {REPORT_REASONS.map((r) => (
            <Item title={r.label} subtitle={r.note} onTap={async () => {
              try { await reportNote(title, n.id, r.id); await this.ui.toast("已送出檢舉，謝謝你的回報"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
              this.back();
            }} />
          ))}
        </Section>
      </Page>
    );
  }
  /** 存觀影紀錄（日期、方式、要不要只給自己看）。以伺服器回的那一筆為準更新畫面；觀影方式沒有真的存進去就明講 */
  async saveWatch(title: string, body: Record<string, unknown>, done: string, onErr?: (msg: string) => void /* 要把原因寫在頁面上的（觀影表單）；沒給就跳提示 */): Promise<DiaryEntry | null | undefined> {
    await dataReady();
    const k = dataKey(title);
    try {
      // 以伺服器回的那一筆為準更新畫面（不是「送出去了就當成功」）；觀影方式沒有真的存進去就明講
      const r = await social<{ entry: DiaryEntry | null }>("entry", { m: k, title, ...body });
      const old = (this.diaryMem ? this.diaryMem.list : []).find((x) => x.k === k), list = (this.diaryMem ? this.diaryMem.list : []).filter((x) => x.k !== k);
      if (r.entry && old && r.entry.pn === undefined && old.pn !== undefined) r.entry.pn = old.pn; // 這個回應不帶貼文數：沿用原本的
      this.diaryMem = { at: Date.now(), list: r.entry ? [r.entry, ...list] : list };
      dropNotesCache(title); this.feedMem = this.postsMem = null; this.postMem = null; // 討論區、動態上那則貼文顯示的觀影紀錄是同一筆：下次打開重讀
      const want = Array.isArray(body.how) ? (body.how as string[]).slice().sort().join(",") : null;
      const got = ((r.entry && r.entry.how) || []).slice().sort().join(",");
      if (want !== null && want !== got) { await this.ui.toast("觀影方式沒有存進去，請過一分鐘再試一次"); return; }
      if (done) await this.ui.toast(done);
      return r.entry;
    } catch (err) { const msg = String((err as Error)?.message || err); if (onErr) onErr(msg); else await this.ui.toast(msg); }
  }
  placeCur = ""; // 選地點：現在選的是哪一個
  placeSet: (loc: string) => unknown = () => undefined; // 選地點：選好之後要做什麼（記一筆、觀影表單改草稿，電影頁評分卡直接存）
  withSel: { w: string[] } = { w: [] }; // 選片友：勾了哪些人
  withDone: (w: string[]) => unknown = () => undefined;
  /** 觀影紀錄三列：在哪裡看、哪一天看的、跟誰一起看。觀影表單、電影頁評分卡共用同一組；
   *  r = 現在的值（loc 是 locOf 的那種值），on = 改了之後要做什麼（觀影表單改草稿、電影頁評分卡直接存）。pre = 離開這一頁前先把打到一半的字記下來 */
  recRows(r: { loc: string; locLabel?: string; seen: string; w: string[] }, on: { pre?: (v?: Record<string, string>) => void; loc: (loc: string) => unknown; seen: (seen: string) => unknown; w: (w: string[]) => unknown }): string {
    const pre = on.pre || (() => undefined);
    return (
      <>
        <div class="item pw-rq"><span class="ico lu-i">{lucide("calendar")}</span><div class="body"><div class="title">哪一天看的</div></div></div>
        <div class="rec-quick" role="group" aria-label="哪一天看的">{this.dayChips(r.seen, on.seen, pre)}</div>
        <Item icon="📍" title="在哪裡看" right={r.locLabel || (r.loc ? locText(r.loc) : "沒有")} onTap={(v: Record<string, string>) => { pre(v); this.placeQ = ""; this.placeTab = /^(s\||h\|stream)/.test(r.loc) ? "s" : "c"; this.placeCur = r.loc; this.placeSet = on.loc; this.go(() => this.postPlaceView()); }} />
        <Item icon="👥" title="跟誰一起看" right={r.w.length ? (r.w.length > 2 ? `${r.w.length} 位片友` : r.w.join("、")) : "沒有"} onTap={(v: Record<string, string>) => { pre(v); this.withSel = { w: r.w.slice() }; this.withDone = on.w; this.go(() => this.postWithView(), "讀取片友…"); }} />
      </>
    );
  }
  /** 一次觀影在清單上的兩行字：日期／地點・跟誰 */
  viewLine(v: Viewing, e: DiaryEntry | null, first: boolean): { title: string; sub: string } {
    const place = first && e ? placeLabel(e) : v.loc ? locText(v.loc) : "", names = v.w.map((u) => u.name);
    return { title: /^\d{4}-/.test(v.seen) ? this.dayWeek(v.seen) : "沒有日期", sub: [place, names.length ? `跟 ${names.length > 3 ? `${names.slice(0, 3).join("、")} 等 ${names.length} 位` : names.join("、")}` : ""].filter(Boolean).join("・") };
  }
  /** 觀影表單：改已經記的某一次。i = 第幾次（0 = 最近）；填的先當草稿，按右上角「儲存」才寫入 */
  openView(title: string, i: number): void {
    const d: ViewDraft = { i, seen: "", loc: "", w: [] };
    this.go(() => this.viewView(title, d));
  }
  async viewView(title: string, d: ViewDraft): Promise<string> {
    await dataReady();
    const e = await this.myEntry(dataKey(title)), vs = viewingsOf(e);
    if (!d.b) {
      const v = vs[d.i];
      if (!v) return <Page title="這次看過" subtitle={`《${title}》`} onBack={() => this.back()}><Section><Note text="讀不到這一次的紀錄，請回上一頁再試一次。" /></Section></Page>;
      d.b = { seen: v.seen, loc: v.loc || (d.i === 0 ? locOf(e) : ""), w: v.w.map((u) => u.name), only: vs.length === 1, label: d.i === 0 && e ? placeLabel(e) : "" };
      Object.assign(d, { seen: d.b.seen, loc: d.b.loc, w: d.b.w.slice() });
    }
    this.holdFor(() => dirty());
    const b = d.b, same = (x: string[], y: string[]) => x.slice().sort().join("\n") === y.slice().sort().join("\n");
    // 只送有改的欄位
    const diff = (): Record<string, unknown> => ({ ...(d.seen !== b.seen ? { seen: d.seen } : {}), ...(d.loc !== b.loc ? locBody(d.loc) : {}), ...(same(d.w, b.w) ? {} : { w: d.w }) });
    const dirty = () => Object.keys(diff()).length > 0;
    const keep = (v?: Record<string, string>) => { if (v && /^\d{4}-\d\d-\d\d$/.test(v.pd || "")) d.seen = v.pd; }; // 剛選完日期馬上按儲存：用畫面上的值
    /** 別的地方剛改過、順序變了：照原本的日期和地點找回是第幾次；找不到就不送，免得改到別次 */
    const at = (now: Viewing[]): number => { const hit = (v?: Viewing) => !!v && this.sameView(v, b); return hit(now[d.i]) ? d.i : now.findIndex(hit); };
    const send = async (body: Record<string, unknown>, done: string): Promise<DiaryEntry | null | undefined> => {
      if (this.postBusy) return undefined;
      this.postBusy = true; this.busyMark(true); d.err = "";
      let now: Viewing[] | null = null;
      if (d.tried) { // 上一次沒收到回應：先重讀，看是不是其實存進去了；讀不到就先不送
        const got = await this.recRead(title, true).catch(() => null);
        if (!got) { d.err = "連不上網路"; this.postBusy = false; this.busyMark(false); return undefined; }
        now = viewingsOf(got.e);
        if (this.seenFixed(d.tried, now)) {
          const to = d.tried.to;
          d.tried = undefined;
          if (to) { Object.assign(b, to, { label: "" }); if (!body.vdel) body = diff(); } // 上次改的已經存好：拿它當原本的樣子，之後又改的（或刪除）接著送
          if (to ? !Object.keys(body).length : !!body.vdel) { this.postBusy = false; this.busyMark(false); if (done) await this.ui.toast(done); return got.e; }
        }
      }
      if (!now) now = viewingsOf(await this.myEntry(dataKey(title)));
      const i = at(now);
      if (i >= 0) d.tried = this.seenFix(now, { seen: b.seen, loc: b.loc, w: b.w }, body.vdel ? undefined : { seen: d.seen, loc: d.loc, w: d.w.slice() }, "");
      const r = i < 0 ? undefined : await this.saveWatch(title, { ...body, vi: i }, done, (msg) => { d.err = /failed to fetch|load failed|networkerror|network connection/i.test(msg) ? "連不上網路" : msg; });
      if (i < 0) d.err = "這一次剛剛改過或刪掉了，請回上一頁再打開";
      this.postBusy = false; this.busyMark(false);
      return r;
    };
    const save = async (v?: Record<string, string>) => {
      keep(v);
      if (!dirty()) { await this.ui.toast("沒有改任何地方。"); return; }
      if ((await send(diff(), "已儲存")) !== undefined) { this.postsDirty(); this.back(); }
    };
    const leave = (v?: Record<string, string>) => { keep(v); if (dirty()) { this.leaveAsk = "view"; return; } this.back(); };
    const day = /^\d{4}-/.test(b.seen) ? this.dayShort(b.seen) : "", place = b.label || (b.loc ? locText(b.loc) : "");
    const posts = e ? e.pn || (e.x ? 1 : 0) : 0, gifts = e ? e.gn || 0 : 0;
    const del = async () => {
      d.sure = false;
      const r = await send({ vdel: 1 }, "");
      if (r === undefined) return;
      this.postsDirty();
      this.back();
      if (r === null && this.pageOfEntry === `${this.stack.length}|${dataKey(title)}`) this.back(); // 這部片不在看過裡了：不停在空的「我的紀錄」
      await this.ui.toast(r ? "已刪除這一次" : "這部片已經從看過裡消失。");
    };
    return (
      <Page title={day ? `${day} 這次看過` : "這次看過（沒有日期）"} subtitle={`《${title}》`} noTabs onBack={leave} right={<button class={"bar-save" + (dirty() ? "" : " off")} onTap={save}>儲存</button>}>
        {this.leaveDlg("view", { title: "要儲存嗎？", text: d.seen !== b.seen ? `現在離開的話，這一次還是 ${day || "沒有日期"}。` : "現在離開的話，這次改的不會存。", ok: "儲存", onOk: save, no: "不存了", onNo: () => this.back(), stay: "繼續修改" })}
        {d.err ? <p class="hint why" role="alert">沒存成功（{esc(d.err.replace(/。$/, ""))}），再按一次儲存。</p> : null}
        <Section hint="填了日期才會算進年度回顧。">{this.recRows({ loc: d.loc, locLabel: d.loc === b.loc ? b.label : "", seen: d.seen, w: d.w }, { pre: keep, loc: (loc) => { d.loc = loc; }, seen: (x) => { d.seen = x || "?"; }, w: (w) => { d.w = w; } })}</Section>
        {IS_WEB && /^c\|/.test(d.loc) ? (
          <Section hint={/^\d{4}-/.test(d.seen) ? undefined : "補上哪一天看的，就能做這一次的紀念票。"}>
            <Item icon="🎟" title="下載紀念票" subtitle="僅供收藏，不能代替正式票券" accent={/^\d{4}-/.test(d.seen)} chevron={/^\d{4}-/.test(d.seen)} onTap={() => { if (/^\d{4}-/.test(d.seen)) this.openStub({ title, cinema: locText(d.loc), day: d.seen, time: "", ver: "", rating: "", seat: "", edit: true }); }} />
          </Section>
        ) : null}
        <button class="lg-del" onTap={(v: Record<string, string>) => { keep(v); d.sure = true; }}>刪除這一次</button>
        {d.sure ? this.askDlg({
          title: "刪除這一次？", ok: "刪除", onCancel: () => { d.sure = false; }, onOk: del,
          text: !b.only || (e && (e.s || posts || gifts)) ? `${[day, place].filter(Boolean).join("・") || "沒有日期的"}${place ? "" : day ? " " : ""}這一次的紀錄會刪掉，不能復原。${b.only ? `${e && e.s ? "分數" : posts ? "貼文" : `特典 ${gifts} 件`}還在，這部片會留在看過裡（沒有日期）。` : ""}` : "這部片會從看過裡消失。",
        }) : null}
        <div class="lg-pill" role="status">儲存中…</div>
      </Page>
    );
  }
  friendsMem: Record<string, { at: number; list: DiaryEntry[] }> = {};
  /** 我追蹤的人在這部片的紀錄（評分、看過、拿到幾張特典）；一分鐘內讀過就用記著的。沒登入、讀不到都當成沒有 */
  async friendsOf(title: string): Promise<DiaryEntry[]> {
    if (!signedIn()) return [];
    await dataReady();
    const k = dataKey(title), hit = this.friendsMem[k];
    if (hit && Date.now() - hit.at < 60e3) return hit.list;
    const list = ((await social<{ list: DiaryEntry[] }>("friends", { m: k }).catch(() => null)) || { list: [] as DiaryEntry[] }).list.filter((e) => e.by);
    list.sort((a, b) => (b.g ? 1 : 0) - (a.g ? 1 : 0) || (b.s ? 1 : 0) - (a.s ? 1 : 0) || b.at - a.at); // 有特典的、有評分的排前面（先顯示的兩個人比較有看頭）
    this.friendsMem[k] = { at: Date.now(), list };
    return list;
  }
  /** 一個追蹤對象在這部片的一列：頭像＋名字（點了去個人頁）、摘要（有分數寫分數，只有觀影紀錄寫「看過」）、「特典 N 件」（點了看他在這部片的特典）。
   *  full = 完整狀態：分數和觀影日期都寫出來 */
  friendRow(title: string, e: DiaryEntry, full = false): string {
    const by = e.by!;
    const seen = /^\d{4}-/.test(e.seen) ? `${e.seen.slice(5).replace("-", "/")} 看過` : e.seen ? "看過" : "";
    const sum = full ? [e.s ? `${e.s} 分` : "", seen].filter(Boolean).join("・") : e.s ? `${e.s} 分` : seen ? "看過" : "";
    return (
      <div class="fr-row">
        <button class="fr-who" aria-label={`${by.name} 的個人頁`} onTap={() => this.go(() => this.profileView(by.name), "讀取個人頁…")}>{this.avatar(by)}<span>{esc(by.name)}</span></button>
        <span class="fr-sum">{esc(sum)}{sum && e.g ? "・" : ""}{e.g ? <button aria-label={`${by.name} 在這部片的特典，${e.g} 件`} onTap={() => this.openGifts(by.name, title)}>特典 {e.g} 件</button> : null}</span>
      </div>
    );
  }
  /** 評分卡的「你追蹤的人」一列：最多寫三個人，點了看全部（完整狀態、特典都在那一頁）。名單是電影頁本來就會讀的那一份（extras），這裡不另外要；沒有人就不出現 */
  friendsBlock(title: string): string {
    const hit = this.friendsMem[dataKey(title)], list = hit ? hit.list : [];
    if (!list.length) return "";
    const brief = list.slice(0, 3).map((e) => `${esc(e.by!.name)}${this.badgeMark(e.by)} ${e.s ? `${e.s} 分` : e.g && !e.seen ? `特典 ${e.g} 件` : "看過"}`).join("、") + (list.length > 3 ? ` 等 ${list.length} 人` : "");
    return <button class="cm-row" onTap={() => this.go(() => this.friendsView(title), "讀取中…")}><b>你追蹤的人</b><span>{brief}</span><i class="cv r" aria-hidden="true" /></button>;
  }
  /** 這部片所有看得到的追蹤對象紀錄（完整狀態） */
  async friendsView(title: string): Promise<string> {
    delete this.friendsMem[dataKey(title)];
    const list = await this.friendsOf(title).catch(() => [] as DiaryEntry[]);
    return (
      <Page title="你追蹤的人" subtitle={`《${title}》`} onBack={() => this.back()}>
        <Section hint="只列出對方公開的紀錄；設成只有自己看得到的不會出現在這裡。">
          {list.length ? <div class="fr-list">{list.map((e) => this.friendRow(title, e, true))}</div> : <Empty icon="👥" text="你追蹤的人還沒有這部片的公開紀錄" />}
        </Section>
      </Page>
    );
  }
  // ── 電影頁評分卡、我的紀錄共用：四顆按鈕、原地展開的十格 ──
  rateOpenFor = ""; // 哪一部片的十格是展開的（片名鍵）
  rateDepth = 0; // 在第幾頁展開的：評分卡和「我的紀錄」是同一部片，各開各的；離開那一頁就收掉
  tagsMore = false; // 「看完的感覺」按了更多
  loginAsk: { k: string; what: "watch" | "gift" } | null = null; // 沒登入的人按了「記看過」「記特典」
  rateClose(): void {
    this.rateOpenFor = ""; this.rateDepth = 0; this.tagsMore = false; this.unrateAsk = "";
    for (const x of Object.keys(this.voteSt)) if (this.voteSt[x].st === "ok") delete this.voteSt[x];
  }
  rateIsOpen(title: string): boolean { return this.rateOpenFor === communityKey(title) && this.rateDepth === this.stack.length; }
  /** 四顆按鈕（使用者定的，2026-12）：永遠是「記一件新的」，已經記的寫在「我的紀錄」。s = 分數（0 = 還沒評）、again = 這部片已經記過哪一天看的 */
  fourActs(title: string, o: { s: number; again: boolean; release?: string }): string {
    const open = this.rateIsOpen(title), k = communityKey(title), web = !!this.sync();
    const need = (what: "watch" | "gift", run: () => void) => () => { if (signedIn()) run(); else this.loginAsk = { k, what }; };
    const one = (ic: string, label: string, onTap: () => unknown, cls = "", aria?: string, exp?: boolean) => (
      <button class={"act4-b" + cls} aria-label={aria} aria-expanded={exp === undefined ? undefined : exp ? "true" : "false"} onTap={onTap}>{lucide(ic, 21)}<span>{label}</span></button>
    );
    return (
      <div class="act4" >
        {one(o.s ? "star!" : "star", o.s ? `${o.s} 分` : "評分", () => { if (open) this.rateClose(); else { this.rateClose(); this.rateOpenFor = k; this.rateDepth = this.stack.length; } }, o.s ? " on" : " go", o.s ? `你評了 ${o.s} 分，改分數` : undefined, open)}
        {web ? one(o.again ? "calendar-plus" : "calendar-check", o.again ? "再記一次" : "記看過", need("watch", () => this.openPost(title, { from: o.again ? "again" : "watch", release: o.release }))) : null}
        {one("square-pen", "寫貼文", () => this.openPost(title, { from: "post", release: o.release }))}
        {web ? one("gift", "記特典", need("gift", () => this.openGiftForm(title, { release: o.release }))) : null}
      </div>
    );
  }
  /** 沒登入按「記看過」「記特典」：先說清楚登入後有什麼，要不要登入自己決定 */
  loginDlg(title: string): string {
    const a = this.loginAsk;
    if (!a || a.k !== communityKey(title)) return "";
    return this.dialog({
      title: a.what === "gift" ? "登入後可以記特典" : "登入後可以記看過",
      lines: [a.what === "gift" ? "記下拿到的海報、小卡，會收在你的個人頁。" : "哪一天看、在哪裡看、跟誰一起看，都會記在你的個人頁。評分和寫貼文不用登入也可以。"],
      ok: LOGIN(), cancel: "先不要", onOk: () => { this.loginAsk = null; this.recLogin(); }, onCancel: () => { this.loginAsk = null; },
    });
  }
  /** 一鍵記「今天看的」：這部片只記過「看過」、什麼都沒填的補在那一次，其他的新增一次。提示附「復原」 */
  async markToday(title: string): Promise<void> {
    if (this.postBusy) return;
    this.postBusy = true;
    try {
      await dataReady();
      // 一定先跟伺服器要最新的：讀不到就不送（把「讀不到」當成「沒記過」會蓋掉原本那次），上一次其實存進去了、別台剛記過也認得出來
      const k = dataKey(title), e = await this.entrySure(k).catch(() => undefined);
      if (e === undefined) { await this.ui.toast("連不上網路，請再按一次。"); return; }
      const day = todayTPE(), vs = viewingsOf(e);
      if (vs.some((v) => v.seen === day)) { this.postsDirty(); await this.ui.toast("今天這次已經記好了"); return; }
      if (vs.length >= VIEWS_MAX) { await this.ui.toast(`一部片最多記 ${VIEWS_MAX} 次`); return; }
      const bare = vs.length === 1 && !/^\d{4}-/.test(vs[0].seen) && !vs[0].loc && !vs[0].w.length && !(e!.how || []).length;
      let bad = "";
      const r = await this.saveWatch(title, { seen: day, vi: bare || !vs.length ? 0 : "new" }, "", (msg) => { bad = msg; });
      if (!r) { // 沒收到回應：可能其實存進去了，重讀一次再決定要不要再按
        const now = viewingsOf((await this.entrySure(k).catch(() => null)) || null);
        if (!now.some((v) => v.seen === day)) { await this.ui.toast(`沒存成功${bad ? `（${/failed to fetch|load failed|networkerror|network connection/i.test(bad) ? "連不上網路" : bad.replace(/。$/, "")}）` : ""}，請再按一次。`); return; }
      }
      this.postsDirty();
      await this.ui.toastAct(`已記下 ${this.dayShort(day)} 這次`, "復原", () => {
        (async () => {
          // 只拿掉剛才新增的那一次（今天、沒有地點和片友）；同一天有別次、或剛才那次已經補了東西，就不猜
          const now = viewingsOf((await this.entrySure(k).catch(() => null)) || null), mine = now.map((v, i) => (v.seen === day && !v.loc && !v.w.length ? i : -1)).filter((i) => i >= 0), i = mine[0];
          if (mine.length !== 1) { await this.ui.toast("沒有復原成功，可以到「我的紀錄」改。"); return; }
          const back = await this.saveWatch(title, bare ? { seen: "?", vi: i } : { vdel: 1, vi: i }, "", () => undefined);
          this.postsDirty();
          await this.ui.toast(back === undefined ? "沒有復原成功，可以到「我的紀錄」改。" : "已復原");
          await this.redrawSoon();
        })().catch(() => undefined);
      });
    } finally { this.postBusy = false; }
  }
  /** 四顆按鈕下面原地展開的那一塊：十格（點了就存）→ 下一步（今天看的／選日期／寫貼文）→ 改分數的提醒 → 看完的感覺 → 取消評分。
   *  s = 已經存好的分數、posts = 自己在這部片的貼文數、unrate = 確定取消評分之後做什麼 */
  ratePanel(title: string, o: { c: Community | false | undefined; e: DiaryEntry | null; s: number; posts: number; release?: string; unrate: () => void | Promise<void> }): string {
    if (!this.rateIsOpen(title)) return "";
    const k = communityKey(title), me = signedIn(), { c, e, s, posts } = o, vs = this.voteSt[k];
    const cell = vs && vs.st !== "ok" ? vs.s : s, saved = !!vs && vs.st === "ok" && vs.s > 0;
    const today = todayTPE(), views = viewingsOf(e), now = views.some((v) => v.seen === today);
    const myTags = c && c.myTags ? c.myTags.filter((id) => reviewTagLabel(id)) : [];
    const pickTag = async (id: string) => {
      const next = reviewTagsToggle(myTags, id);
      if (!next) { await this.ui.toast(reviewTagsFull(id)); return; }
      try { await communityTags(title, next); } catch (err) { await this.ui.toast(String((err as Error)?.message || err)); }
    };
    const tag = (id: string, label: string) => { const on = myTags.indexOf(id) >= 0; return <button class={"cm-tag" + (on ? " on" : "")} aria-pressed={on ? "true" : "false"} onTap={() => pickTag(id)}>{esc(label)}</button>; };
    const first = TAGS_FIRST.concat(myTags.filter((id) => TAGS_FIRST.indexOf(id) < 0));
    return (
      <div class="cm-ed">
        <div class="cm-st" aria-live="polite">
          <span>你的評分</span>
          {vs && vs.st === "saving" ? <em>儲存中…</em>
            : vs && vs.st === "err" ? <><em class="bad">沒存成功</em><button class="cm-retry" onTap={() => this.vote(title, vs.s, s)}>再試一次</button></>
            : vs && vs.st === "ok" ? <b>{vs.s ? "已儲存" : "已取消評分"}</b> : s ? null : <em>點一個分數</em>}
        </div>
        {this.scoreCells(cell, (v) => this.vote(title, v, s))}
        {saved ? (
          <div class="cm-next">
            <p>{me ? now ? `已評 ${vs!.s} 分，已記下 ${this.dayShort(today)} 這次。` : views.some((v) => /^\d{4}-/.test(v.seen)) ? `已評 ${vs!.s} 分。` : `已評 ${vs!.s} 分，記進看過（沒有日期）。` : `已評 ${vs!.s} 分。登入後可以記哪一天看、在哪裡看。`}</p>
            <div class="cm-next-b">
              {me && !now ? <button onTap={() => this.markToday(title)}>今天看的</button> : null}
              {me && !now ? <button onTap={() => this.openPost(title, { from: "watch", release: o.release })}>選日期</button> : null}
              <button onTap={() => this.openPost(title, { from: "post", release: o.release })}>寫貼文</button>
              {!me && this.sync() ? <button onTap={() => this.recLogin()}>{LOGIN()}</button> : null}
            </div>
          </div>
        ) : null}
        {saved && posts ? <p class="cm-warn" role="status">你這部片的 {posts} 則貼文也會顯示 {vs!.s} 分。</p> : null}
        {s && c ? (
          <div class="cm-feel">
            <div class="cm-taghead">看完的感覺（選填）</div>
            {this.tagsMore ? (
              <>
                {REVIEW_TAGS.map((g) => (
                  <div class="cm-tagrow">
                    <span class="cm-taghead">{esc(g.group)}{g.single ? "（單選）" : g.max ? `（最多 ${g.max} 個）` : ""}</span>
                    <div class="cm-tagset">{g.tags.map((t) => tag(t.id, t.label))}</div>
                  </div>
                ))}
                <div class="cm-tagnote">{REVIEW_TAGS_NOTE}</div>
                <div class="cm-feel-b">
                  <button class="cm-more" aria-expanded="true" onTap={() => { this.tagsMore = false; }}>收合<i class="cv u" aria-hidden="true" /></button>
                  <button class="cm-more" onTap={() => { this.fbCat = "idea"; if (!this.fbDraft) this.fbDraft = "想要的心得標籤："; this.fbForce = true; this.go(() => this.feedbackView(), "讀取中…"); }}>想要的標籤沒有？告訴我們<i class="cv r" aria-hidden="true" /></button>
                </div>
              </>
            ) : <div class="cm-tagset">{first.map((id) => tag(id, reviewTagLabel(id)))}<button class="cm-more" aria-expanded="false" onTap={() => { this.tagsMore = true; }}>更多<i class="cv d" aria-hidden="true" /></button></div>}
          </div>
        ) : null}
        {s ? <button class="cm-unrate" onTap={async () => { if (await this.unrateReady(title)) this.unrateAsk = k; }}>取消評分</button> : null}
        <p class="cm-rule">{me ? "每個帳號一票。" : "匿名評分，每台裝置一票。"}{c && c.n ? "長條圖是 1～10 分各幾人，各版本合計。" : ""}</p>
        {this.unrateAsk === k ? this.unrateDlg({
          posts, tags: c && c.myTags ? c.myTags.length : 0, keep: me ? !!(e && e.seen) : null, gifts: e ? e.gn || 0 : 0,
          onOk: () => { this.unrateAsk = ""; return o.unrate(); }, onCancel: () => { this.unrateAsk = ""; },
        }) : null}
      </div>
    );
  }
  cardKey = ""; // 上一次畫的評分卡是哪一部片
  /** 評分的儲存狀態（每部片一筆）：saving 送出中、ok 已存好、err 沒存到（s = 想存的分數，0 = 取消） */
  voteSt: Record<string, { s: number; st: "saving" | "ok" | "err"; run?: boolean }> = {};
  /** 背景做完事情後讓畫面重畫：剛好在畫面還沒準備好接受重畫的空檔（例如手上那一次點擊還在畫），等一下再試 */
  async redrawSoon(): Promise<void> {
    for (let i = 0; i < 20; i++) {
      if (await this.ui.refresh().catch(() => false)) return;
      await sleep(150);
    }
  }
  /** 送出評分：點了就先把格子亮起來、顯示「儲存中…」，送出在背景做；連點好幾下只以最後一下為準（一次只送一筆，送完再看要不要補送） */
  vote(title: string, s: number, before: number) {
    const k = communityKey(title);
    const cur = this.voteSt[k];
    this.voteSt[k] = { s, st: "saving", run: cur?.run };
    if (cur?.run) return; // 前一筆還在送：送完會發現想要的分數變了，再補送
    this.voteSt[k].run = true;
    (async () => {
      let sent = -1;
      for (;;) {
        const want = this.voteSt[k].s;
        try {
          await communityVote(title, want);
          sent = want;
        } catch (e) {
          if (this.voteSt[k].s === want) { this.voteSt[k] = { s: want, st: "err" }; const why = String((e as Error)?.message || e); if (!/failed to fetch|load failed|networkerror|network connection/i.test(why)) await this.ui.toast(why).catch(() => undefined); break; } // 連不上網路：畫面上已經有「沒存成功・再試一次」
          continue;
        }
        if (this.voteSt[k].s !== want) continue;
        this.voteSt[k] = { s: want, st: "ok" };
        break;
      }
      if (sent >= 0 && signedIn()) { // 自己的紀錄跟著換：第一次評分、取消評分會多一筆或少一筆，要重讀；只是改分數就改手上那一筆
        this.postsDirty();
        const e = sent && before ? ((this.diaryMem || { list: [] as DiaryEntry[] }).list.find((x) => x.k === dataKey(title)) || null) : null;
        if (e) e.s = sent; else await this.myDiary(true).catch(() => []);
      }
      await this.redrawSoon();
      if (sent > 0 && sent !== before) { const n = this.stack.length; await this.askNickname().catch(() => undefined); if (this.stack.length !== n) await this.redrawSoon(); }
    })();
  }
  // ── 看完後提醒（首頁一張卡、選片頁「看完了嗎」、電影頁評分卡一行）──
  planPick: { plan: WatchPlan | null; at: number } | null = null; // 首頁要提醒的那一場（背景挑好；10 分鐘內不重挑）
  planBusy = false;
  /** 這部片在這一天的觀影記過了沒有 */
  async viewedOn(title: string, day: string): Promise<boolean> { await dataReady(); return signedIn() && viewingsOf(await this.myEntry(dataKey(title))).some((v) => v.seen === day); }
  /** 這一場記好了沒有：登入的看「這一天」有沒有記過（看過的片又去看一場，照樣要問）；沒登入的沒有觀影紀錄，評過分就算 */
  async planDone(x: WatchPlan): Promise<boolean> {
    const cb = comboOf(x.t), day = planWhen(x).day, one = async (t: string): Promise<boolean> => (signedIn() ? this.viewedOn(t, day) : !!(communityCached(t) || (await communityStats(t).catch(() => null)) || { mine: 0 }).mine);
    if (!cb) return one(x.t);
    for (const p of cb) if (!(await one((await this.comboPartFilm(p)).title))) return false; // 連映：每一部都記了才算
    return true;
  }
  /** 還沒記的場次（最多 3 場）；記好的順便標成不用再提醒 */
  async plansTodo(): Promise<WatchPlan[]> {
    const out: WatchPlan[] = [];
    for (const x of openPlans(this.settings).slice(0, 8)) {
      if (await this.planDone(x)) { x.off = 1; saveSettings(this.settings); continue; }
      out.push(x);
      if (out.length >= 3) break;
    }
    return out;
  }
  /** 挑首頁要提醒的那一場：一天最多一張（今天第一次提醒過某一場，今天就只會是那一場）；這一場已經記好的標成不用再提醒 */
  async pickPlan(): Promise<WatchPlan | null> {
    const now = Date.now(), today = todayTPE();
    const day = (ms: number) => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10);
    const shown = (this.settings.plans || []).filter((x) => x.sh && day(x.sh) === today);
    let list = duePlans(this.settings, now);
    if (shown.length) list = list.filter((x) => shown.indexOf(x) >= 0);
    for (const x of list.slice(0, 3)) {
      if (await this.planDone(x)) { x.off = 1; saveSettings(this.settings); continue; }
      if (!x.sh) { x.sh = now; saveSettings(this.settings); }
      return x;
    }
    return null;
  }
  planLoc(x: WatchPlan): string { return x.c ? "c|" + Array.from(x.c).slice(0, 30).join("") : ""; }
  planName(x: WatchPlan): string { const cb = comboOf(x.t); return cb ? comboTitle(cb) : x.t; }
  /** 「記下這一場」：開記一筆，帶好那一場的日期和影城（隔幾天回來點也記得對）。連映場先問要記哪一部；還沒整理出是哪幾部的，改成自己找片 */
  planSeen(x: WatchPlan, pops = 0): void {
    const seen = planWhen(x).day, loc = this.planLoc(x);
    if (!comboIs(x.t)) return this.openPost(x.t, { from: "card", seen, loc, plan: x, pops });
    if (comboOf(x.t)) { this.comboAsk = { t: x.t, plan: x }; this.comboAnim = true; return; }
    this.openPicker({ title: "這一場看了哪一部", from: "card", seen, loc, plan: x });
  }
  planCard(): string {
    if (this.settings.afterOff || !(this.settings.plans || []).length) return "";
    if ((!this.planPick || Date.now() - this.planPick.at > 10 * 60e3) && !this.planBusy) {
      this.planBusy = true;
      this.pickPlan().then((plan) => { this.planPick = { plan, at: Date.now() }; this.planBusy = false; if (plan) this.redrawSoon(); }).catch(() => { this.planBusy = false; });
    }
    const x = this.planPick && this.planPick.plan;
    if (!x || x.off) return "";
    const w = planWhen(x);
    return (
      <div class="nb nb-top pl">
        <span class="nb-i" aria-hidden="true">{emojiIcon("🎬", 20) || "🎬"}</span>
        <span class="nb-t"><b>看完《{esc(this.planName(x))}》了嗎？</b><br />{esc(w.label)}・{esc(x.c)}</span>
        <div class="pl-btns">
          <button class="nb-go" onTap={() => this.planSeen(x)}>記下這一場</button>
          <button class="pl-b dim" onTap={async () => { x.off = 1; saveSettings(this.settings); this.planPick = null; await this.ui.toast("好，這場不再提醒"); }}>沒去看</button>
        </div>
      </div>
    );
  }
  noteLoading: Record<string, boolean> = {}; // 評分卡的貼文預覽：這部片的貼文正在背景讀
  /** 取消評分會連貼文一起刪掉、不能復原：先把這部片自己的貼文和看過的紀錄讀到手，確認框才寫得出會少掉什麼。讀不到就不問、也不取消 */
  async unrateReady(title: string): Promise<boolean> {
    try {
      await dataReady();
      await loadNotes(title);
      if (signedIn()) {
        await this.myDiary(true);
        const k = dataKey(title);
        if (!(await this.myEntry(k)) && this.diaryMore && !this.diaryMiss[k]) throw new Error("");
      }
      return true;
    } catch (_) { await this.ui.toast("暫時讀不到你的貼文，請再試一次"); return false; }
  }
  unrateAsk = ""; // 評分卡、我的紀錄：正在問「取消評分？」的那部片
  noteAutofocus = false; // 貼文頁打開時游標直接放進輸入框（從「寫一句感想…」進來、點了開頭範例）
  /** 評分卡的討論區：則數、「看全部」，和最新一則可以公開看的（沒標有雷、沒被摺疊）預覽。寫貼文是上面那顆按鈕 */
  noteBlock(title: string, c: Community): string {
    const k = communityKey(title), n = c.notes || 0, list = notesCached(title);
    if (!n) return <div class="cm-row"><b>討論區</b><span>還沒有人發貼文</span></div>;
    if (!list && !this.noteLoading[k]) { this.noteLoading[k] = true; loadNotes(title).then(() => { if (notesCached(title)) this.noteLoading[k] = false; return this.redrawSoon(); }).catch(() => undefined); } // 跟海報旁邊「討論區」按鈕的頭像同一份，只讀一次
    const pv = list ? list.notes.filter((x) => !x.r && !x.del && !x.hidden && !x.sp && !x.bk && (x.p || 0) > NOTE_FOLD_AT).sort((a, b) => b.at - a.at)[0] : undefined;
    const posts = this.postsIn(title);
    const open = (focus?: ReviewNote) => { this.noteReset(); if (focus) this.noteFocus = { x: focus.x, at: Date.now() }; this.go(() => this.notesView(title), "讀取貼文…"); };
    return (
      <div class="cm-nt">
        <button class="cm-row" onTap={() => open()}><b>討論區</b><span>{posts ? `貼文 ${posts} 則` : posts === 0 ? "還沒有人發貼文" : ""}</span><em>看全部</em><i class="cv r on" aria-hidden="true" /></button>
        {pv ? (
          <button class="cm-pv" onTap={() => open(pv)}>
            <span class="cm-pv-h">{esc(pv.by ? pv.by.name : pv.mine ? "我" : "匿名")}{this.badgeMark(pv.by)}・{esc(noteDate(pv.at))}</span>
            <span class="cm-pv-x">{esc(notePlain(pv.x))}</span>
          </button>
        ) : null}
      </div>
    );
  }
  diaryBad = false; // 評分卡：自己的紀錄剛才讀不到（不再自動重讀，等使用者按「再試一次」）
  /** 評分卡的「我的紀錄」一列：看過幾次、貼文幾則、特典幾件，點了看全部。只有自己看得到、不公開帳號的前面加鎖頭 */
  myRecRow(title: string, e: DiaryEntry | null, wait: boolean): string {
    if (!signedIn()) return "";
    if (this.diaryBad && !this.diaryMem) return <div class="cm-row"><b>我的紀錄</b><span>暫時讀不到</span><button class="cm-retry" onTap={async () => { this.diaryBad = false; await this.myDiary(true).catch(() => { this.diaryBad = true; }); }}>再試一次</button></div>;
    if (wait) return <div class="cm-row"><b>我的紀錄</b><span>讀取中…</span></div>;
    if (!e) return "";
    const vs = viewingsOf(e), day = vs.length && /^\d{4}-/.test(vs[0].seen) ? this.dayShort(vs[0].seen) : "", n = Math.max(e.vn || 0, vs.length);
    const nl = notesCached(title), pn = nl ? nl.notes.filter((x) => x.mine && !x.r && !x.del).length : e.pn || (e.x ? 1 : 0); // 貼文讀好了就照實際的數
    const me = this.meNow(), shy = !!(me && me.user && !me.user.pub);
    const parts = [n > 1 ? `看過 ${n} 次${day ? `・最近 ${day}` : ""}` : day ? `看過 ${day}` : "看過（沒有日期）", pn ? `貼文 ${pn} 則` : "", e.gn ? `特典 ${e.gn} 件` : ""].filter(Boolean);
    return (
      <button class="cm-row cm-mine" onTap={() => this.go(() => this.entryView(title), "讀取中…")}>
        <b>{e.priv || shy ? <i class="ic-em" role="img" aria-label={e.priv ? "只有自己看得到" : "不公開帳號，只有追蹤你的片友看得到"}>{lucide("lock", 13)}</i> : null}我的紀錄</b>
        <span>{parts.map((t, i) => <i class="cm-nb">{esc(t)}{i < parts.length - 1 ? "・" : ""}</i>).join("")}</span><i class="cv r" aria-hidden="true" />
      </button>
    );
  }
  /** 片刻評分卡（每一種電影頁都在按鈕列正下方；連映頁不放）：平均、分布、大家看完覺得 → 四顆按鈕 → 評分原地展開 → 我的紀錄、草稿、看完的那一場、討論區、你追蹤的人。
   *  不另外發請求：評分、追蹤的人是電影頁本來就讀的（extras），自己的紀錄是整份看過、討論區是海報旁邊那顆按鈕要的那一份 */
  community(title: string, c0: Community | false | undefined, release?: string): string {
    const k = communityKey(title), dk = dataKey(title), me = signedIn();
    if (this.cardKey !== k) { this.cardKey = k; this.noteLoading = this.noteLoading[k] ? { [k]: true } : {}; } // 海報旁邊的「討論區」可能已經在讀這部片的貼文了
    const c = c0 || communityCached(title) || c0;
    const n = c ? c.n : 0, avg = c && n ? c.avg : 0, mine = c ? c.mine : 0, vs = this.voteSt[k];
    if (me && !this.diaryMem && !this.diaryBad) this.myDiary().then(() => this.redrawSoon()).catch(() => { this.diaryBad = true; this.redrawSoon(); }); // 「我的紀錄」那一列要知道這部片記過什麼：沒讀過就在背景讀
    const e = me && this.diaryMem ? this.diaryMem.list.find((x) => x.k === dk) || null : null;
    // 看過的片超過 100 筆、這部片不在最近 100 筆裡：在背景補讀這一筆（問過沒有的一分鐘內不再問）
    if (me && this.diaryMem && !e && this.diaryMore && !this.diaryMiss[dk] && !this.diaryAsk[dk]) { this.diaryAsk[dk] = 1; this.myEntry(dk).then(() => { delete this.diaryAsk[dk]; this.diaryMiss[dk] = this.diaryMiss[dk] || Date.now(); this.redrawSoon(); }).catch(() => { delete this.diaryAsk[dk]; }); }
    const top = topReviewTags(c), views = viewingsOf(e);
    const posts = Math.max(e ? e.pn || (e.x ? 1 : 0) : 0, (notesCached(title)?.notes || []).filter((x) => x.mine && !x.r && !x.del).length);
    // 加過行事曆、已經演完的場次：問一句「看過 12/5 這場了嗎？」（那一天還沒記過才問；跟選片頁「看完了嗎」同一份）
    const plan = c && !this.rateIsOpen(title) && (me ? !!this.diaryMem : !mine) ? openPlans(this.settings).find((x) => communityKey(x.t) === k && !views.some((v) => v.seen === planWhen(x).day)) : undefined;
    const draft = this.postDrafts().find((x) => x.title === title && x.x.trim());
    this.logTip();
    return (
      <Section>
        <div class="cm cm-card">
          <div class="cm-h">
            <b>片刻評分</b>
            {c === undefined ? <span>讀取中…</span> : c === false ? <><span>暫時讀不到</span><button class="cm-retry" onTap={async () => { await communityStats(title).catch(() => this.ui.toast("還是讀不到，請稍後再試")); }}>再試一次</button></>
              : n ? <span class="cm-h-n" role="text" aria-label={`平均 ${avg.toFixed(1)} 分，${n} 人評分`}><i class={"cm-avg cm-avg-sm " + ratingTier("imdb", avg)}>{avg.toFixed(1)}</i>／10・{n} 人</span> : <span>還沒有人評分</span>}
            {c && n ? (
              <span class="cm-hist" aria-hidden="true">
                <span class="bars">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => <i class={c.dist[v - 1] ? "" : "zero"} style={`height:${Math.max(8, Math.round(((c.dist[v - 1] || 0) / Math.max(1, ...c.dist)) * 100))}%`} />)}</span>
                <span class="axis"><span>1</span><span>10</span></span>
              </span>
            ) : null}
          </div>
          {top.length ? <p class="cm-say">大家看完覺得：<b>{top.map((t) => <i class="cm-nb">{esc(t.label)} {t.n}</i>).join("・")}</b></p> : null}
          {this.fourActs(title, { s: vs && vs.st === "saving" ? vs.s : mine, again: viewAgain(views), release })}
          {this.ratePanel(title, { c, e, s: mine, posts, release, unrate: () => this.vote(title, 0, mine) })}
          {this.myRecRow(title, e, !this.diaryMem || !!this.diaryAsk[dk])}
          {draft ? <button class="cm-row" onTap={() => this.openPostDraft(title)}><b>草稿</b><span class="cm-cut">{esc(notePlain(draft.x))}</span><em>接著寫</em><i class="cv r on" aria-hidden="true" /></button> : null}
          {plan ? (
            <div class="cm-row cm-plan">
              <span>看過 {this.dayShort(planWhen(plan).day)} 這場了嗎？</span>
              <button class="lg-pillbtn" onTap={() => this.planSeen(plan)}>記下這一場</button>
              <button class="cm-no" onTap={() => { plan.off = 1; saveSettings(this.settings); this.planPick = null; }}>沒去看</button>
            </div>
          ) : null}
          {c ? this.noteBlock(title, c) : null}
          {me ? this.friendsBlock(title) : null}
        </div>
        {this.loginDlg(title)}
      </Section>
    );
  }

  /** 海報旁邊那顆收藏的愛心：電影頁、影展片、即將上映、已下檔的片都用同一顆 */
  favOf(m: { title: string; en?: string; poster?: string; fest?: FavMovie["fest"] }): { on: boolean; onTap: () => void } {
    return { on: isFavMovie(this.settings, m.title), onTap: () => {
      const on = toggleFavMovie(this.settings, m);
      saveSettings(this.settings);
      this.pushSync(); // 有開通知的話，把最新的收藏清單同步過去
      const p = this.push();
      this.ui.toast(!on ? "已取消收藏" : p && p.state() === "on" ? "已收藏，有動態會通知你" : p && (p.state() === "off" || p.state() === "needs-install") ? "已收藏。到「設定」可以開啟通知" : "已收藏，在首頁可以快速打開");
    } };
  }
  /** 海報旁邊的「待看」：跟收藏分開，有興趣、還沒看的片 */
  watchOf(m: { title: string; en?: string; poster?: string; fest?: FavMovie["fest"] }): { on: boolean; onTap: () => void } {
    return { on: isWatch(this.settings, m.title), onTap: () => {
      const on = toggleWatch(this.settings, m);
      saveSettings(this.settings);
      this.pushSync();
      this.ui.toast(on ? "已加入待看" : "已從待看拿掉");
    } };
  }
  /** 評分、記觀影、發文之後：這部片在待看裡就拿掉（可以復原） */
  watchDone(k: string, title: string): void {
    const list = this.settings.watch || [];
    const keys = new Set([k, title ? dataKey(title) : ""].filter(Boolean));
    const i = list.findIndex((f) => keys.has(f.key));
    if (i < 0) return;
    const item = list[i];
    this.settings.watch = list.filter((_, j) => j !== i);
    saveSettings(this.settings);
    this.pushSync();
    this.ui.toastAct(`「${item.title}」已從待看拿掉`, "復原", () => {
      const now = this.settings.watch || [];
      if (!now.some((f) => f.key === item.key)) { const at = Math.min(i, now.length); this.settings.watch = [...now.slice(0, at), item, ...now.slice(at)]; saveSettings(this.settings); this.pushSync(); }
      this.ui.toast("已放回待看");
    });
  }
  /** 收藏的片目前哪裡都沒有場次：票房排行（2016 年至今）找得到就開那一頁；找不到就只顯示海報、評分、預告 */
  async favMovieView(fav: FavMovie): Promise<string> {
    await catalogKnow([fav.title]).catch(() => undefined); // 片庫建過檔的片：海報、評分、類別照建檔的那一部（先看這個，才不會被同名的別部片接走）
    const cf = catalogHit(fav.title);
    const x = cf ? null : await favMovieBox(fav);
    if (x) return this.boxMovieView(x);
    // 影展片（紀錄上沒記是哪個影展）：開影展片那一頁，跟搜尋點進去的一樣
    const ff = cf ? null : await festivalFilmOf(fav.fest ? "" : fav.key, true).catch(() => null);
    if (ff) return this.festivalFilmView(ff.f, ff.film);
    const e = await this.extras(fav.title, undefined, fav.en || (cf && cf.o) || undefined);
    if (cf) {
      // 這部片後來在台灣上映、重映了（或管理員把某一筆認定成它）：開有場次、票房的那一頁
      const tw = cf.id ? await twFilmOfImdb(cf.id).catch(() => null) : null;
      if (tw) return tw.kind === "now" ? this.movieView(tw.m, "") : tw.kind === "soon" ? this.soonMovieView(tw.u) : this.boxMovieView(tw.x);
      const genres = e.genres && e.genres.length ? e.genres : genreNames(cf.g);
      return (
        <Page title={cf.title} subtitle={cf.o && cf.o !== cf.title ? cf.o : cf.y ? `${cf.y} 年` : ""} ptr onBack={() => this.back()}>
          {this.hero(e, cf.title, this.infoLines({ title: cf.title, orig: cf.o, genres, runtime: cf.rt ? `${cf.rt} 分鐘` : "", show: [cf.y ? `${cf.y} 年` : ""] }), { en: cf.o, poster: fav.poster, fest: fav.fest }, { genres, en: cf.o, release: cf.y ? String(cf.y) : "" })}
          {this.aboutSection(cf.title, movieAbout({ intro: cf.intro, lang: cf.il, director: cf.director, cast: cf.cast }), "資料來自 TMDB。", "", { TMDB: cf.tmdb ? `https://www.themoviedb.org/movie/${cf.tmdb}?language=zh-TW` : "" })}
          <Note text="目前沒有這部片的場次，也沒有台灣的票房資料。" />
        </Page>
      );
    }
    return (
      <Page title={fav.title} subtitle={fav.en && fav.en !== fav.title ? fav.en : "收藏電影"} ptr onBack={() => this.back()}>
        {this.hero(e, fav.title, this.infoLines({ title: fav.title, orig: fav.en, genres: e.genres || [], show: [fav.fest ? `收藏自${fav.fest.name}` : ""] }), { en: fav.en, poster: fav.poster, fest: fav.fest }, { genres: e.genres || [], en: fav.en })}
        <Note text="目前查不到這部片的場次，可能已經下檔，或還沒排片。之後有場次時，從首頁「收藏電影」點進來就會直接到場次頁。" />
      </Page>
    );
  }
  /** 評分徽章（TMDB、IMDb、番茄、爆米花）：電影頁和影展片共用。讀好後四個都顯示，沒有那項評分就是「-」（跟「還沒抓到」分得開） */
  ratingBadges(r: Ratings | null | undefined): RatingBadge[] {
    const badges: RatingBadge[] = [];
    if (r) {
      badges.push(r.imdb ? { kind: "imdb", value: r.imdb.score.toFixed(1), tier: ratingTier("imdb", r.imdb.score), onTap: () => Safari.open(r.imdb!.url) } : { kind: "imdb", value: "-", tier: "none" });
      badges.push(r.tmdb ? { kind: "tmdb", value: r.tmdb.score.toFixed(1), tier: tmdbTier(r.tmdb.score), onTap: () => Safari.open(r.tmdb!.url) } : { kind: "tmdb", value: "-", tier: "none" });
      badges.push(r.tomato ? { kind: "tomato", value: `${r.tomato.score}%`, tier: tomatoTier(r.tomato.score, r.tomato.certified), onTap: () => Safari.open(r.tomato!.url) } : { kind: "tomato", value: "-", tier: "none" });
      badges.push(r.popcorn ? { kind: "popcorn", value: `${r.popcorn.score}%`, tier: popcornTier(r.popcorn.score, r.popcorn.certified), onTap: () => Safari.open(r.popcorn!.url) } : { kind: "popcorn", value: "-", tier: "none" });
    }
    return badges.filter((b) => rateShown(b.kind)); // App 版可以不顯示某幾種（core 的 rateShown）
  }
  hero(e: Extras, title: string, lines: HeroLine[], fav?: { en?: string; poster?: string; fest?: FavMovie["fest"] }, rep?: { genres: string[]; en?: string; release?: string }, opt?: { share?: () => void; noCard?: boolean /* 分享鍵不是分享這部電影（影城單片頁）：不示範圖卡 */; primary?: { label: string; target: string }; noCommunity?: boolean }): string {
    if (!fav?.fest && comboIs(title)) return this.comboHero(e, title, lines, rep, opt);
    const { x, r } = e;
    if (!this.pageRoute) { const id = fav?.fest ? "" : fidKnown(title); this.pageRoute = `m=${encodeURIComponent(title)}${id ? `&i=${id}` : ""}${fav?.fest ? `&f=${encodeURIComponent(fav.fest.id)}&ff=${encodeURIComponent(fav.fest.film)}` : ""}`; } // 電影頁（各種）：換新版後開回這部片
    let notes: string[] = []; // 評分徽章下面的小字補充（不擠在片名那一欄）
    // 海報以「只查海報」那一路為準（清單的小海報也是它）；它還在讀的時候不先放預告那一路查到的圖，免得讀好後換一張
    const posterUrl = e.p || (e.loading ? "" : x?.poster) || "";
    const poster = posterSrc(posterUrl);
    if (poster && poster === posterUrl) cachePoster(posterUrl); // 這次用網址顯示，順便抓進快取
    const search = `https://www.youtube.com/results?search_query=${encodeURIComponent(title + " 預告")}`;
    const badges = this.ratingBadges(r);
    // 爆米花指數的補充，一行放得下：觀眾平均幾分（滿分 5）｜多少人評（人數少的參考性比較低）
    // 寫明是「觀眾平均」：跟上面爆米花圖示的百分比（喜歡的觀眾佔幾成）是兩種數字，不要看起來像同一種
    // 影評那邊也一樣：百分比是「給好評的影評佔幾成」，平均是「影評平均給幾分」（滿分 10）
    if (r?.tmdb && rateShown("tmdb") && tmdbFew(r.tmdb.votes)) notes = [...notes, `TMDB・評分人數少（${r.tmdb.votes} 人）`];
    if (r?.tomato && rateShown("tomato") && (r.tomato.avg || r.tomato.count)) notes = [...notes, [r.tomato.avg ? `爛番茄・影評平均 ${r.tomato.avg}／10` : "爛番茄・影評", r.tomato.count ? `${r.tomato.count.toLocaleString("en-US")} 則影評` : ""].filter(Boolean).join("｜")];
    if (r?.popcorn && rateShown("popcorn") && (r.popcorn.avg || r.popcorn.count)) notes = [...notes, [r.popcorn.avg ? `爆米花・觀眾平均 ${r.popcorn.avg}／5` : "爆米花・觀眾", popcornCount(r.popcorn.count)].filter(Boolean).join("｜")];
    if (!r && e.loading) notes = [...notes, "評分讀取中…"];
    else if (!r) notes = [...notes, "評分讀不到"];
    if (r?.err && !(r.imdb || r.tomato || r.popcorn)) notes = [...notes, `評分讀不到：${r.err}`];
    // 沒找到確定的預告片：不列原因（太多字），只說按鈕會開 YouTube 的搜尋結果
    if (x?.err) notes = [...notes, "預告會開 YouTube 搜尋結果"];
    // 資料不對（類別、海報、評分）：進選片頁。分享鍵右邊的「回報資料」和沒有海報時點預設圖都是它
    if (posterUrl) this.heroPoster = { title, url: posterUrl }; // 分享圖卡用同一張
    if (!opt?.noCard) this.cardTip();
    const openReport = () => { if (rep) this.openReport(title, rep, !!poster || !!e.loading, !e.r || !!(e.r.imdb || e.r.tomato || e.r.popcorn), { poster, rate: rateLine(e.r) }); };
    return (
      <Hero
        title={title}
        poster={poster}
        posterUrl={posterUrl}
        posterPending={!poster && e.loading}
        onPoster={rep && !poster && !e.loading ? openReport : undefined}
        onReport={rep ? openReport : undefined}
        talk={this.talkOf(title, e.c)}
        lines={lines}
        badges={badges}
        notes={notes}
        primary={opt?.primary}
        fav={this.favOf({ title, en: fav?.en, poster: fav?.poster || posterUrl, fest: fav?.fest })}
        watch={this.watchOf({ title, en: fav?.en, poster: fav?.poster || posterUrl, fest: fav?.fest })}
        onShare={opt?.share || (() => this.shareMovie(title, fav?.fest))}
        onStream={() => this.openStream(title, rep?.release)}
        // 還在讀的時候先顯示「觀看預告」，點下去會等讀好再開，不會誤開成搜尋頁
        trailerLabel={!x || x.trailerName ? "觀看預告" : "搜尋預告"}
        onTrailer={async () => Safari.open((x || (await e.px))?.trailer || search)}
      />
    ) + this.shareMovieDlg(title) + (opt?.noCommunity ? "" : this.community(title, e.c, rep?.release) + (fav?.fest ? "" : this.related(title, rep?.release)));
  }
  /** 連映場（兩部以上排在同一場）的電影頁頂端：海報疊放、資訊欄寫幾部和總片長，評分徽章的位置換成「連映內容」（一部一列，點了開那一部的頁面）。
   *  連映場不是一部片：不放評分、貼文、相關電影，這些都在各片的頁面。還沒認定是哪幾部的，只顯示片名和場次 */
  comboHero(e: Extras, title: string, lines: HeroLine[], rep?: { genres: string[]; en?: string; release?: string }, opt?: { share?: () => void; primary?: { label: string; target: string } }): string {
    if (!this.pageRoute) this.pageRoute = `m=${encodeURIComponent(title)}`;
    const cb = comboOf(title);
    const name = cb ? comboTitle(cb) : title;
    const img = (x: ComboPart, w: number) => (x.p ? `https://image.tmdb.org/t/p/w${w}${x.p}` : "");
    const rtLine = ((Array.isArray(lines[2]) ? lines[2] : []) as HeroSeg[]).map((x, i) => { const o = typeof x === "string" ? { t: x } : x; return i === 0 && o.t ? { ...o, t: "共 " + o.t } : o; });
    // 總片長：每一部都查得到片長就照各片加總（跟「連映內容」列的數字對得起來），不然才用來源寫的
    const sum = cb && cb.every((x) => x.rt) ? cb.reduce((n, x) => n + (x.rt || 0), 0) : 0;
    if (sum) { const rest = rtLine.filter((o) => !/分鐘$/.test(o.t)); rtLine.length = 0; rtLine.push({ t: `共 ${sum} 分鐘`, nw: true }, ...rest); }
    const admin = !!(this.meMem && this.meMem.data.admin);
    const mid = cb ? (
      <section class="sec cb-sec">
        <h2 class="sec-title">連映內容</h2>
        <div class="group">
          {cb.map((x, i) => (
            <button class="cb-row" onTap={() => this.openTitle(x.t || x.name, x.id)}>
              <span class="cb-n">{String(i + 1)}</span>
              {x.p ? <img src={img(x, 185)} alt="" onerror="this.style.visibility='hidden'" /> : <span class="cb-np" />}
              <span class="cb-b"><b>{esc(x.t || x.name)}</b><small>{esc([x.year ? String(x.year) : "", x.rt ? `${x.rt} 分鐘` : ""].filter(Boolean).join("｜"))}</small></span>
              {x.s && rateShown("imdb") ? <span class="cb-s"><em>IMDb</em>{x.s.toFixed(1)}</span> : null}
              <i class="cv r ar" />
            </button>
          ))}
        </div>
        <div class="hint">評分、簡介、演員在各片的頁面。</div>
      </section>
    ) : (
      <div class="hero-notes"><div>這是連映場，還沒整理出排的是哪幾部片。</div></div>
    );
    return (
      <Hero
        title={name}
        deck={cb ? cb.map((x) => img(x, 342)).filter(Boolean) : undefined}
        poster={cb && cb[0].p ? img(cb[0], 342) : ""}
        lines={[cb ? `連映・${cb.length} 部` : "連映場", rtLine, lines[3] || []]}
        mid={mid}
        primary={opt?.primary}
        fav={this.favOf({ title, poster: cb && cb[0].p ? img(cb[0], 500) : "" })}
        onShare={opt?.share || (() => this.shareMovie(title))}
        onReport={admin || rep ? () => { if (this.meMem && this.meMem.data.admin) this.openComboSet(title); else if (rep) this.openReport(title, rep, true, true, { poster: "", rate: "" }); } : undefined}
      />
    );
  }
  /** 一般的電影頁：這部片另外有連映場在演（照電影編號找，不靠片名）→ 一張小卡，點了開連映場那一頁 */
  async comboAlso(title: string): Promise<string> {
    const id = fidKnown(title);
    if (!id) return "";
    const list = await loadMovies().catch(() => [] as TwMovie[]);
    const hits = list.filter((t) => !t.comingSoon && comboIs(t.title)).map((t) => ({ t, cb: comboOf(t.title) })).filter((x) => x.cb && x.cb.some((p) => p.id === id));
    return hits.map(({ t, cb }) => {
      const mins = cb!.every((p) => p.rt) ? cb!.reduce((n, p) => n + (p.rt || 0), 0) : 0;
      const sub = [t.cinemaCount ? `${t.cinemaCount} 間影城` : "", mins ? `共 ${mins} 分鐘` : ""].filter(Boolean).join("・");
      return (
        <button class="cb-also" onTap={() => this.go(() => this.movieView(t, ""), "讀取連映場的放映影城…")}>
          <span class="cb-tag">連映</span>
          <span class="cb-b"><b>{esc(`另有連映場：${comboTitle(cb!)}`)}</b>{sub ? <small>{esc(sub)}</small> : null}</span>
          <i class="cv r ar" />
        </button>
      );
    }).join("");
  }
  /** 管理員：指定這個片名是連映場、排的是哪幾部（照放映順序）。先當草稿，右上角「儲存」才寫入；全部拿掉再儲存 = 不當連映場 */
  comboDraft: { title: string; parts: ComboPart[]; base: string; q: string } | null = null;
  comboFound: Record<string, GenreCandidate[] | string> = {};
  openComboSet(title: string) {
    const cur = comboOf(title) || [];
    const parts = cur.map((x) => ({ id: x.id, name: x.name, year: x.year, t: x.t, ...(x.p ? { p: x.p } : {}), ...(x.tm ? { tm: x.tm } : {}) }));
    this.comboDraft = { title, parts, base: parts.map((x) => x.id).join(","), q: "" };
    this.go(() => this.comboSetView(), "讀取中…");
  }
  async comboSetView(): Promise<string> {
    const d = this.comboDraft;
    if (!d) return this.errorView(new Error("沒有要指定的片"));
    const sig = d.parts.map((x) => x.id).join(","), dirty = sig !== d.base;
    const q = d.q.trim();
    let found: GenreCandidate[] = [], failed = "";
    if (q.length >= 2) {
      if (this.comboFound[q] === undefined) this.comboFound[q] = await findGenreCandidates(q).catch((e) => String((e as Error)?.message || e));
      const got = this.comboFound[q];
      if (typeof got === "string") { failed = got; delete this.comboFound[q]; } else found = got;
    }
    const add = (c: GenreCandidate) => async () => {
      if (d.parts.length >= 12) { await this.ui.toast("最多 12 部"); return; }
      const im = await this.identOf(c.id);
      if (!im) { await this.ui.toast("這一部在 IMDb 沒有對應的編號，不能加"); return; }
      if (d.parts.some((x) => x.id === im.id)) { await this.ui.toast("這一部已經在裡面了"); return; }
      d.parts.push({ id: im.id, name: im.name, year: im.year || c.y, t: c.t || c.o, ...(c.p ? { p: c.p } : {}), tm: c.id });
      d.q = "";
    };
    const done = () => { this.comboDraft = null; this.adminTodo = null; this.back(); };
    const need = d.parts.length === 1 ? "至少要 2 部" : !dirty ? "還沒有修改" : "";
    const save = async () => {
      if (need) { await this.ui.toast(need); return; }
      try {
        const cb = d.parts.length ? d.parts : null;
        const r = await this.sync().admin({ op: "combo-set", m: communityKey(d.title), cb });
        if (r && r.error) throw new Error(String(r.error));
        noteCombo(d.title, cb);
        done();
        await this.ui.toast(cb ? "已儲存。片長、評分大約一小時內補上" : "已拿掉連映內容");
      } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    const leave = () => { if (dirty) { this.leaveAsk = "combo"; return; } done(); };
    const move = (i: number, to: number) => () => { if (to < 0 || to >= d.parts.length) return; const x = d.parts.splice(i, 1)[0]; d.parts.splice(to, 0, x); };
    const th = (pp?: string) => (pp ? <img class="thumb" src={"https://image.tmdb.org/t/p/w92" + pp} alt="" loading="lazy" /> : <span class="thumb none" />);
    return (
      <Page title="連映內容" subtitle={esc(d.title)} onBack={leave} noTabs right={<button class={"bar-save" + (need ? " off" : "")} onTap={save}>儲存</button>}>
        {this.leaveDlg("combo", { title: "要儲存連映內容嗎？", text: "現在離開的話，這次選的片不會存。", ok: "儲存", onOk: save, no: "不存了", onNo: done, stay: "繼續修改" })}
        <Section title={`這一場排的片（${d.parts.length} 部，照放映順序）`} hint="全部拿掉再儲存，就是不把這個片名當連映場。">
          {d.parts.length ? d.parts.map((x, i) => (
            <div class="item cb-edit">
              {th(x.p)}
              <div class="body"><div class="title">{esc(`${i + 1}. ${x.t || x.name}`)}</div><div class="sub">{esc([x.year ? String(x.year) : "", x.name !== x.t ? x.name : "", x.id].filter(Boolean).join("｜"))}</div></div>
              <span class="cb-ops">
                {i > 0 ? <button type="button" aria-label="往前移" onTap={move(i, i - 1)}>↑</button> : null}
                <button type="button" class="x" aria-label="拿掉" onTap={() => { d.parts.splice(i, 1); }}>拿掉</button>
              </span>
            </div>
          )) : <Item title="還沒有選" subtitle="在下面搜尋，照放映順序一部一部加" chevron={false} />}
        </Section>
        {/* 搜尋框跟其他頁一樣自己一層（不包進卡片：卡片會多一圈框、還會切掉聚焦時的藍框），結果才放卡片 */}
        <section class="sec">
          <h2 class="sec-title">加一部</h2>
          <Search mag value={d.q} placeholder="片名，例如：沙丘" onInput={(t) => { d.q = t; }} />
          {q.length >= 2 ? null : <p class="hint">資料來自 TMDB。看海報和年份確認是哪一部。</p>}
        </section>
        {q.length >= 2 ? <Section hint="資料來自 TMDB。看海報和年份確認是哪一部。">
          {failed ? <Item title={esc(failed)} chevron={false} /> : null}
          {found.map((c) => (
            <div class="item tap" onTap={add(c)}>
              {th(c.p)}
              <div class="body"><div class="title">{esc(c.t || c.o)}</div><div class="sub">{esc([c.y ? String(c.y) : "", c.o && c.o !== c.t ? c.o : ""].filter(Boolean).join("｜"))}</div></div>
              <span class="right">加入</span>
            </div>
          ))}
          {!failed && !found.length ? <Item title="找不到" subtitle="換個寫法再找" chevron={false} /> : null}
        </Section> : null}
      </Page>
    );
  }
  /** 電影頁海報旁的資訊欄：每一種電影頁都用這個排，順序固定——原文片名 → 類別｜國家 → 片長｜分級 → 放映資訊（上映中｜日期、影展名稱…）。
   *  沒資料的那一組整行不出現。別的資訊（票房名次、影展提醒、補充說明、獨家放映）不放這裡，放到頁面上對應的區塊 */
  infoLines(o: { title: string; orig?: string; genres?: string[]; country?: string; runtime?: string; rating?: string; show?: HeroSeg[] }): HeroLine[] {
    const orig = (o.orig || "").trim();
    return [
      orig && orig.toLowerCase() !== o.title.trim().toLowerCase() ? orig : "",
      [(o.genres || []).filter(Boolean).join("・"), o.country || ""],
      [{ t: o.runtime || "", nw: true }, { t: ratingShort(o.rating), tag: true }],
      o.show || [],
    ];
  }
  /** 這部片看得到的貼文有幾則：不含留言、刪掉的、被隱藏的、我封鎖的人寫的。討論區按鈕、評分卡、討論區裡面都用這個數；
   *  評分資料裡的 c.notes 連留言一起算，只拿來判斷要不要讀貼文。null = 還沒讀好（先不寫數字） */
  postsIn(title: string): number | null {
    const list = notesCached(title);
    return list ? list.notes.filter((n) => !n.r && !n.del && (n.mine || (!n.hidden && !n.bk))).length : null;
  }
  /** 電影頁按鈕列的貼文按鈕：則數＋最近寫的人的頭像（最多 3 個，貼文讀好才有）；沒有貼文就是「寫第一則貼文」 */
  talkOf(title: string, c: Community | false | undefined): { n: number | null; faces: string; onTap: () => void } | undefined {
    if (!c) return undefined;
    const k = communityKey(title), n = c.notes || 0;
    const list = n ? notesCached(title) : null;
    if (n && !list && !this.noteLoading[k]) { this.noteLoading[k] = true; loadNotes(title).then(() => { if (notesCached(title)) this.noteLoading[k] = false; return this.redrawSoon(); }).catch(() => undefined); }
    const seen = new Set<string>(), faces: string[] = [];
    for (const x of (list ? list.notes : []).filter((x) => !x.r && !x.del && !x.hidden && x.by).sort((a, b) => b.at - a.at)) {
      if (faces.length >= 3 || seen.has(x.by!.name)) continue;
      seen.add(x.by!.name); faces.push(this.avatar(x.by!));
    }
    return { n: n ? this.postsIn(title) : 0, faces: faces.join(""), onTap: () => {
      this.noteReset();
      this.go(() => this.notesView(title), "讀取貼文…");
    } };
  }
  /** 哪些串流可以看這部片：開 streamap.cc 上這部片的那一頁（認不出是哪一部就說查不到，不用片名猜） */
  async openStream(title: string, release?: string): Promise<void> {
    const url = await Promise.race([streamUrl(title, release).catch(() => ""), sleep(9000).then(() => "")]);
    if (url) Safari.open(url); else await this.ui.toast("認不出這部片在串流資料庫裡是哪一部，沒辦法帶你過去");
  }
  /** 進選片頁（回報資料）：確認這部片是 TMDB 的哪一部，類別、海報、評分照那一部。每一種電影頁都要有這個入口 */
  openReport(title: string, rep: { genres: string[]; en?: string; release?: string }, hasPoster: boolean, hasRatings: boolean, cur?: { poster: string; rate: string }) {
    const codes = rep.genres.map((nm) => (GENRE_LIST.find((g) => g.label === nm) || { code: 0 }).code).filter(Boolean);
    this.genreResetState();
    this.genreStep1 = true; this.genreCur = cur || null;
    this.go(() => this.genreReportView(title, codes, rep.en || "", rep.release || "", hasPoster, hasRatings), "讀取中…");
  }
  aboutShutFor = ""; // 哪一部片的劇情簡介被收合了（預設展開）
  /** 劇情簡介：預設全部顯示（全文和導演、演員、監製、編劇，名字可以點）；長的可以點「收合簡介」只留三行 */
  aboutSection(title: string, about: AboutOut, hint: string, lead = "", links?: Record<string, string>): string {
    if (!about.text && !about.credits && !lead) return "";
    const long = about.text.length > 90 || (!!about.text && !!about.credits);
    const open = !long || this.aboutShutFor !== communityKey(title);
    return (
      <Section title={about.text ? "劇情簡介" : lead ? "關於這部片" : "導演與演員"} hint={open ? hint : undefined} hintLinks={links}>
        {/* 管理員補的一行說明（互動式電影有幾種結局之類）：放在簡介最前面，不跟著收合 */}
        {lead ? <p class="about-lead">{esc(lead)}</p> : null}
        <div class={"about" + (open ? "" : " clamp")}>
          {this.aboutBody(about, communityKey(title))}
        </div>
        {long ? <button class="about-more" onTap={() => { this.aboutShutFor = open ? communityKey(title) : ""; }}>{open ? "收合簡介 ▴" : "展開簡介 ▾"}</button> : null}
      </Section>
    );
  }

  // ── 場次 ──
  async timesView(c: Cinema, date: string, m: Movie, r: { booking: string; sourceUrl: string; address: string }): Promise<string> {
    this.pageRoute = this.timesLink(c, date, m.title).replace(/^.*?\/s\?/, "");
    const hint = this.sharedHint && this.sharedHint.at === `t|${c.id}|${date}|${communityKey(m.title)}` ? this.sharedHint.text : "";
    const isToday = date === todayTPE();
    const now = nowHM();
    const x = await this.extras(m.title, undefined, undefined, m.release); // 官網來源的片帶著伺服器認出的上映日：歷年資料才對得到同一部
    // 劇情簡介：跟「依電影找場次」的電影頁同一份（場次通的電影頁）。先找出這部片在場次通的那一頁；讀太久就先畫場次，讀好再補上
    const tw = (await loadMovies().catch(() => [] as TwMovie[])).find((t) => communityKey(t.title) === communityKey(m.title));
    const dayJob = tw ? movieDay(tw.slug, undefined).catch(() => null) : Promise.resolve(null);
    const day = await Promise.race([dayJob, sleep(this.rerendering ? 0 : 1200).then(() => undefined)]);
    if (day === undefined) this.late = [dayJob];
    // 場次通沒有這部片：看歷年資料（已下檔的片），再看伺服器替官網來源認出的那一部
    const yrIntro = day || !m.release ? null : await loadIntro(m.title, m.release).catch(() => null);
    const bonus = await this.bonusRow(date);
    const aboutBase: AboutIn | null = day || (yrIntro && (yrIntro.intro || yrIntro.director || yrIntro.cast) ? yrIntro : null) || officialAbout(m.title);
    // 都沒有簡介本文：上映中的片用資料流程照同一個認定拿的（跟電影頁同一份）
    const introAlt = !(aboutBase && aboutBase.intro) ? await Promise.race([introNow(m.title, m.release || undefined).catch(() => null), sleep(this.rerendering ? 0 : 1200).then(() => null)]) : null;
    const about = movieAbout(aboutWith(introAlt ? { ...(aboutBase || {}), intro: introAlt.intro, lang: introAlt.lang } : aboutBase, day ? await moviePeople(m.title, m.release || undefined) : null));
    const aboutTmdb = (!day || introAlt) && (about.text || about.credits) ? await Promise.race([tmdbMovieUrl(m.title, m.release || undefined).catch(() => ""), sleep(1500).then(() => "")]) : "";
    return (
      <Page title={m.title} subtitle={`${c.name}｜${dateLabel(date)}`} ptr onBack={() => this.back()}>
        {cinemaSourceWarn(c.id) ? <Note kind="warn" text={cinemaSourceWarn(c.id)} /> : null}
        {/* 海報區跟「依電影找場次」的電影頁用同一份資料、同一個排法（英文片名、類別、片長｜分級、上映日）：同一部片從哪裡點進來看到的都一樣 */}
        {this.hero(x, m.title, this.infoLines({
          title: m.title, orig: tw ? tw.en : "", genres: x.genres,
          runtime: runtimeLabel(m.title, m.release || (tw ? tw.release : "") || undefined, m.runtime), rating: m.rating || (tw ? tw.rating : "") || "",
          show: [{ t: tw ? releaseLabel(m.release || tw.release || releaseOf(m.title)) : m.release ? releaseLabel(m.release) : "", nw: true }],
        }), undefined, { genres: x.genres, en: tw ? tw.en : "", release: m.release || (tw ? tw.release : "") || releaseOf(m.title) }, { share: () => this.shareTimes(c, date, m.title), noCard: true })}
        {hint ? <Note text={hint} /> : null}
        {/* 這一頁只有這間影城、這一天的場次：標題寫清楚是哪間、哪天；這部片在其他影城也有演的話，旁邊一個小入口去看全部 */}
        {bonus}
        <div class="tv-head">
          <b>{esc(`${c.name}・${dateLabel(date)}`)}</b>
          {tw ? <button onTap={() => this.go(() => this.movieView(tw, date), `讀取《${tw.title}》的放映影城…`)}>看其他影城 ›</button> : null}
        </div>
        {m.versions.map((v, vi) => (
          <section class="sec">
            {vi === 0 ? this.repHead(tidyLabel(v.label), `回報《${m.title}》在${c.name}的場次有誤`, () => {
              this.showRep = { by: "film", title: c.name, scope: "", rows: [{ id: m.title, name: m.title, date, url: r.sourceUrl || c.url, versions: m.versions.map((x) => ({ label: x.label, times: [...x.times].sort(byShowtime) })) }], pick: [], why: "", text: "" };
              this.go(() => this.showReportView());
            }, verLabel(v.label)) : <h2 class="sec-title">{verLabel(v.label)}</h2>}
            <div class="group">
            <Chips>
              {[...v.times].sort(byShowtime).map((t) => {
                const past = isToday && t <= now && !lateIsTonight(c.source, t);
                const end = m.runtime ? fmt(new Date(tpeDate(date, t).getTime() + (m.runtime + this.settings.ads) * 6e4)).slice(-5) : "";
                return (
                  <Chip
                    label={t}
                    sub={past ? "已開演" : isLate(t) ? "凌晨場" : end ? `→ ${end}` : ""}
                    muted={past}
                    warn={isLate(t)}
                    onTap={() => {
                      this.runtime = m.runtime;
                      this.seat = hallOf(v.label); // 來源有標影廳就先帶入，可再修改
                      this.go(() =>
                        this.confirmView({ cinema: c, address: r.address || c.address || "", booking: r.booking, sourceUrl: r.sourceUrl, date, movie: m, version: v, time: t })
                      );
                    }}
                  />
                );
              })}
            </Chips>
            </div>
          </section>
        ))}
        {(about.text || about.credits) && !comboIs(m.title) ? (
          <Section title="劇情簡介" hint={day && !introAlt ? "簡介來自場次通。" : "簡介來自 TMDB。"} hintLinks={day && tw && !introAlt ? { 場次通: twMovieUrl(tw.slug) } : { TMDB: aboutTmdb }}>
            {this.aboutBody(about, communityKey(m.title))}
          </Section>
        ) : null}
      </Page>
    );
  }

  // ── 確認 ──
  start(p: Pick): Date {
    // 凌晨場：場次通放在實際日期那天；其他來源放在前一個營業日，實際日期要 +1 天
    return tpeDate(showDay(p.cinema.source, p.date, p.time), p.time);
  }
  end(p: Pick): Date {
    return new Date(this.start(p).getTime() + ((this.runtime || 120) + this.settings.ads) * 6e4);
  }

  async confirmView(p: Pick): Promise<string> {
    // 來源沒給片長：先查 TMDB／開眼（最多等 2.5 秒），查到就直接帶入
    if (!this.runtime && !p.movie.runtime) {
      this.late = [];
      await this.fillRuntime(p.movie as any);
      if (p.movie.runtime) this.runtime = p.movie.runtime;
    }
    if (!this.seatData) this.seatData = await Promise.race([loadSeats().catch(() => null), sleep(1500).then(() => null)]);
    const tip = seatTips(this.seatData, p.cinema, this.seat, p.version.label);
    const tipLine = tip.hit.length ? `💡 建議 ${seatRowLabel(tip.hit[0].r)}（${tip.hit[0].h}${/^2D/.test(tip.hit[0].f) ? "" : " " + tip.hit[0].f}）` : tip.halls.length ? `💡 這間有 ${tip.halls.length} 個廳的座位建議` : "";
    return (
      <Page title="確認行程" subtitle="點選項目可以修改" onBack={() => this.back()}>
        <Section>
          <Item icon="🎬" title={p.movie.title} subtitle={tidyLabel(p.version.label)} />
          {p.address ? this.addressItem(p.cinema.name, p.address, cinemaLabel(p.cinema.name)) : <Item icon="📍" title={cinemaLabel(p.cinema.name)} />}
          <Item icon="🕒" title={fmt(this.start(p))} subtitle={`預計 ${fmt(this.end(p)).slice(-5)} 散場`} />
        </Section>
        {isLate(p.time) ? <Note kind="warn" text={showDay(p.cinema.source, p.date, p.time) !== p.date ? "凌晨場：已自動算到隔天日期，請再核對電影票。" : "凌晨場：請核對日期，這場是在這一天的凌晨開演。"} /> : null}
        <Section title="可調整">
          <Item
            icon="⏱"
            title="片長"
            subtitle={
              this.runtime
                ? `${this.runtime} 分鐘` + (p.movie.runtimeFrom && this.runtime === p.movie.runtime ? `（取自 ${p.movie.runtimeFrom}，請核對）` : "")
                : "來源沒有提供，請輸入（未填以 120 分鐘計）"
            }
            right="修改"
            onTap={() => this.go(() => this.runtimeView())}
          />
          <Item icon="⏱" title="片前預留時間" subtitle={`${this.settings.ads} 分鐘（廣告和預告片）`} steps={{ list: AD_STEPS.map(String), now: String(this.settings.ads) }} chevron={false} onTap={() => this.cycleAds()} />
          <Item icon="💺" title="影廳／座位" subtitle={[this.seat ? this.seat + (seatList(this.seat).length > 1 ? `（${seatList(this.seat).length} 個座位）` : "") : "未填（選填）", tipLine].filter(Boolean).join("\n")} right="修改" onTap={() => { this.seatAll = false; this.go(() => this.seatView(p)); }} />
          {IS_WEB ? null : <Item icon="📅" title="行事曆" subtitle={this.calendarName} right="更換" onTap={() => this.go(() => this.calendarView())} />}
        </Section>
        {((ev) => <Fragment>
          <Button label={webIOS() ? "✓ 加入 Apple 行事曆" : "✓ 加入行事曆"} link={ev ? icsLink(ev) : undefined} onTap={() => this.save(p)} />
          {ev ? <Button label="加入 Google 日曆" kind="secondary" link={googleLink(ev)} onTap={() => this.save(p, true)} /> : null}
          {ev ? <p class="hint">{webIOS() ? "Apple 行事曆會打開這一場的行程，按「加入行事曆」就存進去" : "會下載行事曆檔（.ics），打開就能匯入"}；Google 日曆可以先改內容再儲存。</p> : null}
        </Fragment>)(IS_WEB ? this.calEvent(p, this.start(p), this.end(p)) : null)}
        {this.bookingButtons(p)}
        <Button label="分享這場給朋友" kind="secondary" onTap={() => this.share(p)} />
      </Page>
    );
  }

  // ── 網頁版：加到主畫面 ──
  /** 意見回饋記哪一種：Google Play 的 Android App／從主畫面開的網頁版／瀏覽器 */
  feedbackPlat(): string { return (globalThis as any).__twa ? "android-app" : this.isStandalone() ? "web-app" : "web"; }
  /** 已經是從主畫面開啟的（獨立視窗，沒有瀏覽器的網址列） */
  /** 手機或平板（桌面瀏覽器不主動跳「加到主畫面」那一頁；首頁那一條提醒照舊） */
  isPhone(): boolean {
    const w = globalThis as any, ua = String(w.navigator?.userAgent || "");
    return /iPhone|iPad|iPod|Android/.test(ua) || (/Macintosh/.test(ua) && (w.navigator?.maxTouchPoints || 0) > 1);
  }
  isStandalone(): boolean {
    if (!IS_WEB) return false;
    const w = globalThis as any;
    if (w.__twa || w.__shell) return true; // Android 版、iOS App（App 本身就是裝好的）
    try {
      return !!(w.navigator?.standalone || w.matchMedia?.("(display-mode: standalone)").matches);
    } catch (_) {
      return false;
    }
  }
  /** 首頁最下面的入口：已經從主畫面開啟就不顯示 */
  installEntry(): string {
    if (!IS_WEB || this.isStandalone()) return "";
    return (
      <Section>
        <Item icon="📲" title="加到主畫面" subtitle="像 App 一樣從主畫面開啟，看圖示教學" onTap={() => this.go(() => this.installView())} />
      </Section>
    );
  }
  /** 圖示教學：依瀏覽器給對應的步驟。Android／電腦的 Chrome 有安裝事件時，直接給一顆安裝按鈕 */
  installView(welcome: boolean | "login" = false): string {
    const w = globalThis as any;
    const ua = String(w.navigator?.userAgent || "");
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (w.navigator?.maxTouchPoints || 0) > 1); // iPadOS 會自稱 Mac
    const iosOther = ios && /CriOS|FxiOS|EdgiOS|Line\/|FBAN|FBAV|Instagram/.test(ua); // iPhone 上的 Chrome、Firefox、App 內建瀏覽器
    const android = /Android/.test(ua);
    const prompt = w.__installPrompt;
    const done = this.isStandalone() || w.__installed;
    const install = async () => {
    try {
        await prompt.prompt();
        const r = await prompt.userChoice;
        w.__installPrompt = null;
        if (r && r.outcome === "accepted") w.__installed = true;
      } catch (_) {}
    };
    let body: string;
    if (done) {
      body = <Note text="✅ 已經加到主畫面了。之後從主畫面的「片刻」圖示開啟就可以。" />;
    } else if (prompt) {
      body = (
        <>
          <Button label="📲 安裝到主畫面" onTap={install} />
          <Note text="按下後瀏覽器會跳出確認視窗，選「安裝」。裝好後會多一個「片刻」圖示，開起來沒有網址列，像一般的 App。" />
        </>
      );
    } else if (ios && !iosOther) {
      body = (
        <>
          <Steps items={[
            { icon: "share", title: "點「分享」按鈕", text: "Safari 下方工具列上，方框加向上箭頭的圖示。找不到的話先點「⋯」，再點「分享」。" },
            { icon: "plus", title: "往下滑，點「加入主畫面」", text: "選單裡方框加一個加號的那一項。" },
            { icon: "check", title: "點右上角的「加入」", text: "名稱可以維持「片刻」。" },
            { icon: "home", title: "從主畫面開啟", text: "主畫面會多一個「片刻」圖示，開起來沒有網址列，像一般的 App。" },
          ]} />
          <Note text="要用 Safari 才能加到主畫面。收藏影城等設定存在瀏覽器裡：從主畫面開啟的版本是另一份，要重新設一次；兩邊都登入同一個帳號的話會自動同步。" />
        </>
      );
    } else if (ios) {
      body = (
        <>
          <Steps items={[
            { icon: "share", title: "點「分享」按鈕", text: "網址列旁邊，方框加向上箭頭的圖示。" },
            { icon: "plus", title: "點「加入主畫面」", text: "選單裡沒有這一項的話，請改用 Safari 開啟這個網址再加。" },
            { icon: "check", title: "點「加入」" },
          ]} />
          <Note text="你現在用的不是 Safari。在 LINE、Facebook 這類 App 裡打開的網頁通常不能加到主畫面，請先點「用瀏覽器開啟」。" />
        </>
      );
    } else if (android) {
      body = (
        <Steps items={[
          { icon: "vdots", title: "點右上角的「⋮」", text: "瀏覽器的選單。" },
          { icon: "plus", title: "點「加到主畫面」或「安裝應用程式」", text: "各家瀏覽器的說法略有不同。" },
          { icon: "check", title: "點「安裝」或「新增」" },
        ]} />
      );
    } else {
      body = (
        <Steps items={[
          { icon: "plus", title: "在網址列右邊找「安裝」圖示", text: "Chrome、Edge 會在網址列右邊出現一個安裝圖示；沒有的話從瀏覽器選單裡找「安裝片刻」。" },
          { icon: "check", title: "點「安裝」", text: "Safari（macOS）則是從「檔案」選單選「加入 Dock」。" },
        ]} />
      );
    }
    return (
      <Page title={welcome === "login" && !done ? "登入完成" : welcome && !done ? "歡迎使用片刻" : "加到主畫面"} subtitle={welcome === "login" && !done ? "接著加到主畫面" : welcome && !done ? "先花十秒加到主畫面" : "像 App 一樣從主畫面開啟"} onBack={() => this.back()}>
        {welcome === "login" && !done ? (
          <Section>
            <div class="nb-ask">
              <div class="nb-ico" aria-hidden="true">{emojiIcon("📲", 20) || "📲"}</div>
              <b>接著把片刻加到主畫面</b>
              <p>從主畫面的圖示開啟就像一般的 App，而且才能開啟通知（收藏的電影開賣、有人回覆或追蹤你）。{ios ? "主畫面的片刻是另一份：第一次打開要再登入一次，收藏、看過的片和設定會自動帶回來。" : ""}</p>
            </div>
          </Section>
        ) : welcome && !done ? (
          <Section>
            <div class="nb-ask">
              <div class="nb-ico" aria-hidden="true">{emojiIcon("📲", 20) || "📲"}</div>
              <b>建議先把片刻加到主畫面</b>
              <p>加了之後，從主畫面的圖示開啟就像一般的 App：沒有網址列、開得比較快，而且才能開啟通知（收藏的電影開賣、有人回覆你）。{ios ? "iPhone 規定要這樣才能收通知。" : ""}</p>
            </div>
          </Section>
        ) : null}
        {body}
        {welcome && !done ? <Section><div class="nt-form"><Button label={welcome === "login" ? "先不用" : "先不用，直接開始用"} kind="secondary" onTap={() => this.back()} /></div></Section> : null}
      </Page>
    );
  }

  /** 版本狀態：已是最新版／有新版（捷徑每次執行都會下載最新版，重新執行就會更新） */
  /** 設定頁最下面：版本號（點一下複製）；已是最新版就接在同一行，有新版才另外列出更新方法 */
  async versionLine(): Promise<string> {
    if (IS_WEB && Date.now() - this.latestAt > 60e3) { this.latest = this.checkVersion(); this.latestAt = Date.now(); }
    const r = await Promise.race([this.latest, sleep(1500).then(() => undefined)]);
    const ok = !!(r && r.isLatest);
    const av = String((globalThis as any).__twaVer || ""); // Android 版才有：App 自己的版本號（跟網頁的版本分開算）
    // 網頁版複製時多附一行權限狀態（只有 twa／通知／位置這幾個狀態字），回報問題時一起貼上比較好查。
    // 畫這一行的時候就先算好：複製要在點擊的當下做，等查完權限才複製 iPhone 會擋
    let diag = "";
    try { const f = (globalThis as any).__diag; if (IS_WEB && f) diag = String(await Promise.race([f(), sleep(800).then(() => "")])); } catch (_) {}
    return (
      <p class="note version" onTap={async () => {
        Pasteboard.copy(`版本 ${APP_VERSION}${av ? `・Android ${av}` : ""}${diag ? `\n${diag}` : ""}`);
        await this.ui.toast("已複製版本號");
      }}>
        {`版本 ${APP_VERSION}`}{av ? `・Android ${av}` : ""}{ok ? "・已是最新版" : ""}（點一下複製）
      </p>
    ) + (ok ? "" : await this.versionNote());
  }
  async versionNote(): Promise<string> {
    // 網頁版開著不關很常見：每次畫到這裡，超過一分鐘就重新問一次，顯示的才是現在的狀況
    if (IS_WEB && Date.now() - this.latestAt > 60e3) {
      this.latest = this.checkVersion();
      this.latestAt = Date.now();
    }
    const r = await Promise.race([this.latest, sleep(1500).then(() => undefined)]);
    if (r === undefined) return "";
    if (IS_WEB) {
      if (!r) return <Note text="（無法確認是否為最新版：連不到網站）" />;
      if (r.isLatest) return <Note text="✅ 已是最新版" />;
      return (
        <>
          <Note kind="warn" text={`🆕 有新版 ${r.latest}（你現在開的是 ${APP_VERSION}）`} />
          <Button label="重新整理以更新" kind="secondary" onTap={() => { const G = globalThis as any; if (G.__reloadKeep) G.__reloadKeep(); else G.location.reload(); }} />
        </>
      );
    }
    if (!r) return <Note text="（無法確認是否為最新版：讀不到 GitHub）" />;
    if (r.isLatest) return <Note text="✅ 已是最新版" />;
    return <Note kind="warn" text={`🆕 有新版 ${r.latest}：關閉後重新執行捷徑就會更新（GitHub 約有 5 分鐘延遲）。如果是匯入 .scriptable 檔安裝的，請改用捷徑才會自動更新。`} />;
  }

  /** 以瀏覽器訂票／以 App 訂票 */
  bookingButtons(p: Pick): string {
    const app = cinemaApp(p.cinema);
    return (
      <>
        <Button label="🌐 以瀏覽器訂票" kind="secondary" onTap={async () => Safari.open(await bookingUrl(p))} />
        {app ? (
          <>
            <Button label={`📱 以 App 訂票（${app.name}）`} kind="secondary" onTap={() => Safari.open(app.url)} />
            <Note text={`會打開 App Store 的「${app.name}」頁面：已安裝的話點「打開」就進 App，沒安裝可以直接下載。`} />
          </>
        ) : (
          <Note text="這間影城沒有官方 App，請用瀏覽器訂票。" />
        )}
      </>
    );
  }

  runtimeView(): string {
    return (
      <Page title="片長" onBack={() => this.back()}>
        <Note text="請依官網或電影票輸入正片分鐘數。" />
        <input class="field" name="v" type="number" inputmode="numeric" value={this.runtime || ""} placeholder="例如 120" autofocus />
        <Button
          label="確定"
          enter
          onTap={(v) => {
            const n = Math.round(Number(v.v));
            if (!(n > 0 && n < 600)) throw new Error("片長請輸入 1～599 的整數");
            this.runtime = n;
            this.back();
          }}
        />
      </Page>
    );
  }

  seatView(p?: Pick, o?: { value: string; done: (s: string) => void; note: string }): string {
    const tip = p ? seatTips(this.seatData, p.cinema, this.seat, p.version.label) : { halls: [], hit: [] };
    const d = this.seatData;
    // 這一場對得上的廳排最前面；點一廳把影廳帶進輸入框（座位再自己補）
    // 預設只顯示這場對到的廳，其他廳收在「顯示全部」裡（不要用 h 當變數名：JSX 的 h 會被蓋掉）
    const rest = tip.halls.filter((x) => tip.hit.indexOf(x) < 0);
    const halls = this.seatAll || !tip.hit.length ? tip.hit.concat(this.seatAll ? rest : []) : tip.hit;
    return (
      <Page title="影廳／座位" onBack={() => this.back()}>
        <Note text={o ? o.note : "選填，會寫進行程備註。例如：7 廳 H排7-8號（會拆成 H排7號、H排8號）。"} />
        <input class="field" name="v" value={o ? o.value : this.seat} placeholder="影廳與座位" autofocus />
        <Button
          label="確定"
          enter
          onTap={(v) => {
            const s = seatTidy(String(v.v || ""));
            if (o) o.done(s); else this.seat = s;
            this.back();
          }}
        />
        {tip.halls.length && d ? (
          <section class="sec">
            <h2 class="sec-title">座位建議</h2>
            <div class="group">
              {halls.map((x) => (
                <Item title={x.h + (/^2D/.test(x.f) ? "" : `・${x.f}`)} subtitle={[x.hn, x.sn].filter(Boolean).join("；")} badge={tip.hit.indexOf(x) >= 0 ? "這場" : undefined} right={seatRowLabel(x.r)} chevron={false} onTap={(v) => { this.seat = seatWithHall(String((v && v.v) ?? this.seat), x.h); }} />
              ))}
              {rest.length && !this.seatAll ? <Item title={tip.hit.length ? `顯示其他 ${rest.length} 個廳` : `顯示這間 ${rest.length} 個廳的建議`} accent chevron={false} onTap={() => { this.seatAll = true; }} /> : null}
            </div>
            <p class="hint">點一廳帶入影廳，已經填的座位會留著。資料來源：<a class="hlink" href={d.src} target="_blank" rel="noopener">{esc(d.author)}〈{esc(d.title)}〉</a>（<a class="hlink" href={d.licenseUrl} target="_blank" rel="noopener">{esc(d.license)}</a>）。作者偏好坐稍前排、讓畫面填滿視野，僅供參考。</p>
          </section>
        ) : null}
      </Page>
    );
  }

  async save(p: Pick, google = false) {
    if (!this.runtime && !IS_WEB) return this.go(() => this.runtimeView()); // 網頁版按的是連結，行事曆檔已經開了（沒填片長以 120 分鐘計，確認頁有寫）
    const cal = await currentCalendar(this.settings);
    const start = this.start(p);
    const end = this.end(p);
    const dup = (await CalendarEvent.between(new Date(start.getTime() - 6e4), new Date(start.getTime() + 6e4), [cal])).find((e) => e.title === p.movie.title || e.title === `《${p.movie.title}》`); // 兩種名稱都算（改過設定之前加的也認得）
    if (dup) return this.go(() => this.dupView(p, cal));
    this.write(p, cal, start, end, google);
  }

  dupView(p: Pick, cal: Calendar): string {
    return (
      <Page title="已經有這場了" onBack={() => this.back()}>
        <Empty icon="📅" text={`${p.movie.title}\n${fmt(this.start(p))}\n已在「${cal.title}」裡`} />
        <Button label="還是加入" kind="danger" onTap={() => this.write(p, cal, this.start(p), this.end(p))} />
        <Button label="不要重複" kind="secondary" onTap={() => this.back()} />
      </Page>
    );
  }

  /** google：網頁版改開 Google 日曆的新增活動頁，不產生行事曆檔 */
  /** 這一場要寫進行事曆的內容（網頁版確認頁先做好連結，加入時用同一份） */
  calEvent(p: Pick, start: Date, end: Date): CalendarEvent {
    const maps = mapsUrl(p.cinema.name, p.address, this.settings.maps, true);
    const ev = new CalendarEvent();
    ev.title = calEventTitle(p.movie.title, this.settings);
    ev.startDate = start;
    ev.endDate = end;
    ev.location = [cinemaLabel(p.cinema.name), p.address].filter(Boolean).join(" ");
    ev.notes = [
      `影城：${cinemaLabel(p.cinema.name)}`,
      p.address ? `地址：${p.address}` : "",
      `版本：${p.version.label}`,
      `影廳／座位：${this.seat || "未填"}`,
      `正片：${this.runtime ? this.runtime + " 分鐘" : "未填（以 120 分鐘計）"}；廣告預告：${this.settings.ads} 分鐘`,
      `預計散場：${fmt(end)}`,
      `導航：${maps}`,
      p.booking ? `訂票／官方：${p.booking}` : "",
      `場次來源：${p.sourceUrl}`,
    ]
      .filter(Boolean)
      .join("\n");
    return ev;
  }

  /** google：網頁版用的是 Google 日曆（連結已經由按鈕打開，這裡只記錄、換到完成頁） */
  write(p: Pick, cal: Calendar, start: Date, end: Date, google = false) {
    const ev = this.calEvent(p, start, end);
    ev.calendar = cal;
    if (!IS_WEB) ev.save(); // 網頁版：按鈕本身就是行事曆檔／Google 日曆的連結
    addWatchPlan(this.settings, { t: p.movie.title, s: start.getTime(), e: end.getTime(), c: p.cinema.name }); // 散場後提醒記下這一場
    saveSettings(this.settings);
    this.go(() => this.doneView(p, ev, cal, google));
  }

  doneView(p: Pick, ev: CalendarEvent, cal: Calendar, google = false): string {
    // 網頁版三種：Google 日曆（開新增活動頁）、iPhone（打開行事曆檔，跳出加入畫面）、其他（下載 .ics 檔）；按鈕都是真正的連結
    const ios = webIOS();
    const web = !IS_WEB ? null : google
      ? { title: "已開啟 Google 日曆", ok: "已開啟 Google 日曆的新增畫面", hint: "在 Google 日曆按「儲存」才會加入；沒有出現的話按「再開一次」。", again: "再開一次 Google 日曆", alt: ios ? "改加到 Apple 行事曆" : "改下載行事曆檔（.ics）" }
      : ios
        ? { title: "加入 Apple 行事曆", ok: "已打開這一場的行程", hint: "在跳出的畫面按「加入行事曆」才會存進去；沒有出現的話按「再打開一次」。行程已附開演前 30 分鐘提醒。", again: "再打開一次", alt: "改加到 Google 日曆" }
        : { title: "已產生行事曆檔", ok: "行事曆檔已下載", hint: "打開剛下載的 .ics 檔就能加入手機或電腦的行事曆；行程已附開演前 30 分鐘提醒。", again: "再下載一次行事曆檔", alt: "改加到 Google 日曆" };
    return (
      <Page title={web ? web.title : "已加入行事曆"} subtitle={web ? "" : cal.title}>
        {/* 場次摘要和接下來的動作放同一張卡：不用大圖示撐高，一打開就看得到按鈕 */}
        <Section hint={web ? web.hint : "Scriptable 無法直接設定提醒，打開行程後可在「提示」加上開演前 30 分鐘。"}>
          <div class="done-hd">
            <div class="done-ok">{lucide("circle-check", 18, "lead")}{web ? web.ok : `已加入「${esc(cal.title)}」`}</div>
            <div class="done-t">{esc(p.movie.title)}</div>
            <div class="done-l">{esc(`${fmt(ev.startDate)} → ${fmt(ev.endDate).slice(-5)}`)}</div>
            <div class="done-l">{esc(`${cinemaLabel(p.cinema.name)}${this.seat ? "｜" + this.seat : ""}`)}</div>
          </div>
          {web ? <Item icon="📅" title={web.again} accent link={google ? googleLink(ev) : icsLink(ev)} onTap={() => {}} /> : <Item icon="🔔" title="打開行程，加提醒" accent onTap={async () => { await ev.presentEdit(); }} />}
          {web && !google ? ((l) => (l ? <Item icon="🧭" title="沒跳出來？用 Safari 打開" accent link={l} onTap={() => {}} /> : null))(icsSafariLink(ev)) : null}
          {web ? <Item icon="🔁" title={web.alt} accent link={google ? icsLink(ev) : googleLink(ev)} onTap={() => {}} /> : null}
          <Item icon="📤" title="分享這場給朋友" accent onTap={() => this.share(p)} />
          {IS_WEB ? <Item icon="🎟" title="下載紀念票" subtitle="僅供收藏，不能代替正式票券" accent onTap={() => this.openStub(this.stubOfPick(p))} /> : null}
        </Section>
        {this.settings.afterOff || !this.sync() ? null : <p class="hint">看完後，首頁會提醒你記下這一場。</p>}
        {this.bookingButtons(p)}
        <Button label="再新增一部" onTap={() => this.home()} />
      </Page>
    );
  }

  // ── 徽章（src/badge.ts；算片數在伺服器）──
  badgeMem: { at: number; acct: string; data: BadgeData } | null = null;
  badgeJob: Promise<BadgeData> | null = null;
  badgeUp = ""; // 剛拿到、要跳出來的那一枚
  badgeUpAnim = false;
  /** 自己的徽章。force = 剛發文，重新算 */
  badges(force = false): Promise<BadgeData> {
    const acct = this.meAcct() || "";
    if (!force && this.badgeMem && this.badgeMem.acct === acct && Date.now() - this.badgeMem.at < 300e3) return Promise.resolve(this.badgeMem.data);
    if (this.badgeJob && !force) return this.badgeJob;
    const job = social<BadgeData>("badges").then((d) => {
      this.badgeMem = { at: Date.now(), acct, data: d }; this.monthMem = null;
      // 有還沒跳過的：跳最高的那一枚（以前寫的貼文也算，一次補上好幾枚時不要連跳好幾張）
      if (IS_WEB && d.nu.length && !this.badgeUp && badgeOf(d.nu[d.nu.length - 1])) { this.badgeUp = d.nu[d.nu.length - 1]; this.badgeUpAnim = true; this.meMem = null; }
      return d;
    });
    this.badgeJob = job;
    job.catch(() => undefined).then(() => { if (this.badgeJob === job) this.badgeJob = null; });
    return job;
  }
  /** 發文之後在背景看有沒有拿到新的徽章，有就跳出來 */
  badgeCheck(): void {
    if (!IS_WEB || !signedIn()) return;
    this.badges(true).then((d) => { if (d.nu.length) return this.redrawSoon(); }).catch(() => undefined);
  }
  moonLeft(d: BadgeData): number { return Math.max(1, 5 - d.n); }
  /** 暱稱旁邊的徽章（最多一枚；伺服器決定是哪一枚） */
  badgeMark(u?: { bg?: string } | null): string {
    const b = u && badgeOf(u.bg);
    return b ? <i class="ic-em bdg-m" role="img" aria-label={`徽章：${b.name}${monthBadge(b.id) ? `，${b.how}` : ""}`}>{badgeSvg(b.id, true)}</i> : "";
  }
  /** 暱稱＋徽章：暱稱太長只截暱稱，徽章留著 */
  nameMark(name: string, u?: { bg?: string } | null): string {
    const m = this.badgeMark(u);
    return m ? <span class="nm-b"><span>{esc(name)}</span><i>{m}</i></span> : esc(name);
  }
  /** 我的個人頁：徽章那一塊（拿到的、還差幾部），點開看怎麼拿 */
  async badgeRow(): Promise<string> {
    if (!IS_WEB) return "";
    const job = this.badges();
    let d = await Promise.race([job.catch(() => null), sleep(this.badgeMem ? 0 : 700).then(() => null)]);
    if (!d) { d = this.badgeMem ? this.badgeMem.data : null; if (this.badgeJob) this.late.push(job); }
    if (!d) return "";
    this.badgeTip();
    const got = d.got, n = d.n;
    return (
      <Section title="徽章">
        <button class="bdg-row tap" aria-label="徽章，看怎麼拿" onTap={() => { useEvent("badge"); this.go(() => this.badgesView(), "讀取徽章…"); }}>
          {BADGES.map((b) => { const on = got.indexOf(b.id) >= 0; return <span class={"bdg-i" + (on ? "" : " off")}>{badgeSvg(b.id)}<span class="bdg-t"><b>{b.name}</b><span>{on ? "已拿到" : b.need > 1 ? `寫了 ${Math.min(n, b.need)}／${b.need} 部` : "還沒寫"}</span></span></span>; })}
        </button>
        {this.monthRow(d.mon)}
      </Section>
    );
  }
  /** 徽章頁：每一枚怎麼拿、還差幾部、換到什麼；暱稱旁邊要放哪一枚（點了就存） */
  async badgesView(): Promise<string> {
    let d: BadgeData | null = null;
    try { d = await this.badges(); } catch (_) {}
    if (!d) return <Page title="徽章" onBack={() => this.back()}><Section><Note kind="warn" text="徽章暫時讀不到，等一下再打開看看。" /></Section></Page>;
    const x = d, me = this.meNow(), named = !!(me && me.user);
    const set = (show: string) => async () => {
      if (x.show === show) return;
      try { await social("badge-set", { show }); x.show = show; this.meMem = null; this.feedMem = this.postsMem = null; } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    return (
      <Page title="徽章" subtitle={`寫過 ${x.n} 部片`} onBack={() => this.back()}>
        <Section hint={BADGE_RULE}>
          {BADGES.map((b) => {
            const on = x.got.indexOf(b.id) >= 0;
            return (
              <div class={"bdg-c" + (on ? "" : " off")}>
                {badgeSvg(b.id)}
                <div>
                  <b>{b.name}</b>
                  <span>{on ? `${b.how}${x.gat[b.id] ? `・${this.dayShort(x.gat[b.id])} 拿到` : ""}` : b.need > 1 ? `${b.how}，還差 ${b.need - Math.min(x.n, b.need - 1)} 部` : b.how}</span>
                  {!on && b.need > 1 ? <i class="bdg-p" role="img" aria-label={`${x.n}／${b.need}`}><i style={`width:${Math.round((Math.min(x.n, b.need) / b.need) * 100)}%`} /></i> : null}
                  {b.get ? <span>{on ? "可以用：" : "拿到後可以用："}{b.get}</span> : null}
                </div>
              </div>
            );
          })}
        </Section>
        {x.mon || (x.mgot && x.mgot.length) ? (
          <Section title="每月限定">
            {this.monthRow(x.mon)}
            {x.mgot && x.mgot.some((g) => !(x.mon && g.id === `m${x.mon.m}:${x.mon.th}`)) ? <div class="bdg-row mon-got">{x.mgot.slice().reverse().filter((g) => badgeOf(g.id) && !(x.mon && g.id === `m${x.mon.m}:${x.mon.th}`)).map((g) => { const b = badgeOf(g.id)!; return <button class="bdg-i tap" aria-label={`${b.name}，看雙片票`} onTap={() => this.go(() => this.duoView(g.id), "產生雙片票…")}>{badgeSvg(g.id)}<span class="bdg-t"><b>{b.name}</b><span>{Number(g.id.slice(6, 8))} 月・雙片票</span></span></button>; })}</div> : null}
          </Section>
        ) : null}
        {x.five.length ? <Section><Item icon="🎟" title="前五部連票" subtitle="你最先寫的五部片，做成一張圖" onTap={() => this.go(() => this.fiveView(), "產生前五部連票…")} /></Section> : null}
        {(x.got.length || (x.mgot && x.mgot.length)) && named ? (
          <Section title="放在暱稱旁邊" hint="貼文、留言和個人頁上，別人看得到你暱稱的地方都會有。">
            <Item title="最新拿到的" check={!x.show} accent={!x.show} chevron={false} onTap={set("")} />
            {BADGES.filter((b) => x.got.indexOf(b.id) >= 0).map((b) => <Item title={b.name} check={x.show === b.id} accent={x.show === b.id} chevron={false} onTap={set(b.id)} />)}
            {(x.mgot || []).filter((g) => badgeOf(g.id)).map((g) => <Item title={badgeOf(g.id)!.name} subtitle={badgeOf(g.id)!.how} check={x.show === g.id} accent={x.show === g.id} chevron={false} onTap={set(g.id)} />)}
            <Item title="不放" check={x.show === "off"} accent={x.show === "off"} chevron={false} onTap={set("off")} />
          </Section>
        ) : null}
      </Page>
    );
  }
  /** 拿到徽章時從下面升起來的那一張（畫在每一頁的最上層；留言面板、發文頁、確認框開著時先不跳） */
  badgeSheet(): string {
    const b = badgeOf(this.badgeUp);
    if (!b || !IS_WEB || this.fcEntry || this.postDraft || this.leaveAsk) return "";
    const anim = this.badgeUpAnim; this.badgeUpAnim = false;
    const close = () => {
      this.badgeUp = "";
      const d = this.badgeMem && this.badgeMem.data;
      if (d) d.nu = [];
      social("badge-set", { seen: BADGES.filter((x) => !d || d.got.indexOf(x.id) >= 0).map((x) => x.id).concat(((d && d.mgot) || []).map((x) => x.id)) }).catch(() => undefined);
    };
    const moon = b.id === "moon", mon = monthBadge(b.id), mf = mon ? ((this.badgeMem && this.badgeMem.data.mgot) || []).find((x) => x.id === b.id) : null;
    return (
      <>
        <div class="sh-bg" role="button" aria-label="關閉" onTap={close} />
        <div class={"sh bdg-up" + (anim ? " in" : "")} role="dialog" aria-modal="true" aria-label={`拿到徽章：${b.name}`}>
          <button class="sh-grab" aria-label="關閉" onTap={close}><i aria-hidden="true" /></button>
          <div class="bdg-uh">{badgeSvg(b.id)}<div><span>{mon ? `拿到 ${mon.m} 月限定` : "拿到徽章"}</span><b>{b.name}</b></div></div>
          {mon ? <p>{mf ? mf.f.map((x) => `《${esc(x.title)}》`).join("") : ""}讓你拿到這一枚。兩部片合成了一張雙片票。</p> : moon ? <>
            <p>你寫滿 5 部片了。現在多了三樣東西可以用：</p>
            <ul><li><b>午夜藍圖卡</b>分享電影、貼文時可以選深藍色的底</li><li><b>海報票</b>紀念票可以改用整張海報，印上星星和你的第一句</li><li><b>前五部連票</b>你最先寫的五部片，合成一張</li></ul>
          </> : <p>你寫下了第一則貼文，徽章會放在你的暱稱旁邊。寫滿 5 部片，還有下一枚「午夜藍」。</p>}
          <div class="bdg-ub">
            <button class="btn secondary" onTap={close}>先不要</button>
            <button class="btn primary" onTap={() => { close(); if (mon) this.go(() => this.duoView(b.id), "產生雙片票…"); else if (moon) this.go(() => this.fiveView(), "產生前五部連票…"); else this.go(() => this.badgesView(), "讀取徽章…"); }}>{mon ? "看我的雙片票" : moon ? "看我的連票" : "看我的徽章"}</button>
          </div>
        </div>
      </>
    );
  }
  /** 第一次在自己的個人頁看到徽章：示範（每台裝置一次；寫法照 peopleTip） */
  badgeTipDue = false;
  badgeTip(): void {
    const mon = !!this.settings.badgeTourSeen; // 徽章的示範看過了，下次打開才輪到每月主題的
    const seen = () => (mon ? this.settings.monthTourSeen || !(this.badgeMem && this.badgeMem.data.mon) : this.settings.badgeTourSeen);
    if (!IS_WEB || seen() || this.badgeTipDue || this.tourRan || this.badgeUp) return;
    this.badgeTipDue = true;
    const depth = this.stack.length, tab = this.tab;
    (globalThis as any).setTimeout(() => {
      this.badgeTipDue = false;
      const D = (globalThis as any).document;
      if (seen() || this.tourRan || this.badgeUp || this.stack.length !== depth || this.tab !== tab) return;
      const ae = D?.activeElement; if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) return;
      if (D?.querySelector(".dlg-wrap,.sh")) return;
      const start = (globalThis as any).__tour;
      if (typeof start !== "function" || !start(mon ? MONTH_TOUR : BADGE_TOUR)) return;
      this.tourRan = true;
      if (mon) this.settings.monthTourSeen = Date.now(); else this.settings.badgeTourSeen = Date.now();
      saveSettings(this.settings);
    }, 1200);
  }
  /** 圖卡現在用哪一種配色（徽章收回去就用回黑色） */
  async cardTone(): Promise<string> {
    if (!IS_WEB || !signedIn()) return "";
    const mine = MEMBER_TONES.find((x) => x[0] === this.settings.cardTone);
    if (mine) {
      if (!this.meNow()) await social<{ user: Profile | null; counts: SocialCounts; admin?: boolean }>("me").then((d) => { this.meMem = { at: Date.now(), data: d }; }).catch(() => undefined);
      return this.isMember() ? mine[0] : "";
    }
    if (this.settings.cardTone !== "moon") { this.badges().catch(() => undefined); return ""; }
    const d = await Promise.race([this.badges().catch(() => null), sleep(4000).then(() => null)]);
    return d && d.got.indexOf("moon") >= 0 ? "moon" : "";
  }
  /** 圖卡頁的配色那一排：黑色／午夜藍（還沒拿到的寫還差幾部） */
  tonePick(): string {
    const d = signedIn() && this.badgeMem ? this.badgeMem.data : null;
    const mem = signedIn() && this.isMember();
    if (!d && !mem) return "";
    const moon = !!d && d.got.indexOf("moon") >= 0, now = this.settings.cardTone, on = moon && now === "moon", mine = mem && MEMBER_TONES.some((x) => x[0] === now);
    const set = (t?: Settings["cardTone"]) => { if (t) this.settings.cardTone = t; else delete this.settings.cardTone; saveSettings(this.settings); };
    return (
      <div class="tone-r"><Chips>
        <Chip label="黑色" muted={on || mine} onTap={() => set()} />
        {mem ? MEMBER_TONES.map(([t, n]) => <Chip label={n} muted={now !== t} onTap={() => set(t)} />) : null}
        {d ? <Chip label={moon ? "午夜藍" : `午夜藍（再 ${this.moonLeft(d)} 部）`} muted={!on} onTap={async () => { if (moon) set("moon"); else await this.ui.toast(`寫滿 5 部片的貼文就能用午夜藍，還差 ${this.moonLeft(d)} 部`); }} /> : null}
      </Chips></div>
    );
  }
  /** 海報票要多印的：海報、自己的分數和貼文第一句（有雷的不印）、寫過的第幾部 */
  async posterTicket(title: string, bd: BadgeData): Promise<Partial<StubSpec>> {
    await dataReady();
    const k = dataKey(title), e = (await this.myEntry(k).catch(() => null)) || null;
    const [poster, notes, me] = await Promise.all([
      Promise.race([this.topPoster(e || ({ k, title } as DiaryEntry)).catch(() => ""), sleep(15000).then(() => "")]),
      loadNotes(title).catch(() => null), this.myName(),
    ]);
    const n = notes ? notes.notes.filter((x) => x.mine && !x.r && !x.del && !x.sp && x.x).sort((a, b) => b.at - a.at)[0] : null;
    const nth = bd.nth[k];
    return { kind: "poster", poster, s: e ? e.s : 0, say: n ? firstLine(n.x, notePlain) : "", nth: nth ? `${me ? `${me}寫過的` : "我寫過的"}第 ${nth} 部片` : "" };
  }
  async myName(): Promise<string> {
    const me = this.meNow();
    if (me) return me.user ? me.user.name : "";
    return social<{ user: Profile | null }>("me").then((r) => (r.user ? r.user.name : ""), () => "");
  }
  // ── 每月主題（web/month.js 決定哪個月是哪個主題、誰拿到；名單由 tools/month.mjs 排）──
  /** 「1 月主題：新年頭兩部」那一列（個人頁、徽章頁），點開看哪些片算 */
  monthRow(m?: MonthNow): string {
    const t = m && themeOf(m.th);
    if (!m || !t) return "";
    const no = Number(m.m.slice(5)), on = m.n >= m.need;
    return (
      <button class="bdg-i mon-row tap" onTap={() => { useEvent("month"); this.monthMax = NOW_PAGE; this.go(() => this.monthView(), "讀取主題…"); }}>
        {badgeSvg(`m${m.m}:${m.th}`)}
        <span class="bdg-t"><b>{no} 月主題：{t.name}</b><span>{m.soon ? `${no}/1 開始・寫 ${m.need} 部` : on ? "已拿到" : `寫了 ${m.n}／${m.need} 部・還有 ${m.left} 天`}</span></span>
        <i class="cv r chev" aria-hidden="true" />
      </button>
    );
  }
  monthMax = NOW_PAGE;
  monthMem: { at: number; acct: string; r: { mon: MonthNow | null; todo: { k: string; title: string; seen: string }[] } } | null = null;
  /** 主題頁：怎麼拿、寫了哪幾部、看過還沒寫的、上映中有哪些片算 */
  async monthView(): Promise<string> {
    const acct = this.meAcct() || "", mem = this.monthMem;
    let r = mem && mem.acct === acct && Date.now() - mem.at < 60e3 ? mem.r : null;
    if (!r) { try { r = await social<{ mon: MonthNow | null; todo: { k: string; title: string; seen: string }[] }>("month"); this.monthMem = { at: Date.now(), acct, r }; } catch (_) {} }
    const m = r && r.mon, t = m && themeOf(m.th);
    if (!r || !m || !t) return <Page title="每月主題" onBack={() => this.back()}><Section><Note kind="warn" text="每月主題暫時讀不到，等一下再打開看看。" /></Section></Page>;
    const no = Number(m.m.slice(5)), on = m.n >= m.need;
    const [set, movies] = await Promise.all([m.th === "start" ? null : loadTheme(m.th, m.m.slice(0, 4)), loadMovies().catch(() => [] as TwMovie[])]);
    const all = m.th === "start" || set ? movies.filter((x) => !comboIs(x.title) && (!set || themeHas(set, x.title))).sort((a, b) => (b.cinemaCount || 0) - (a.cinemaCount || 0)) : [];
    const rows = all.slice(0, this.monthMax);
    const names = [...r.todo.map((x) => x.title), ...rows.map((x) => x.title)];
    const jobs = names.map((n, i) => { const f = i < r!.todo.length ? null : rows[i - r!.todo.length]; return moviePoster(n, f?.slug, f?.en, f?.release || undefined, true).catch(() => ""); });
    const ps = await Promise.all(jobs.map((p) => Promise.race([p, sleep(this.rerendering ? 0 : 600).then(() => undefined)])));
    const late = jobs.filter((_, i) => ps[i] === undefined);
    if (late.length) this.late.push(Promise.all(late));
    const thumb = (i: number) => { const u = ps[i]; if (u === undefined) return { src: "", pending: true }; const src = posterSrc(u); if (src && src === u) cachePoster(u); return { src, url: u }; };
    return (
      <Page title={`${no} 月主題`} subtitle={t.name} onBack={() => this.back()}>
        <Section hint={(m.th === "start" ? "觀影日期要選這個月，在家看的也算。" : "什麼時候看的都可以，在家看的也算。") + MONTH_RULE}>
          <div class="bdg-c">
            {badgeSvg(`m${m.m}:${m.th}`)}
            <div>
              <b>{t.name}</b>
              <span>{t.how}，{no} 月寫 {m.need} 部</span>
              {m.soon ? null : <i class="bdg-p" role="img" aria-label={`${Math.min(m.n, m.need)}／${m.need}`}><i style={`width:${Math.round((Math.min(m.n, m.need) / m.need) * 100)}%`} /></i>}
              <span>{m.soon ? `${no}/1 開始` : on ? "已拿到" : `寫了 ${m.n}／${m.need} 部・還有 ${m.left} 天`}</span>
            </div>
          </div>
          {on ? <Item icon="🎟" title="雙片票" subtitle="讓你拿到徽章的兩部片，做成一張圖" onTap={() => this.go(() => this.duoView(`m${m.m}:${m.th}`), "產生雙片票…")} /> : null}
        </Section>
        {m.f.length ? <Section title="已經算進去">{m.f.map((x) => <Item title={x.title} onTap={() => this.go(() => this.entryView(x.title), "讀取我的紀錄…")} />)}</Section> : null}
        {r.todo.length ? <Section title="看過還沒寫">{r.todo.map((x, i) => <Item thumb={thumb(i)} title={x.title} subtitle={/^\d{4}-/.test(x.seen) ? `${this.dayShort(x.seen)} 看的` : "沒有日期"} right="寫貼文" onTap={() => this.openPost(x.title)} />)}</Section> : null}
        <Section title={all.length ? `上映中（${all.length} 部）` : "上映中"} hint="不在上映中的片，搜尋片名也可以寫。">
          {rows.length ? rows.map((x, i) => <Item thumb={thumb(r!.todo.length + i)} title={x.title} subtitle={movieLines(x)[0]} tag={x.pre ? nowTag(x) : undefined} onTap={() => this.go(() => this.movieView(x, ""), `讀取《${x.title}》的放映影城…`)} />)
            : <Note text={m.th !== "start" && !set ? "名單暫時讀不到，等一下再打開看看。寫了貼文照樣會算。" : "現在上映中的片沒有符合的。"} />}
          {rows.length < all.length ? <button class="auto-more" onTap={() => { this.monthMax += NOW_PAGE * 2; }}>{`讀取中…已顯示 ${rows.length}／${all.length} 部`}</button> : null}
        </Section>
      </Page>
    );
  }
  /** 記一筆：這部片算不算這個月的主題（片名下面那一行；拿到了、不算、還沒讀到名單都不寫） */
  monthHint(title: string): string {
    if (!IS_WEB || !signedIn() || !title) return "";
    if (!this.badgeMem) { this.late.push(this.badges().catch(() => null)); return ""; }
    const m = this.badgeMem.data.mon;
    if (!m || m.soon || m.n >= m.need || m.f.some((x) => x.k === dataKey(title))) return "";
    const y = m.m.slice(0, 4), id = m.th + y, no = Number(m.m.slice(5));
    if (m.th !== "start") {
      if (!this.themeSet || this.themeSet.id !== id) { this.late.push(loadTheme(m.th, y).then((s) => { if (s) this.themeSet = { id, s }; })); return ""; }
      if (!themeHas(this.themeSet.s, title)) return "";
    }
    return `${m.th === "start" ? `${no} 月看的算主題` : `算 ${no} 月主題`}，${m.n === m.need - 1 ? "再寫這部拿徽章" : `寫 ${m.need} 部拿徽章`}`;
  }
  themeSet: { id: string; s: Set<string> } | null = null;
  /** 雙片票：讓他拿到當月徽章的兩部片合成一張圖 */
  async duoView(id: string): Promise<string> {
    const sheet = ShareSheet as any, mb = monthBadge(id);
    let url = "", name = mb ? mb.t.name : "";
    this.makeBegin("產生雙片票");
    try {
      const [bd, who] = await Promise.all([this.badges(), this.myName()]);
      const g = (bd.mgot || []).find((x) => x.id === id);
      if (g && mb && g.f.length === 2 && sheet.stubImage) {
        const posters = await this.makeAll(g.f.map((e) => Promise.race([this.topPoster({ k: e.k, title: e.title } as DiaryEntry).catch(() => ""), sleep(15000).then(() => "")])), "整理海報");
        url = await sheet.stubImage({ kind: "duo", title: "", en: "", ver: "", rating: "", date: "", wd: "", time: "", place: "", hall: "", row: "", no: "", who, mon: { name, y: mb.y, m: mb.m, c: mb.t.c, p: mb.t.p }, five: g.f.map((e, i) => ({ title: e.title, poster: posters[i], day: this.dayShort(e.seen || e.at) })) } as StubSpec).catch(() => "");
      }
    } catch (_) {} finally { this.makeEnd(); }
    const canShare = !!(sheet.canSendImage && sheet.canSendImage());
    const send = async () => {
      const r = await sheet.sendImages([url], [`pianke-${id.slice(1, 8)}.png`], !canShare);
      if (r === "saved") await this.ui.toast("已下載"); else if (r === "fail") await this.ui.toast("沒辦法產生圖片，請再試一次");
      if (r === "saved" || r === "shared") useEvent("duo");
    };
    return (
      <Page title="雙片票" subtitle={mb ? `${mb.y} 年 ${mb.m} 月・${name}` : ""} onBack={() => this.back()}>
        {url ? <div class="stub-pv wide"><img src={url} alt={`${name}雙片票（模擬票根）`} /></div> : <Section><Note kind="warn" text="圖片沒有產生成功，回上一頁再試一次。" /></Section>}
        <p class="hint">日期是哪一天看的，沒填的寫發文那一天。模擬票根，僅供收藏。圖片在這台裝置上產生，不會上傳。</p>
        {url ? <Button label={canShare ? "儲存或分享" : "下載圖片"} onTap={send} /> : null}
      </Page>
    );
  }
  /** 管理員：接下來 12 個月的主題，還沒開始的可以換 */
  async adminMonthView(): Promise<string> {
    const r = await social<{ list: { m: string; th: string; on?: number; got: number }[] }>("admin-month", {});
    return (
      <Page title="每月主題" subtitle="管理員專區" onBack={() => this.back()}>
        <Section title="接下來 12 個月" hint="每月 1 日自動換。已經開始的月份不能換。">
          {r.list.map((x) => <Item title={`${Number(x.m.slice(0, 4))} 年 ${Number(x.m.slice(5))} 月`} subtitle={(themeOf(x.th) || { name: x.th }).name} right={x.on ? `進行中・${x.got} 人拿到` : ""} chevron={!x.on} onTap={x.on ? undefined : () => this.go(() => this.adminMonthPick(x.m, x.th))} />)}
        </Section>
      </Page>
    );
  }
  async adminMonthPick(m: string, now: string): Promise<string> {
    return (
      <Page title={`${Number(m.slice(5))} 月主題`} subtitle="點了就換" onBack={() => this.back()}>
        <Section>
          {THEMES.filter((t) => t.id !== "start" || m.endsWith("-01")).map((t) => <Item title={t.name} subtitle={t.how} check={t.id === now} accent={t.id === now} chevron={false} onTap={async () => { try { await social("admin-month", { m, th: THEMES[Number(m.slice(5)) - 1].id === t.id ? "" : t.id }); this.back(); await this.ui.toast("已換好"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } }} />)}
        </Section>
      </Page>
    );
  }
  /** 前五部連票：最先寫的五部片合成一張圖 */
  async fiveView(): Promise<string> {
    const sheet = ShareSheet as any;
    let url = "";
    this.makeBegin("產生前五部連票");
    try {
      const [bd, who] = await Promise.all([this.badges(), this.myName()]);
      if (bd.five.length === 5 && sheet.stubImage) {
        const posters = await this.makeAll(bd.five.map((e) => Promise.race([this.topPoster(e).catch(() => ""), sleep(15000).then(() => "")])), "整理海報");
        url = await sheet.stubImage({ kind: "five", title: "", en: "", ver: "", rating: "", date: "", wd: "", time: "", place: "", hall: "", row: "", no: "", who, five: bd.five.map((e, i) => ({ title: e.title, poster: posters[i], day: this.dayShort(/^\d{4}-/.test(e.seen) ? e.seen : e.at) })) } as StubSpec).catch(() => "");
      }
    } catch (_) {} finally { this.makeEnd(); }
    const canShare = !!(sheet.canSendImage && sheet.canSendImage());
    const send = async () => {
      const r = await sheet.sendImages([url], ["pianke-first-five.png"], !canShare);
      if (r === "saved") await this.ui.toast("已下載"); else if (r === "fail") await this.ui.toast("沒辦法產生圖片，請再試一次");
      if (r === "saved" || r === "shared") useEvent("five");
    };
    return (
      <Page title="前五部連票" subtitle="你最先寫的五部片" onBack={() => this.back()}>
        {url ? <div class="stub-pv wide"><img src={url} alt="前五部連票（模擬票根）" /></div> : <Section><Note kind="warn" text="圖片沒有產生成功，回上一頁再試一次。" /></Section>}
        <p class="hint">日期是哪一天看的，沒填的寫發文那一天。模擬票根，僅供收藏。圖片在這台裝置上產生，不會上傳。</p>
        {url ? <Button label={canShare ? "儲存或分享" : "下載圖片"} onTap={send} /> : null}
      </Page>
    );
  }

  // ── 觀影紀念票（片刻自己畫的模擬票根；款式對照在 src/stub.ts）──
  stubPick: "" | "plain" | "poster" | "gold" = ""; // 看哪一款（空的 = 這間影城的專屬款，沒有就是通用款；poster = 海報票，徽章「午夜藍」；gold = 典藏款，會員）
  stubAt = 0; // 好幾個座位時看第幾張
  /** 紀念票要畫的這一場（edit：「看過」來的，場次時間、影廳座位可以在紀念票頁補填，只用來畫票、不會存） */
  stubSrc: { title: string; cinema: string; day: string; time: string; ver: string; rating: string; seat: string; edit?: boolean } | null = null;
  stubOfPick(p: Pick): NonNullable<App["stubSrc"]> {
    return { title: p.movie.title, cinema: p.cinema.name, day: showDay(p.cinema.source, p.date, p.time), time: p.time, ver: tidyLabel(p.version.label).replace(/\s*\S*廳\S*/g, "").trim(), rating: ratingShort((p.movie as any).rating), seat: this.seat };
  }
  openStub(src: NonNullable<App["stubSrc"]>): void { this.stubSrc = src; this.stubPick = ""; this.stubAt = 0; this.go(() => this.stubView(), "產生紀念票…"); }
  /** 這一場的紀念票：一個座位一張，沒填座位就一張不印座位的 */
  stubSpecs(x: NonNullable<App["stubSrc"]>): StubSpec[] {
    const sd = seatParse(x.seat);
    const base = {
      ...(this.stubPick === "gold" ? { kind: "gold" as const } : this.stubPick === "plain" ? STUB_PLAIN : stubStyleOf(x.cinema)),
      title: x.title, en: enOf(x.title), ver: x.ver, rating: x.rating,
      date: x.day.replace(/-/g, "/"), wd: "日一二三四五六"[new Date(x.day + "T00:00:00Z").getUTCDay()] || "", time: x.time, place: cinemaLabel(x.cinema), hall: sd.hall,
    };
    return (sd.seats.length ? sd.seats : [{ row: "", no: "" }]).map((r) => ({ ...base, row: r.row, no: r.no }));
  }
  async stubView(): Promise<string> {
    const x = this.stubSrc;
    if (!x) return <Page title="觀影紀念票" onBack={() => this.back()}><Section><Note text="沒有可以做紀念票的場次。" /></Section></Page>;
    const sheet = ShareSheet as any, own = stubHasOwn(x.cinema);
    const bd = signedIn() && sheet.stubImage ? await Promise.race([this.badges().catch(() => null), sleep(4000).then(() => null)]) : null, moon = !!bd && bd.got.indexOf("moon") >= 0;
    if (this.stubPick === "poster" && !moon) this.stubPick = "";
    const mem = signedIn() && this.isMember();
    if (this.stubPick === "gold" && !mem) this.stubPick = "";
    let specs = this.stubSpecs(x);
    const at = Math.min(this.stubAt, specs.length - 1);
    // 每一張都先畫好：按下去才畫的話，瀏覽器會覺得已經不是點擊當下，不讓跳分享選單
    this.makeBegin("產生紀念票");
    if (this.stubPick === "poster") { const p = await this.posterTicket(x.title, bd!); specs = specs.map((sp) => ({ ...sp, ...p })); }
    const urls: string[] = sheet.stubImage ? await this.makeAll(specs.map((sp) => sheet.stubImage(sp).catch(() => "") as Promise<string>), "畫紀念票", 1) : [];
    this.makeEnd();
    const url = urls[at] || "", many = specs.length > 1;
    const file = (i: number) => `pianke-ticket${many ? "-" + (i + 1) : ""}.png`;
    const canShare = !!(sheet.canSendImage && sheet.canSendImage());
    const send = async (all: boolean) => {
      const us = (all ? urls : [url]).filter(Boolean);
      const r = us.length ? await sheet.sendImages(us, all ? us.map((_, i) => file(i)) : [file(at)], !canShare) : "fail";
      if (r === "saved") await this.ui.toast(us.length > 1 ? `已下載 ${us.length} 張` : "已下載");
      else if (r === "fail") await this.ui.toast("沒辦法產生圖片，請再試一次");
      if (r === "saved" || r === "shared") useEvent(this.stubPick === "poster" ? "pticket" : this.stubPick === "gold" ? "mticket" : "stub");
    };
    const seatName = (sp: StubSpec) => (sp.row ? `${sp.row}排` : "") + `${sp.no}號`;
    return (
      <Page title="觀影紀念票" subtitle={x.title} onBack={() => this.back()}>
        {own || bd || mem ? <Chips tabs>
          {own ? <Chip label="影城款" muted={this.stubPick !== ""} onTap={() => { this.stubPick = ""; }} /> : null}
          <Chip label="通用款" muted={own ? this.stubPick !== "plain" : this.stubPick !== ""} onTap={() => { this.stubPick = own ? "plain" : ""; }} />
          {bd ? <Chip label={moon ? "海報票" : `海報票（再 ${this.moonLeft(bd)} 部）`} muted={this.stubPick !== "poster"} onTap={async () => { if (moon) this.stubPick = "poster"; else await this.ui.toast(`寫滿 5 部片的貼文就能用海報票，還差 ${this.moonLeft(bd)} 部`); }} /> : null}
          {mem ? <Chip label="典藏款" muted={this.stubPick !== "gold"} onTap={() => { this.stubPick = "gold"; }} /> : null}
        </Chips> : null}
        {many ? <Chips>{specs.map((sp, i) => <Chip label={seatName(sp)} muted={i !== at} onTap={() => { this.stubAt = i; }} />)}</Chips> : null}
        {url ? <div class="stub-pv"><img src={url} alt={`《${x.title}》的觀影紀念票（模擬票根）${many ? "，" + seatName(specs[at]) : ""}`} /></div> : <Note kind="warn" text="這台裝置沒辦法產生圖片，請換個瀏覽器再試。" />}
        {x.edit ? (
          <Section title="票面上的場次" hint="選填，只用來畫這張票，不會存進觀影紀錄。">
            <div class="nt-form stub-f">
              <div class="gw-r"><span>場次時間</span><div class="gw-rv">
                <label class={"wt-pick" + (x.time ? " on" : "")}>
                  <span class="wt-text">{x.time || "選擇時間"}</span>
                  <span class="wt-ico" aria-hidden="true">{emojiIcon("🕒", 20) || "🕒"}</span>
                  <input name="st" type="time" value={x.time} aria-label="場次時間" onclick={DATE_OPEN} onkeydown={DATE_KEY} onInput={(v: Record<string, string>) => { const t = String(v.st || ""); x.time = /^\d{1,2}:\d{2}$/.test(t) ? t.padStart(5, "0") : ""; }} />
                </label>
              </div></div>
              <div class="gw-r"><span>影廳座位</span><div class="gw-rv">
                <button class={"wt-pick" + (x.seat ? " on" : "")} aria-label="填寫影廳和座位" onTap={() => this.go(() => this.seatView(undefined, { value: x.seat, note: "選填，只用來畫紀念票，不會存。例如：7 廳 H排7-8號（會拆成 H排7號、H排8號）。", done: (v) => { x.seat = v; this.stubAt = 0; } }))}>
                  <span class="wt-text">{x.seat || "填寫影廳、座位"}</span>
                  <span class="wt-ico" aria-hidden="true">{emojiIcon("💺", 20) || "💺"}</span>
                </button>
              </div></div>
            </div>
          </Section>
        ) : null}
        <p class="hint">模擬票根，僅供收藏：不能代替正式票券，也不能用於入場、兌換或作為購票證明。圖片在這台裝置上產生，不會上傳。</p>
        {url ? <Button label={canShare ? (many ? "儲存或分享這一張" : "儲存或分享") : (many ? "下載這一張" : "下載圖片")} onTap={() => send(false)} /> : null}
        {url && many ? <Button label={`全部 ${specs.length} 張一起${canShare ? "儲存或分享" : "下載"}`} kind="secondary" onTap={() => send(true)} /> : null}
        <Section>
          <Item icon="🚩" title="這間影城的票不是長這樣？" subtitle="回報票根樣式，之後補上這間的款式" onTap={() => { this.stubRep = { cinema: cinemaLabel(x.cinema), paper: "", dir: "", color: "", year: "", note: "", img: "", picked: "", busy: false, done: false }; this.go(() => this.stubReportView()); }} />
        </Section>
      </Page>
    );
  }
  // ── 回報票根樣式 ──
  stubRep: { cinema: string; paper: string; dir: string; color: string; year: string; note: string; img: string; picked: string; busy: boolean; done: boolean } | null = null;
  /** 回報這間影城的實體票長什麼樣：選紙張、方向、主色，可以填年份、補充、附一張照片。照片送出時才上傳，只有管理員看得到 */
  stubReportView(): string {
    const r = this.stubRep, sy = this.sync();
    if (!r) return <Page title="回報票根樣式" onBack={() => this.back()}><Section><Note text="沒有可以回報的影城。" /></Section></Page>;
    if (r.done) return (
      <Page title="回報票根樣式" subtitle={r.cinema} onBack={() => { this.stubRep = null; this.back(); }}>
        <Empty icon="✅" text={"已送出，謝謝你的回報\n會有人看過之後補上這間的款式"} />
        <Button label="回到紀念票" onTap={() => { this.stubRep = null; this.back(); }} />
      </Page>
    );
    if (!sy || !sy.on()) return (
      <Page title="回報票根樣式" subtitle={r.cinema} onBack={() => { this.stubRep = null; this.back(); }}>
        <Section hint="回報要先登入，避免有人大量亂填。"><Item icon="👤" title={LOGIN()} accent onTap={() => sy && sy.login()} /></Section>
      </Page>
    );
    const G = globalThis as any;
    // 滴管：點照片上的一個位置，取那一小塊（9×9）的平均色。只動畫面上的小圓點和隱藏欄位，下一次重畫時由 keep 收進草稿
    if (!G.__stubPick) G.__stubPick = (e: any, im: any) => {
      try {
        const b = im.getBoundingClientRect(), k = Math.min(1, 600 / Math.max(im.naturalWidth, im.naturalHeight)), c = G.document.createElement("canvas");
        c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        const x2 = c.getContext("2d"); x2.drawImage(im, 0, 0, c.width, c.height);
        const px = Math.round(((e.clientX - b.left) / b.width) * c.width), py = Math.round(((e.clientY - b.top) / b.height) * c.height);
        const d = x2.getImageData(Math.max(0, Math.min(c.width - 9, px - 4)), Math.max(0, Math.min(c.height - 9, py - 4)), 9, 9).data;
        let R = 0, Gr = 0, B = 0; for (let i = 0; i < d.length; i += 4) { R += d[i]; Gr += d[i + 1]; B += d[i + 2]; }
        const n = d.length / 4, hex = "#" + [R, Gr, B].map((t) => Math.round(t / n).toString(16).padStart(2, "0")).join("").toUpperCase();
        const box = im.closest(".stub-pk"), inp = box.querySelector("input[name=c]"), out = box.querySelector(".stub-got");
        inp.value = hex; out.hidden = false; out.querySelector("i").style.background = hex; out.querySelector("b").textContent = hex;
        const mk = box.querySelector(".stub-mk"); mk.hidden = false; mk.style.left = e.clientX - b.left + "px"; mk.style.top = e.clientY - b.top + "px";
        if (box.getAttribute("data-rest")) { const sv = G.document.querySelector(".bar-save"), go = G.document.querySelector(".stub-go .btn"); if (sv) sv.classList.remove("off"); if (go) go.textContent = "送出回報"; } // 其他都選好了：送出鈕馬上亮起來
        G.document.querySelectorAll(".stub-pal .cm-tag.on").forEach((t: any) => { t.classList.remove("on"); t.setAttribute("aria-pressed", "false"); });
      } catch (_) { /* 取不到就照色票選 */ }
    };
    const keep = (v?: Record<string, string>) => {
      if (v && typeof v.y === "string") r.year = v.y; if (v && typeof v.n === "string") r.note = v.n;
      if (v && /^#[0-9A-F]{6}$/.test(v.c || "") && v.c !== r.picked) { r.picked = v.c; r.color = v.c; } // 剛用滴管抓了新的顏色
    };
    const own = !!r.color && !STUB_COLORS.some((x) => x[0] === r.color); // 現在的主色是從照片抓的
    const lackOf = () => (!r.paper ? "選紙張" : !r.dir ? "選方向" : !r.color ? "選主色" : "");
    const lack = lackOf();
    const dirty = !!(r.paper || r.dir || r.color || r.year.trim() || r.note.trim() || r.img);
    const submit = async (v?: Record<string, string>) => {
      keep(v);
      if (r.busy) return;
      if (lackOf()) { await this.ui.toast(`還沒${lackOf()}`); return; } // 剛用滴管抓的顏色是 keep 才收進來的，這裡要重新看一次
      const year = r.year.trim() ? Math.round(Number(r.year)) : 0;
      if (r.year.trim() && !(year >= 1950 && year <= new Date().getFullYear() + 1)) { await this.ui.toast("年份請填西元年，例如 2024"); return; }
      r.busy = true;
      try {
        await this.ui.toast(r.img ? "上傳中…" : "送出中…");
        const url = r.img ? (await social<{ url: string }>("gift-upload", { img: r.img, m: "", share: false, kind: "stub" })).url : "";
        await social("stub-report", { cinema: r.cinema, paper: r.paper, dir: r.dir, color: r.color, year, note: r.note.trim(), url });
        r.done = true; useEvent("stubrep");
      } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
      r.busy = false;
    };
    const leave = (v?: Record<string, string>) => { keep(v); if (dirty) { this.leaveAsk = "stubrep"; return; } this.stubRep = null; this.back(); };
    const pick = (list: [string, string][], cur: string, set: (id: string) => void, dot = false) => (
      <div class={"fb-cats sr-why" + (dot ? " stub-pal" : "")}>
        {list.map(([id, label]) => <button class={"cm-tag" + (id === cur ? " on" : "")} aria-pressed={id === cur ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); set(id); }}>{dot ? <i class="stub-dot" style={`background:${id}`} aria-hidden="true"></i> : null}{esc(label)}</button>)}
      </div>
    );
    return (
      <Page title="回報票根樣式" subtitle={r.cinema} onBack={leave} right={<button class={"bar-save" + (lack ? " off" : "")} aria-label="送出回報" onTap={submit}>送出</button>}>
        {this.leaveDlg("stubrep", { title: "要送出這則回報嗎？", text: "現在離開的話，選好的內容和照片不會留著。", ok: "送出", onOk: submit, no: "不送了", onNo: () => { this.stubRep = null; this.back(); }, stay: "繼續修改" })}
        <Section title="1. 紙張">{pick(STUB_PAPER, r.paper, (id) => { r.paper = id; })}</Section>
        <Section title="2. 方向">{pick(STUB_DIR, r.dir, (id) => { r.dir = id; })}</Section>
        <Section title="3. 票根照片（可以不附）" hint="請先遮住或裁掉條碼、QR Code、訂單編號和會員資料。照片只有管理員看得到，用來畫這間的款式；畫好或滿 30 天就刪除。跟其他照片共用每天 20 張。">
          {r.img ? (
            <div class="stub-pk" data-rest={r.paper && r.dir ? "1" : undefined}>
              <div class="stub-ph"><img src={r.img} alt="要附的票根照片，點一下可以抓那個位置的顏色" onclick="window.__stubPick&&__stubPick(event,this)" /><i class="stub-mk" hidden aria-hidden="true"></i></div>
              <input type="hidden" name="c" value={r.picked} />
              <p class="stub-got" hidden={!own}><i style={own ? `background:${r.color}` : ""} aria-hidden="true"></i>主色抓到 <b>{own ? r.color : ""}</b></p>
            </div>
          ) : null}
          <div class="nt-form stub-up">
            <label class="pe-btn quiet">{r.img ? "換一張照片" : "附一張照片"}<input type="file" accept="image/*" aria-label="附一張票根照片" onFile={async (v: Record<string, string>) => {
              keep(v);
              const f: { data: ArrayBuffer } | undefined = (G.__files || [])[0]; G.__files = null;
              if (!f) return;
              try { r.img = await this.shrinkPhoto(f.data); if (own) r.color = ""; r.picked = ""; } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
            }} /></label>
            {r.img ? <button type="button" class="pe-btn quiet" onTap={(v: Record<string, string>) => { keep(v); r.img = ""; r.picked = ""; if (!STUB_COLORS.some((x) => x[0] === r.color)) r.color = ""; }}>不附了</button> : null}
          </div>
        </Section>
        <Section title="4. 主色" hint={r.img ? "點上面照片裡票面的底色就會抓那個顏色；也可以直接選最接近的一個。" : "選最接近票面底色的一個；附了照片可以直接點照片抓顏色。"}>{pick(STUB_COLORS, r.color, (id) => { r.color = id; }, true)}</Section>
        <Section title="5. 補充（可以不填）" hint="請不要寫個人資料。">
          <div class="nt-form">
            <input class="field" name="y" type="number" inputmode="numeric" value={r.year} placeholder="哪一年的票，例如 2024" aria-label="哪一年的票（西元年）" />
            <input class="field" name="n" maxlength={String(STUB_NOTE_MAX)} value={r.note} placeholder="其他特徵，例如：右邊有一條副券" aria-label="其他特徵" />
          </div>
        </Section>
        <div class="nt-form stub-go"><Button label={lack ? `還沒${lack}` : "送出回報"} onTap={submit} /></div>
      </Page>
    );
  }
  /** 管理員專區：票根樣式回報。照片只在這裡看得到；「處理好了」會把照片從 ImgBB 刪掉 */
  async adminStubView(): Promise<string> {
    const r = await social<{ list: { id: number; cinema: string; paper: string; dir: string; color: string; year: number; note: string; url: string; at: number; done: number; name: string }[] }>("stub-list", {});
    const nameOf = (list: [string, string][], id: string) => (list.find((x) => x[0] === id) || ["", id])[1];
    return (
      <Page title="票根樣式回報" subtitle="管理員專區" onBack={() => this.back()}>
        <Section title={`最近 ${r.list.length} 則`} hint="照片只有管理員看得到。處理好了：標成已處理，附的照片從 ImgBB 刪掉；沒處理的照片滿 30 天也會自動刪。新款式要另外畫（src/stub.ts、web/stub.ts）。">
          {r.list.length ? r.list.map((x) => (
            <div class="item up-row">
              {x.url ? <img class="up-th" src={x.url} alt="" loading="lazy" /> : null}
              <div class="up-tx">
                <b>{esc(x.cinema)}{x.done ? null : <em class="up-rep">待處理</em>}</b>
                <span><i class="stub-dot" style={`display:inline-block;vertical-align:-2px;background:${/^#[0-9A-Fa-f]{6}$/.test(x.color) ? x.color : "transparent"}`} aria-hidden="true"></i>{esc([nameOf(STUB_PAPER, x.paper), nameOf(STUB_DIR, x.dir), nameOf(STUB_COLORS, x.color), x.year ? `${x.year} 年` : "", x.note].filter(Boolean).join("・"))}</span>
                <span>{esc(`${x.name || "（沒有暱稱）"}・${agoLabel(x.at)}${x.done ? "・已處理" : ""}`)}</span>
                <span class="up-act">
                  {x.url ? <button type="button" onTap={() => Safari.open(x.url)}>看大圖</button> : null}
                  {x.done ? null : <button type="button" onTap={async () => { try { await social("stub-done", { id: x.id }); this.adminTodo = null; await this.ui.toast("已標成處理好了"); } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); } }}>處理好了</button>}
                </span>
              </div>
            </div>
          )).join("") : <Note text="還沒有人回報。" />}
        </Section>
      </Page>
    );
  }

  // ── 依電影找 ──
  movieQuery = ""; // 電影頁籤的搜尋字：現正上映、即將上映、歷年電影、影展四個分類共用（使用者定的，2026-12），切換分類時留著；影展找的是那一年所有影展的片名
  soonWhen = ""; // 即將上映的篩選：上映時間（"" 全部、"2w" 兩週內、"2026-12" 某個月）
  soonState = ""; // 場次狀態（"" 全部、"open" 可查場次、"wait" 尚未開放）
  soonShut: string[] = []; // 收合起來的月份
  /** 電影分頁上方的切換：上映中／票房排行 */
  movieMode: "box" | "soon" | "year" | "fest" = "box"; // box = 現正上映（含票房排行）；year = 歷年電影（某幾年上映的片，含已下檔）
  movieModeChips(): string {
    return (
      <Chips tabs>
        <Chip label="現正上映" muted={this.movieMode !== "box"} onTap={() => { this.movieMode = "box"; this.filt = ""; }} />
        <Chip label="即將上映" muted={this.movieMode !== "soon"} onTap={() => { this.movieMode = "soon"; this.filt = ""; }} />
        <Chip label="歷年電影" muted={this.movieMode !== "year"} onTap={() => { this.movieMode = "year"; this.filt = ""; }} />
        {/* 有進行中或即將開始的影展才會出現 */}
        {festivalsAny() ? <Chip label="影展" muted={this.movieMode !== "fest"} onTap={() => { this.movieMode = "fest"; this.filt = ""; }} /> : null}
      </Chips>
    );
  }

  // ── 篩選列（現正上映、即將上映、歷年電影、影展共用）──
  // 搜尋框下面一排膠囊，一個篩選一顆：選項少的在膠囊下面彈出小選單，選項多的從底部升起面板；有選條件的那顆變藍、直接寫選了什麼。
  // 都是點了馬上生效（篩選用的面板，不用送出鈕）
  filt = ""; // 目前打開哪一個選單／面板（"soon.when" 這種；空 = 都關著）
  filtAnim = false; // 面板剛打開的那一次才播升起的動畫（之後原地補畫不重播）
  filtToggle(id: string): void { this.filtAnim = this.filt !== id; this.filt = this.filt === id ? "" : id; }
  filtBar(pills: (FiltPill | null | false)[], clear?: () => void): string {
    const close = () => { this.filt = ""; };
    return (
      <div class="fbar">
        {(pills.filter(Boolean) as FiltPill[]).map((p) => {
          const open = this.filt === p.id && !!p.menu;
          return (
            <span class="fp-w">
              {p.toggle ? <button class={"fp fp-tg" + (p.on ? " on" : "")} aria-pressed={p.on ? "true" : "false"} onTap={p.onTap}><span class="fp-t">{esc(p.text)}</span></button> : (
              <button class={"fp" + (p.on ? " on" : "")} aria-haspopup="true" aria-expanded={this.filt === p.id ? "true" : "false"} onTap={p.onTap || (() => this.filtToggle(p.id))}>
                <span class="fp-t">{esc(p.text)}</span><i class="cv ar d" aria-hidden="true" />
              </button>
              )}
              {open ? (
                <>
                  <div class="fp-bg" role="button" aria-label="關閉選單" onTap={close} />
                  <div class="fp-m" role="menu">
                    {p.menu!.map((o) => (
                      o.off ? <span class="fp-o off" role="menuitemradio" aria-checked="false" aria-disabled="true"><span>{esc(o.label)}</span></span> :
                      <button class={"fp-o" + (o.on ? " on" : "")} role="menuitemradio" aria-checked={o.on ? "true" : "false"} onTap={() => { this.filt = ""; o.onTap(); }}>
                        <span>{esc(o.label)}</span>{o.sub ? <small>{esc(o.sub)}</small> : null}
                      </button>
                    ))}
                    {p.note ? <p class="fp-n">{esc(p.note)}</p> : null}
                    {p.act ? <button class="fp-act" onTap={() => { this.filt = ""; p.act!.onTap(); }}>{esc(p.act.label)}</button> : null}
                  </div>
                </>
              ) : null}
            </span>
          );
        })}
        {clear ? <button class="fp-x" onTap={() => { this.filt = ""; clear(); }}>清除</button> : null}
      </div>
    );
  }
  /** 從底部升起的篩選面板（id 跟膠囊的一樣）：沒打開就不畫 */
  filtSheet(id: string, title: string, body: string): string {
    if (this.filt !== id) return "";
    const anim = this.filtAnim; this.filtAnim = false;
    const close = () => { this.filt = ""; };
    return (
      <>
        <div class="sh-bg" role="button" aria-label="關閉" onTap={close} />
        <div class={"sh fl" + (anim ? " in" : "")} role="dialog" aria-label={title}>
          <button class="sh-grab" aria-label="關閉" onTap={close}><i aria-hidden="true" /></button>
          <div class="sh-hd"><b>{esc(title)}</b><button class="sh-r" onTap={close}>完成</button></div>
          <div class="sh-body fl-body fs-body">{body}</div>
        </div>
      </>
    );
  }

  // ── 影展 ──
  festId = ""; // 看哪一個影展（同時有兩個以上時可以切換）
  festDate = ""; // 看哪一天（空 = 今天或影展第一天）
  festTab = ""; // 看「進行中・即將開始」(live) 還是「已結束」(past)；空的 = 自動
  festYear = 0; // 看哪一年（0 = 今年；今年還沒有就是最近有資料的那一年）
  async festivalListView(): Promise<string> {
    const list = await loadFestivals(this.festYear || undefined);
    const years = festivalYears();
    if (!list.length) {
      if (this.festYear) { this.festYear = 0; return this.festivalListView(); }
      this.movieMode = "box";
      return this.movieListView();
    }
    const year = Number(list[0].end.slice(0, 4));
    const pick = festivalPick(list, this.festTab, this.festId);
    const f = pick.f || list[0];
    const dates = festivalDates(f);
    const date = dates.indexOf(this.festDate) >= 0 ? this.festDate : festivalDefaultDate(f);
    const day = festivalDay(f, date);
    const hits = this.movieQuery.trim() ? festivalSearch(list, this.movieQuery) : null;
    // 小圖跟影展片那一頁同一張（管理員指定的海報優先，沒有才是影展的劇照）
    const fThumb = await this.listThumbs((hits ? hits.map((x) => x.film) : day.map((x) => x.film)).map((film) => ({ key: film.id + "|" + film.title, job: () => festPoster(film.title, film.poster) })), 300);
    const thisYear = Number(todayTPE().slice(0, 4));
    const tabNow = pick.tabs.find((t) => t.id === pick.tab);
    // 篩選列：年份（選項少，小選單）、影展（底部面板：上面切「進行中・即將開始／已結束」，下面一列一個影展）
    const festBar = this.filtBar([
      years.length > 1 && { id: "fest.year", text: `${year}${year === thisYear ? "（今年）" : ""}`, menu: years.map((y) => ({ label: `${y}`, sub: y === thisYear ? "今年" : "", on: y === year, onTap: () => { this.festYear = y; this.festTab = ""; this.festId = ""; this.festDate = ""; } })) },
      (pick.items.length > 1 || pick.tabs.length > 1) ? { id: "fest.pick", text: f.name, on: true } : null,
    ]);
    const festSheet = this.filtSheet("fest.pick", "影展", (
      <>
        {pick.tabs.length > 1 ? (
          <div class="fs-seg" role="tablist">
            {pick.tabs.map((t) => <button class={t.id === pick.tab ? "on" : ""} role="tab" aria-selected={t.id === pick.tab ? "true" : "false"} onTap={() => { this.festTab = t.id; this.festId = ""; this.festDate = ""; }}>{esc(`${t.label} ${t.count}`)}</button>)}
          </div>
        ) : null}
        <div class="fs-list">
          {pick.items.map((x) => (
            <button class={"fs-row" + (x.id === f.id ? " on" : "")} aria-pressed={x.id === f.id ? "true" : "false"} onTap={() => { this.festId = x.id; this.festDate = ""; this.filt = ""; }}>
              <span class="fs-b"><b>{esc(x.name)}</b><small>{esc(`${festivalPeriod(x)}・${festivalStateLabel(x)}`)}</small></span>
              {x.id === f.id ? <i class="fs-ck" aria-hidden="true" /> : null}
            </button>
          ))}
        </div>
      </>
    ));
    return (
      <Page title="依電影找場次" subtitle={`${f.name}｜${festivalStatusLine(f)}`} onBack={() => this.back()}>
        {this.movieModeChips()}
        <Search mag value={this.movieQuery} placeholder={`搜尋 ${year} 年影展的片名`} onInput={(t) => { this.movieQuery = t; }} />
        {festBar}
        {festSheet}
        {hits ? (
          <Section title={`「${this.movieQuery.trim()}」｜${hits.length} 部`} hint="搜尋這一年所有影展的片名，不分日期。清空搜尋欄就回到每天的片單。">
            {hits.map(({ f: hf, film, sessions }) => (
              <Item
                thumb={fThumb(film.id + "|" + film.title)}
                title={film.title}
                segs={festivalSearchLines(hf, film, sessions).filter(Boolean).join("｜").split("｜").map((t) => t.trim()).filter(Boolean)}
                onTap={() => this.go(() => this.festivalFilmView(hf, film))}
              />
            ))}
          </Section>
        ) : null}
        {/* 跟其他三個分類同一種做法：找不到時「在全部電影和影城裡找」放在「找不到」的上面，有結果時放在結果下面 */}
        {hits ? this.searchAllLink(this.movieQuery.trim()) : null}
        {hits && !hits.length ? <div class="empty-near"><Empty icon="🎞" text={`${year} 年的影展找不到相符的電影`} /></div> : null}
        {hits ? null : (
          <>
          <Section title="日期">
            <Chips scroll>
              {dates.map((d) => (
                <Chip label={dateLabel(d).replace(/（.）.*$/, "")} sub={d === todayTPE() ? "今天" : dateLabel(d).match(/（(.)）/)?.[1] || ""} muted={d !== date} onTap={() => { this.festDate = d; }} />
              ))}
            </Chips>
          </Section>
          <Section title={`${f.name}｜${dateLabel(date).replace(/ .*$/, "")}｜${day.length} 部、${day.reduce((n, x) => n + x.sessions.length, 0)} 場`} hint={festivalFooter(f)}>
            {day.map(({ film, sessions }) => (
              <Item
                thumb={fThumb(film.id + "|" + film.title)}
                title={film.title}
                segs={[...festivalLines(film, sessions)[0].split("｜"), ...sessions.map((x) => `${x.time} ${festivalPlace(x)}`)].map((t) => t.trim()).filter(Boolean)}
                onTap={() => this.go(() => this.festivalFilmView(f, film))}
              />
            ))}
          </Section>
          {day.length ? null : <Empty icon="🎞" text="這一天沒有場次" />}
          </>
        )}
      </Page>
    );
  }
  /** 影展的一部片：列出還沒演的所有場次，點一場加入行事曆 */
  async festivalFilmView(f: Festival, film: FestivalFilm): Promise<string> {
    // 片刻評分：跟院線片共用同一套（片名相同就是同一部片的分數）
    const rated: Community | false = communityCached(film.title) || (await communityStats(film.title).catch(() => false as const));
    const sessions = festivalFilmSessions(f, film.id);
    // 三大評分：用影展的片名查，跟院線片同一套（最多等 0.4 秒，還沒好就先畫、好了再補上）
    const pr = foregroundTask(movieRatings(film.title).catch(() => null));
    const r = await Promise.race([pr, sleep(this.rerendering ? 0 : 400).then(() => undefined)]);
    if (r === undefined) this.late = [pr];
    const pf = this.friendsOf(film.title); // 評分卡的「你追蹤的人」
    if ((await Promise.race([pf, sleep(this.rerendering ? 0 : 300).then(() => undefined)])) === undefined) this.late = [...(this.late || []), pf];
    const pick = (x: FestivalSession) => {
      const cinema = festivalCinema(x, this.cinemas, f);
      const version: Version = { label: festivalPlace(x), times: [x.time] };
      const movie: Movie = { title: film.title, runtime: film.mins, rating: film.rating, versions: [version] };
      this.runtime = film.mins;
      this.seat = x.room;
      this.go(() => this.confirmView({ cinema, address: cinema.address || "", booking: x.ticket || film.url, sourceUrl: film.url, date: x.date, movie, version, time: x.time }));
    };
    // 類別、海報跟院線片同一套（管理員核可的優先）；影展官網沒給海報時才用找到的那一張
    const fGenres = await movieGenres(film.title).catch(() => [] as string[]);
    const fUrl = await Promise.race([festPoster(film.title, film.poster).catch(() => ""), sleep(this.rerendering ? 0 : 1500).then(() => "")]);
    const fPoster = (fUrl ? posterSrc(fUrl) || fUrl : "") || undefined;
    const fStill = isFestStill(film.title, fUrl);
    // 這部片之後在院線上映（或正在演）：照認定的電影編號找台灣資料裡的同一部，資訊欄寫上映日、下面給一列連過去。
    // 很久以前上映過的舊片（影展重映）不寫，免得看成這次的上映日
    // 編號要等電影索引讀好才問得到（loadFilmIndex）；0.8 秒內沒好就先畫，讀好再補上
    const fTwJob = loadFilmIndex().then(() => { const id = fidKnown(film.title); return id ? twFilmOfImdb(id) : null; }).catch(() => null);
    const fTwGot = await Promise.race([fTwJob, sleep(this.rerendering ? 0 : 800).then(() => undefined)]);
    if (fTwGot === undefined && !this.rerendering) this.late = [...(this.late || []), fTwJob];
    // 片長差超過 10 分鐘的當成同名的另一部（影展片名沒有年份可以比）：寧可不寫
    const fTwMins = fTwGot && fTwGot.kind !== "year" ? (fTwGot.kind === "now" ? fTwGot.m.runtime : fTwGot.u.runtime) || 0 : 0;
    const fTw = fTwGot && fTwGot.kind !== "year" && !(film.mins && fTwMins && Math.abs(film.mins - fTwMins) > 10) ? fTwGot : null;
    const fRel0 = fTw ? (fTw.kind === "now" ? fTw.m.release || "" : fTw.u.release || "").slice(0, 10) : "";
    const fRel = fRel0 >= addDays(todayTPE(), -30) ? fRel0 : ""; // 重映的舊片：上映日是很久以前的，不寫（連結照樣給）
    const fRelText = fRel ? (fTw && fTw.kind === "soon" && fTw.u.approx ? `${fRel.replace(/-/g, "/")} 當週上映` : releaseLabel(fRel)) : "";
    const end = (x: FestivalSession) => (film.mins ? fmt(new Date(tpeDate(x.date, x.time).getTime() + (film.mins + this.settings.ads) * 6e4)).slice(-5) : "");
    return (
      <Page title={film.title} subtitle={f.name} ptr onBack={() => this.back()}>
        <Hero title={film.title} poster={fPoster} posterUrl={fUrl || undefined} still={fStill} talk={this.talkOf(film.title, rated)} onShare={() => { const fest = { id: f.id, film: film.id, name: f.name }; if (fStill || !fUrl) this.shareMovieText(film.title, fest); else { this.heroPoster = { title: film.title, url: fUrl }; this.shareMovie(film.title, fest); } }} onStream={() => this.openStream(film.title)} onReport={() => this.openReport(film.title, { genres: fGenres }, !!fPoster, !r || !!(r.imdb || r.tomato || r.popcorn), { poster: fPoster || "", rate: rateLine(r) })} lines={this.infoLines({ title: film.title, genres: fGenres, runtime: runtimeLabel(film.title, undefined, film.mins), rating: film.rating, show: [`${f.name}（${festivalStateLabel(f)}）`, { t: fRelText, nw: true }] })} notes={r === undefined ? ["評分讀取中…"] : []} badges={this.ratingBadges(r)} fav={this.favOf({ title: film.title, poster: film.poster, fest: { id: f.id, film: film.id, name: f.name } })} watch={this.watchOf({ title: film.title, poster: film.poster, fest: { id: f.id, film: film.id, name: f.name } })} trailerLabel={festivalTrailer(film).label} onTrailer={() => Safari.open(festivalTrailer(film).url)} />
        {this.shareMovieDlg(film.title)}
        {this.community(film.title, rated)}
        {fTw ? <Section><Item title={fTw.kind === "now" && !fTw.m.comingSoon ? "看院線的場次" : "看院線上映的頁面"} subtitle={fRelText || undefined} chevron onTap={() => { this.openTw(fTw); }} /></Section> : null}
        {film.intro || film.credits ? (
          <Section title="介紹" hint={`介紹來自${f.source}。`} hintLinks={{ [f.source]: film.url }}>
            {this.aboutBody({ text: film.intro || "", credits: film.credits || "", lines: festCreditLines(film.credits) }, "fest|" + film.id)}
          </Section>
        ) : null}
        <Section title="場次" hint={(festivalState(f) === "past" ? "這個影展已經結束，場次僅供回顧。" : "點一場加入行事曆。散場時間是依片長和你設定的廣告預告時間估的。") + "片名是影展用的，院線上映時可能不同。"}>
          {sessions.map((x) => (
            <Item
              title={`${dateLabel(x.date).replace(/ .*$/, "")}　${x.time}`}
              subtitle={[festivalPlace(x), end(x) ? `預計 ${end(x)} 散場` : ""].filter(Boolean).join("\n")}
              onTap={() => pick(x)}
            />
          ))}
        </Section>
        {sessions.length ? null : <Empty icon="🎞" text="找不到這部片的場次" />}
        <Button label="🌐 官網的影片介紹" kind="secondary" onTap={() => Safari.open(film.url)} />
      </Page>
    );
  }

  boxRate = ""; // 依評分排時用哪一種評分（空 = IMDb）
  pickQuery = ""; // 「選出品國別／發行商」那一頁的搜尋字
  /** 出品國別／發行商的選擇頁：一列一個、標出部數，可以搜尋、可以複選；選好按返回 */
  async boxPickView(kind: "country" | "issuer" | "year" | "genre"): Promise<string> {
    const sc = this.movieMode === "year" ? "year" : "now";
    const board = await loadMovieBoard({ scope: sc, sort: this.sortBy[sc], years: this.boxYears, week: this.boxWeek, countries: this.boxCountry, genres: this.boxGenre, query: this.movieQuery.trim().toLowerCase(), asc: this.ascBy[sc], rate: this.boxRate, fewLast: this.boxFewLast, issuers: this.boxIssuer, status: this.boxStatus });
    if (kind === "year") {
      // 年份：新的在上面；至少要留一年
      const ys = board.years, on = board.selYears;
      const lo = ys.reduce((a, b) => (a < b ? a : b), ys[0]), hi = ys.reduce((a, b) => (a > b ? a : b), ys[0]);
      return (
        <Page title="選年份" subtitle={on.length === ys.length ? `全部（${lo}–${hi}）` : `已選 ${on.length} 年`} onBack={() => this.back()}>
          <Section>
            <Item check={on.length === ys.length} title="全部" subtitle={`${lo} 到 ${hi} 年`} chevron={false} onTap={() => { this.boxYears = on.length === ys.length ? [] : ys.slice(); }} />
          </Section>
          <Section title="可以選好幾年" hint="至少要選一年。選好之後按左上角的返回。">
            {ys.map((y) => <Item check={on.indexOf(y) >= 0} title={`${y} 年`} chevron={false} onTap={() => { this.boxYears = on.indexOf(y) < 0 ? [...on, y] : on.length > 1 ? on.filter((z) => z !== y) : on; }} />)}
          </Section>
        </Page>
      );
    }
    const isC = kind === "country", isG = kind === "genre";
    const all = isC ? board.countries : isG ? board.genres : board.issuers;
    const sel = isC ? board.selCountries : isG ? board.selGenres : board.selIssuers;
    const set = (next: string[]) => { if (isC) this.boxCountry = next; else if (isG) this.boxGenre = next; else this.boxIssuer = next; };
    const k = this.pickQuery.trim().toLowerCase();
    // 已經選的排最前面，其餘照部數多到少
    const favI = this.settings.favIssuers || [];
    const isFav = (id: string) => kind === "issuer" && favI.indexOf(id) >= 0;
    const toggleFavI = (id: string) => { this.settings.favIssuers = isFav(id) ? favI.filter((z) => z !== id) : [...favI, id]; saveSettings(this.settings); };
    const list = all.filter((c) => !k || c.id.toLowerCase().includes(k)).sort((a, b) => Number(sel.indexOf(b.id) >= 0) - Number(sel.indexOf(a.id) >= 0) || Number(isFav(b.id)) - Number(isFav(a.id)) || b.count - a.count);
    const favHere = all.filter((c) => isFav(c.id)).map((c) => c.id);
    const name = isC ? "出品國別" : isG ? "類別" : "發行商";
    const noneOpt = isG ? all.find((c) => c.id === GENRE_NONE) : undefined;
    return (
      <Page title={`選${name}`} subtitle={sel.length ? `已選 ${sel.length} 個｜${board.entries.length + board.rest.length} 部` : `全部（${board.everyone} 部）`} onBack={() => this.back()}>
        <Search mag value={this.pickQuery} placeholder={`搜尋${name}（共 ${all.length} 個）`} onInput={(t) => { this.pickQuery = t; }} />
        <Section hint={isC ? BOX_COUNTRY_NOTE : isG ? "類別來自 TMDB，資料還在慢慢補；「無類別」可以挑出還沒有類別的片。" : "發行商來自官方票房資料；聯合發行的片算第一家。"}>
          <Item check={!sel.length} title="全部" subtitle={sel.length ? "點這裡清除已選的" : ""} right={`${board.everyone} 部`} chevron={false} onTap={() => set([])} />
          {/* 「無類別」不是真的類別：固定放在最上面這一區，跟一般類別分開 */}
          {isG && noneOpt ? <Item check={sel.indexOf(GENRE_NONE) >= 0} title="無類別" subtitle="還查不到類別的片；點進電影頁可以回報" right={`${noneOpt.count} 部`} accent chevron={false} onTap={() => set(sel.indexOf(GENRE_NONE) < 0 ? [...sel, GENRE_NONE] : sel.filter((z) => z !== GENRE_NONE))} /> : null}
          {favHere.length ? <Item icon="♥" title="只看收藏發行商" subtitle={favHere.join("、")} right={`${favHere.length} 家`} chevron={false} onTap={() => set(favHere)} /> : null}
        </Section>
        <Section title={`可以選好幾個${k ? `｜符合「${this.pickQuery.trim()}」的 ${list.length} 個` : ""}`} hint={isC || isG ? "選好之後按左上角的返回。" : "點右邊的愛心可以收藏發行商（♥ 已收藏），收藏的會排在前面，首頁也會多一個「收藏發行商」。選好之後按左上角的返回。"}>
          {list.filter((c) => !(isG && c.id === GENRE_NONE)).map((c) => <Item check={sel.indexOf(c.id) >= 0} title={c.id} right={`${c.count} 部`} chevron={false} onTap={() => set(sel.indexOf(c.id) < 0 ? [...sel, c.id] : sel.filter((z) => z !== c.id))} action={isC || isG ? undefined : { label: isFav(c.id) ? "♥" : "♡", hint: isFav(c.id) ? "取消收藏這家發行商" : "收藏這家發行商", onTap: () => toggleFavI(c.id) }} />)}
        </Section>
        {list.length ? null : <Empty icon="🔎" text={`找不到相符的${name}`} />}
      </Page>
    );
  }
  boxStatus = ""; // 歷年電影只看上映中（now）／已下檔（off）；空 = 全部
  boxIssuer: string[] = []; // 只看哪幾家發行商（可以複選；空 = 全部）
  boxFewLast = true; // 依 IMDb 排時，評分人數少的片排在後面（關掉就照分數一起排）
  // 排法與方向：「現正上映」和「歷年電影」兩個頁籤各記各的（空 = 第一種；asc = 反過來排）
  sortBy: Record<string, string> = { now: "", year: "" };
  ascBy: Record<string, boolean> = { now: false, year: false };
  boxYears: string[] = []; // 年度排行選了哪幾年（空 = 最新的一年）
  boxWeek = ""; // 週票房看哪一週（空 = 最新）
  boxCountry: string[] = []; // 只看哪幾個出品國別（可以複選；空 = 全部）
  boxGenre: string[] = []; // 只看哪幾個類別（可以複選；空 = 全部）
  boxLimit = 100; // 清單目前顯示幾列（歷年電影一批 100、現正上映一批 40）
  boxPageKey = "";
  /** 新的一週票房出爐：現正上映最上面提醒一次（每台裝置記看過哪一週）；點了直接看最新一週的排行，× 是知道了 */
  weekBar(board: Awaited<ReturnType<typeof loadMovieBoard>>): string {
    const end = board.boxEnd;
    if (!end || board.scope === "year") return "";
    const seen = this.settings.seenWeek;
    const mark = () => { this.settings.seenWeek = end; saveSettings(this.settings); };
    // 第一次用（還沒記過）不提醒，直接記下來
    if (!seen) { mark(); return ""; }
    if (seen >= end) return "";
    return (
      <div class="newbar">
        <button class="newbar-main" onTap={() => { mark(); this.movieMode = "box"; this.sortBy.now = "week"; this.ascBy.now = false; this.boxWeek = ""; }}>
          <b>新一週的票房排行出爐</b>
          <span>{esc(board.boxRange)} 全台票房，點一下看排行</span>
        </button>
        <button class="newbar-x" aria-label="知道了，不用看" onTap={mark}><i class="xi" aria-hidden="true" /></button>
      </div>
    );
  }
  /** 「電影」清單：上映中與票房排行合成一份（範圍、排序、出品國別都在這裡選） */
  async boxOfficeView(): Promise<string> {
    // 票房、片單（依片刻評分排時再加評分總表）一次讀好；票房讀不到時清單照樣出來，只是少了依票房排的選項
    const k = this.movieQuery.trim().toLowerCase();
    const sc = this.movieMode === "year" ? "year" : "now"; // 看哪些片由頁籤決定
    const board = await loadMovieBoard({ scope: sc, sort: this.sortBy[sc], years: this.boxYears, week: this.boxWeek, countries: this.boxCountry, genres: this.boxGenre, query: k, asc: this.ascBy[sc], rate: this.boxRate, fewLast: this.boxFewLast, issuers: this.boxIssuer, status: this.boxStatus });
    const { years, countries } = board;
    const selYears = board.selYears, country = board.selCountries;
    // 年度排行一年有六百部左右、全選是好幾千部：先畫 100 列，快滑到底時自動接著載入（不用按）。換了排法、年份或搜尋字就從頭開始
    const paged = board.paged;
    const pageKey = `${board.statusSel || ""}|${board.selIssuers.join(",")}|${board.asc}|${board.rate}|${board.scope}|${board.sort}|${selYears.join(",")}|${board.selWeek}|${k}|${country.join(",")}|${board.selGenres.join(",")}`;
    if (this.boxPageKey !== pageKey) {
      this.boxPageKey = pageKey;
      this.boxLimit = paged ? BOX_PAGE : NOW_PAGE;
    }
    // 現正上映也分批畫（一次畫完 180 部是三千多個元件，舊手機切到這個頁籤會頓一下）：先畫前 40 部，快滑到底自動接著畫。
    // 「還沒有票房資料」那一段（rest）排在後面，前面那一段畫完才輪到它
    const rows = board.entries.slice(0, this.boxLimit);
    const restRows = board.rest.slice(0, Math.max(0, this.boxLimit - board.entries.length));
    const every = [...rows, ...restRows];
    const total = board.entries.length + board.rest.length;
    // 海報：手機上記過的立刻有；沒記過的最多等 0.6 秒，其餘讀好後自動補畫。
    // 已下檔的舊片（年度排行、過去的週次）用輕量查法（一部片一個小請求），而且只查畫面上這一批
    const jobs = every.map((e) => (e.light ? posterLight(e.name, e.x ? e.x.release : "") : moviePoster(e.m ? e.m.title : e.name, e.m?.slug, e.m?.en, (e.x && e.x.release) || e.m?.release || undefined, true)).catch(() => ""));
    const wait = this.rerendering ? 0 : paged || this.boxLimit > NOW_PAGE ? 150 : 600; // 接著畫下一批時不為了等海報卡住
    const posters = await Promise.all(jobs.map((p) => Promise.race([p, sleep(wait).then(() => undefined)])));
    const late = jobs.filter((_, i) => posters[i] === undefined);
    // 還沒好的每 8 張補畫一次
    const batches: Promise<unknown>[] = [];
    for (let i = 0; i < late.length; i += 8) batches.push(Promise.all(late.slice(i, i + 8)));
    if (batches.length) this.late = batches;
    if (!paged) prefetchPosters(every.filter((e) => !e.light).map((e) => ({ title: e.m ? e.m.title : e.name, slug: e.m?.slug, en: e.m?.en })), 300, 0, 0);
    const thumb = (u: string | undefined) => {
      if (u === undefined) return { src: "" , pending: true };
      const src = posterSrc(u);
      if (src && src === u) cachePoster(u);
      return { src, url: u };
    };
    // 收合的篩選：一行「名稱　目前選的 ▸」，點了展開（一次只展開一個）
    const dirNow = (board.asc ? board.dirs[1].label : board.dirs[0].label), dirNext = (board.asc ? board.dirs[0].label : board.dirs[1].label);
    const weekRow = () => {
      const i = Math.max(0, board.weeks.findIndex((o) => o.id === board.selWeek)), cur = board.weeks[i], older = board.weeks[i + 1], newer = i > 0 ? board.weeks[i - 1] : null, past = i > 0;
      return (
        <div class={"item kv wk" + (past ? " on" : "")}>
          <div class="body"><div class="title">週次</div></div>
          <span class="wk-nav">
            <button class={"wk-b cv l" + (older ? "" : " off")} aria-label="上一週" title="上一週（鍵盤 ←）" onTap={older ? () => { this.boxWeek = older.id; } : undefined}></button>
            {/* 中間那格上面疊一個看不見的系統選單：點了直接跳到任何一週（週次多的時候不用一週一週翻），第一個選項就是最新一週 */}
            <span class={"wk-l" + (past ? " past" : "")}>
              <b>{esc(cur.label)}</b><i aria-hidden="true" />
              <select class="wk-s" name="wk" aria-label="選擇週次" onInput={(v: Record<string, string>) => { const o = board.weeks.find((x) => x.id === v.wk); if (o) this.boxWeek = o.note === "最新" ? "" : o.id; }}>
                {board.weeks.map((o) => <option value={o.id} selected={o.id === cur.id}>{esc(`${o.label}（${o.note}）`)}</option>)}
              </select>
            </span>
            <button class={"wk-b cv r" + (newer ? "" : " off")} aria-label="下一週" title="下一週（鍵盤 →）" onTap={newer ? () => { this.boxWeek = newer.note === "最新" ? "" : newer.id; } : undefined}></button>
          </span>
        </div>
      );
    };
    const filterN = [board.selCountries.length, board.selIssuers.length, board.selGenres.length, board.statusSel ? 1 : 0].filter(Boolean).length;
    // 片名下面的小字：國別、上映日、戲院數、累計票房一段一段排（整段換行、不截字）。今年上映的日期不寫年份，省一點寬度；累計、票房這種數字排最後
    const yNow = todayTPE().slice(0, 4);
    const infoSegs = (lines: string[]): string[] => {
      const all = lines.filter(Boolean).join("｜").split("｜").map((t) => t.trim()).filter(Boolean)
        .map((t) => t.replace(/^(\d{4})\/(\d\d)\/(\d\d) 上映$/, (w, y, mo, d) => (y === yNow ? `${Number(mo)}/${Number(d)} 上映` : w)));
      const money2 = (t: string) => /^(累計|票房) /.test(t);
      return [...all.filter((t) => !money2(t)), ...all.filter(money2)];
    };
    const item = (e: MovieEntry, i: number) => {
      const m = e.m, x = e.x;
      return (
        <Item
          rank={e.rank === null ? undefined : e.rank}
          thumb={thumb(posters[i] as string | undefined)}
          title={e.name}
          segs={infoSegs(e.lines)}
          hi={e.hi}
          tag={e.status ? { text: STATUS_LABEL[e.status], tone: e.status } : undefined}
          chevron={!e.hi}
          onTap={m ? () => this.go(() => this.movieView(m, ""), `讀取《${m.title}》的放映影城…`) : x ? () => this.go(() => this.boxMovieView(x), `讀取《${x.name}》…`) : undefined}
        />
      );
    };
    return (
      <Page title="依電影找場次" subtitle={barSub(board.title)} onBack={() => this.back()}>
        {this.movieModeChips()}
        {this.weekBar(board)}
        {sc === "now" && showtimesStaleNote() ? <Note kind="warn" text={showtimesStaleNote()} /> : null}
        {/* 搜尋放最上面；下面一排是排序（兩種範圍各自的排法） */}
        <Search mag value={this.movieQuery} placeholder={board.scope === "year" ? `在 ${selYears.length > 2 ? selYears.length + " 個年份" : selYears.join("、") + " 年"}的電影裡搜尋` : "在現正上映裡搜尋片名"} onInput={(t) => { this.movieQuery = t; }} />
        {/* 排序：前面標「排序」，最右邊一顆按鈕寫出方向（高→低），點一下反過來；再點一次選中的排法也會反向 */}
        {board.orders.length > 1 ? (
          <div class="sortbar">
            {/* 最左邊是方向按鈕（寫著目前的方向：高到低、新到舊…）：點一下切換；兩個箭頭亮的那個是目前的方向（▲ 小到大、▼ 大到小） */}
            <button class={"dir " + (board.asc ? "asc" : "desc")} aria-label={`排序方向：目前${dirNow}，點一下切換`} onTap={async () => { this.ascBy[sc] = !this.ascBy[sc]; await this.ui.toast(`改成${dirNext}`); }}>
              <span>{esc(dirNow)}</span>
              <span class="arrows" aria-hidden="true"><i class="up">▲</i><i class="down">▼</i></span>
            </button>
            <Chips scroll>
              {board.orders.map((x) => <Chip label={x.label} muted={board.order !== x.id} onTap={() => { if (board.order === x.id) this.ascBy[sc] = !this.ascBy[sc]; else { this.sortBy[sc] = x.id; this.ascBy[sc] = false; } }} />)}
            </Chips>
            <span class="more-hint" aria-hidden="true">›</span>
          </div>
        ) : null}
        {/* 篩選列：年份、評分來源、狀態各一顆；出品國別、發行商、類別放得下就各一顆，放不下收進「更多篩選」 */}
        {(() => {
          const pick = (kind: "year" | "country" | "issuer" | "genre") => () => { this.filt = ""; this.pickQuery = ""; this.go(() => this.boxPickView(kind)); };
          const allYears = selYears.length === years.length;
          const base: (FiltPill | null | false)[] = [
            board.scope === "year" && years.length > 1 && { id: "box.year", text: allYears ? `${years[years.length - 1]}–${years[0]}` : selYears.length > 2 ? `已選 ${selYears.length} 年` : selYears.join("、"), onTap: pick("year") },
            board.rates.length > 1 && { id: "box.rate", text: (board.rates.find((x) => x.id === board.rate) || board.rates[0]).label, note: "番茄指數是影評的分數、爆米花指數是觀眾的分數（都來自爛番茄）；片刻評分是片友打的。", menu: board.rates.map((x) => ({ label: x.label, on: x.id === board.rate, onTap: () => { this.boxRate = x.id; } })) },
            board.statusPicks ? { id: "box.status", text: board.statusSel ? board.statusPicks.find((x) => x.id === board.statusSel)!.label : "狀態", on: !!board.statusSel, menu: board.statusPicks.map((x) => ({ label: x.label, sub: `${x.count} 部`, on: x.id === (board.statusSel || ""), onTap: () => { this.boxStatus = x.id; } })) } : null,
          ];
          const three = [
            countries.length > 1 ? { kind: "country" as const, name: "出品國別", n: board.selCountries.length, sum: board.countrySummary } : null,
            board.issuers.length > 1 ? { kind: "issuer" as const, name: "發行商", n: board.selIssuers.length, sum: board.issuerSummary } : null,
            board.genres.length ? { kind: "genre" as const, name: "類別", n: board.selGenres.length, sum: board.genreSummary } : null,
          ].filter(Boolean) as { kind: "country" | "issuer" | "genre"; name: string; n: number; sum: string }[];
          const fold = three.length > 1 && base.filter(Boolean).length + three.length > 4; // 一排放不下：三種收成一顆
          const onN = three.filter((x) => x.n).length;
          const pills = fold ? [...base, { id: "box.more", text: onN ? `更多篩選・${onN}` : "更多篩選", on: onN > 0 }]
            : [...base, ...three.map((x) => ({ id: "box." + x.kind, text: x.n ? x.sum : x.name, on: x.n > 0, onTap: pick(x.kind) }))];
          const clear = filterN ? () => { this.boxCountry = []; this.boxIssuer = []; this.boxGenre = []; this.boxStatus = ""; } : undefined;
          return this.filtBar(pills, clear) + (fold ? this.filtSheet("box.more", "更多篩選", (
            <div class="fs-list">
              {three.map((x) => (
                <button class={"fs-row" + (x.n ? " on" : "")} onTap={pick(x.kind)}>
                  <span class="fs-b"><b>{esc(x.name)}</b></span><span class="fs-r">{esc(x.sum)}<i class="cv ar r" aria-hidden="true" /></span>
                </button>
              ))}
            </div>
          )) : "");
        })()}
        {/* 週次、評分人數少的片：各一列，直接在列上切換 */}
        {board.weeks.length > 1 || board.fewOption ? (
          <Section>
            {/* 評分人數少的片（分數不太準）要不要排在後面：點一下切換 */}
            {board.fewOption ? <Item kv tone="pick" title={board.rate === "community" ? "未滿人數的片" : "評分人數少的片"} right={board.fewLast ? (board.rate === "community" ? "排在中間 ⇄" : "排在後面 ⇄") : "照分數一起排 ⇄"} chevron={false} onTap={() => { this.boxFewLast = !this.boxFewLast; }} /> : null}
            {/* 週次：一列就能前後換（‹ 上一週、› 下一週）；點中間那格開系統選單直接跳到某一週。正在看過去的週次時中間那格變藍色 */}
            {board.weeks.length > 1 ? weekRow() : null}
          </Section>
        ) : null}
        {/* 「在全部電影和影城裡找」放在「找不到」的上面：放下面會被擠到畫面最底、被底部分頁列蓋住 */}
        {this.movieQuery.trim() ? this.searchAllLink(this.movieQuery.trim()) : null}
        {every.length ? null : <div class={this.movieQuery.trim() ? "empty-near" : ""}><Empty icon="🎞" text={`${sc === "year" ? "歷年電影" : "現正上映"}找不到相符的電影`} /></div>}
        {/* 票房排行只有官方那一週有紀錄的片：新上映的還不在裡面，上面先講一聲，點了換到「所有電影」 */}
        {board.restAll && rows.length && !this.movieQuery.trim() ? <Section><Item title={`另有 ${board.restAll} 部上映中的片還沒有票房資料`} subtitle={`${board.restNew ? `其中 ${board.restNew} 部是這一週之後才上映的新片。` : ""}排在最下面；點這裡看所有電影`} onTap={() => { this.sortBy[sc] = "cinemas"; this.ascBy[sc] = false; }} /></Section> : null}
        {rows.length ? <Section title={board.title} hint={board.footer}>{rows.map(item)}</Section> : null}
        {restRows.length ? <Section title={board.restTitle} hint={board.restFooter}>{restRows.map((e, i) => item(e, rows.length + i))}</Section> : null}
        {total > every.length ? (
          // 不用按：快滑到底時自動接著載入下一批（一次全部畫出好幾千列會卡住，所以還是分批，只是自動）
          <button class="auto-more" onTap={() => { this.boxLimit += paged ? BOX_PAGE * 2 : NOW_PAGE * 2; }}>{`讀取中…已顯示 ${every.length}／${total} 部`}</button>
        ) : null}
      </Page>
    );
  }

  /** 票房排行上、場次通已經沒有場次的片：海報、評分、預告、片刻評分與票房 */
  /** 歷次上映：這部片在票房資料裡的每一次上映（首映、重映各一列）和合計；只有一次上映就不顯示。點其他那幾列可以過去看那一次的資料 */
  runsSection(x: BoxOfficeItem): string {
    const rows = boxRunRows(x);
    if (!rows.length) return "";
    return (
      <Section title={`《${boxRunsName(x)}》歷次上映`} hint="官方把每一次上映分開算，這裡把同一部片的放在一起；合計只算官方有收錄的這幾次。資料從 2016 年開始，更早的上映沒有紀錄，沒另外登記的重映也不會有。">
        {rows.map((r) => (
          <Item
            title={r.title + (r.current ? "（這一筆）" : "")}
            subtitle={r.note}
            right={r.value}
            head={!r.run}
            chevron={!!r.run && !r.current}
            onTap={r.run && !r.current ? () => this.go(() => this.boxMovieView(r.run!), `讀取《${r.run!.name}》…`) : undefined}
          />
        ))}
      </Section>
    );
  }
  async boxMovieView(x: BoxOfficeItem): Promise<string> {
    filmHint(x.name, x.release);
    const [e, info, bg] = await Promise.all([this.extras(x.name, undefined, undefined, x.release), boxInfo(x).catch(() => null), movieGenres(x.name, x.release).catch(() => [] as string[])]);
    const bog = e.c && typeof e.c === "object" ? e.c.og : undefined; // 管理員核可的類別優先
    const bGenres = bog && bog.length && overApplies(x.name, x.release) ? genreNames(bog) : bg; // 核可的類別是針對某一年那一部：同名不同年的不套用
    const bGuess = await this.genreGuess(x.name, bGenres, "", x.release);
    const boxRt = await this.runtimeById(x.name, x.release);
    // 劇情簡介（伺服器向 TMDB 查的）：讀太久就先畫其他的，讀好再補上
    const introJob = loadIntro(x.name, x.release).catch(() => ({ intro: "", director: "", cast: "", orig: "" }));
    const introGot = await Promise.race([introJob, sleep(this.rerendering ? 0 : 800).then(() => undefined)]);
    // 重映的判斷要另外兩份資料（從分享連結、收藏直接進來時還沒讀）：同樣是讀好再補上
    const rr = rerunDataReady();
    const rrDone = rr ? await Promise.race([rr.then(() => true), sleep(this.rerendering ? 0 : 800).then(() => false)]) : true;
    const waiting: Promise<unknown>[] = [];
    if (introGot === undefined) waiting.push(introJob);
    if (rr && !rrDone) waiting.push(rr);
    if (waiting.length) this.late = waiting;
    const boxTmdb = await Promise.race([tmdbMovieUrl(x.name, x.release).catch(() => ""), sleep(1500).then(() => "")]);
    const about = movieAbout(introGot || null); // 簡介本文，加上導演、演員各一行（跟有場次的電影頁同一種排法）
    const date = x.release.replace(/-/g, "/");
    const orig = introGot && introGot.orig && introGot.orig !== x.name ? introGot.orig : ""; // 原文片名（伺服器向 TMDB 查的；跟簡介同一份）
    return (
      <Page title={x.name} subtitle={orig || `票房第 ${x.rank} 名`} onBack={() => this.back()}>
        {this.hero(e, x.name, this.infoLines({ title: x.name, orig, genres: bGenres, country: boxCountryText(x.country), runtime: runtimeLabel(x.name, x.release, boxRt), show: [{ t: x.release ? `${date} 上映` : STATUS_LABEL[boxStatus(x)], nw: true }] }), undefined, { genres: bGenres, release: x.release }, { noCommunity: true })}
        {comboIs(x.name) ? null : this.genreReportEntry(x.name, bGenres, "", x.release, bGuess, !!(e.x?.poster || e.p) || e.loading, !e.r || !!(e.r.imdb || e.r.tomato || e.r.popcorn), "top")}
        {/* 先說清楚沒有場次，免得往下找半天（使用者要的：放在海報、按鈕下面） */}
        <Note text="這部片已經下檔，場次通目前沒有它的場次。" />
        {comboIs(x.name) ? null : this.community(x.name, e.c, x.release)}
        {/* 歷年的連映場也一樣：簡介、片刻評分在各片自己的頁面，這一頁只留連映內容和票房 */}
        {comboIs(x.name) ? null : this.aboutSection(x.name, about, "資料來自 TMDB。", "", { TMDB: boxTmdb })}
        {comboIs(x.name) ? null : this.related(x.name, String(x.release || ""))}
        {/* 個別資訊：跟官方網站列的欄位一樣（國別、發行、出品、上映日期、院數、票數、金額） */}
        <Section title="票房資訊" hint="資料來源：國家電影及視聽文化中心「全國電影票房統計」。">
          <Item kv title="狀態" tag={{ text: STATUS_LABEL[boxStatus(x)], tone: boxStatus(x) }} />
          <Item kv title="票房名次" right={`第 ${x.rank} 名`} chevron={false} />
          {this.infoRows(x, info)}
        </Section>
        {this.runsSection(x)}
      </Page>
    );
  }

  async movieListView(): Promise<string> {
    if (this.movieMode === "fest") return this.festivalListView();
    if (this.movieMode === "box" || this.movieMode === "year") return this.boxOfficeView();
    // 即將上映：場次通已經有場次的片＋還沒有場次的片（伺服器整理的近期上映片單），依上映月份分段
    const board = await loadSoonBoard(this.movieQuery, { when: this.soonWhen, state: this.soonState });
    const list = board.groups.flatMap((g) => g.items);
    prefetchPosters(list.filter((e) => e.m).map((e) => e.m as TwMovie)); // 背景先抓海報，進電影頁就不用等
    // 每一列的小海報：手機上記過、伺服器查好的立刻有；要上網找的最多等 0.6 秒，其餘每好一批就在原位補畫
    const jobs = list.map((e) => (e.m ? moviePoster(e.m.title, e.m.slug, e.m.en, e.m.release || undefined, true) : moviePoster(e.title, undefined, undefined, undefined, true)).catch(() => ""));
    const got = await Promise.all(jobs.map((p) => Promise.race([p, sleep(this.rerendering ? 0 : 600).then(() => undefined)])));
    const pending = jobs.filter((_, i) => got[i] === undefined);
    const late: Promise<unknown>[] = [];
    for (let i = 0; i < pending.length; i += 8) late.push(Promise.all(pending.slice(i, i + 8)));
    if (late.length) this.late = late;
    const thumbOf = new Map<SoonEntry, { src: string; url?: string; pending?: boolean }>();
    list.forEach((e, i) => {
      const u = got[i];
      if (u === undefined) return void thumbOf.set(e, { src: "", pending: true });
      const src = posterSrc(u);
      if (src && src === u) cachePoster(u);
      thumbOf.set(e, { src, url: u });
    });
    const monthKey = (title: string) => title.replace(/（\d+）$/, "");
    const item = (e: SoonEntry) => {
      const m = e.m, u = e.u;
      return (
        <Item
          thumb={thumbOf.get(e)}
          title={e.title}
          segs={e.lines.filter(Boolean).join("｜").split("｜").map((t) => t.trim()).filter(Boolean)}
          onTap={m ? () => this.go(() => this.movieView(m, ""), `讀取《${m.title}》的放映影城…`) : u ? () => this.go(() => this.soonMovieView(u), `讀取《${u.title}》…`) : undefined}
        />
      );
    };
    return (
      <Page title="依電影找場次" subtitle={`即將上映 ${board.total} 部｜${board.open} 部可查場次`} onBack={() => this.back()}>
        {this.movieModeChips()}
        <Search mag value={this.movieQuery} placeholder="在即將上映裡搜尋片名" onInput={(t) => { this.movieQuery = t; }} />
        {/* 篩選列：上映時間（月份多，底部面板排成格子、照年份分組）、場次（三個選項，小選單） */}
        {this.filtBar([
          { id: "soon.when", text: board.when ? board.whenLabel : "上映時間", on: !!board.when },
          { id: "soon.state", text: board.state ? board.stateLabel : "場次", on: !!board.state, menu: board.states.map((x) => ({ label: x.label, sub: `${x.count} 部`, on: x.id === board.state, onTap: () => { this.soonState = x.id; } })) },
        ], board.when || board.state ? () => { this.soonWhen = ""; this.soonState = ""; } : undefined)}
        {this.filtSheet("soon.when", "上映時間", (() => {
          const cell = (w: { id: string; count: number }, label: string) => (
            <button class={"fs-c" + (w.id === board.when ? " on" : "")} aria-pressed={w.id === board.when ? "true" : "false"} onTap={() => { this.soonWhen = w.id; this.filt = ""; }}><b>{esc(label)}</b><small>{w.count} 部</small></button>
          );
          const isMonth = (id: string) => /^\d{4}-\d\d$/.test(id);
          const yearsOf = Array.from(new Set(board.whens.filter((w) => isMonth(w.id)).map((w) => w.id.slice(0, 4))));
          return (
            <>
              <div class="fl-g"><div class="fs-grid">{board.whens.filter((w) => !isMonth(w.id)).map((w) => cell(w, w.label))}</div></div>
              {yearsOf.map((y) => (
                <div class="fl-g"><span class="fl-t">{y} 年</span><div class="fs-grid">{board.whens.filter((w) => w.id.slice(0, 4) === y && isMonth(w.id)).map((w) => cell(w, `${Number(w.id.slice(5, 7))} 月`))}</div></div>
              ))}
            </>
          );
        })())}
        {/* 每個月份一段，點月份那一列可以收合 */}
        {board.groups.map((g, i) => {
          const shut = this.soonShut.indexOf(monthKey(g.title)) >= 0;
          return (
            <Section hint={i === board.groups.length - 1 ? board.footer : ""}>
              <Item kv title={g.title} right={shut ? "展開 ▸" : "收合 ▾"} chevron={false} onTap={() => { const k = monthKey(g.title); this.soonShut = shut ? this.soonShut.filter((x) => x !== k) : [...this.soonShut, k]; }} />
              {shut ? null : g.items.map(item)}
            </Section>
          );
        })}
        {/* 「在全部電影和影城裡找」放在「找不到」的上面：放下面會被擠到畫面最底、被底部分頁列蓋住 */}
        {list.length || !this.movieQuery.trim() ? null : this.searchAllLink(this.movieQuery.trim())}
        {list.length ? null : <div class={this.movieQuery.trim() ? "empty-near" : ""}><Empty icon="🎞" text="即將上映找不到相符的電影" /></div>}
        {list.length && this.movieQuery.trim() ? this.searchAllLink(this.movieQuery.trim()) : null}
      </Page>
    );
  }

  /** 還沒有場次的即將上映片：海報、評分、預告，加上映日期 */
  async soonMovieView(u: UpcomingFilm): Promise<string> {
    filmHint(u.title, u.release);
    const e = await this.extras(u.title, undefined, u.en, undefined, u.poster || undefined);
    const date = u.release.replace(/-/g, "/");
    const soonAbout = movieAbout({ ...u, ids: u.pi, ...(u.il ? { lang: u.il } : {}) });
    const tmdbLink = u.tm ? `https://www.themoviedb.org/movie/${u.tm}?language=zh-TW` : "";
    // 簡介的來源：TMDB 沒有中文簡介時，資料流程改用開眼電影網這部片介紹頁的文案（演職員照舊來自 TMDB）
    const soonHint = u.is === "at" && soonAbout.text ? (soonAbout.credits ? "簡介來自開眼，演職員來自 TMDB。" : "簡介來自開眼。") : "資料來自 TMDB。";
    const soonRt = u.runtime || (await this.runtimeById(u.title, u.release));
    const soonGenres = e.genres && e.genres.length ? e.genres : await movieGenres(u.title, u.release).catch(() => [] as string[]);
    return (
      <Page title={u.title} subtitle={u.en && u.en !== u.title ? u.en : `${date} 上映`} ptr onBack={() => this.back()}>
        {this.hero(e, u.title, this.infoLines({ title: u.title, orig: u.en, genres: soonGenres, runtime: runtimeLabel(u.title, u.release, soonRt), rating: u.rating, show: [{ t: date ? `${date} ${u.approx ? "當週" : ""}上映` : "即將上映", nw: true }] }), { en: u.en, poster: u.poster }, { genres: soonGenres, en: u.en, release: u.release })}
        {soonAbout.text || soonAbout.credits ? (
          <Section title={soonAbout.text ? "劇情簡介" : "導演與演員"} hint={soonHint} hintLinks={{ TMDB: tmdbLink, 開眼: u.is === "at" ? u.url : "" }}>
            {this.aboutBody(soonAbout, communityKey(u.title))}
          </Section>
        ) : null}
        <Note text="影城還沒有排這部片的場次。通常上映前一到兩週會開放，到時候這裡會自動變成可以查場次。上映日期可能再調整。" />
        <Button label="🌐 開眼電影網的介紹" kind="secondary" onTap={() => Safari.open(u.url)} />
      </Page>
    );
  }

  // 日期、縣市、特殊廳都可以複選（點一下選、再點一下取消）；換一部片時日期重來
  infoOpen = false; // 電影頁的票房資訊有沒有展開（預設收合）
  relMem: Record<string, Related | null | undefined> = {}; // 相關電影：undefined = 還在讀，null = 沒有
  relAt: Record<string, number> = {}; // 上次讀的時間：隔一陣子在背景重讀海報（剛回報、換過海報的片才會跟著換）
  relOpen = ""; // 哪一部片的「相關電影」展開了（預設收成一行）
  /** 電影頁的「相關電影」：同系列（照上映年，一排海報左右滑）＋片名相近（清單）。預設收成一行；沒有相關的片整塊不出現。資料在背景讀，讀好才補上 */
  // ── 影人（演員、導演、監製、編劇）──
  /** 簡介和演職員：名字一個一個可以點（進影人頁）。沒有分開的名字（影展片的文字）就照原本的排法 */
  /** 第一次看到有演職員的電影頁：在那一頁上直接示範影人功能（把演職員那一塊、名字、首頁分頁依序打亮，旁邊說明；每台裝置只出現一次）。
   *  示範由畫面那邊的 __tour 做（ui.ts）；演職員不在畫面上（簡介收起來了）就不開始，下次再說 */
  peopleTip(): void {
    if (!IS_WEB || this.settings.peopleTourSeen || this.peopleTipDue || this.tourRan) return;
    this.peopleTipDue = true;
    const depth = this.stack.length;
    (globalThis as any).setTimeout(() => {
      this.peopleTipDue = false;
      if (this.settings.peopleTourSeen || this.stack.length !== depth) return; // 已經離開那一頁就下次再說
      const start = (globalThis as any).__tour;
      if (this.tourRan || typeof start !== "function" || !start(PEOPLE_TOUR)) return;
      this.tourRan = true;
      this.settings.peopleTourSeen = Date.now(); saveSettings(this.settings);
    }, 900);
  }
  aboutBody(about: AboutOut, key: string): string {
    if (about.lines.some((l) => l.people.some((p) => p.id))) this.peopleTip();
    // 簡介不是中文（TMDB 只有英文或原文）：附「翻譯成繁體中文」（開 Google 翻譯，只帶簡介的文字），跟影人頁同一種做法
    const tr = about.text && about.lang ? (
      <div class="about-tr"><span>目前只有{introLangName(about.lang)}</span><button type="button" onTap={() => Safari.open("https://translate.google.com/?sl=auto&tl=zh-TW&op=translate&text=" + encodeURIComponent(about.text.slice(0, 1800)))}>翻譯成繁體中文</button></div>
    ) : null;
    if (!about.lines.length) return tr ? <div class="para"><div class="para-text">{esc(about.text)}</div>{tr}</div> : <Para text={about.text || about.credits} dim={about.text ? about.credits : ""} />;
    const rows = about.lines.map((l) => {
      // 演員現在是完整的名單（大片常有上百位）：超過 15 位先列 10 位，點了才全部列出來
      const cut = (l.label === "演員" || l.label === "主演") && l.people.length > 15 && this.castOpenFor !== key ? 10 : l.people.length;
      return (
        <div class="cr-row">
          <span class="cr-l">{l.label}</span>
          <span class="cr-v">
            {l.people.slice(0, cut).map((p, i) => <>{i ? "、" : ""}{p.id || !p.ask || p.ask.length ? <button class="cr-n" onTap={() => this.openPerson(p)}>{esc(p.name)}</button> : esc(p.name)}</>)}
            {cut < l.people.length ? <>…<button class="cr-more" onTap={() => { this.castOpenFor = key; }}>顯示全部 {l.people.length} 位</button></> : null}
          </span>
        </div>
      );
    });
    return (
      <div class="para">
        {about.text ? <div class="para-text">{esc(about.text)}</div> : null}
        {tr}
        <div class={about.text ? "dim cr" : "cr"}>{rows}</div>
      </div>
    );
  }
  /** 點了一個名字：有 TMDB 人物編號就直接開那個人；沒有編號的（場次通的文案、片庫的片）用名字找，只有一位名字完全相同就直接開。
   *  影展官網的名字（ask）譯名常跟 TMDB 不同、也沒有別的資料可以對：一律列出找到的人給使用者自己認，不自動挑 */
  openPerson(p: CreditPerson): void {
    if (p.id) this.go(() => this.personView(p.id, { name: p.name }), `讀取 ${p.name}…`);
    else if (p.ask) this.go(() => this.personFindView(p.ask!, false), `正在找 ${p.name}…`);
    else this.go(() => this.personFindView([p.name], true), `正在找 ${p.name}…`);
  }
  /** 收藏或取消收藏一位影人（最多 200 位） */
  toggleFavPerson(who: { id: number; name: string; orig?: string; img?: string }): void {
    const favP = this.settings.favPeople || [];
    if (favP.some((x) => x.id === who.id)) this.settings.favPeople = favP.filter((x) => x.id !== who.id);
    else if (favP.length >= 200) { void this.ui.toast("收藏影人最多 200 位，請先取消幾位"); return; }
    else this.settings.favPeople = [...favP, { id: who.id, name: who.name, ...(who.orig ? { orig: who.orig } : {}), ...(who.img ? { img: who.img } : {}), at: Date.now() }];
    saveSettings(this.settings);
  }
  /** heart = 右邊放愛心（管理收藏影人頁）：點名字進影人頁，點愛心收藏或取消 */
  personRow(who: PersonHit, line?: string, heart = false): string {
    const img = personImg(who.img);
    const sub = line !== undefined ? line : [who.orig, roleText(who.roles), who.n ? `片刻有 ${who.n} 部` : ""].filter(Boolean).join("・");
    if (heart) {
      const on = (this.settings.favPeople || []).some((x) => x.id === who.id);
      return (
        <div class="pp">
          <button class="pp-go" onTap={() => this.go(() => this.personView(who.id, { name: who.name, orig: who.orig, img: who.img }), `讀取 ${who.name}…`)}>
            <span class="pp-av" aria-hidden="true">{esc(Array.from(who.name)[0] || "")}{img ? <img src={img} alt="" loading="lazy" onerror="this.style.display='none'" /> : null}</span>
            <span class="pp-t"><b>{esc(who.name)}</b>{sub ? <small>{esc(sub)}</small> : null}</span>
          </button>
          <button class="pp-act" aria-label={on ? `取消收藏${who.name}` : `收藏${who.name}`} aria-pressed={on ? "true" : "false"} onTap={() => this.toggleFavPerson(who)}>{toggleIcon(on ? "♥" : "♡")}</button>
        </div>
      );
    }
    return (
      <button class="pp" onTap={() => this.go(() => this.personView(who.id, { name: who.name, orig: who.orig, img: who.img }), `讀取 ${who.name}…`)}>
        <span class="pp-av" aria-hidden="true">{esc(Array.from(who.name)[0] || "")}{img ? <img src={img} alt="" loading="lazy" onerror="this.style.display='none'" /> : null}</span>
        <span class="pp-t"><b>{esc(who.name)}</b>{sub ? <small>{esc(sub)}</small> : null}</span>
        <span class="pp-c" aria-hidden="true">›</span>
      </button>
    );
  }
  peopleJob: { q: string; all: boolean; job: Promise<PersonHit[]> } | null = null;
  peopleFar: { q: string; got: PersonHit[] | null } | null = null; // 片刻的索引裡沒有這個名字時，TMDB 找到的人（null = 還在找）
  /** 首頁搜尋的「影人」那一組：片刻的人名索引裡名字符合的（最多 3 位）；索引裡沒有，就直接列出 TMDB 找到的（名字要包含搜尋字，最多 5 位）。
   *  索引第一次要下載：還沒好就先不畫，讀好再補上（不擋片名的結果）。回傳這一組的畫面和還在等的工作（第一次畫的時候要交給 late，讀好才會補畫） */
  async peopleSection(q: string): Promise<{ html: string; wait: Promise<unknown>[] }> {
    const all = peopleAllLoaded();
    if (!this.peopleJob || this.peopleJob.q !== q || this.peopleJob.all !== all) this.peopleJob = { q, all, job: searchPeople(q).catch(() => [] as PersonHit[]) };
    const job = this.peopleJob.job;
    const got = await Promise.race([job, sleep(this.rerendering ? 0 : 150).then(() => null)]);
    const canFind = Array.from(q.trim()).length >= 2;
    const wait: Promise<unknown>[] = [];
    if (!got) wait.push(job);
    if (!all && canFind) wait.push(peopleRest());
    if (canFind && (!this.peopleFar || this.peopleFar.q !== q)) {
      const mine = (this.peopleFar = { q, got: null as PersonHit[] | null });
      const key = personNameKey(q);
      wait.push((async () => {
        await peopleRest().catch(() => null);
        if ((await searchPeople(q).catch(() => [] as PersonHit[])).length) { mine.got = []; return; }
        await sleep(700);
        if (this.homeQuery.trim() !== q) { mine.got = []; return; }
        const found = await personFind(q).catch(() => [] as PersonHit[]);
        // TMDB 的人物搜尋很寬鬆（搜片名「沙丘」會回不相干的人）：名字要包含搜尋字才列。
        // 例外：三個字以上、TMDB 只回一兩位（多半是用別名對到的，例如中文名 → 韓文本名）也列
        const strict = found.filter((p) => personNameKey(p.name).includes(key) || (!!p.orig && personNameKey(p.orig).includes(key)));
        mine.got = (strict.length ? strict : Array.from(key).length >= 3 && found.length <= 2 ? found : []).slice(0, 5);
      })().catch(() => { mine.got = []; }));
    }
    if (!got) return { html: "", wait };
    // 片刻沒有：停手 0.7 秒才去問 TMDB（跟找片庫同樣的做法，省查詢額度）。
    // 這件工作要在第一次畫的時候就交出去（wait）：搜尋欄還在打字中，只有 late 那一套會補畫
    const far = !got.length && this.peopleFar && this.peopleFar.q === q ? this.peopleFar.got || [] : [];
    const list = got.length ? got : far;
    if (!list.length) return { html: "", wait };
    return { wait, html: (
      <Section title="影人" hint={got.length ? undefined : "片刻的片裡沒有這個名字，以上是 TMDB 找到的。"}>
        {list.map((p) => this.personRow(p))}
        {got.length && canFind ? <Item title="到 TMDB 找更多影人" muted onTap={() => this.go(() => this.personFindView([q.trim()], false), `正在找「${q.trim()}」…`)} /> : null}
      </Section>
    ) };
  }
  /** 用名字找影人：片刻索引裡名字符合的，加上 TMDB 的人物搜尋。names = 要試的名字（影展官網的名字有中文、原文兩種寫法：依序試，前一個沒結果才試下一個）。
   *  direct = 從電影頁點名字進來的：只有一位名字完全相同就直接開 */
  async personFindView(names: string[], direct: boolean): Promise<string> {
    await peopleRest().catch(() => undefined);
    const shown = names.join(" ");
    let local: PersonHit[] = [], remote: PersonHit[] = [], err = "", name = names[0] || "";
    for (const n of names) {
      name = n;
      local = await searchPeople(n, 8).catch(() => [] as PersonHit[]);
      const same = (p: PersonHit) => personNameKey(p.name) === personNameKey(n) || (!!p.orig && personNameKey(p.orig) === personNameKey(n));
      const exact = local.filter(same);
      if (direct && exact.length === 1) return this.personView(exact[0].id, exact[0]);
      err = "";
      try { remote = await personFind(n); } catch (e) { remote = []; err = String((e as Error)?.message || e); }
      const seen = new Set(local.map((p) => p.id));
      remote = remote.filter((p) => !seen.has(p.id));
      if (direct && !exact.length) { const one = remote.filter(same); if (one.length === 1) return this.personView(one[0].id, one[0]); }
      if (direct && exact.length) local = exact;
      if (local.length || remote.length) break;
    }
    const list = [...local, ...remote];
    return (
      <Page title="影人" subtitle={list.length ? `「${name}」找到 ${list.length} 位` : `「${shown}」`} onBack={() => this.back()}>
        {list.length ? <Section hint="名字相同不一定是同一個人，請從作品確認。資料來自 TMDB。">{list.map((p) => this.personRow(p))}</Section> : <Empty icon="🔎" text={err || "TMDB 上找不到這個名字的影人（譯名可能不同）。"} />}
      </Page>
    );
  }
  favPplOpen = false; // 首頁的收藏影人清單有沒有展開
  favPplJob: { sig: string; at: number; job: Promise<Record<number, { now: string[]; soon: string[] }>> } | null = null;
  /** 收藏的影人各有哪些片在上映、即將上映（展開才查；5 分鐘內查過的直接用） */
  favPeopleJob(list: FavPerson[]): Promise<Record<number, { now: string[]; soon: string[] }>> {
    const sig = list.map((x) => x.id).join(",");
    if (!this.favPplJob || this.favPplJob.sig !== sig || Date.now() - this.favPplJob.at > 300e3) this.favPplJob = { sig, at: Date.now(), job: peopleNowSoon(list.map((x) => x.id)).catch(() => ({})) };
    return this.favPplJob.job;
  }
  favPersonRow(f: FavPerson, st?: { now: string[]; soon: string[] }, heart = false): string {
    const cut = (l: string[]) => l.slice(0, 2).join("、") + (l.length > 2 ? `等 ${l.length} 部` : "");
    const line = st ? [st.now.length ? `上映中：${cut(st.now)}` : "", st.soon.length ? `即將上映：${cut(st.soon)}` : ""].filter(Boolean).join("\n") || f.orig || "" : f.orig || "";
    return this.personRow({ id: f.id, name: f.name, orig: f.orig || "", img: f.img || "", n: 0, roles: 0 }, line, heart);
  }
  favPplQuery = ""; // 管理收藏影人頁的搜尋字
  favPplFind: { q: string; local: PersonHit[]; far: PersonHit[] | null; err: string; job: Promise<unknown> } | null = null;
  /** 管理收藏影人：上面是已經收藏的（點愛心取消）；搜尋名字可以找其他影人來收藏——先找片刻的人名索引，停手 0.7 秒再加上 TMDB 找到的 */
  async favPeopleView(): Promise<string> {
    const list = this.settings.favPeople || [];
    const q = this.favPplQuery.trim();
    if (!q) {
      const st = list.length ? await Promise.race([this.favPeopleJob(list), sleep(this.rerendering ? 0 : 1500).then(() => null)]) : {};
      if (!st) this.late = [this.favPeopleJob(list)];
      return (
        <Page title="收藏影人" subtitle={list.length ? `已收藏 ${list.length} 位` : "還沒有收藏的影人"} onBack={() => this.back()}>
          <Search mag value={this.favPplQuery} placeholder="搜尋影人的名字來收藏" onInput={(t) => { this.favPplQuery = t; }} />
          <Section title={`已收藏（${list.length}）`} hint={list.length ? "點名字看他的作品；點 ♥ 取消收藏。" : "還沒有收藏。在上面搜尋名字，點 ♡ 就可以收藏；電影頁點導演、演員的名字也能進影人頁收藏。"}>
            {list.map((f) => this.favPersonRow(f, (st || {})[f.id], true))}
          </Section>
        </Page>
      );
    }
    const short = Array.from(q).length < 2;
    if (!short && (!this.favPplFind || this.favPplFind.q !== q)) {
      const mine: NonNullable<App["favPplFind"]> = (this.favPplFind = { q, local: [], far: null, err: "", job: Promise.resolve() });
      mine.job = (async () => {
        await peopleRest().catch(() => undefined);
        mine.local = await searchPeople(q, 12).catch(() => [] as PersonHit[]);
        await sleep(700);
        if (this.favPplQuery.trim() !== q) return;
        // TMDB 的人物搜尋很寬鬆：片刻已經有符合的人時，TMDB 的只列名字包含搜尋字的；片刻沒有才全部列出來讓人自己認
        try {
          const seen = new Set(mine.local.map((p) => p.id)), key = personNameKey(q);
          mine.far = (await personFind(q)).filter((p) => !seen.has(p.id) && (!mine.local.length || personNameKey(p.name).includes(key) || (!!p.orig && personNameKey(p.orig).includes(key)))).slice(0, 8);
        }
        catch (e) { mine.far = []; mine.err = String((e as Error)?.message || e); }
      })().catch(() => { mine.far = mine.far || []; });
    }
    const f = short ? null : this.favPplFind!;
    // 這件工作只在第一次畫這個搜尋字的時候交出去（搜尋欄還在打字中，只有 late 會補畫）
    if (f && f.far === null) this.late = [f.job];
    const local = f ? (f.local.length ? f.local : await Promise.race([searchPeople(q, 12).catch(() => [] as PersonHit[]), sleep(this.rerendering ? 0 : 300).then(() => [] as PersonHit[])])) : [];
    const far = (f && f.far) || [];
    const waiting = !!f && f.far === null;
    return (
      <Page title="收藏影人" subtitle={list.length ? `已收藏 ${list.length} 位` : "還沒有收藏的影人"} onBack={() => this.back()}>
        <Search mag value={this.favPplQuery} placeholder="搜尋影人的名字來收藏" onInput={(t) => { this.favPplQuery = t; }} />
        {short ? <Note text="請輸入兩個字以上。" /> : null}
        {local.length ? <Section title="片刻的片裡有的" hint="點名字看他的作品；點 ♡ 收藏、♥ 取消。">{local.map((p) => this.personRow(p, undefined, true))}</Section> : null}
        {far.length ? <Section title="TMDB 找到的" hint="名字相同不一定是同一個人，請點進去從作品確認。">{far.map((p) => this.personRow(p, undefined, true))}</Section> : null}
        {!short && waiting ? <Note text="正在找…" /> : null}
        {!short && !waiting && !local.length && !far.length ? <Note text={(f && f.err) || "找不到這個名字的影人（譯名可能不同），換個寫法試試。"} /> : null}
      </Page>
    );
  }
  personRole = 0; // 影人頁只看哪一種身分（0 = 全部）
  personFor = 0;
  personSt = ""; // 影人頁只看哪一種狀態（"" = 全部）
  personBioOpen = 0; // 哪一位的簡介展開了
  async personView(id: number, hint?: { name?: string; orig?: string; img?: string }): Promise<string> {
    this.pageRoute = `pe=${id}`;
    if (this.personFor !== id) { this.personFor = id; this.personRole = 0; this.personSt = ""; }
    const pg = await personPage(id, hint).catch(() => null);
    if (!pg) return <Page title={(hint && hint.name) || "影人"} ptr onBack={() => this.back()}><Empty icon="🎬" text="暫時讀不到這位影人的資料，請稍後再試。" /></Page>;
    const favP = this.settings.favPeople || [];
    const isFav = favP.some((x) => x.id === id);
    const toggleFav = () => this.toggleFavPerson({ id, name: pg.name, orig: pg.orig, img: pg.imgPath });
    // 作品只有一份清單：上映中 → 即將上映 → 其他依年份新到舊。片刻接得上台灣資料的標「上映中／即將上映／已下檔」，接不上的（2016 年以前或沒在台灣上映）不標
    const st = (f: PersonFilm) => (!f.tw ? "" : f.tw.kind === "now" ? (f.tw.m.pre ? "soon" : "now") : f.tw.kind === "soon" ? "soon" : "gone");
    const ord = (f: PersonFilm) => (st(f) === "now" ? 0 : st(f) === "soon" ? 1 : 2);
    const all = [...pg.tw, ...pg.more].sort((x, y) => ord(x) - ord(y) || y.y - x.y);
    const count = (bit: number) => all.filter((f) => f.roles & bit).length;
    const roles = ROLE_NAMES.filter(([b]) => count(b));
    const role = roles.some(([b]) => b === this.personRole) ? this.personRole : 0;
    const byRole = role ? all.filter((f) => f.roles & role) : all;
    const STS: [string, string][] = [["now", "上映中"], ["soon", "即將上映"], ["gone", "已下檔"]];
    const sts = STS.filter(([k]) => byRole.some((f) => st(f) === k));
    const stPick = sts.some(([k]) => k === this.personSt) ? this.personSt : "";
    const list = stPick ? byRole.filter((f) => st(f) === stPick) : byRole;
    const { lim, more: moreBtn } = this.showAllOf(`person|${id}|${role}|${stPick}`, 12);
    const shown = list.slice(0, lim("all"));
    const thumb = await this.listThumbs(shown.map((f, i) => ({ key: "f|" + i, job: () => personPoster(f) })));
    const sub = (f: PersonFilm) => [[f.y ? `${f.y}` : "", roleText(f.roles)].filter(Boolean).join("｜"), !f.tw && f.c && f.c.o && f.c.o !== f.title ? f.c.o : ""].filter(Boolean).join("\n");
    const tag = (f: PersonFilm) => { const k = st(f); return k ? { text: (STS.find((x) => x[0] === k) || ["", ""])[1], tone: k } : undefined; };
    // 簡介：TMDB 上有什麼語言就顯示什麼（繁中優先）；不是繁中的給一顆「翻譯成繁體中文」（開 Google 翻譯，只帶簡介的文字）
    const LANG: Record<string, string> = { en: "英文", ja: "日文", ko: "韓文", fr: "法文", de: "德文", es: "西班牙文", it: "義大利文" };
    const bioLang = pg.bioLang === "zh-TW" || pg.bioLang === "zh-HK" ? "" : pg.bioLang.startsWith("zh") ? "簡體中文" : pg.bioLang ? LANG[pg.bioLang] || "原文" : "";
    const dmy = (d: string) => `${Number(d.slice(0, 4))}/${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
    const facts = [pg.born ? `${dmy(pg.born)} 出生` : "", pg.died ? `${dmy(pg.died)} 逝世` : "", pg.place].filter(Boolean).join("｜");
    const bioLong = pg.bio.length > 110, bioOpen = !bioLong || this.personBioOpen === id;
    return (
      <Page title="影人" ptr onBack={() => this.back()}>
        <div class="pp-head">
          <span class="pp-av big" aria-hidden="true">{esc(Array.from(pg.name)[0] || "")}{pg.img ? <img src={pg.img} alt="" onerror="this.style.display='none'" /> : null}</span>
          <span class="pp-t"><b>{esc(pg.name)}</b>{pg.orig ? <small>{esc(pg.orig)}</small> : null}</span>
          <span class="pp-acts">
            <button class={"fav" + (isFav ? " on" : "")} aria-label={isFav ? "取消收藏這位影人" : "收藏這位影人"} aria-pressed={isFav ? "true" : "false"} onTap={toggleFav}>{lucide(isFav ? "heart!" : "heart", 18)}</button>
            {IS_WEB ? <button class="fav share" aria-label="分享這位影人" onTap={() => this.sharePerson(id, pg.name)}>{SHARE_ICON}</button> : null}
          </span>
        </div>
        {pg.bio || facts ? (
          <Section title="簡介" hint={pg.bio ? (bioLang ? `簡介來自 TMDB，目前只有${bioLang}。` : "簡介來自 TMDB。") : undefined}>
            <div class={"pp-bio" + (bioOpen ? "" : " clamp")}>
              {facts ? <div class="pp-facts">{esc(facts)}</div> : null}
              {pg.bio ? <div class="pp-bio-t">{esc(pg.bio)}</div> : null}
            </div>
            {bioLong || (pg.bio && bioLang) ? (
              <div class="pp-bio-act">
                {bioLong ? <button type="button" onTap={() => { this.personBioOpen = bioOpen ? 0 : id; }}>{bioOpen ? "收合" : "展開全文"}</button> : null}
                {pg.bio && bioLang ? <button type="button" onTap={() => Safari.open("https://translate.google.com/?sl=auto&tl=zh-TW&op=translate&text=" + encodeURIComponent(pg.bio.slice(0, 1800)))}>翻譯成繁體中文</button> : null}
              </div>
            ) : null}
          </Section>
        ) : null}
        {roles.length > 1 ? <Seg active={String(role)} items={[{ id: "0", label: `全部 ${all.length}` }, ...roles.map(([b, n]) => ({ id: String(b), label: `${n} ${count(b)}` }))]} onPick={(v) => { this.personRole = Number(v) || 0; }} /> : null}
        {sts.length && byRole.some((f) => !st(f) || sts.length > 1) ? <Seg active={stPick} items={[{ id: "", label: "全部" }, ...sts.map(([k, n]) => ({ id: k, label: `${n} ${byRole.filter((f) => st(f) === k).length}` }))]} onPick={(v) => { this.personSt = v; }} /> : null}
        {list.length ? (
          <Section title={`作品（${list.length}）`} hint={pg.partial ? undefined : "沒有標示的是 2016 年以前或沒在台灣上映的片，沒有台灣的場次和票房資料。作品資料來自 TMDB。"}>
            {shown.map((f, i) => <Item thumb={thumb("f|" + i)} title={f.title} subtitle={sub(f)} tag={tag(f)} onTap={async () => { if (f.tw) await this.openTw(f.tw); else if (f.c) await this.openCatalog({ ...f.c, g: [] }); }} />)}
            {moreBtn("all", list.length, "部")}
          </Section>
        ) : <Empty icon="🎬" text="這個身分沒有作品。" />}
        {pg.partial ? <Note text="完整作品暫時讀不到，先列出在台灣上映過的。" /> : null}
      </Page>
    );
  }
  related(title: string, release?: string): string {
    const key = communityKey(title) + "|" + String(release || "").slice(0, 4);
    if (!(key in this.relMem)) {
      this.relMem[key] = undefined;
      this.relAt[key] = Date.now();
      filmRelated(title, release).then((r) => { this.relMem[key] = r; if (r) this.redrawSoon().catch(() => undefined); }, () => { this.relMem[key] = null; });
    }
    const r = this.relMem[key];
    if (!r) return "";
    if (Date.now() - (this.relAt[key] || 0) > 15e3) {
      this.relAt[key] = Date.now();
      const sig = (x: Related) => x.series.concat(x.near).map((f) => f.poster).join("|");
      filmRelated(title, release).then((n) => { if (n && sig(n) !== sig(r)) { this.relMem[key] = n; this.redrawSoon().catch(() => undefined); } }, () => undefined);
    }
    const open = this.relOpen === key;
    const sum = [r.series.length ? `${r.name ? r.name + "系列" : "同系列"}・${r.series.length} 部` : "", !r.series.length && r.near.length ? `片名相近・${r.near.length} 部` : ""].filter(Boolean).join("");
    const mineOf = (t: string) => { const e = this.diaryMem ? this.diaryMem.list.find((x) => x.k === dataKey(t)) : null; return e && e.s ? e.s : 0; };
    const go = (f: RelFilm) => async () => { if (f.cur) return; if (f.tw) await this.openTw(f.tw); else if (f.c) await this.openCatalog({ ...f.c, g: [] }); };
    const tag = (f: RelFilm) => (f.tag ? <span class={"rl-tag " + f.tag}>{f.tag === "now" ? "上映中" : "即將上映"}</span> : null);
    return (
      <Section>
        <Item kv title="相關電影" right={`${sum}｜${open ? "收合 ▾" : "展開 ▸"}`} chevron={false} onTap={() => { this.relOpen = open ? "" : key; }} />
        {open ? (
          <div class="rl">
            {r.series.length ? (
              <>
                <div class="rl-sub">{esc(r.name ? r.name + "系列" : "同系列")}（照上映年）</div>
                <div class="rl-strip">
                  {r.series.map((f) => { const s = mineOf(f.title); return (
                    <button class={"rl-f" + (f.cur ? " cur" : "")} onTap={go(f)} aria-label={`${f.title}${f.y ? `，${f.y} 年` : ""}${f.cur ? "，這一部" : ""}`}>
                      <span class="rl-p">{f.poster ? <img src={f.poster} alt="" loading="lazy" onerror="this.style.display='none'" /> : null}{tag(f)}{s ? <span class="rl-me">{s} 分</span> : null}</span>
                      <b>{esc(f.title)}</b>
                      <small>{[f.y || "", f.cur ? "這一部" : ""].filter(Boolean).join("・")}</small>
                    </button>
                  ); })}
                </div>
              </>
            ) : null}
            {r.near.length ? (
              <>
                <div class="rl-sub">片名相近</div>
                {r.near.map((f) => { const s = mineOf(f.title); return (
                  <button class="rl-li" onTap={go(f)}>
                    <span class="rl-th">{f.poster ? <img src={f.poster} alt="" loading="lazy" onerror="this.style.display='none'" /> : null}</span>
                    <span class="rl-t"><b>{esc(f.title)}</b><small>{[f.y || "", f.tag === "now" ? "上映中" : f.tag === "soon" ? "即將上映" : "", s ? `你評 ${s} 分` : ""].filter(Boolean).join("・")}</small></span>
                    <i aria-hidden="true">›</i>
                  </button>
                ); })}
              </>
            ) : null}
          </div>
        ) : null}
      </Section>
    );
  }
  movieFold: "" | "city" | "fmt" = ""; // 電影頁場次篩選：展開的是縣市還是特殊廳（預設都收著）
  movieFor = "";
  movieDates: string[] = []; // 空 = 來源預設的那一天（通常是今天）
  movieCities: string[] = []; // 空 = 全部
  movieFormats: string[] = []; // 空 = 全部
  movieFavOnly = false; // 只看收藏影城
  movieEvent = false; // 只看特別場（換一部片就取消）
  evDates: Record<string, string[] | null> = {}; // 每部片有特別場的日期（背景讀完各天才知道；null = 讀取中）
  genreDraft: number[] | null = null; // 類別回報頁勾選到一半的（null = 用目前的類別）
  genreQ: string | null = null; // 回報頁搜尋 TMDB 用的片名（null = 用這部片的片名）
  genrePick = 0; // 回報頁選了 TMDB 的哪一部（0 = 還沒選）
  genreManual = false; // 回報頁改成自己勾選
  genreWhat: "" | "film" | "genre" = ""; // 修正資料頁："" = 第一步（哪裡不對？）；film = 找出正確的那一部（海報、評分、簡介、類別照它）；genre = 直接勾類別
  genreStep1 = true; // 這次是從第一步進來的（返回鍵先回第一步）；從類別那一區直接進來的就直接離開
  genreFocus: "" | "poster" | "rate" | "genre" = ""; // 第一步選了哪一項（只影響第二步的標題）
  genreCur: { poster: string; rate: string } | null = null; // 第一步「片刻目前顯示的是」：海報、評分摘要
  genreRate: boolean | null = null; // 管理員：評分要不要也照選的那一部（null = 照預設：這部片沒評分才換）
  genrePoster: boolean | null = null; // 管理員：要不要連海報一起換（null = 照預設：這部片沒海報才換）
  genreUsedQ: Record<string, string> = {}; // 自動搜尋時實際用的關鍵字
  genreFound: Record<string, GenreCandidate[] | string> = {}; // 搜尋過的結果（字串 = 那次查詢的錯誤訊息）
  /** 自己是不是管理員（設定頁讀過就用那一份；還沒讀過、有登入就問一次） */
  async amAdmin(): Promise<boolean> {
    if (!signedIn()) return false;
    if (!this.meMem || Date.now() - this.meMem.at > 600e3) {
      try { const d = await social<{ user: Profile | null; counts: SocialCounts; admin?: boolean }>("me"); this.meMem = { at: Date.now(), data: d }; } catch (_) {}
    }
    return !!(this.meMem && this.meMem.data.admin);
  }
  genreGuessMem: Record<string, GenreCandidate | null> = {}; // 沒有類別的片：猜是 TMDB 的哪一部（null = 猜不出來）
  /** 沒有類別的片：用片名去 TMDB 找，只有「很確定是哪一部」才拿來問（只找到一部，或同年份的只有一部），而且那一部要有類別。
   *  第一次要上網查：最多等 0.4 秒，還沒好就先畫、查好再補上。查不到、查詢失敗都當作猜不出來（照舊顯示「幫忙補一個？」） */
  async genreGuess(title: string, current: string[], en = "", release = ""): Promise<GenreCandidate | null> {
    if (current.length) return null;
    const key = communityKey(title);
    if ((this.settings.genreSaid || []).indexOf(key) >= 0) return null;
    if (key in this.genreGuessMem) return this.genreGuessMem[key];
    const year = Number((String(release || "").match(/\d{4}/) || [""])[0]) || 0;
    const job = findGenreCandidatesFor(title, en, year ? String(year) : "").then(({ list }) => {
      const usable = list.filter((c) => c.g.some((x) => GENRES[x])); // TMDB 有標類別的才拿來問
      const near = year ? usable.filter((c) => c.y && Math.abs(c.y - year) <= 1) : [];
      // 同年份有好幾部時：片名幾乎一樣的那一部（全形半形、標點、字序不同…，跟伺服器同一套寬鬆比對）只有一部就問它
      const alike = near.filter((c) => looseSameFilm(title, c.t) > 0 || looseSameFilm(title, c.o) > 0);
      return near.length === 1 ? near[0] : alike.length === 1 ? alike[0] : usable.length === 1 ? usable[0] : null;
    }, () => null).then((hit) => (this.genreGuessMem[key] = hit));
    const got = await Promise.race([job, sleep(this.rerendering ? 0 : 400).then(() => undefined)]);
    if (got === undefined) { this.late = [...(this.late || []), job]; return null; }
    return got;
  }
  /** 管理員：TMDB 的這一部對應 IMDb 的哪一部（評分照 IMDb 編號抓）。TMDB 沒有對應的編號、或查不到就是 null */
  async identOf(tid: number, title = "", release = ""): Promise<IdentOver | null> {
    try {
      const im = (await social<{ ident: IdentOver | null }>("genre-ident", { tid })).ident || null;
      // 記下認定的是哪一年在台灣上映的那一部：同名、不同年的片不會被這筆認定影響
      const ry = Number((String(release || (title ? releaseOf(title) : "") || "").match(/\d{4}/) || [""])[0]) || 0;
      return im ? { ...im, ...(ry ? { ry } : {}) } : null;
    } catch (_) { return null; }
  }
  /** 電影頁類別那一區的回報入口：有類別就「回報」；沒類別、猜得出來就問「類別是不是…？」（是 = 送出回報，管理員則直接套用），猜不出來就提示幫忙補 */
  genreReportEntry(title: string, current: string[], en = "", release = "", guess: GenreCandidate | null = null, hasPoster = true, hasRatings = true, where: "top" | "foot" | "both" = "both"): string {
    const codes = current.map((nm) => (GENRE_LIST.find((g) => g.label === nm) || { code: 0 }).code).filter(Boolean);
    const open = () => { this.genreResetState(); this.genreStep1 = false; this.genreFocus = "genre"; this.genreWhat = codes.length ? "genre" : "film"; this.genreManual = !!codes.length; this.go(() => this.genreReportView(title, codes, en, release, hasPoster, hasRatings), "尋找這部片…"); };
    const key = communityKey(title);
    if (where === "foot" && (!current.length || !hasPoster)) return ""; // 缺類別或海報的片，上面已經有比較醒目的入口了
    if (!current.length && (this.settings.genreSaid || []).indexOf(key) >= 0)
      return <Section><Item icon="🏷" title="類別已回報，謝謝你" subtitle="管理員審核後就會顯示" right="修改 ›" chevron={false} onTap={open} /></Section>;
    if (!current.length && guess) {
      const g = guess.g.filter((c) => GENRES[c]).slice(0, 5);
      const yes = async () => {
        try {
          if (await this.amAdmin()) {
            // 管理員按「是」＝認定就是這一部：類別、海報、評分（和簡介）整組照它
            const p = guess.p || undefined;
            const im = await this.identOf(guess.id, title, release);
            await this.sync().admin({ op: "genre-apply", m: overWriteKey(title, release), g, ...(p ? { p } : {}), ...(im ? { im } : {}) });
            noteGenreOver(title, g, p, im || undefined, release);
            await this.ui.toast(`已套用：${genreNames(g).join("・")}${p || im ? `（${[p ? "海報" : "", im ? "評分" : ""].filter(Boolean).join("、")}也補上了）` : ""}`);
          } else {
            await reportGenres(title, g, `${guess.t || guess.o}${guess.y ? `（${guess.y}）` : ""}`, { id: guess.id, p: guess.p });
            this.settings.genreSaid = [key, ...(this.settings.genreSaid || []).filter((k) => k !== key)].slice(0, 300);
            saveSettings(this.settings);
            await this.ui.toast("已送出，謝謝你。管理員審核後就會更新");
          }
        } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
      };
      return (
        <div class="gr-ask">
          <span class="gr-q">{lucide("tag", 15, "lead")}類別是不是<b>{esc(genreNames(g).join("・"))}</b>？</span>
          <button class="gr-apply" onTap={yes}>是</button>
          <button class="gr-no" onTap={open}>不是</button>
        </div>
      );
    }
    if (!current.length)
      return <Section><Item icon="🏷" title="還沒有類別" subtitle="幫忙補一個？大家一起讓分類更準（管理員審核後生效）" right="回報 ›" chevron={false} onTap={open} /></Section>;
    if (!hasPoster)
      return <Section><Item icon="🖼" title="還沒有海報" subtitle="幫忙找出是哪一部，就能補上海報（管理員審核後生效）" right="回報 ›" chevron={false} onTap={open} /></Section>;
    // 資料都有的片：回報連結不佔上面的位置，放到頁尾
    return where === "top" ? "" : <button class={where === "foot" ? "foot-link" : "key-link gr-link"} onTap={open}>類別、海報或評分不對？回報</button>;
  }
  /** 修正資料頁的狀態全部回到一開始（進來、送出、不送了都用這個） */
  genreResetState(): void {
    this.genreDraft = null; this.genreQ = null; this.genrePick = 0; this.genreManual = false; this.genrePoster = null; this.genreRate = null;
    this.genreWhat = ""; this.genreFocus = ""; this.genreCur = null; this.genreSrc = "tmdb"; this.imdbPick = ""; this.imdbRd = "";
    this.imdbRt = null; this.imdbRt2 = null; this.imdbRn = null; this.genreVia = "tmdb"; this.genreDone = ""; this.genreLeave = false; this.genreSubmit = false; this.genreBaseMem = {};
  }
  /** 修正資料頁（一般人送出後等管理員核可，管理員直接套用）。三步：哪裡不對 → 選正確的那一部（或勾類別）→ 確認送出。
   *  - 選好那一部，搜尋清單收成一行「已選」，下面接著要填的；表單先帶好原本的內容，送出前列出「原本 → 改成」，沒改任何地方不能送
   *  - 送出鈕固定在畫面最下面，還不能送時按鈕上寫還缺什麼；選了還沒送就按返回，先問要不要送出；送出後有完成畫面
   *  - 從 IMDb 找到的片，TMDB 也有同一個 IMDb 編號時，可以選「照 TMDB」（簡介、演員、TMDB 評分、片長照 TMDB）或「只用 IMDb」 */
  async genreReportView(title: string, current: number[], en = "", release = "", hasPoster = true, hasRatings = true): Promise<string> {
    const admin = await this.amAdmin();
    const names = (g: number[]) => genreFirst(g).map((c) => GENRES[c]).filter(Boolean).join("・");
    const finish = () => { this.genreResetState(); this.back(); };
    if (this.genreDone) {
      const msg = this.genreDone;
      return (
        <Page title="修正資料" subtitle={esc(title)} onBack={finish} noTabs>
          <div class="rp-done">
            <div class="rp-done-ico" aria-hidden="true">{GUIDE_ICONS.check}</div>
            <b>{admin ? "已套用" : "已送出"}</b>
            <p>{esc(msg)}</p>
            <Button label="回到電影頁" onTap={finish} />
          </div>
        </Page>
      );
    }
    let q = (this.genreQ === null ? baseTitle(title) : this.genreQ).trim();
    const year = (String(release || "").match(/\d{4}/) || [""])[0];
    const what = this.genreWhat;
    const imdb = what === "film" && this.genreSrc === "imdb";
    // ── 找片：TMDB（片名）或 IMDb（英文片名、tt 編號、IMDb 網址）──
    let found: GenreCandidate[] = [], failed = "";
    if (what === "film" && !imdb && q) {
      const fk = `${this.genreQ === null ? "*" : ""}${q}|${en}|${year}`;
      // 一進來（還沒自己改關鍵字）：完整片名找不到會自動換短一點的寫法再找，搜尋框顯示實際用的關鍵字
      if (this.genreFound[fk] === undefined) {
        if (this.genreQ === null) { const r = await findGenreCandidatesFor(title, en, year).catch((e) => String((e as Error)?.message || e)); this.genreFound[fk] = typeof r === "string" ? r : r.list; if (typeof r !== "string") this.genreUsedQ[fk] = r.q; }
        else this.genreFound[fk] = await findGenreCandidates(q, "", year).catch((e) => String((e as Error)?.message || e));
      }
      const got = this.genreFound[fk];
      if (typeof got === "string") { failed = got; delete this.genreFound[fk]; } else found = got;
      if (this.genreQ === null && this.genreUsedQ[fk]) q = this.genreUsedQ[fk];
    }
    let ifound: ImdbHit[] = [], ifailed = "";
    if (imdb && q) {
      if (this.imdbFound[q] === undefined) this.imdbFound[q] = await imdbSearch(q, [Number(todayTPE().slice(0, 4)), Number(todayTPE().slice(0, 4)) - 1, Number(year) || 0]).catch((e) => String((e as Error)?.message || e));
      const got = this.imdbFound[q];
      if (typeof got === "string") { ifailed = got; delete this.imdbFound[q]; } else ifound = got;
    }
    const picked = !imdb && what === "film" ? found.find((c) => c.id === this.genrePick) || null : null;
    const ipick = imdb ? ifound.find((c) => c.id === this.imdbPick) || null : null;
    // IMDb 找到的那一部，TMDB 也有嗎（同一個 IMDb 編號）：有才給「照 TMDB／只用 IMDb」的選擇
    let twin: (GenreCandidate & { rt: number }) | null = null, twinFail = "";
    if (ipick) {
      if (this.ttFound[ipick.id] === undefined) this.ttFound[ipick.id] = await tmdbOfImdb(ipick.id).catch((e) => String((e as Error)?.message || e));
      const t = this.ttFound[ipick.id];
      if (typeof t === "string") { twinFail = t; delete this.ttFound[ipick.id]; } else twin = t;
    }
    const viaTmdb = !!twin && this.genreVia === "tmdb";
    // ── 原本的內容（帶進表單、和改了什麼對照）──
    const shownRd = /^\d{4}-\d\d-\d\d/.test(release) ? release.slice(0, 10) : "";
    const srcRd = imdb && shownRd ? await sourceRelease(title, shownRd) : shownRd; // 來源原本給的日期（已經更正過的片，頁面上的是更正後的）
    const ird = this.imdbRd || shownRd, irdOk = /^\d{4}-\d\d-\d\d$/.test(ird);
    const io0 = identOverOf(title, imdb ? ird : release); // 目前的管理員認定
    // 目前的片長、TMDB 編號：一部片查一次就記著（勾類別、打字時重畫不用再等）
    const bk = `${title}|${release}`;
    const base0 = this.genreBaseMem[bk] || (this.genreBaseMem[bk] = await Promise.all([
      Promise.race([filmRuntime(title, release || undefined).catch(() => 0), sleep(800).then(() => 0)]),
      Promise.race([tmdbMovieUrl(title, release || undefined).catch(() => ""), sleep(800).then(() => "")]).then((u) => Number((u.match(/\/movie\/(\d+)/) || [])[1]) || 0),
    ]).then(([mins, tm]) => ({ mins, tm })));
    const curRtLabel = runtimeLabel(title, release || undefined, base0.mins);
    const curTm = base0.tm;
    // 片長：管理員填過的先帶出來；沒填過的帶入抓到的（選了 TMDB 的那一部、或照 TMDB 的，用 TMDB 那一部的，查不到才用目前顯示的；只用 IMDb 的不帶——來源那一筆常是同名的別部片）。
    // 帶入的沒改就不算修改、也不存成管理員填的（之後照舊跟著資料走）
    if (picked && this.rtFound[picked.id] === undefined) this.rtFound[picked.id] = await Promise.race([tmdbRuntimeOf(picked.id), sleep(2500).then(() => 0)]);
    const pickRt = picked ? this.rtFound[picked.id] || 0 : 0;
    const rtPre = io0 && io0.rt ? "" : viaTmdb ? (twin!.rt ? String(twin!.rt) : "") : ipick ? "" : pickRt ? String(pickRt) : base0.mins ? String(base0.mins) : "";
    const rt0 = io0 && io0.rt ? { rt: String(io0.rt), rt2: io0.rt2 ? String(io0.rt2) : "", rn: String(io0.rn || "") } : { rt: "", rt2: "", rn: String((io0 && io0.rn) || "") };
    const irt = this.imdbRt === null ? rt0.rt || rtPre : this.imdbRt;
    const irt2 = this.imdbRt2 === null ? rt0.rt2 : this.imdbRt2;
    const irn = this.imdbRn === null ? rt0.rn : this.imdbRn;
    const rtEff = rtPre && irt.trim() === rtPre && !irt2.trim() ? "" : irt.trim(); // 帶入的原樣沒動 = 沒填
    const rtA = Number(rtEff) || 0, rtB = Number(irt2.trim()) || 0;
    const rtOk = (!rtEff || (/^\d{1,3}$/.test(rtEff) && rtA > 0)) && (!irt2.trim() || (/^\d{1,3}$/.test(irt2.trim()) && rtA > 0 && rtB > rtA));
    const rtChanged = rtEff !== rt0.rt || irt2.trim() !== rt0.rt2 || irn.trim() !== rt0.rn;
    const rtFields = { ...(rtA ? { rt: rtA, ...(rtB > rtA ? { rt2: rtB } : {}) } : {}), ...(irn.trim() ? { rn: irn.trim().slice(0, 60) } : {}) };
    // 類別：帶入選的那一部的（沒標類別就維持原本的）；自己勾過就照勾的
    const keepI = current.indexOf(GENRE_INTERACTIVE) >= 0 ? [GENRE_INTERACTIVE] : [];
    const pickedG = picked ? picked.g.filter((c) => GENRES[c]).slice(0, 5) : [];
    const twinG = twin ? twin.g.filter((c) => GENRES[c]).slice(0, 5) : [];
    const baseG = what === "genre" ? current : picked && pickedG.length ? [...keepI, ...pickedG.filter((c) => c !== GENRE_INTERACTIVE)].slice(0, 5) : viaTmdb && twinG.length ? [...keepI, ...twinG.filter((c) => c !== GENRE_INTERACTIVE)].slice(0, 5) : current;
    const sel = this.genreDraft || baseG;
    const toggle = (code: number) => { const d = (this.genreDraft || baseG).slice(); this.genreDraft = d.indexOf(code) < 0 ? [...d, code] : d.filter((c) => c !== code); };
    const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((c) => b.indexOf(c) >= 0);
    // 管理員：海報、評分要不要一起照選的那一部（預設要，不要的自己關掉）
    const canPoster = admin && !!picked && !!picked.p;
    const withPoster = canPoster && (this.genrePoster === null ? true : this.genrePoster);
    const withRate = admin ? !!picked && (this.genreRate === null ? true : this.genreRate) : !!picked;
    const anyPick = !!(picked || ipick);
    // ── 改了什麼（原本 → 改成）──
    type Chg = { icon: string; label: string; from: string; to: string; sw?: boolean; on?: boolean; tap?: () => void };
    const chg: Chg[] = [];
    if (picked) {
      const same = curTm > 0 && picked.id === curTm;
      const who = `${picked.t || picked.o}${picked.y ? `（${picked.y}）` : ""}`;
      if (admin) {
        if (canPoster) chg.push({ icon: "🖼", label: "海報換成這一部的", from: "", to: "", sw: true, on: withPoster, tap: () => { this.genrePoster = !withPoster; } });
        chg.push({ icon: "⭐", label: "評分、簡介照這一部", from: "", to: hasRatings ? "目前的評分會被換掉" : "", sw: true, on: withRate, tap: () => { this.genreRate = !withRate; } });
      } else if (!same || !hasPoster) {
        if (picked.p) chg.push({ icon: "🖼", label: "海報", from: hasPoster ? "目前的海報" : "沒有海報", to: "換成這一部的" });
        chg.push({ icon: "⭐", label: "評分、簡介", from: hasRatings ? "目前的" : "沒有", to: `照${who}` });
      }
    }
    if (ipick) {
      const same = !!io0 && io0.id === ipick.id && (viaTmdb ? io0.nt !== 1 : io0.nt === 1);
      if (!same) {
        chg.push({ icon: "🖼", label: "海報", from: hasPoster ? "目前的海報" : "沒有海報", to: viaTmdb ? (twin!.p ? "換成 TMDB 這一部的" : "TMDB 沒有海報") : ipick.poster ? "換成 IMDb 這一部的" : "IMDb 沒有海報" });
        chg.push({ icon: "⭐", label: "評分", from: hasRatings ? "目前的" : "沒有", to: `照 IMDb ${ipick.id}` });
        chg.push({ icon: "📝", label: "簡介、演員", from: "目前的", to: viaTmdb ? "照 TMDB 這一部" : "不顯示（IMDb 沒有）" });
      }
    }
    if ((what === "genre" || anyPick) && !sameSet(sel, current)) chg.push({ icon: "🏷", label: "類別", from: names(current) || "沒有", to: names(sel) || "清空" });
    if (ipick && irdOk && ird !== shownRd) chg.push({ icon: "📅", label: "台灣上映日", from: shownRd ? shownRd.replace(/-/g, "/") : "沒有", to: ird.replace(/-/g, "/") });
    const showRt = !!ipick || (!!picked && withRate);
    const autoRt = viaTmdb ? (twin!.rt ? `TMDB 的 ${twin!.rt} 分鐘` : "TMDB 的片長") : ipick ? "IMDb 的片長" : "原本的片長";
    if (showRt && rtChanged && rtOk) chg.push({ icon: "⏱", label: "片長", from: curRtLabel || "沒有", to: rtA ? `${rtA}${rtB > rtA ? "–" + rtB : ""} 分鐘${irn.trim() ? `（${irn.trim()}）` : ""}` : `不填，用${/^[A-Z]/.test(autoRt) ? " " : ""}${autoRt}` });
    const changed = admin && picked ? withPoster || withRate || chg.some((c) => !c.sw) : chg.length > 0;
    // ── 還缺什麼（按鈕上直接寫）──
    const need = !what ? "先選哪裡不對"
      : what === "film" && !anyPick ? "先選正確的那一部"
      : ipick && admin && !irdOk ? "先填台灣上映日"
      : (anyPick || (what === "genre" && !admin)) && !sel.length ? "先勾至少一個類別"
      : showRt && !rtOk ? (rtB && rtB <= rtA ? "最長要比片長大" : "片長請填分鐘數")
      : !changed ? "還沒有修改任何地方" : "";
    const sendLabel = need || (admin ? "套用" : "送出，等管理員審核");
    const sayDone = (m: string) => { this.genreDone = m; this.genreLeave = false; this.toTop = true; };
    const markSaid = (keep: boolean) => {
      const key = communityKey(title);
      this.settings.genreSaid = keep ? [key, ...(this.settings.genreSaid || []).filter((k) => k !== key)].slice(0, 300) : (this.settings.genreSaid || []).filter((k) => k !== key);
      saveSettings(this.settings);
    };
    const send = async () => {
      if (need) { await this.ui.toast(need); return; }
      try {
        if (ipick) {
          const tw = viaTmdb ? twin! : null;
          const rdFix = irdOk && ird !== shownRd;
          if (admin) {
            // 認定存在「更正後的上映年」那一筆（同名舊片原本的認定不動）。只用 IMDb：海報由資料流程照編號向 IMDb 拿；照 TMDB：海報、簡介、演員照 TMDB 那一部
            const im: IdentOver = { id: ipick.id, name: tw ? tw.o || ipick.name : ipick.name, year: tw ? tw.y || ipick.year : ipick.year, ry: Number(ird.slice(0, 4)), rd: ird, ...(srcRd && srcRd !== ird ? { rd0: srcRd } : {}), ...(tw ? { tr: 1 } : { nt: 1 }), ...rtFields };
            const p = tw && tw.p ? tw.p : undefined;
            await this.sync().admin({ op: "genre-apply", m: overWriteKey(title, ird), g: sel, ...(p ? { p } : {}), im });
            noteGenreOver(title, sel, p, im, ird);
            metaPatchIdent(title, im, tw ? (tw.p ? "https://image.tmdb.org/t/p/w500" + tw.p : "") : ipick.poster); // 資料流程跑完之前，這台先照新的認定顯示（上映日、海報）
            sayDone(`海報、評分${tw ? "、簡介、演員" : ""}、上映日正在重新整理，大約 10 分鐘後換過來。`);
          } else {
            const more: ReportMore = { tt: ipick.id, via: tw ? "t" : "i", ...(rdFix ? { rd: ird, ...(srcRd && srcRd !== ird ? { rd0: srcRd } : {}) } : {}), ...(rtChanged ? rtFields : {}) };
            await reportGenres(title, sel, `IMDb ${ipick.id}｜${ipick.name}${ipick.year ? `（${ipick.year}）` : ""}`, tw ? { id: tw.id, p: tw.p } : undefined, more);
            markSaid(true);
            sayDone("謝謝你，管理員審核後就會更新。");
          }
          return;
        }
        if (admin) {
          const p = withPoster && picked ? picked.p : undefined;
          let im = withRate && picked ? await this.identOf(picked.id, title, release) : null;
          if (im && rtChanged) im = { ...im, ...rtFields };
          await this.sync().admin({ op: "genre-apply", m: overWriteKey(title, release), g: sel, ...(p ? { p } : {}), ...(im ? { im } : {}) });
          noteGenreOver(title, sel, p, im || undefined, release);
          const also = [p ? "海報" : "", im ? "評分" : ""].filter(Boolean).join("、");
          sayDone((sel.length ? `類別：${names(sel)}` : "已清掉這部片的類別覆蓋") + (also ? `；${also}也換了` : "") + (withRate && !im ? "。這一部在 IMDb 沒有對應的資料，評分和簡介沒有換" : "") + "。");
        } else {
          await reportGenres(title, sel, picked ? `${picked.t || picked.o}${picked.y ? `（${picked.y}）` : ""}` : "", picked ? { id: picked.id, p: picked.p } : undefined, picked && rtChanged ? rtFields : undefined);
          markSaid(sel.length > 0);
          sayDone(sel.length ? "謝謝你，管理員審核後就會更新。" : "已收回你對這部片類別的回報。");
        }
      } catch (e) { this.genreLeave = false; await this.ui.toast(String((e as Error)?.message || e)); }
    };
    // 送出鈕只做記號、由這一次重畫來送：用的是畫面上剛輸入的內容（打完字沒重畫就按送出，也不會送出舊的）
    if (this.genreSubmit) {
      this.genreSubmit = false; this.genreLeave = false;
      await send();
      if (this.genreDone) return this.genreReportView(title, current, en, release, hasPoster, hasRatings);
    }
    // 每次點擊都帶著畫面上所有輸入框現在的內容：先記下來（打字後 0.3 秒內就點，打的字還沒傳過來）
    const takeVals = (v?: Record<string, string>) => {
      if (!v) return;
      if (typeof v.irt === "string") this.imdbRt = rtPre && v.irt.trim() === rtPre ? null : v.irt;
      if (typeof v.irt2 === "string") this.imdbRt2 = v.irt2;
      if (typeof v.irn === "string") this.imdbRn = v.irn;
      if (typeof v.ird === "string" && v.ird) this.imdbRd = v.ird;
    };
    const submit = (v?: Record<string, string>) => { takeVals(v); this.genreSubmit = true; };
    // ── 返回：選了還沒送出的先問；找片、勾類別那一步先回第一步 ──
    const step1 = this.genreStep1;
    const dirty = anyPick || (what === "genre" && !sameSet(sel, current));
    const toStep1 = () => { this.genreWhat = ""; this.genrePick = 0; this.imdbPick = ""; this.genreDraft = null; this.genreManual = false; this.genreQ = null; this.imdbRd = ""; this.imdbRt = null; this.imdbRt2 = null; this.imdbRn = null; this.genreVia = "tmdb"; };
    const back = (v?: Record<string, string>) => { takeVals(v); if (dirty) this.genreLeave = true; else if (what && step1) toStep1(); else finish(); };
    const goStep = (w: "film" | "genre") => { this.genreWhat = w; this.genreManual = w === "genre"; this.genrePick = 0; this.imdbPick = ""; this.genreDraft = null; };
    const unpick = () => { this.genrePick = 0; this.imdbPick = ""; this.genreDraft = null; this.genrePoster = null; this.genreRate = null; this.genreVia = "tmdb"; };
    // ── 步驟 ──
    const at = !what ? 0 : (what === "film" ? anyPick : true) ? 2 : 1;
    const steps = ["選哪裡不對", what === "genre" ? "勾正確的類別" : "選正確的那一部", admin ? "確認套用" : "確認送出"];
    const stepBar = (
      <ol class="rp-steps" aria-label={`第 ${at + 1} 步，共 3 步`}>
        {steps.map((s, i) => <li class={i < at ? "done" : i === at ? "on" : ""}><span class="rp-n">{i < at ? GUIDE_ICONS.check : String(i + 1)}</span><span class="rp-t">{esc(s)}</span></li>)}
      </ol>
    );
    const cur = this.genreCur;
    const curLine = [[en && en !== title ? en : "", year].filter(Boolean).join("｜"), [names(current), cur?.rate || ""].filter(Boolean).join("｜")].filter(Boolean).join("\n");
    const chips = (
      <Chips>{GENRE_LIST.map((g) => <Chip label={g.label} muted={sel.indexOf(g.code) < 0} onTap={() => toggle(g.code)} />)}</Chips>
    );
    const rtSection = showRt ? (
      <Section title="片長" hint={`${rtPre ? `已帶入${viaTmdb || pickRt ? " TMDB 的片長" : "目前顯示的片長"}，不對再改` : `${rt0.rt ? "這是之前填的片長；清空就改用" : "不用改就留空，會用"}${/^[A-Z]/.test(autoRt) ? " " : ""}${autoRt}${!rt0.rt && curRtLabel ? `（目前顯示 ${curRtLabel}）` : ""}`}。片長不固定（互動式電影）再填「最長」，顯示成「90–100 分鐘」；補充放在片長下一行（例如有幾種結局），最多 60 字。`}>
        <label class="pe-row"><span>片長</span><input name="irt" maxlength="3" inputmode="numeric" autocomplete="off" value={irt} placeholder="分鐘，例如 95" onInput={(v: Record<string, string>) => { const x = String(v.irt || ""); this.imdbRt = rtPre && x.trim() === rtPre ? null : x; }} /></label>
        <label class="pe-row"><span>最長</span><input name="irt2" maxlength="3" inputmode="numeric" autocomplete="off" value={irt2} placeholder="選填：片長不固定時" onInput={(v: Record<string, string>) => { this.imdbRt2 = String(v.irt2 || ""); }} /></label>
        <label class="pe-row"><span>補充</span><input name="irn" maxlength="60" autocomplete="off" value={irn} placeholder="選填" onInput={(v: Record<string, string>) => { this.imdbRn = String(v.irn || ""); }} /></label>
      </Section>
    ) : null;
    const summary = anyPick || what === "genre" ? (
      <Section title="原本 → 改成" hint={admin ? "按「套用」會直接更新全站。" : "送出後由管理員確認，核可後全站都會更新。"}>
        {chg.length ? chg.map((c) => c.sw
          ? <Item icon={c.icon} title={c.label} subtitle={c.to} sw={c.on} chevron={false} onTap={c.tap} />
          : <Item icon={c.icon} title={c.label} subtitle={`改成：${c.to}\n原本：${c.from}`} chevron={false} />)
          : <Note text="還沒有修改任何地方：改一下上面的內容再送出。" />}
      </Section>
    ) : null;
    const leave = this.genreLeave ? (
      <div class="dlg-wrap">
        <div class="dlg-bg" onTap={() => { this.genreLeave = false; }}></div>
        <div class="dlg" role="alertdialog" aria-modal="true" aria-label="還沒送出">
          <div class="dlg-tx"><b>還沒送出，要送出嗎？</b><p>{need ? `現在還不能送出：${need}。` : admin ? "選好的修改還沒套用。" : "選好的修改還沒送給管理員。"}</p></div>
          <div class="dlg-act col">
            {need ? null : <button type="button" class="ok" onTap={submit}>{admin ? "套用" : "送出"}</button>}
            <button type="button" class="danger" onTap={finish}>不送了</button>
            <button type="button" onTap={(v: Record<string, string>) => { takeVals(v); this.genreLeave = false; }}>繼續修改</button>
          </div>
        </div>
      </div>
    ) : null;
    return (
      <Page title="修正資料" subtitle={esc(title)} onBack={back} noTabs>
        {stepBar}
        {!what ? (
          <div>
            <Section title="片刻目前顯示的是">
              <Item thumb={cur?.poster ? { src: cur.poster, url: cur.poster } : undefined} icon={cur?.poster ? undefined : "🎬"} title={esc(title)} subtitle={esc(curLine || "目前沒有其他資料")} chevron={false} />
            </Section>
            <Section title="哪裡不對？" hint={admin ? "你是管理員，選好之後按「套用」會直接更新全站。" : "送出後由管理員確認，核可後全站都會更新。謝謝你幫忙。"}>
              <Item icon="🖼" title={hasPoster ? "海報不是這部片" : "幫這部片補海報"} subtitle={hasPoster ? "例如貼成同名的另一部、或是舊版" : "找到這部片，用它的海報"} onTap={() => { goStep("film"); this.genreFocus = "poster"; }} />
              <Item icon="⭐" title="評分、簡介、片長對到別部片" subtitle="IMDb、番茄、爆米花、劇情簡介或片長不對" onTap={() => { goStep("film"); this.genreFocus = "rate"; }} />
              <Item icon="🏷" title={current.length ? "類別不對" : "幫這部片補類別"} subtitle={current.length ? "例如標成恐怖、其實是喜劇" : "勾選正確的類別"} onTap={() => goStep("genre")} />
              {admin && hasPoster ? <Item icon="🚫" title="拿掉目前的海報" subtitle="找不到正確的那一部、但目前的海報確定是別部片：先改顯示預設圖" chevron={false} onTap={async () => {
                try { await this.sync().admin({ op: "poster-set", m: overWriteKey(title, release), p: "-" }); noteGenreOver(title, null, "-", undefined, release); await this.ui.toast("海報拿掉了"); finish(); }
                catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
              }} /> : null}
            </Section>
          </div>
        ) : what === "genre" ? (
          <div>
            <Section title="這部片正確的類別（可以複選）" hint={current.length ? "已幫你勾好目前的類別，改成正確的就好。" : "不確定的話，也可以找出這部片帶入。"}>
              {chips}
              <Item title="找出這部片，照它的資料帶入" onTap={() => { goStep("film"); this.genreFocus = "genre"; }} />
            </Section>
            {summary}
          </div>
        ) : anyPick ? (
          <div>
            <Section title="已選">
              {picked
                ? <Item thumb={{ src: picked.p ? "https://image.tmdb.org/t/p/w154" + picked.p : "", url: picked.p ? "https://image.tmdb.org/t/p/w154" + picked.p : "" }} title={picked.t || picked.o} subtitle={[picked.y ? String(picked.y) : "年份不明", picked.o && picked.o !== picked.t ? picked.o : "", "TMDB"].filter(Boolean).join("｜")} right="換一部" chevron={false} onTap={unpick} />
                : <Item thumb={{ src: ipick!.poster, url: ipick!.poster }} title={ipick!.name} subtitle={[ipick!.year ? String(ipick!.year) : "年份不明", ipick!.kind, "IMDb"].filter(Boolean).join("｜")} right="換一部" chevron={false} onTap={unpick} />}
            </Section>
            {ipick && twin ? (
              <Section title="簡介、演員要照哪一邊？" hint="TMDB 也有這一部（同一個 IMDb 編號）。評分都照 IMDb 這一部。">
                <Item check={viaTmdb} accent={viaTmdb} title="照 TMDB" subtitle="簡介、演員、TMDB 評分、海報和片長都照 TMDB" chevron={false} onTap={() => { this.genreVia = "tmdb"; this.genreDraft = null; }} />
                <Item check={!viaTmdb} accent={!viaTmdb} title="只用 IMDb" subtitle="不顯示簡介、演員；海報、片長照 IMDb" chevron={false} onTap={() => { this.genreVia = "imdb"; this.genreDraft = null; }} />
              </Section>
            ) : ipick && twinFail ? <Note kind="warn" text={`查不到 TMDB 有沒有這一部（${twinFail}），先照 IMDb。`} /> : null}
            <Section title="類別（可以複選）" hint={picked && pickedG.length ? "已帶入這一部在 TMDB 的類別，可以再改。" : viaTmdb && twinG.length ? "已帶入 TMDB 的類別，可以再改。" : current.length ? "已勾好目前的類別，可以再改。" : "請勾正確的類別。"}>
              {chips}
            </Section>
            {ipick ? (
              <Section title="台灣上映日" hint={srcRd ? `來源給的是 ${srcRd.replace(/-/g, "/")}；不對的話改成正確的日期，同名的舊片不會受影響。` : "來源沒有給上映日，請填正確的日期。"}>
                <label class={"wt-pick" + (irdOk ? " on" : "")}>
                  <span class="wt-text">{irdOk ? ird.replace(/-/g, "/") : "選擇日期"}</span>
                  <span class="wt-ico" aria-hidden="true">{emojiIcon("📅", 20) || "📅"}</span>
                  <input name="ird" type="date" value={irdOk ? ird : ""} aria-label="台灣上映日" onclick={DATE_OPEN} onkeydown={DATE_KEY} onInput={(v: Record<string, string>) => { this.imdbRd = String(v.ird || ""); }} />
                </label>
              </Section>
            ) : null}
            {rtSection}
            {summary}
          </div>
        ) : (
          <div>
            <Seg active={this.genreSrc} items={[{ id: "tmdb", label: "TMDB" }, { id: "imdb", label: "IMDb" }]} onPick={(id) => { this.genreSrc = id as "tmdb" | "imdb"; unpick(); }} />
            <Search mag value={q} placeholder={imdb ? "英文片名、tt 編號或 IMDb 網址" : "輸入片名（中文或英文）搜尋"} onInput={(t) => { this.genreQ = t; unpick(); }} />
            {imdb ? (
              <Section title="正確的是哪一部？（看海報和年份）" hint="資料來自 IMDb。TMDB 找不到這部片時才用這裡；IMDb 要用英文片名找，找不到可以在片名後面加年份，或直接貼 IMDb 網址。">
                {ifailed ? <Note kind="warn" text={ifailed} /> : !q ? <Note text="輸入英文片名來搜尋。" /> : ifound.length ? ifound.map((c) => (
                  <Item thumb={{ src: c.poster, url: c.poster }} title={esc(c.name)} subtitle={[c.year ? String(c.year) : "年份不明", c.kind, c.who].filter(Boolean).join("｜")} chevron={false} onTap={() => { this.imdbPick = c.id; this.genreDraft = null; this.genreVia = "tmdb"; }} />
                )) : <Note text="IMDb 找不到。換成英文片名，或直接貼 IMDb 這部片的網址。" />}
              </Section>
            ) : (
              <Section title="正確的是哪一部？（看海報和年份）" hint="資料來自 TMDB。找不到的話，上面切到 IMDb 找。">
                {failed ? <Note kind="warn" text={failed} /> : !q ? <Note text="輸入片名來搜尋。" /> : found.length ? found.map((c) => (
                  <Item
                    thumb={{ src: c.p ? "https://image.tmdb.org/t/p/w154" + c.p : "", url: c.p ? "https://image.tmdb.org/t/p/w154" + c.p : "" }}
                    title={esc(c.t || c.o)}
                    subtitle={[[c.y ? String(c.y) : "年份不明", c.o && c.o !== c.t ? c.o : ""].filter(Boolean).join("｜"), names(c.g) || "（TMDB 沒有標類別）"].join("\n")}
                    chevron={false}
                    onTap={() => { this.genrePick = c.id; this.genreDraft = null; }}
                  />
                )) : <Note text="TMDB 找不到這個片名。換個關鍵字（例如英文片名）再搜。" />}
              </Section>
            )}
          </div>
        )}
        {what ? <div class={"rp-foot" + (need ? " off" : "")}><Button label={sendLabel} onTap={submit} /></div> : null}
        {leave}
      </Page>
    );
  }
  genreVia: "tmdb" | "imdb" = "tmdb"; // 從 IMDb 找的片、TMDB 也有時：照 TMDB 還是只用 IMDb
  genreDone = ""; // 送出後的完成畫面（空 = 還沒送出）
  genreLeave = false; // 選了還沒送出就按返回：問要不要送出
  genreSubmit = false; // 按了送出：下一次重畫照最新的內容送
  genreBaseMem: Record<string, { mins: number; tm: number }> = {}; // 修正資料頁：這部片目前的片長、TMDB 編號
  ttFound: Record<string, (GenreCandidate & { rt: number }) | null | string> = {}; // IMDb 編號 → TMDB 上同一部（null = 沒有；字串 = 沒查成的原因）
  genreSrc: "tmdb" | "imdb" = "tmdb"; // 修正資料找片那一步：從哪裡找（TMDB 沒有的片改從 IMDb 找）
  imdbFound: Record<string, ImdbHit[] | string> = {}; // IMDb 的搜尋結果（關鍵字 → 清單；字串 = 沒查成的原因）
  imdbPick = ""; // 選了 IMDb 的哪一部（tt 編號）
  rtFound: Record<number, number> = {}; // 修正資料：選的那一部在 TMDB 的片長（帶進表單）
  toTop = false; // 下一次畫面從頂端開始（同一頁換成完成畫面時，不停在原本捲到的位置）
  imdbRt: string | null = null; // 片長（null = 還沒動過，帶出管理員之前填的）
  imdbRt2: string | null = null; // 片長不固定時的上限
  imdbRn: string | null = null; // 片長旁邊的一行補充
  imdbRd = ""; // 台灣上映日（來源給錯時在這裡更正）
  async movieView(m: TwMovie, date: string): Promise<string> {
    filmHint(m.title, m.release);
    if (this.movieFor !== m.slug) {
      this.movieFor = m.slug;
      this.movieDates = date ? [date] : [];
      this.movieEvent = false;
    }
    const d = await movieDay(m.slug, undefined); // 預設那一天：片名、可選日期都從這裡來
    const dates = d.dates.filter((x) => x >= todayTPE());
    const allDates = dates.length ? dates : [d.date];
    const picked = this.movieDates.filter((x) => allDates.indexOf(x) >= 0);
    const selDates = picked.length ? picked.slice().sort() : [allDates.indexOf(d.date) >= 0 ? d.date : allDates[0]];
    // 官網來源的戲院（誠品、光點…）和只有開眼有的戲院不在場次通的電影頁上：另外從它們的時刻表找這部片，併進同一份清單。
    // 跟場次通那一頁同時讀（不排隊等），讀太久就先畫、讀好再補上
    const offJob = officialCinemasFor(d.title || m.title, selDates).catch(() => ({} as Record<string, TwMovieCinema[]>));
    // 海報／評分、票房資訊也先開始讀（跟場次同時進行），後面要用的時候多半已經好了，不用一樣一樣排隊等
    const xJob = this.extras(m.title, m.slug, m.en, d.release || m.release || releaseOf(m.title));
    const boxJob = boxInfoBy(m.title).catch(() => null);
    xJob.catch(() => undefined); // 場次那邊先出錯時，這個不要變成沒人接的錯誤
    const days0 = await movieDays(m.slug, selDates);
    const off = await Promise.race([offJob, sleep(this.rerendering ? 0 : 500).then(() => undefined)]);
    if (off === undefined) this.late.push(offJob);
    // 換日期要另外讀那一天的頁面：先在背景把接下來三天讀好，等一下點了就不用等
    for (const nd of allDates.filter((x) => x > selDates[selDates.length - 1]).slice(0, 3)) movieDay(m.slug, nd).catch(() => null);
    const days = days0.map((day) => { const extra = ((off && off[day.date]) || []).filter((e) => !day.cinemas.some((c) => c.id === e.id)); return extra.length ? { ...day, cinemas: [...day.cinemas, ...extra] } : day; });
    const cities = Array.from(new Set(days.flatMap((x) => x.cinemas.map((c) => c.city)))).sort(
      (a, b) => (CITY_ORDER.indexOf(a) + 1 || 99) - (CITY_ORDER.indexOf(b) + 1 || 99)
    );
    const selCities = this.movieCities.filter((c) => cities.indexOf(c) >= 0);
    const favIds = this.movieFavOnly ? this.settings.favorites : null;
    // 電影頁每間影城只列一種版本：把目前要顯示的影城補齊（最多等 1.5 秒，其餘補好後自動重畫）
    // 一起補、最多等 0.5 秒（原本一天等一次 1.5 秒），還沒補完的先照電影頁給的那一種版本畫，補好自動重畫
    const fills = days.map((day) => {
      const fillIds = day.cinemas.filter((c) => (!selCities.length || selCities.indexOf(c.city) >= 0) && (!favIds || favIds.indexOf(c.id) >= 0)).map((c) => c.id);
      return movieDayFilled(day, fillIds) ? null : { day, fillIds, job: foregroundTask(fillMovieDay(day, fillIds).catch(() => day)) };
    }).filter(Boolean) as { day: (typeof days)[number]; fillIds: string[]; job: Promise<unknown> }[];
    if (fills.length) {
      await Promise.race([Promise.all(fills.map((f) => f.job)), sleep(this.rerendering ? 0 : 500)]);
      for (const f of fills) if (!movieDayFilled(f.day, f.fillIds)) this.late.push(f.job);
    }
    let runtime = d.runtime || m.runtime;
    const rtOver = runtimeOver(m.title, d.release || m.release); // 從 IMDb 認定的片：片長只認管理員填的（可能是一個範圍、帶一行補充）
    if (rtOver) runtime = rtOver.rt;
    const formats = FORMATS.filter((f) => days.some((x) => x.cinemas.some((c) => c.versions.some((v) => formatsOf(v.label).indexOf(f) >= 0))));
    const selFormats = (this.movieFormats as Format[]).filter((f) => formats.indexOf(f) >= 0);
    // 特別場：哪幾天有（橘點）。選的那幾天看手上的資料；其他天在背景一次讀完（最多 14 天，讀過的會記住），讀好再補畫
    if (!(m.slug in this.evDates)) {
      this.evDates[m.slug] = null;
      const job = movieDays(m.slug, allDates.slice(0, 14)).then((ds) => { this.evDates[m.slug] = ds.filter(dayHasEvent).map((x) => x.date); }, () => { this.evDates[m.slug] = []; });
      this.late = [...(this.late || []), job];
    }
    const evSet = new Set([...(this.evDates[m.slug] || []), ...days.filter(dayHasEvent).map((x) => x.date)]);
    const evHere = days.some(dayHasEvent);
    const selEvent = this.movieEvent && evHere;
    const rows = movieRows(days, { cities: selCities, formats: selFormats, favIds, event: selEvent });
    const many = selDates.length > 1; // 複選多天：每一列標日期
    const nowT = nowHM();
    const cinemaCount = new Set(rows.map((r) => r.cinema.id)).size;
    // 今天、沒有任何篩選、各來源都讀齊了：這就是「今天全台幾間影城在演」，記回片單（清單、收藏上的間數跟這一頁一致）
    if (selDates.length === 1 && selDates[0] === todayTPE() && !selCities.length && !selFormats.length && !favIds && !selEvent && off !== undefined && !this.late.length) noteCinemaCount(m.slug, cinemaCount);
    // 照目前的日期、縣市、特殊廳，有場次的收藏影城有幾間（「只看收藏」按鈕上的數字，跟點進去看到的一致）
    const favRows = movieRows(days, { cities: selCities, formats: selFormats, favIds: this.settings.favorites, event: selEvent });
    const favCount = new Set(favRows.map((r) => r.cinema.id)).size;
    // 影城分組：沒有限定縣市、也不是只看收藏時，收藏的影城先列在最前面（常去的不用往下找）；其餘照縣市分
    const favFirst = !this.movieFavOnly && !selCities.length && favCount > 0;
    const favSet = favFirst ? new Set(this.settings.favorites) : new Set<string>();
    const groups: { title: string; list: typeof rows }[] = [];
    if (favFirst) groups.push({ title: "收藏的影城", list: rows.filter((r) => favSet.has(r.cinema.id)) });
    const toCinema = (c: TwMovieCinema): Cinema =>
      this.cinemas.find((x) => x.id === c.id) ||
      { id: c.id, name: c.name, city: c.city, district: c.district, source: "tw", url: `${TW}/cinemas/${c.id}/`, address: c.address };
    const toggle = (list: string[], id: string, min1 = false) => {
      const i = list.indexOf(id);
      if (i < 0) return [...list, id];
      return min1 && list.length === 1 ? list : list.filter((x) => x !== id);
    };
    const x = await xJob;
    if (!runtime && !rtOver) runtime = await this.fillRuntime(m, 1500); // 來源沒給片長：查 TMDB／開眼補上
    const shownCities = cities.filter((ct) => rows.some((r) => r.cinema.city === ct));
    for (const ct of shownCities) { const list = rows.filter((r) => r.cinema.city === ct && !favSet.has(r.cinema.id)); if (list.length) groups.push({ title: ct, list }); }
    // 管理員認定過的片：簡介、導演、演員照認定的那一部（跟類別、海報、評分同一個來源）；沒有認定的用場次通的文案
    const abOver = await movieAboutOver(m.title, d.release || m.release || releaseOf(m.title)).catch(() => null);
    // 演職員：伺服器照同一個認定向 TMDB 查的那一份（名字有編號，可以點進影人頁）；還沒有就用場次通的文案
    const pe = abOver && abOver.ids ? abOver : await moviePeople(m.title, d.release || m.release || releaseOf(m.title));
    // 只有官網來源的戲院在演的片（場次通沒有這一頁）：用伺服器認出那一部的簡介、導演、演員
    const offAb = !abOver && !d.intro && !d.director && !d.cast ? await officialAboutFor(m.title, d.release || m.release || releaseOf(m.title)) : null;
    const aboutBase: AboutIn = abOver ? { intro: abOver.intro || d.intro, director: abOver.director || d.director, cast: abOver.cast || d.cast } : offAb || d;
    // 上面都沒有簡介本文（場次通沒寫、TMDB 沒有繁中）：用資料流程照同一個認定拿的（TMDB 繁中 → 港繁 → 英文或原文，外文的附翻譯）
    const introAlt = !aboutBase.intro ? await Promise.race([introNow(m.title, d.release || m.release || releaseOf(m.title)).catch(() => null), sleep(this.rerendering ? 0 : 1500).then(() => null)]) : null;
    const about = movieAbout(aboutWith(introAlt ? { ...aboutBase, intro: introAlt.intro, lang: introAlt.lang } : aboutBase, pe));
    const introSrc = (abOver && abOver.intro) || (!d.intro && ((offAb && offAb.intro) || introAlt)) || (!about.text && (abOver || offAb)) ? "TMDB" : "場次通";
    const aboutTmdb = introSrc === "TMDB" ? await Promise.race([tmdbMovieUrl(m.title, d.release || m.release || releaseOf(m.title)).catch(() => ""), sleep(1500).then(() => "")]) : "";
    const og = x.c && typeof x.c === "object" ? x.c.og : undefined;
    const genreList = og && og.length && overApplies(m.title, d.release || m.release || releaseOf(m.title)) ? genreNames(og) : x.genres; // 核可的類別是針對某一年那一部：同名不同年的不套用
    const gGuess = await this.genreGuess(m.title, genreList, m.en, d.release || m.release || releaseOf(m.title));
    // 票房資訊（出品國別、發行、票房、票數…）：跟歷年電影那一頁同一份官方資料；票房資料還沒列入的片只顯示狀態

    const boxGot = await Promise.race([boxJob, sleep(this.rerendering ? 0 : 400).then(() => undefined)]);
    if (boxGot === undefined) this.late = [...(this.late || []), boxJob]; // 還沒好：先畫場次，讀好再補上（不讓整頁等它）
    const box = boxGot || null;
    // 「上映類型」「歷次上映」要另外兩份比較大的資料：票房資訊展開了才去讀，讀好再補上
    if (box && this.infoOpen) { const rr = rerunDataReady(); if (rr) this.late = [...(this.late || []), rr]; }
    const status = m.comingSoon ? "soon" : "now";
    const relText = releaseLabel(d.release || m.release || releaseOf(m.title));
    // 還沒到上映日就有場次（搶先場、口碑場、海報場）：不寫「上映中」，只寫上映日，場次區上面說一聲。日期跟資訊欄寫的同一個
    const pre = status === "now" && !comboIs(m.title) && (d.release || m.release || releaseOf(m.title) || "").slice(0, 10) > todayTPE();
    // 連映場：評分、簡介、片刻評分、票房都在各片自己的頁面，這一頁只有連映內容和場次；一般的片則提醒另外有連映場
    const cbIs = comboIs(m.title), cbRow = cbIs ? comboRow(m.title) : null;
    const cbAlso = cbIs ? "" : await this.comboAlso(m.title);
    return (
      <Page title={cbRow ? cbRow.t : m.title} subtitle={cbIs ? undefined : m.en && m.en !== m.title ? m.en : undefined} ptr onBack={() => this.back()}>
        {/* 頂欄：捲動後出現中文片名，下面一行是英文片名（副標題）。順序：電影資料（片名、評分）→ 查場次的主按鈕 → 片刻評分卡 → 劇情簡介 → 票房、場次 */}
        {this.hero(x, m.title, this.infoLines({ title: m.title, orig: m.en, genres: genreList, runtime: runtimeLabel(m.title, d.release || m.release, runtime), rating: m.rating || d.rating, show: [(status === "soon" || pre) && relText ? "" : STATUS_LABEL[status], { t: relText, nw: true }] }), undefined, { genres: genreList, en: m.en, release: d.release || m.release || releaseOf(m.title) }, { primary: d.cinemas.length || cinemaCount ? { label: `查場次・${cinemaCount || d.cinemas.length} 間影城`, target: "times" } : undefined, noCommunity: true, share: () => this.shareMovie(m.title, undefined, selDates.length === 1 && selDates[0] !== todayTPE() ? selDates[0] : "") })}
        {cbIs ? null : this.genreReportEntry(m.title, genreList, m.en, d.release || m.release || releaseOf(m.title), gGuess, !!(x.x?.poster || x.p) || x.loading, !x.r || !!(x.r.imdb || x.r.tomato || x.r.popcorn), "top")}
        {cbIs ? null : this.community(m.title, x.c, d.release || m.release || releaseOf(m.title))}
        {cbIs ? null : this.aboutSection(m.title, about, `簡介來自 ${introSrc}。`, rtOver ? rtOver.note : "", introSrc === "TMDB" ? { TMDB: aboutTmdb } : { 場次通: twMovieUrl(m.slug) })}
        {/* 狀態寫在海報旁邊了；票房有資料才列一行，預設收合（這一頁主要是找場次） */}
        {box && !cbIs ? (
          <Section hint={this.infoOpen ? `資料來源：國家電影及視聽文化中心「全國電影票房統計」，官方每週更新一次。` : undefined}>
            <Item kv title="票房資訊" right={`${money(box.x.total)}｜${this.infoOpen ? "收合 ▾" : "展開 ▸"}`} chevron={false} onTap={() => { this.infoOpen = !this.infoOpen; }} />
            {this.infoOpen ? this.infoRows(box.x, box.info) : null}
          </Section>
        ) : null}
        {box && this.infoOpen && !cbIs ? this.runsSection(box.x) : null}
        {cbIs ? null : this.related(m.title, d.release || m.release || releaseOf(m.title))}
        {cbAlso}
        {/* ── 場次：篩選壓成兩列（日期一排可左右滑；縣市、特殊廳點了才展開；收藏是開關），按「查場次」跳到這裡時同一個畫面就看得到第一間影城 ── */}
        {pre ? <Note text={`還沒正式上映，下面是上映前的場次${m.only ? `（${m.only}）` : ""}。`} /> : m.only ? <Note text={`${m.only}放映。`} /> : null}
        <div id="times" />
        <div class="tsel">
          <Section>
            <Chips scroll>
              {allDates.map((dt) => (
                <Chip label={dateLabel(dt).replace(/（.）.*$/, "")} sub={dt === todayTPE() ? "今天" : dateLabel(dt).match(/（(.)）/)?.[1] || ""} muted={selDates.indexOf(dt) < 0} dot={evSet.has(dt) ? "有特別場" : ""} onTap={() => { this.movieDates = [dt]; }} />
              ))}
            </Chips>
            <div class="tsel-row">
              <button class={"tsel-pill" + (selCities.length ? " on" : "")} aria-expanded={this.movieFold === "city" ? "true" : "false"} onTap={() => { this.movieFold = this.movieFold === "city" ? "" : "city"; }}>
                {esc(selCities.length === 1 ? selCities[0] : selCities.length ? `${selCities.length} 個縣市` : "全部縣市")} {this.movieFold === "city" ? "▴" : "▾"}
              </button>
              {formats.length ? (
                <button class={"tsel-pill" + (selFormats.length ? " on" : "")} aria-expanded={this.movieFold === "fmt" ? "true" : "false"} onTap={() => { this.movieFold = this.movieFold === "fmt" ? "" : "fmt"; }}>
                  {esc(selFormats.length === 1 ? selFormats[0] : selFormats.length ? `${selFormats.length} 種特殊廳` : "特殊廳")} {this.movieFold === "fmt" ? "▴" : "▾"}
                </button>
              ) : null}
              {/* 收藏的數字是「照目前的日期、縣市、特殊廳，有場次的收藏影城」幾間：點進去看到的就是這個數 */}
              <button class={"tsel-pill" + (this.movieFavOnly ? " on" : "")} aria-pressed={this.movieFavOnly ? "true" : "false"} onTap={() => { this.movieFavOnly = !this.movieFavOnly; }}>
                {lucide(this.movieFavOnly ? "star!" : "star", 15, "lead")}只看收藏{favCount ? `（${favCount}）` : ""}
              </button>
              {/* 特別場：這幾天有特別場才出現；開著時只列特別場的場次 */}
              {evHere ? (
                <button class={"tsel-pill" + (selEvent ? " on" : "")} aria-pressed={selEvent ? "true" : "false"} onTap={() => { this.movieEvent = !this.movieEvent; }}>特別場</button>
              ) : null}
            </div>
            {this.movieFold === "city" ? (
              <Chips>
                <Chip label="全部" muted={selCities.length > 0} onTap={() => { this.movieCities = []; }} />
                {cities.map((c) => (
                  <Chip label={c} muted={selCities.indexOf(c) < 0} onTap={() => { this.movieCities = toggle(selCities, c); }} />
                ))}
              </Chips>
            ) : null}
            {this.movieFold === "fmt" && formats.length ? (
              <Chips>
                <Chip label="全部" muted={selFormats.length > 0} onTap={() => { this.movieFormats = []; }} />
                {formats.map((f) => (
                  <Chip label={f} muted={selFormats.indexOf(f) < 0} onTap={() => { this.movieFormats = toggle(selFormats, f); }} />
                ))}
              </Chips>
            ) : null}
          </Section>
        </div>
        {selDates.length === 1 ? await this.bonusRow(selDates[0]) : ""}
        {/* 往下滑時固定在頂欄下面的一行：現在查的是哪一天、哪個縣市、幾間影城；點了回到篩選 */}
        {rows.length ? (
          <button class="tsum" onclick={"var t=document.getElementById('times');if(t)t.scrollIntoView({behavior:'smooth',block:'start'})"}>
            {[selDates.length === 1 ? dateLabel(selDates[0]).replace(/ .*$/, "") : `${selDates.length} 天`, selCities.length === 1 ? selCities[0] : selCities.length ? `${selCities.length} 個縣市` : "全部縣市", selFormats.length ? selFormats.join("、") : "", this.movieFavOnly ? "只看收藏" : "", selEvent ? "特別場" : ""].filter(Boolean).map(esc).join("・<wbr>")}
            <i>{cinemaCount} 間影城 ▴</i>
          </button>
        ) : null}
        {/* 只看特別場時：這部片另有連映場，結果最上面再提醒一次（連映的場次不併進來，點了開連映頁） */}
        {selEvent && cbAlso ? <div class="ev-cb">{cbAlso}</div> : null}
        <div data-busy="1">{groups.map((g) => (
          <section class="sec">
            {/* 每一區標題右邊：回報這一區的場次有誤（選影城或場次、選問題、送進意見回饋） */}
            {this.repHead(`${g.title}（${new Set(g.list.map((r) => r.cinema.id)).size} 間）`, `回報${g.title}的場次有誤`, () => {
              this.showRep = { title: d.title || m.title, scope: g.title, rows: g.list.map(({ date: dt, cinema: c }) => ({ id: c.id, name: c.name, date: dt, url: toCinema(c).source === "tw" ? `${TW}/cinemas/${c.id}/${dt}/` : toCinema(c).url, versions: c.versions.map((v) => ({ label: v.label, times: [...v.times].sort(byShowtime) })) })), pick: [], why: "", text: "" };
              this.go(() => this.showReportView());
            })}
            <div class="group">
            {g.list.map(({ day, date: dt, cinema: c }) => {
              const movie: Movie = { title: d.title || m.title, runtime, rating: d.rating || m.rating, versions: c.versions, runtimeFrom: d.runtime ? d.runtimeFrom : m.runtimeFrom };
              const cin = toCinema(c);
              const isToday = dt === todayTPE();
              const openCinema = async () => {
                // 還沒補齊的話，進選場次前先補這一間，確保看到所有版本
                await fillMovieDay(day, [c.id]).catch(() => day);
                const fresh = day.cinemas.find((y) => y.id === c.id);
                const mv: Movie = { ...movie, versions: fresh ? filterVersionsAny(fresh.versions, selFormats) : movie.versions };
                this.go(() => this.timesView(cin, dt, mv, { booking: "", sourceUrl: cin.source === "tw" ? `${TW}/cinemas/${c.id}/${dt}/` : cin.url, address: c.address }));
              };
              return (
                <div class="cn">
                  <button class="cn-head" onTap={openCinema}>
                    <b>{this.settings.favorites.indexOf(c.id) >= 0 ? lucide("star!", 14, "lead") : ""}{esc(c.name)}</b>
                    {many ? <span>{esc(dateLabel(dt).replace(/ .*$/, ""))}</span> : null}
                    <i aria-hidden="true">›</i>
                  </button>
                  {cinemaSourceWarn(c.id) ? <div class="cn-warn">{lucide("triangle-alert", 14, "lead")}{esc(cinemaSourceWarn(c.id, true))}</div> : null}
                  {/* 每個版本（數位、IMAX、幾廳…）一組，時間是一顆一顆的按鈕：點了直接到那一場的確認頁（可以加入行事曆） */}
                  {c.versions.map((v) => (
                    <div class="cn-v">
                      <span class="cn-label">{verLabel(v.label)}</span>
                      <div class="cn-times">
                        {[...v.times].sort(byShowtime).map((t) => {
                          const past = isToday && t <= nowT && !lateIsTonight(cin.source, t);
                          return (
                            <button class={"tm" + (past ? " past" : "") + (isLate(t) ? " late" : "")} aria-label={`${t}${past ? "（已開演）" : ""}`} onTap={() => {
                              this.runtime = runtime;
                              this.seat = hallOf(v.label); // 來源有標影廳就先帶入，可再修改
                              this.go(() => this.confirmView({ cinema: cin, address: c.address || cin.address || "", booking: "", sourceUrl: cin.source === "tw" ? `${TW}/cinemas/${c.id}/${dt}/` : cin.url, date: dt, movie, version: v, time: t }));
                            }}>{t}</button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
            </div>
          </section>
        ))}</div>
        {rows.length ? null : <Empty icon="🎞" text={this.movieFavOnly && !this.settings.favorites.length ? "還沒有收藏的影城，先到影城頁加入。" : "沒有符合條件的影城，換個日期或條件試試。"} />}
      </Page>
    );
  }

  // ── 回報場次有誤 ──
  /** 回報頁的內容：哪部片、哪一區、那一區的影城和場次；pick = 選了哪些（「影城|日期|*」是整間、「影城|日期|第幾個版本|時間」是一場） */
  /** 區段標題＋右邊的「回報」小按鈕（電影頁各區、影城頁、影城單片頁共用） */
  repHead(title: string, aria: string, open: () => void, html = ""): string {
    return (
      <div class="sec-head">
        <h2 class="sec-title">{html || esc(title)}</h2>
        <button class="sec-act" aria-label={aria} onTap={open}>
          {lucide("flag", 13, "lead")}回報
        </button>
      </div>
    );
  }
  /** by = "film"：從影城那邊回報（title 是影城、每一列是一部片）；沒給 = 從電影頁回報（title 是片名、每一列是一間影城） */
  showRep: { by?: "film"; title: string; scope: string; rows: { id: string; name: string; date: string; url: string; versions: { label: string; times: string[] }[] }[]; pick: string[]; why: string; text: string } | null = null;
  /** 回報場次有誤：選影城或場次（可以好幾個）、選是什麼問題、補充說明，送進意見回饋的「資料有誤」。場次是直接讀來源的，回報不會自動改資料 */
  showReportView(): string {
    const r = this.showRep;
    if (!r) return <Page title="回報場次有誤" onBack={() => this.back()}><Section><Note text="沒有可以回報的場次。" /></Section></Page>;
    const MAX = 20;
    const dates = Array.from(new Set(r.rows.map((x) => x.date)));
    const day = (dt: string) => dateLabel(dt).replace(/ .*$/, "");
    const keep = (v?: Record<string, string>) => { if (v && typeof v.t === "string") r.text = v.t; };
    const has = (k: string) => r.pick.indexOf(k) >= 0;
    const flip = async (k: string) => {
      if (has(k)) { r.pick = r.pick.filter((x) => x !== k); return; }
      if (r.pick.length >= MAX) { await this.ui.toast(`一次最多選 ${MAX} 個，其餘的請分次回報`); return; }
      r.pick = [...r.pick, k];
    };
    const why = SHOW_REP_WHY.find((w) => w.id === r.why) || null;
    const film = r.by === "film", wholeWord = film ? "整部片" : "整間", one = r.rows.length === 1;
    // 送出的文字：片名、日期、每間影城選了哪些場次、問題、補充；一則最多 500 字（意見回饋的上限）
    const build = () => {
      const lines = [`【場次有誤】${r.title}｜${dates.map(day).join("、")}${r.scope ? `｜${r.scope}` : ""}`];
      for (const x of r.rows) {
        const whole = has(`${x.id}|${x.date}|*`);
        const parts = x.versions.map((v, vi) => { const ts = v.times.filter((t) => has(`${x.id}|${x.date}|${vi}|${t}`)); return ts.length ? `${v.label} ${ts.join("、")}` : ""; }).filter(Boolean);
        if (whole || parts.length) lines.push(`${film ? `《${x.name}》` : x.name}${dates.length > 1 ? `（${day(x.date)}）` : ""}｜${whole ? wholeWord : ""}${whole && parts.length ? "；" : ""}${parts.join("；")}`);
      }
      lines.push(`問題：${why ? why.label : ""}`);
      if (r.text.trim()) lines.push(`補充：${r.text.trim()}`);
      const first = r.rows.find((x) => r.pick.some((k) => k.startsWith(`${x.id}|${x.date}|`)));
      const body = lines.join("\n");
      return first && Array.from(body).length + first.url.length + 4 <= FEEDBACK_MAX ? `${body}\n來源：${first.url}` : body;
    };
    const ready = r.pick.length > 0 && !!why;
    const submit = async (v?: Record<string, string>) => {
      keep(v);
      if (!r.pick.length) { await this.ui.toast(film ? "先點有問題的電影或場次" : "先點有問題的影城或場次"); return; }
      if (!why) { await this.ui.toast("選一下是什麼問題"); return; }
      if (why.need && Array.from(r.text.trim()).length < 2) { await this.ui.toast(why.need); return; }
      const text = build();
      if (Array.from(text).length > FEEDBACK_MAX) { await this.ui.toast("內容太長了：少選幾個，或把補充說明寫短一點，其餘的分次回報"); return; }
      try {
        await sendFeedback("data", text, this.feedbackPlat(), APP_VERSION);
        this.showRep = null; this.fbForce = true;
        await this.ui.toast("已送出，謝謝你的回報。處理進度在設定的「意見回饋」");
        this.back();
      } catch (e) { await this.ui.toast(String((e as Error)?.message || e)); }
    };
    // 按返回：選了場次、問題或寫了補充還沒送，先問要不要送出
    const leave = (v?: Record<string, string>) => { keep(v); if (r.pick.length || r.why || r.text.trim()) { this.leaveAsk = "srep"; return; } this.showRep = null; this.back(); };
    return (
      <Page title="回報場次有誤" onBack={leave} subtitle={[film ? r.title : `《${r.title}》`, dates.length === 1 ? day(dates[0]) : "", r.scope].filter(Boolean).join("・")} right={<button class={"bar-save" + (ready ? "" : " off")} aria-label="送出回報" onTap={submit}>送出</button>}>
        {this.leaveDlg("srep", { title: "要送出這則回報嗎？", text: "現在離開的話，選好的場次和說明不會留著。", ok: "送出", onOk: submit, no: "不送了", onNo: () => { this.showRep = null; this.back(); }, stay: "繼續修改" })}
        <Section title={`1. 哪裡有誤${r.pick.length ? `（已選 ${r.pick.length}）` : ""}`} hint={`點時間＝那一場有問題；點${film ? "片名" : "影城名稱"}＝${film ? "這部片的場次" : "整間"}都有問題。可以選好幾個。`}>
          {r.rows.map((x) => {
            const wk = `${x.id}|${x.date}|*`, whole = has(wk);
            return (
              <div class={"cn srp" + (whole ? " all" : "")}>
                <button class="cn-head sr-head" aria-pressed={whole ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); return flip(wk); }}>
                  <span class={"ck sr-box" + (whole ? " on" : "")} aria-hidden="true" />
                  <b>{esc(x.name)}</b>
                  {dates.length > 1 ? <span>{esc(day(x.date))}</span> : null}
                  <span>{whole ? wholeWord : film ? "選整部" : "選整間"}</span>
                </button>
                {x.versions.map((v, vi) => (
                  <div class="cn-v">
                    <span class="cn-label">{verLabel(v.label)}</span>
                    <div class="cn-times">
                      {v.times.map((t) => { const k = `${x.id}|${x.date}|${vi}|${t}`; return <button class={"tm" + (has(k) ? " bad" : "")} aria-pressed={has(k) ? "true" : "false"} aria-label={`${t}${has(k) ? "（已選）" : ""}`} onTap={(v2: Record<string, string>) => { keep(v2); return flip(k); }}>{t}</button>; })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </Section>
        <Section title="2. 是什麼問題">
          <div class="fb-cats sr-why">
              {SHOW_REP_WHY.map((w) => <button class={"cm-tag" + (w.id === r.why ? " on" : "")} aria-pressed={w.id === r.why ? "true" : "false"} onTap={(v: Record<string, string>) => { keep(v); r.why = w.id; }}>{esc(w.label)}</button>)}
          </div>
        </Section>
        <Section title={`3. 補充說明${why && why.need ? "" : "（可以不寫）"}`} hint="場次來自各影城官網與場次通。我們會確認是來源有誤，還是片刻讀錯；處理進度會顯示在設定的「意見回饋」。請不要寫個人資料。">
          <div class="nt-form">
            <textarea class="fb-area sr-area" name="t" maxlength="200" placeholder={why ? why.hint : "例如：官網今天沒有這一場"}>{esc(r.text)}</textarea>
            <Button label="送出回報" onTap={submit} />
          </div>
        </Section>
      </Page>
    );
  }

  // ── 分享 ──
  /** 分享這部電影：一段文字加連結，朋友點了會直接開到這部片的頁面（網頁版） */
  /** date：電影頁只選了一天（不是今天）時帶著，對方打開就停在那天 */
  movieLink(title: string, fest?: FavMovie["fest"], date = ""): string {
    const id = fest ? "" : fidKnown(title); // 連結帶上電影編號：對方開到的一定是同一部（同名的別部片不會開錯）；舊連結沒有這一段，照舊用片名
    return `${SITE_URL}/s?m=${encodeURIComponent(title)}${id ? `&i=${id}` : ""}${fest ? `&f=${encodeURIComponent(fest.id)}&ff=${encodeURIComponent(fest.film)}` : ""}${date ? `&d=${date}` : ""}`;
  }
  /** 電影頁的分享鍵：網頁版先問要傳文字和連結、還是做成圖卡（跟貼文的小飛機同一種選單）；連映場和其他版本直接傳文字 */
  movieShareAsk: { title: string; fest?: FavMovie["fest"]; date: string } | null = null;
  async shareMovie(title: string, fest?: FavMovie["fest"], date = "") {
    if (IS_WEB && (ShareSheet as any).movieImage && (fest || !comboIs(title))) { this.movieShareAsk = { title, fest, date }; return; }
    await this.shareMovieText(title, fest, date);
  }
  shareMovieDlg(title: string): string {
    const a = this.movieShareAsk;
    if (!a || a.title !== title) return "";
    const close = () => { this.movieShareAsk = null; };
    return (
      <div class="dlg-wrap">
        <div class="dlg-bg" onTap={close}></div>
        <div class="dlg" role="dialog" aria-modal="true" aria-label="分享這部電影">
          <div class="dlg-tx"><b>分享這部電影</b><p>傳給片友用文字和連結；發限時動態用圖卡。</p></div>
          <div class="dlg-act col">
            <button type="button" class="ok" onTap={async () => { close(); await this.shareMovieText(a.title, a.fest, a.date); }}>傳文字和連結</button>
            <button type="button" onTap={() => { close(); useEvent("mcard"); this.go(() => this.movieCardView(a.title, a.fest, a.date), "產生圖卡…"); }}>分享圖卡</button>
            <button type="button" onTap={close}>取消</button>
          </div>
        </div>
      </div>
    );
  }
  /** 電影圖卡（滿版海報＋對話框＋片刻標記和 QR Code）：選尺寸、對話框要帶自己的貼文還是留白（留白的到限時動態自己寫字），預覽後分享或存圖。
   *  海報跟電影頁同一張（heroPoster：電影頁正在用的那張；沒有才問 moviePoster）；頭像用自己的，沒登入用片刻的預設頭像；不放暱稱、評分（使用者定的） */
  heroPoster = { title: "", url: "" };
  movieCardPick = { title: "", id: 0 }; // 帶哪一則貼文（沒選過就是最新的一則）
  movieCardMode: "post" | "blank" | "plain" = "post"; // 對話框：帶自己的貼文（沒有貼文就當留白）／留白／只有海報（頭像和對話框都不放）
  async movieCardView(title: string, fest?: FavMovie["fest"], date = ""): Promise<string> {
    const sheet = ShareSheet as any;
    this.makeBegin("產生電影圖卡");
    let url = "", mine = "", posts: ReviewNote[] = [], pickId = 0;
    const kind = this.yearKind, mode = this.movieCardMode;
    try {
      const signed = signedIn();
      const [me, poster, notes] = await this.makeAll<any>([
        (signed ? social<{ user: Profile | null }>("me").then((r) => r.user).catch(() => null) : Promise.resolve(null)),
        (this.heroPoster.title === title && this.heroPoster.url ? Promise.resolve(this.heroPoster.url) : fest ? Promise.resolve("") : moviePoster(title).catch(() => "")),
        (signed && !fest ? loadNotes(title).catch(() => null) : Promise.resolve(null)),
      ], "準備海報", 0.4);
      posts = notes ? (notes.notes as ReviewNote[]).filter((n) => n.mine && !n.r && !n.del && !n.sp && n.x).sort((a, b) => b.at - a.at).slice(0, 8) : []; // 自己這部片的貼文（新的在前，最多列 8 則）；有雷的不帶
      const tone = await this.cardTone();
      const post = posts.find((n) => this.movieCardPick.title === title && n.id === this.movieCardPick.id) || posts[0] || null; // 預設最新的一則，可以換一則
      pickId = post ? post.id : 0;
      mine = post ? notePlain(post.x) : "";
      const by = me as Profile | null;
      url = await sheet.movieImage({
        title, poster: poster || "", link: this.movieLink(title, fest, date), scan: "掃描看這部片",
        ...(tone ? { tone } : {}), name: by ? by.name : "", color: profileColor(by ? by.color : "gray"), ink: profileInk(by ? by.color : "gray"), emoji: by ? by.emoji || "" : "🎬", photo: by ? by.ph || "" : "",
        text: mine && mode === "post" ? mine : "", plain: mode === "plain",
      }, kind).catch(() => "");
    } finally { this.makeEnd(); }
    const ago = (at: number) => { const a = agoLabel(at); return /^\d+ (分鐘|小時|天)$/.test(a) ? `${a}前` : a; };
    const file = "pianke-movie.png", canSend = !!(sheet.canSendImage && sheet.canSendImage());
    const send = (save: boolean) => async () => {
      const r = await sheet.sendImage(url, file, save, "");
      if (r !== "fail") useEvent("mshare");
      if (r === "saved") await this.ui.toast("已存成圖片檔"); else if (r === "fail") await this.ui.toast("圖片沒有產生成功，再試一次");
    };
    return (
      <Page title="分享圖卡" subtitle={`《${title}》`} onBack={() => this.back()}>
        <Seg active={kind} items={[{ id: "story", label: "限時動態（9:16）" }, { id: "post", label: "貼文（4:5）" }]} onPick={(id) => { this.yearKind = id === "post" ? "post" : "story"; }} />
        <Seg active={mode === "post" && !mine ? "blank" : mode} items={[...(mine ? [{ id: "post", label: "帶我的貼文" }] : []), { id: "blank", label: "對話框留白" }, { id: "plain", label: "只有海報" }]} onPick={(id) => { this.movieCardMode = id === "plain" ? "plain" : id === "blank" ? "blank" : "post"; }} />
        {this.tonePick()}
        <Section hint={(mode === "plain" ? "" : mine && mode === "post" ? "貼文太長只放前面約 30 個字。" : "對話框是空的，發限時動態時可以自己寫字上去。") + "QR Code 會連到這部片的頁面。"}>
          {url ? <div class={"yr-pv " + kind}><img src={url} alt={`《${title}》的圖卡`} /></div> : <Note kind="warn" text="圖片沒有產生成功，回上一頁再試一次。" />}
          {url ? (
            <div class="yr-btns">
              {canSend ? <Button label="分享" onTap={send(false)} /> : null}
              <Button kind={canSend ? "secondary" : undefined} label="儲存圖片" onTap={send(true)} />
            </div>
          ) : null}
        </Section>
        {mode === "post" && posts.length > 1 ? (
          <Section title="換一則貼文">
            {posts.map((n) => <Item title={notePlain(n.x)} subtitle={ago(n.at)} check={n.id === pickId} accent={n.id === pickId} chevron={false} onTap={() => { this.movieCardPick = { title, id: n.id }; }} />)}
          </Section>
        ) : null}
      </Page>
    );
  }
  /** 第一次從「＋」或提醒卡開「記一筆」：示範四塊都選填、看過可以記很多次、右上角一次存好（每台裝置一次；寫法照 peopleTip） */
  recordTipDue = false;
  recordTip(): void {
    if (!IS_WEB || this.settings.recordTourSeen || this.recordTipDue || this.tourRan) return;
    this.recordTipDue = true;
    const depth = this.stack.length;
    (globalThis as any).setTimeout(() => {
      this.recordTipDue = false;
      const doc = (globalThis as any).document;
      if (this.settings.recordTourSeen || this.tourRan || this.stack.length !== depth || !doc || !doc.querySelector(".page.rec .lg-vis")) return; // 離開了、或「這次看過」沒打開：下次再說
      const ae = doc.activeElement; if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) return; // 正在打字
      if (doc.querySelector(".dlg-wrap,.sh")) return; // 有確認框、面板
      const start = (globalThis as any).__tour;
      if (typeof start !== "function" || !start(RECORD_TOUR)) return;
      this.tourRan = true;
      this.settings.recordTourSeen = Date.now(); saveSettings(this.settings);
    }, 900);
  }
  /** 第一次看到有分享鍵的電影頁：示範分享可以做成圖卡（每台裝置一次；寫法照 peopleTip，同一次打開只出現一段示範） */
  logTipDue = false;
  /** 新的評分卡第一次完整出現在畫面上：示範四顆按鈕。捲到了才出現（上面的海報、評分還在畫面裡時不算），離開那一頁就下次再說 */
  logTip(): void {
    if (!IS_WEB || this.settings.logTourSeen || this.logTipDue || this.tourRan || this.badgeUp) return;
    this.logTipDue = true;
    const depth = this.stack.length, w = globalThis as any;
    let still = 0, tries = 0;
    const look = () => {
      const doc = w.document, card = doc && doc.querySelector("#root .page .cm-card");
      if (this.settings.logTourSeen || this.tourRan || this.badgeUp || this.stack.length !== depth || !doc || ++tries > 200) { this.logTipDue = false; return; }
      const row = card && card.querySelector(".act4"), r = row ? row.getBoundingClientRect() : null, bar = doc.querySelector(".tabbar");
      const low = bar ? bar.getBoundingClientRect().top : w.innerHeight, ae = doc.activeElement;
      const ok = r && card.getBoundingClientRect().top >= 50 && r.bottom <= low - 8 && !doc.querySelector(".dlg-wrap,.sh,.tour,.cm-ed") && !(ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName));
      still = ok ? still + 1 : 0;
      if (still >= 3 && typeof w.__tour === "function" && w.__tour(LOG_TOUR.filter((x) => doc.querySelector("#root " + x.sel)))) { // 停在畫面上約 1 秒才開始，不在捲動中跳出來
        this.logTipDue = false; this.tourRan = true;
        this.settings.logTourSeen = Date.now(); saveSettings(this.settings);
        return;
      }
      w.setTimeout(look, 400);
    };
    w.setTimeout(look, 400);
  }
  cardTipDue = false;
  cardTip(): void {
    if (!IS_WEB || this.settings.cardTourSeen || this.cardTipDue || this.tourRan || !(ShareSheet as any).movieImage) return;
    this.cardTipDue = true;
    const depth = this.stack.length;
    (globalThis as any).setTimeout(() => {
      this.cardTipDue = false;
      if (this.settings.cardTourSeen || this.tourRan || this.stack.length !== depth || this.movieShareAsk) return;
      const ae = (globalThis as any).document?.activeElement; if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) return; // 正在打字就下次再說
      if ((globalThis as any).document?.querySelector(".dlg-wrap")) return; // 有確認框
      const start = (globalThis as any).__tour;
      if (typeof start !== "function" || !start(CARD_TOUR)) return;
      this.tourRan = true;
      this.settings.cardTourSeen = Date.now(); saveSettings(this.settings);
    }, 1600);
  }
  async shareMovieText(title: string, fest?: FavMovie["fest"], date = "") {
    const url = this.movieLink(title, fest, date);
    const day = date ? dateLabel(date).replace(/ .*$/, "") : "";
    await ShareSheet.present([`《${title}》${fest ? `｜${fest.name}` : ""}${day ? `｜${day}的場次` : ""}\n場次、評分、預告都在「片刻」：\n${url}`]);
  }
  /** 分享影城的場次：連結帶影城代號和正在看的日期（?c=代號&d=日期），朋友點了直接開到這間影城那一天的場次（網頁版） */
  async shareCinema(c: Cinema, date: string) {
    const day = date ? dateLabel(date).replace(/ .*$/, "") : "";
    await ShareSheet.present([`${cinemaLabel(c.name)}${day ? `｜${day}` : ""}的場次\n在「片刻」看場次、加入行事曆：\n${SITE_URL}/s?c=${encodeURIComponent(c.id)}${date ? `&d=${date}` : ""}`]);
  }
  /** 分享影人頁：連結帶 TMDB 人物編號（?pe=編號），朋友點了直接開到這位影人的頁面（網頁版） */
  /** 影城單片頁（某間影城、某一天的一部片）：連結帶影城、日期和這部片（有 IMDb 編號就只放編號，連結短一點），打開時回到同一頁 */
  timesLink(c: Cinema, date: string, title: string): string {
    const id = fidKnown(title);
    return `${SITE_URL}/s?c=${encodeURIComponent(c.id)}${date ? `&d=${date}` : ""}${id ? `&i=${id}` : `&m=${encodeURIComponent(title)}`}`;
  }
  async shareTimes(c: Cinema, date: string, title: string) {
    const day = date ? dateLabel(date).replace(/ .*$/, "") : "";
    await ShareSheet.present([`《${title}》｜${cinemaLabel(c.name)}${day ? `・${day}` : ""}的場次\n在「片刻」看場次、加入行事曆：\n${this.timesLink(c, date, title)}`]);
  }
  async sharePerson(id: number, name: string) {
    await ShareSheet.present([`${name}\n作品、上映中的電影都在「片刻」：\n${SITE_URL}/s?pe=${id}`]);
  }
  /** 從分享連結進來（?m=片名）：找出這部片現在對應的頁面（有場次的電影頁、即將上映、影展片、票房資訊）直接打開 */
  /** 分享連結打開後的一行說明（影城頁 c|影城|日期、影城單片頁 t|影城|日期|片名鍵）：只在那一頁那一天顯示 */
  sharedHint: { at: string; text: string } | null = null;
  /** 影城單片頁的分享連結（?c=影城&d=日期&i=IMDb 編號 或 &m=片名）：先開影城頁，再開那部片在那天的場次（按返回回到影城頁）。
   *  那天已經過了或查不到：改開今天（沒有今天就最近有場次的那天），上面說一聲；那天沒有這部片：停在影城頁說一聲 */
  async openSharedTimes(c: Cinema, d: string, mt: string, mi: string): Promise<void> {
    const tw = mi ? await twFilmOfImdb(mi).catch(() => null) : null; // 順便讀好片名對照，下面的 fidKnown 才查得到
    const twTitle = tw ? (tw.kind === "now" ? tw.m.title : tw.kind === "soon" ? tw.u.title : tw.x.name) : "";
    const keys = [mt, twTitle].map(communityKey).filter(Boolean);
    const { dates } = await datesOf(c);
    const today = todayTPE();
    const date = dates.indexOf(d) >= 0 ? d : dates.indexOf(today) >= 0 ? today : dates[0] || "";
    this.cinemaDay[c.id] = date;
    const r = date ? await moviesOf(c, date).catch(() => null) : null;
    // 同名不同部的片：有編號就以編號為準
    const hit = r ? (mi ? r.movies.find((x) => fidKnown(x.title) === mi) : null) || r.movies.find((x) => keys.indexOf(communityKey(x.title)) >= 0 && (!mi || !fidKnown(x.title) || fidKnown(x.title) === mi)) : null;
    const name = twTitle || mt;
    const moved = !!d && date !== d;
    const was = /^\d{4}-\d{2}-\d{2}$/.test(d) ? dateLabel(d).replace(/ .*$/, "") : "";
    const why = moved && was ? (d < today ? `分享的是 ${was}的場次，那天已經過了` : `分享的是 ${was}的場次，那天的場次查不到`) : "";
    const shown = date ? dateLabel(date).replace(/ .*$/, "") : "";
    this.go(() => this.cinemaView(c), `讀取 ${c.name} 的場次…`);
    if (hit && r) {
      if (why) this.sharedHint = { at: `t|${c.id}|${date}|${communityKey(hit.title)}`, text: `${why}，這是${date === today ? "今天" : shown}的場次。` };
      this.go(() => this.timesView(c, date, hit, r), `讀取《${hit.title}》的場次…`);
      return;
    }
    const tn = name ? `《${name}》` : "這部片";
    this.sharedHint = { at: `c|${c.id}|${date}`, text: why ? `${why}；${date === today ? "今天" : shown}也沒有${tn}的場次。` : `這天沒有${tn}的場次。` };
  }
  /** 換新版後開回原本那一頁：route = 「頁籤｜參數」。先回到那個頁籤，再用開分享連結的方法開那一頁（只留最上面那一頁，返回回到頁籤的第一頁） */
  async openBack(route: string): Promise<void> {
    const [tab, q] = [route.split("|")[0], route.split("|").slice(1).join("|")];
    const okTab = /^(home|movies|cinemas|settings|activity|me)$/.test(tab) ? tab : "home";
    this.switchTab(okTab);
    if (!q || q.startsWith("?")) return;
    this.restoring = true;
    try { await this.openShared("?" + q); } finally { this.restoring = false; }
    this.sharedHint = null;
    const top = this.stack[this.stack.length - 1];
    const root = this.stack[0];
    this.switchTab(okTab); // 分享連結會換到它自己的頁籤：換回原本那一個
    if (top !== root) this.stack.push(top);
  }
  async openShared(from?: string): Promise<void> {
    if (!IS_WEB) return;
    const search = from !== undefined ? from : String((globalThis as any).location?.search || "");
    const param = (name: string) => { const m = new RegExp(`[?&]${name}=([^&]*)`).exec(search); try { return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : ""; } catch (_) { return ""; } };
    const who = param("u").trim().slice(0, 16);
    // 從分享出去的個人頁連結點進來：記一筆（y=1 是年度回顧圖上的 QR Code）
    if ((who || param("p")) && !this.restoring) useEvent(param("y") === "1" ? "ylink" : "plink");
    if (param("sp") === "1" && !this.restoring) useEvent("spage"); // 從搜尋頁（tools/pages.mjs）按進來的
    if (who) { this.switchTab("settings"); this.go(() => this.profileView(who), "讀取個人頁…"); return; }
    // 邀請連結（?iv=邀請人的短代號）
    const iv = param("iv").trim().toLowerCase();
    if (INVITE_CODE.test(iv)) { await this.inviteOpen(iv); return; }
    // 短代號的個人頁連結（?p=…）：先問伺服器這是誰，再開他的個人頁
    const code = param("p").trim().toLowerCase();
    if (/^[a-z0-9]{7}$/.test(code)) {
      const r = await social<{ user: Profile }>("profile", { code }).catch(() => null);
      this.switchTab("settings");
      if (r && r.user) this.go(() => this.profileView(r.user.name), "讀取個人頁…");
      else this.go(() => <Page title="個人頁" onBack={() => this.back()}><Note kind="warn" text="找不到這個帳號（可能已經刪除）。" /></Page>);
      return;
    }
    // 找場次結果的分享連結（?nw=1&…，src/nowlink.ts）：照連結的條件用最新場次再查一次，不改到自己存的範圍
    const nq = nowLinkRead(param, todayTPE());
    if (nq) {
      if (!this.restoring) useEvent("nowlink");
      if (!this.cinemas.length) this.cinemas = await loadCinemas().catch(() => [] as Cinema[]);
      this.nowApplyLink(nq);
      this.switchTab("home");
      this.go(() => this.nowResultsView(this.nowDates, this.nowWins), "正在查詢各影城的場次…");
      return;
    }
    // 影城場次的分享連結（?c=影城代號&d=日期）：代號被併掉、搬過來源的，換成現在那一筆
    const cid = param("c").trim().slice(0, 40);
    if (cid) {
      if (!this.cinemas.length) this.cinemas = await loadCinemas().catch(() => [] as Cinema[]);
      const now = cinemaNowId(cid);
      const c = this.cinemas.find((x) => x.id === now);
      this.switchTab("cinemas");
      if (!c) { this.go(() => <Page title="找不到這間影城" onBack={() => this.back()}><Note kind="warn" text="這間影城目前不在片刻的影城清單裡。" /></Page>); return; }
      const d = param("d");
      if (/^\d{4}-\d{2}-\d{2}$/.test(d)) this.cinemaDay[c.id] = d; // 已經過了或沒有這天的場次：影城頁自己會退回今天
      const mt = param("m").trim().slice(0, 120), mi = /^tt\d{6,10}$/.test(param("i")) ? param("i") : "";
      if (mt || mi) await this.openSharedTimes(c, d, mt, mi).catch(() => this.go(() => this.cinemaView(c), `讀取 ${c.name} 的場次…`));
      else this.go(() => this.cinemaView(c), `讀取 ${c.name} 的場次…`);
      return;
    }
    // 影人頁的分享連結（?pe=TMDB 人物編號）
    const pe = Number(param("pe"));
    if (Number.isInteger(pe) && pe > 0 && pe < 1e9) {
      this.tab = "movies";
      this.stack = [() => this.movieListView()];
      this.go(() => this.personView(pe), "讀取影人…");
      return;
    }
    let title = param("m").trim().slice(0, 120);
    // 只有 IMDb 編號（?i=tt…，貼文圖卡的 QR Code）：找台灣資料裡認定成這個編號的片
    if (!title && /^tt\d{6,10}$/.test(param("i"))) {
      const tw = await twFilmOfImdb(param("i")).catch(() => null);
      this.tab = "movies";
      this.stack = [() => this.movieListView()];
      if (!tw) { this.go(() => <Page title="找不到這部片" onBack={() => this.back()}><Note kind="warn" text="這部片目前不在片刻的場次、即將上映或歷年資料裡。" /></Page>); return; }
      await this.openTw(tw);
      title = tw.kind === "now" ? tw.m.title : tw.kind === "soon" ? tw.u.title : tw.x.name;
      if (param("n") === "1") await this.openSharedNote(title, param("pc"), param("pu"), param("ni"));
      return;
    }
    if (!title) return;
    const fid = param("f"), film = param("ff");
    const fav: FavMovie = { key: communityKey(title), title, at: 0, ...(fid ? { fest: { id: fid.slice(0, 40), film: film.slice(0, 80), name: "" } } : {}) };
    if (!fav.key) return;
    const imdb = fid ? "" : param("i");
    const tw = /^tt\d{6,10}$/.test(imdb) ? await twFilmOfImdb(imdb).catch(() => null) : null;
    const row = tw ? null : (await favMovieRows({ ...this.settings, favMovies: [fav] }).catch(() => [] as FavRow[]))[0];
    this.tab = "movies";
    this.stack = [() => this.movieListView()];
    const day = /^\d{4}-\d{2}-\d{2}$/.test(param("d")) ? param("d") : "";
    if (tw) await this.openTw(tw, day);
    else if (row) this.openFavRow(row, day); else this.go(() => this.favMovieView(fav), `讀取《${title}》…`);
    // 貼文圖卡的 QR Code（&n=1）：電影頁開好後，接著打開這部片的貼文
    if (param("n") === "1") await this.openSharedNote(title, param("pc"), param("pu"), param("ni"));
    if (param("rec") === "1" && signedIn()) this.go(() => this.entryView(title), "讀取中…");
  }
  /** 貼文的分享連結（&n=1）：電影頁開好後，帶了發文的人（pc 短代號／pu 暱稱）就開那位片友這部片的貼文，沒帶就開這部片的全部貼文 */
  async openSharedNote(title: string, pc: string, pu: string, ni = ""): Promise<void> {
    useEvent("nlink");
    let name = pu.trim().slice(0, 16);
    const code = pc.trim().toLowerCase();
    if (/^[a-z0-9]{7}$/.test(code)) name = await social<{ user: Profile }>("profile", { code }).then((r) => (r && r.user ? r.user.name : ""), () => "");
    if (!name) { this.go(() => this.notesView(title), "讀取貼文…"); return; }
    this.postMem = null; this.fcEntry = null;
    const id = /^\d{1,9}$/.test(ni) ? Number(ni) : 0;
    this.go(() => this.postPageView(name, dataKey(title), title, id), "讀取貼文…");
  }
  async share(p: Pick) {
    await ShareSheet.present([shareText({ ...p, address: p.address }, this.start(p), this.runtime ? this.end(p) : undefined, this.seat, this.settings.maps) + (IS_WEB ? `\n🔗 ${this.timesLink(p.cinema, p.date, p.movie.title)}` : "")]);
  }

  // ── 位置 ──
  me: LatLng | null = null;
  /** Android 手機（App 或瀏覽器）：權限的說明要寫 Android 的路徑，不寫 iPhone 的 */
  onAndroid(): boolean { try { return IS_WEB && (!!(globalThis as any).__twa || /Android/.test(String((globalThis as any).navigator?.userAgent || ""))); } catch (_) { return false; } }
  /** 通知被關掉時要去哪裡打開（照裝置寫） */
  notifyWhere(): string { return this.onAndroid() ? ((globalThis as any).__twa ? "手機的「設定 → 應用程式 → 片刻 → 通知」" : "手機的「設定 → 應用程式 → Chrome → 通知」和這個網站的通知設定") : "iPhone 的「設定 → 通知 → 片刻」"; }
  inShell(): boolean { return !!(globalThis as any).__shell; }
  async locate(): Promise<LatLng> {
    if (this.me) return this.me;
    try {
      Location.setAccuracyToHundredMeters();
      const l = await Location.current();
      this.me = { lat: l.latitude, lng: l.longitude };
      return this.me;
    } catch (e) {
      if (!IS_WEB) throw new Error("拿不到目前位置。請到「設定 → 隱私權與安全性 → 定位服務 → Scriptable」允許使用位置。");
      // 分開說：沒有權限（1）、定不到位（2）、等太久（3），使用者才知道要去哪裡處理
      const code = Number((e as any)?.code) || 0;
      if (code === 3) throw new Error("等了一陣子還是拿不到目前位置。請確認手機的定位有打開，再試一次。");
      if (code === 2) throw new Error("現在定不到位置。請確認手機的定位有打開，或換個收訊好一點的地方再試一次。");
      throw new Error(this.onAndroid() ? ((globalThis as any).__twa ? "拿不到目前位置。請到手機的「設定 → 應用程式 → 片刻 → 權限 → 位置」允許；Chrome 也要允許使用位置。" : "拿不到目前位置。請允許瀏覽器使用位置（網址列左邊的圖示 → 權限 → 位置）。") : this.inShell() ? "拿不到目前位置。請到 iPhone 的「設定 → 片刻 → 位置」允許使用位置。" : "拿不到目前位置。請允許瀏覽器使用位置（iPhone：設定 → 隱私權與安全性 → 定位服務 → Safari 網站）。");
    }
  }

  async nearbyView(): Promise<string> {
    const me = await this.locate();
    const list = this.favFirst(nearest(this.cinemas, me, 25), (x) => x.cinema.id);
    return (
      <Page title="附近的影城" subtitle="直線距離" onBack={() => this.back()}>
        <Section>
          {list.map(({ cinema: c, km }) => (
            <Item
              fav={this.settings.favorites.indexOf(c.id) >= 0}
              title={c.name}
              subtitle={`${c.city} ${c.district}`}
              right={kmLabel(km) || "距離未知"}
              onTap={() => this.go(() => this.cinemaView(c), `讀取 ${c.name} 的場次…`)}
            />
          ))}
        </Section>
      </Page>
    );
  }

  // ── 現在有什麼可以看 ──
  // 四個條件都可以複選（點一下選、再點一下取消）
  nowDates: string[] = []; // 空 = 今天
  nowWins: string[] = ["soon"]; // 空 = 整天
  /** 找哪些影城：會找的影城 =（地區 ∩ 連鎖）＋收藏影城＋指定影城。area：all 全台／near 附近／空字串（照 cities；cities 也空、只選連鎖 = 全台）。
   *  存在這台裝置（now-scope.json），下次打開還是上次選的 */
  nowScRaw: { fav: boolean; picks: string[]; area: "" | "all" | "near"; cities: string[]; chains: string[] } | null = null;
  get nowSc(): NonNullable<App["nowScRaw"]> {
    if (!this.nowScRaw) {
      let o: any = null;
      try { o = JSON.parse(platform().cacheGet("now-scope.json") || "null"); } catch (_) {}
      const arr = (x: unknown) => (Array.isArray(x) ? x.filter((v) => typeof v === "string").slice(0, 200) : []);
      this.nowScRaw = o && typeof o === "object"
        ? { fav: o.fav !== false, picks: arr(o.picks), area: o.area === "all" || o.area === "near" ? o.area : "", cities: arr(o.cities), chains: arr(o.chains) }
        : { fav: false, picks: [], area: "", cities: [], chains: [] };
    }
    return this.nowScRaw;
  }
  setNowSc(p: Partial<NonNullable<App["nowScRaw"]>>): void {
    this.nowScRaw = { ...this.nowSc, ...p };
    try { platform().cacheSet("now-scope.json", JSON.stringify(this.nowScRaw)); } catch (_) {}
  }
  /** 指定的影城（換過代號、被併掉的換成現在那一筆；清單上已經沒有的不算） */
  nowPicked(sc: NonNullable<App["nowScRaw"]> = this.nowSc): Cinema[] {
    const out: Cinema[] = [];
    for (const id of sc.picks) { const c = this.cinemas.find((x) => x.id === cinemaNowId(id)); if (c && out.indexOf(c) < 0) out.push(c); }
    return out;
  }
  /** 照目前選的範圍算出要找的影城。me = 目前位置（選了「附近」才要；沒給就只算間數）。
   *  count = 會找幾間；region = 地區∩連鎖那一段的間數；label = 短摘要（查詢頁、結果頁）；detail = 長摘要（含間數）；zero = 0 間時的說明 */
  nowScopeOf(me: LatLng | null, sc: NonNullable<App["nowScRaw"]> = this.nowSc) {
    const byId = new Map<string, { cinema: Cinema; km: number | null }>();
    const add = (list: { cinema: Cinema; km: number | null }[]) => list.forEach((x) => { const old = byId.get(x.cinema.id); if (!old || (old.km === null && x.km !== null)) byId.set(x.cinema.id, x); });
    const regional = !!(sc.area || sc.cities.length || sc.chains.length);
    const pool = this.cinemas.filter((c) => !sc.chains.length || sc.chains.indexOf(chainOf(c)) >= 0);
    let region = 0;
    if (regional) {
      if (sc.area === "near") {
        if (me) add(nearest(pool, me, 10));
        region = me ? byId.size : Math.min(10, pool.length);
      } else {
        add(pool.filter((c) => !sc.cities.length || sc.cities.indexOf(c.city) >= 0).map((c) => ({ cinema: c, km: null })));
        region = byId.size;
      }
    }
    const nearUnknown = sc.area === "near" && !me ? region : 0; // 還不知道位置：附近那幾間先算間數
    const favs = sc.fav ? (this.settings.favorites.map((id) => this.cinemas.find((c) => c.id === id)).filter(Boolean) as Cinema[]) : [];
    const picks = this.nowPicked(sc);
    add(favs.map((c) => ({ cinema: c, km: null })));
    add(picks.map((c) => ({ cinema: c, km: null })));
    const few = (l: string[]) => (l.length > 3 ? `${l.slice(0, 2).join("、")}等 ${l.length} 個縣市` : l.join("、"));
    const where = sc.area === "all" ? "全台" : sc.area === "near" ? "附近" : sc.cities.length ? few(sc.cities) : "全台";
    const chains = sc.chains.join("、");
    const head = !regional ? "" : sc.chains.length ? `${where}・${chains}` : sc.area === "near" ? "附近 10 間" : where;
    const label = [head, sc.fav ? "收藏影城" : "", picks.length ? `指定 ${picks.length} 間` : ""].filter(Boolean).join("＋") || "還沒選";
    const detail = [
      !regional ? "" : sc.chains.length ? `${where === "附近" ? "附近" : where}的${chains}（${region} 間）` : `${head}${sc.area === "near" ? "" : `（${region} 間）`}`,
      sc.fav ? `收藏影城（${favs.length} 間）` : "",
      picks.length ? `指定影城（${picks.length} 間）` : "",
    ].filter(Boolean).join("＋");
    const count = byId.size + nearUnknown;
    const zero = count ? "" : regional && sc.chains.length ? `${where}沒有${chains}，換個地區或連鎖` : regional ? `${where}沒有影城，換個地區` : "還沒選影城：勾收藏、指定影城，或選連鎖、地區";
    const empty = !regional && !sc.fav && !picks.length; // 什麼都還沒選（第一次打開的樣子）：不當成錯誤
    return { list: Array.from(byId.values()), count, region, label, detail: detail || "還沒選", zero, empty };
  }
  nowFormats: string[] = []; // 空 = 不限
  /** 「現在有什麼可以看」的查詢頁：日期卡、時段膠囊、找哪裡／找什麼兩張卡、特殊廳膠囊，下面固定一顆「找場次」。全部攤開在一頁，點了馬上生效 */
  async nowView(): Promise<string> {
    this.nowShared = null; // 從分享連結進來後再自己查：回到自己選的範圍
    this.nowPicking = false; this.nowPickSet = new Set();
    const today = todayTPE();
    const dates = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(today, i));
    const picked = this.nowDates.filter((d) => dates.indexOf(d) >= 0);
    const selDates = picked.length ? picked : [today];
    const hasToday = selDates.indexOf(today) >= 0;
    const wins = WINDOWS.filter((w) => !w.todayOnly || hasToday);
    const selWins = this.nowWins.filter((id) => wins.some((w) => w.id === id));
    // 點一下加入、再點一下拿掉；min1 = 至少留一個
    const toggle = (list: string[], id: string, min1 = false) => {
      const i = list.indexOf(id);
      if (i < 0) return [...list, id];
      return min1 && list.length === 1 ? list : list.filter((x) => x !== id);
    };
    const scopeNow = this.nowScopeOf(null);
    const films = this.nowFilms;
    // 選了電影：卡片左邊疊兩張小海報
    const thumb = films.length ? await this.listThumbs(films.slice(0, 2).map((f) => ({ key: "nwf|" + f.t, job: this.nowFilmJob(f) })), 300) : null;
    const posters = thumb ? films.slice(0, 2).map((f) => thumb("nwf|" + f.t)).filter((x) => x && x.src) : [];
    const winAll = !selWins.length || selWins.indexOf("all") >= 0;
    const dayWord = (d: string) => (d === today ? "今天" : d === addDays(today, 1) ? "明天" : dateLabel(d).replace(/\s.*$/, ""));
    const goSum = [selDates.length > 1 ? `${selDates.length} 天` : dayWord(selDates[0]), `${scopeNow.count} 間影城`, films.length ? `${films.length} 部` : ""].filter(Boolean).join("・");
    const day = (d: string) => {
      const on = selDates.indexOf(d) >= 0;
      const md = dateLabel(d).replace(/（.）.*$/, "");
      const sub = d === today ? "今天" : d === addDays(today, 1) ? "明天" : "週" + (dateLabel(d).match(/（(.)）/)?.[1] || "");
      return <button class={"nq-day" + (on ? " on" : "")} aria-pressed={on ? "true" : "false"} onTap={() => { this.nowDates = toggle(selDates, d, true); }}><b>{esc(md)}</b><span>{esc(sub)}</span></button>;
    };
    const pill = (label: string, on: boolean, tap: () => void) => <button class={"nq-pill" + (on ? " on" : "")} aria-pressed={on ? "true" : "false"} onTap={tap}>{esc(label)}</button>;
    const winLabel = (w: { id: string; label: string }) => w.label.replace(/ 點/g, "").replace("點後", "後");
    const go = () => this.go(() => this.nowResultsView(selDates, selWins), "正在查詢各影城的場次…");
    return (
      <Page title="現在有什麼可以看" onBack={() => this.back()}>
        <div class="nq-lab">日期<em>可以選好幾天</em></div>
        <div class="nq-days">{dates.map(day)}</div>
        <div class="nq-lab">開演時段<em>可以選好幾個</em></div>
        <div class="nq-pills">
          {pill("整天", winAll, () => { this.nowWins = ["all"]; })}
          {wins.filter((w) => w.id !== "all").map((w) => pill(winLabel(w), !winAll && selWins.indexOf(w.id) >= 0, () => { const n = toggle(selWins.filter((x) => x !== "all"), w.id); this.nowWins = n.length ? n : ["all"]; }))}
        </div>
        <div class="nq-lab">找哪裡、找什麼</div>
        <button class="nq-card" onTap={() => this.go(() => this.nowScopeView())}>
          <span class="nq-ic" aria-hidden="true">{lucide("building-2", 22)}</span>
          <span class="body"><span class="t">{esc(scopeNow.empty ? "選影城" : scopeNow.label)}</span><span class={"s" + (scopeNow.count || scopeNow.empty ? "" : " bad")}>{esc(scopeNow.empty ? "還沒選要找哪些影城" : scopeNow.count ? `會找 ${scopeNow.count} 間影城` : scopeNow.zero || "還沒有要找的影城")}</span></span>
          <span class="go">{scopeNow.empty ? "選影城" : "更改"}<i class="cv ar r" aria-hidden="true" /></span>
        </button>
        <button class="nq-card" onTap={() => this.go(() => this.nowFilmView(), "讀取電影清單…")}>
          {posters.length ? <span class="nq-posters" aria-hidden="true">{posters.map((p) => <img src={p!.src} alt="" />)}</span> : <span class="nq-ic" aria-hidden="true">{lucide("film", 22)}</span>}
          <span class="body"><span class="t">{films.length ? `${films.length} 部電影` : "所有電影"}</span><span class="s">{esc(films.length ? films.map((f) => f.t).join("、") : "影城有放的都找")}</span></span>
          <span class="go">{films.length ? "更改" : "挑電影"}<i class="cv ar r" aria-hidden="true" /></span>
        </button>
        <div class="nq-lab">特殊廳<em>選了幾種，就找其中任一種</em></div>
        <div class="nq-pills">
          {pill("不限", !this.nowFormats.length, () => { this.nowFormats = []; })}
          {FORMATS.map((f) => pill(f, this.nowFormats.indexOf(f) >= 0, () => { this.nowFormats = toggle(this.nowFormats, f); }))}
        </div>
        <div class="nq-go">
          {scopeNow.count ? (
            <button class="nq-gobtn" onTap={go}>{lucide("search", 20)}<span>找場次</span><small>{esc(goSum)}</small></button>
          ) : (
            <button class="nq-gobtn off" onTap={() => this.go(() => this.nowScopeView())}>{scopeNow.empty ? "先選要找哪些影城" : "還沒有要找的影城，先選影城"}</button>
          )}
        </div>
      </Page>
    );
  }
  /** 只找這幾部片（不記住，使用者定的）：t = 片名，k = 歸組用的片名鍵；m／e 是挑的時候那一筆，畫海報用 */
  nowFilms: { t: string; k: string; m?: TwMovie; e?: SoonEntry }[] = [];
  nowFilmQuery = "";
  nowFilmJob(f: { t: string; m?: TwMovie; e?: SoonEntry }) {
    return f.m ? this.posterJobOf.movie(f.m) : f.e ? this.posterJobOf.soon(f.e) : () => moviePoster(f.t);
  }
  /** 找哪些電影：上映中＋即將上映，勾了馬上生效（篩選面板，不用送出） */
  async nowFilmView(): Promise<string> {
    const now = (await loadMovies().catch(() => [] as TwMovie[])).filter((m) => !m.comingSoon);
    const board = await loadSoonBoard("").catch(() => null);
    const nowKeys = new Set(now.map((m) => lbxNorm(m.title)));
    const soon: SoonEntry[] = [];
    const seen = new Set<string>();
    for (const g of board ? board.groups : []) for (const e of g.items) {
      const k = lbxNorm(e.title);
      if (!k || nowKeys.has(k) || seen.has(k)) continue;
      seen.add(k); soon.push(e);
    }
    const sel = this.nowFilms;
    const on = (k: string) => sel.some((f) => f.k === k);
    const flip = (f: { t: string; k: string; m?: TwMovie; e?: SoonEntry }) => { this.nowFilms = on(f.k) ? sel.filter((x) => x.k !== f.k) : [...sel, f]; };
    const q = this.nowFilmQuery.trim().toLowerCase();
    const hit = (t: string, en?: string) => !q || `${t} ${en || ""}`.toLowerCase().includes(q);
    const nowL = now.filter((m) => hit(m.title, m.en));
    const soonL = soon.filter((e) => hit(e.title, e.m?.en || e.u?.en));
    const items = [
      ...sel.map((f) => ({ key: "nwf|" + f.t, job: this.nowFilmJob(f) })),
      ...nowL.map((m) => ({ key: "nwf|" + m.title, job: this.posterJobOf.movie(m) })),
      ...soonL.map((e) => ({ key: "nwf|" + e.title, job: this.posterJobOf.soon(e) })),
    ];
    const thumb = await this.listThumbs(items.filter((x, i) => items.findIndex((y) => y.key === x.key) === i));
    const rowM = (m: TwMovie) => { const k = lbxNorm(m.title); return <Item check={on(k)} thumb={thumb("nwf|" + m.title)} title={m.title} subtitle={movieLines(m)[0]} chevron={false} onTap={() => flip({ t: m.title, k, m })} />; };
    const rowS = (e: SoonEntry) => { const k = lbxNorm(e.title); return <Item check={on(k)} thumb={thumb("nwf|" + e.title)} title={e.title} subtitle={e.lines.filter(Boolean)[0]} chevron={false} onTap={() => flip({ t: e.title, k, m: e.m || undefined, e })} />; };
    const rowF = (f: (typeof sel)[number]) => <Item check thumb={thumb("nwf|" + f.t)} title={f.t} subtitle={f.m ? movieLines(f.m)[0] : f.e ? f.e.lines.filter(Boolean)[0] : undefined} chevron={false} onTap={() => flip(f)} />;
    const shownSel = sel.filter((f) => hit(f.t, f.m?.en));
    const restNow = nowL.filter((m) => !on(lbxNorm(m.title)));
    const restSoon = soonL.filter((e) => !on(lbxNorm(e.title)));
    const HINT = "勾了馬上生效，選好之後按左上角的返回。選了電影，分享時也只分享這幾部。";
    const lastSec = restSoon.length ? "soon" : restNow.length ? "now" : "sel";
    return (
      <Page title="找哪些電影" subtitle={sel.length ? `已選 ${sel.length} 部` : "影城有放的都找"} onBack={() => this.back()}>
        <Search mag value={this.nowFilmQuery} placeholder="搜尋片名" onInput={(t) => { this.nowFilmQuery = t; }} />
        {q ? null : (
          <Section>
            <Item check={!sel.length} title="不限" subtitle="影城有放的電影都找" chevron={false} onTap={() => { this.nowFilms = []; }} />
          </Section>
        )}
        {shownSel.length ? <Section title={`已選 ${sel.length} 部`} hint={lastSec === "sel" ? HINT : undefined}>{shownSel.map(rowF)}</Section> : null}
        {restNow.length ? <Section title="上映中" hint={lastSec === "now" ? HINT : undefined}>{restNow.map(rowM)}</Section> : null}
        {restSoon.length ? <Section title="即將上映" hint={HINT}>{restSoon.map(rowS)}</Section> : null}
        {q && !shownSel.length && !restNow.length && !restSoon.length ? <Note text={`找不到「${this.nowFilmQuery.trim()}」，換個關鍵字試試。`} /> : null}
      </Page>
    );
  }
  /** 「現在有什麼可以看」要找哪些影城：我的影城（收藏、指定）＋連鎖＋地區（全台／附近／縣市三選一）。篩選面板：勾了馬上生效、不用送出 */
  nowScopeView(): string {
    const cities = Array.from(new Set(this.cinemas.map((c) => c.city))).sort((a, b) => (CITY_ORDER.indexOf(a) + 1 || 99) - (CITY_ORDER.indexOf(b) + 1 || 99));
    const sc = this.nowSc;
    const now = this.nowScopeOf(null);
    const flip = (list: string[], v: string) => (list.indexOf(v) < 0 ? [...list, v] : list.filter((x) => x !== v));
    const n = (k: number) => `${k} 間`;
    const chainN = (name: string) => this.cinemas.filter((c) => chainOf(c) === name).length;
    const picks = this.nowPicked();
    return (
      <Page title="找哪些影城" subtitle={now.empty ? "還沒選" : `目前會找 ${now.count} 間`} onBack={() => this.back()}>
        <Section>
          <Item title={now.count ? `目前會找 ${now.count} 間` : now.empty ? "還沒選影城" : "目前會找 0 間"} subtitle={now.count ? now.detail : now.empty ? "勾收藏、指定影城，或選連鎖、地區" : now.zero} head danger={!now.count && !now.empty} chevron={false} />
        </Section>
        <Section title="我的影城" hint="收藏和指定的影城一定會找，不受下面的條件限制。">
          <Item check={sc.fav} title="收藏影城" right={n(this.settings.favorites.length)} chevron={false} onTap={() => this.setNowSc({ fav: !sc.fav })} />
          <Item checkPad title="指定影城" subtitle="一間一間挑" right={picks.length ? `已挑 ${picks.length} 間` : "還沒挑"} onTap={() => this.go(() => this.nowPickView())} />
        </Section>
        <Section title="連鎖" hint="都不勾就是不限連鎖；勾了會跟地區一起篩，例如「台中市＋威秀」只找台中的威秀。">
          {CHAINS.map((c) => <Item check={sc.chains.indexOf(c.name) >= 0} title={c.name} subtitle={c.note} right={n(chainN(c.name))} chevron={false} onTap={() => this.setNowSc({ chains: flip(sc.chains, c.name) })} />)}
          <Item check={sc.chains.indexOf(INDIE) >= 0} title={INDIE} subtitle="藝術、二輪、單館戲院" right={n(chainN(INDIE))} chevron={false} onTap={() => this.setNowSc({ chains: flip(sc.chains, INDIE) })} />
        </Section>
        <Section title="地區" hint="全台、附近、縣市選一種；縣市可以選好幾個。影城越多、天數越多，會花比較久時間。開眼來源的影城通常只有今天的場次。">
          <Item check={sc.area === "all"} title="全台" right={n(this.cinemas.length)} chevron={false} onTap={() => this.setNowSc({ area: sc.area === "all" ? "" : "all", cities: [] })} />
          <Item check={sc.area === "near"} title="附近 10 間" subtitle="依目前位置" chevron={false} onTap={() => this.setNowSc({ area: sc.area === "near" ? "" : "near", cities: [] })} />
          {cities.map((c) => <Item check={!sc.area && sc.cities.indexOf(c) >= 0} title={c} right={n(this.cinemas.filter((x) => x.city === c).length)} chevron={false} onTap={() => this.setNowSc({ area: "", cities: flip(sc.area ? [] : sc.cities, c) })} />)}
        </Section>
      </Page>
    );
  }
  nowPickQuery = ""; // 「指定影城」頁的搜尋字
  /** 從分享連結打開的找場次：照連結的範圍查（不改到自己存的選擇）；note = 日期過了改看今天之類的說明 */
  /** 從分享連結打開：sc = 連結的範圍；shows = 分享的人勾的那幾場（挑場次分享）；full = 整個連結（「看這段時間的全部場次」用） */
  nowShared: { sc: NonNullable<App["nowScRaw"]>; note: string; shows?: NowShow[]; full?: NowLink } | null = null;
  nowPicking = false; // 結果頁正在勾要分享的場次
  nowPickSet: Set<string> = new Set(); // 勾了哪幾場（nowShowKey）；不記住
  /** 一場的代號：影城＋營業日＋開演時間＋片名鍵（分享的人和打開的人用同一種寫法比對） */
  nowShowKey(c: string, d: string, t: string, f: string): string { return `${c}|${d}|${t}|${lbxNorm(f)}`; }
  /** 套用分享連結的條件。挑場次的連結：只查勾的那幾間、那幾天，整天、不限特殊廳和電影（結果再只留勾的場次）；all = 改看這段時間的全部場次 */
  nowApplyLink(nq: NowLink, all = false): void {
    const today = todayTPE(), last = addDays(today, 6);
    this.nowPicking = false; this.nowPickSet = new Set();
    if (nq.shows.length && !all) {
      const shows = nq.shows.map((x) => ({ ...x, c: cinemaNowId(x.c) })).filter((x) => this.cinemas.some((c) => c.id === x.c));
      const days = Array.from(new Set(shows.map((x) => x.d))).filter((d) => d >= today && d <= last).sort();
      this.nowShared = { sc: { fav: false, picks: Array.from(new Set(shows.map((x) => x.c))), area: "", cities: [], chains: [] }, note: "", shows, full: nq };
      this.nowDates = days.length ? days : [today];
      this.nowWins = ["all"]; this.nowFormats = []; this.nowFilms = [];
      return;
    }
    const days = nq.dates.filter((d) => d >= today && d <= last);
    const note = nq.dates.length && !days.length ? "分享的日期已經過了，改看今天。" : days.length < nq.dates.length ? "分享的日期有幾天已經過了，只看還沒過的。" : "";
    const ids = nq.picks.map((id) => cinemaNowId(id)).filter((id) => this.cinemas.some((c) => c.id === id));
    this.nowShared = { sc: { fav: false, picks: Array.from(new Set(ids)), area: nq.area, cities: nq.cities, chains: nq.chains }, note };
    this.nowDates = days.length ? days : [today];
    const wins = nq.wins.filter((id) => WINDOWS.some((w) => w.id === id && (!w.todayOnly || this.nowDates.indexOf(today) >= 0))); // 「接下來 3 小時」只找今天
    this.nowWins = wins.length ? wins : ["all"];
    this.nowFormats = nq.formats.filter((f) => (FORMATS as readonly string[]).indexOf(f) >= 0);
    this.nowFilms = nq.films.map((t) => ({ t, k: lbxNorm(t) })).filter((f) => f.k);
  }
  nowShareOpen = false; // 結果頁的「分享找到的場次」面板
  nowShareAnim = false;
  /** 指定影城：一間一間勾（篩選面板：勾了馬上生效）；已挑的排最上面，其他照縣市分組 */
  nowPickView(): string {
    const picks = this.nowPicked();
    const ids = picks.map((c) => c.id);
    const flip = (c: Cinema) => this.setNowSc({ picks: ids.indexOf(c.id) < 0 ? [...ids, c.id] : ids.filter((x) => x !== c.id) });
    const row = (c: Cinema, sub?: string) => <Item check={ids.indexOf(c.id) >= 0} title={c.name} subtitle={sub} chevron={false} onTap={() => flip(c)} />;
    const k = this.nowPickQuery.trim().toLowerCase().replace(/臺/g, "台");
    const hits = k ? this.cinemas.filter((c) => `${c.name} ${c.city} ${c.district} ${c.id} ${c.aliases || ""} ${chainOf(c)}`.toLowerCase().replace(/臺/g, "台").includes(k)) : [];
    const cities = Array.from(new Set(this.cinemas.map((c) => c.city))).sort((a, b) => (CITY_ORDER.indexOf(a) + 1 || 99) - (CITY_ORDER.indexOf(b) + 1 || 99));
    const groups = cities.map((city) => [city, this.cinemas.filter((c) => c.city === city && ids.indexOf(c.id) < 0)] as [string, Cinema[]]).filter(([, l]) => l.length);
    return (
      <Page title="指定影城" subtitle={picks.length ? `已挑 ${picks.length} 間` : "還沒挑"} onBack={() => this.back()}>
        <Search mag value={this.nowPickQuery} placeholder="搜尋影城或地區，例如：巨蛋" onInput={(t) => { this.nowPickQuery = t; }} />
        {k ? (
          <Section title={`符合「${this.nowPickQuery.trim()}」的 ${hits.length} 間`}>
            {hits.map((c) => row(c, [c.city, c.district].filter(Boolean).join("・")))}
            {hits.length ? null : <Note text="找不到相符的影城，換個關鍵字試試。" />}
          </Section>
        ) : (
          <>
            {picks.length ? <Section title={`已挑 ${picks.length} 間`}>{picks.map((c) => row(c, c.city))}</Section> : null}
            {groups.map(([city, list], i) => <Section title={city} hint={i === groups.length - 1 ? "勾了馬上生效，選好之後按左上角的返回。" : undefined}>{list.map((c) => row(c))}</Section>)}
          </>
        )}
      </Page>
    );
  }

  favIssOpen = false; // 首頁的收藏發行商清單有沒有展開
  favAllOpen = false; // 首頁「我的收藏（還沒有）」有沒有展開
  favOpen = false; // 首頁的收藏影城清單有沒有展開（預設收合）
  favTabSeen = false; // 網址帶 ?fav=1 進來：第一次畫首頁時切到「電影」
  favMovOpen = IS_WEB && /[?&]fav=1/.test(String((globalThis as any).location?.search || "")); // 首頁的收藏電影清單有沒有展開（預設收合；從通知點進來時直接展開）
  nowFolded: string[] = []; // 「現在有什麼可以看」結果裡收合起來的片（只留片名列）
  nowFoldFor = ""; // 上面那份收合狀態是哪一次查詢的
  nowQuery = ""; // 在結果裡再搜尋的字
  async nowResultsView(dates: string[], winIds: string[]): Promise<string> {
    // 範圍複選：各範圍的影城合在一起，同一間只查一次（有距離的保留距離）
    const shared = this.nowShared;
    const sc = shared ? shared.sc : this.nowSc;
    const scopeNow = this.nowScopeOf(sc.area === "near" ? await this.locate() : null, sc);
    const scope = scopeNow.list;
    if (!scope.length) throw new Error(shared ? "分享的連結裡沒有片刻認得的影城。" : "沒有可以查的影城。勾收藏或指定影城，或選連鎖、地區。");
    if (!shared && !this.rerendering) { if (sc.chains.length) useEvent("nowchain"); if (sc.picks.length) useEvent("nowpick"); if (this.nowFilms.length) useEvent("nowfilm"); }
    const { hits, failed, noData } = await findShowtimesMulti(scope, dates, winIds, this.nowFormats as Format[]);
    const linked = await linkMovies(groupByMovie(hits)); // 每部片對到電影清單上的那一部，片名才能連到電影頁
    // 只找選的那幾部：片名鍵對得上（場次的片名或對到的電影清單片名都算）
    const films = this.nowFilms;
    const fk = new Set(films.map((f) => f.k));
    // 片友挑的場次（挑場次分享的連結）：只留勾的那幾場；找不到的（改時間、取消、已經過了）另外列出來、標清楚
    const picks = shared && shared.shows ? shared.shows : null;
    const pickKeys = new Set((picks || []).map((x) => this.nowShowKey(x.c, x.d, x.t, x.f)));
    const hitKey = (h: Hit) => this.nowShowKey(h.cinema.id, h.day || h.date, h.time, h.movie.title);
    const byFilm = picks
      ? linked.map((g) => ({ ...g, hits: g.hits.filter((h) => pickKeys.has(hitKey(h)) || (g.movie ? pickKeys.has(this.nowShowKey(h.cinema.id, h.day || h.date, h.time, g.movie.title)) : false)) })).filter((g) => g.hits.length)
      : fk.size ? linked.filter((g) => fk.has(lbxNorm(g.title)) || (g.movie && fk.has(lbxNorm(g.movie.title)))) : linked;
    const foundKeys = new Set<string>();
    if (picks) for (const g of byFilm) for (const h of g.hits) { foundKeys.add(hitKey(h)); if (g.movie) foundKeys.add(this.nowShowKey(h.cinema.id, h.day || h.date, h.time, g.movie.title)); }
    const lost = (picks || []).filter((x) => !foundKeys.has(this.nowShowKey(x.c, x.d, x.t, x.f)));
    // 只剩找不到的那部片：也給它一個片名列
    const lostOnly = Array.from(new Set(lost.map((x) => x.f))).filter((f) => !byFilm.some((g) => lbxNorm(g.title) === lbxNorm(f) || (g.movie && lbxNorm(g.movie.title) === lbxNorm(f))));
    const groups = byFilm.concat(lostOnly.map((f) => ({ title: f, runtime: 0, hits: [] as Hit[] })) as typeof byFilm);
    const lostOf = (g: (typeof groups)[number]) => lost.filter((x) => lbxNorm(x.f) === lbxNorm(g.title) || (g.movie && lbxNorm(x.f) === lbxNorm(g.movie.title)));
    const showN = groups.reduce((n, g) => n + g.hits.length, 0) + lost.length;
    prefetchPosters(groups); // 背景先抓海報，進電影頁就不用等
    // 每部片標題列的小海報：最多等 0.6 秒，其餘讀好後在原位補畫
    const jobs = groups.map((g) => moviePoster(g.title, g.movie?.slug, g.movie?.en, g.movie?.release || undefined, true).catch(() => ""));
    const got = await Promise.all(jobs.map((p) => Promise.race([p, sleep(this.rerendering ? 0 : 600).then(() => undefined)])));
    const pending = jobs.filter((_, i) => got[i] === undefined);
    if (pending.length) this.late = [Promise.all(pending)];
    const thumbOf = (title: string) => {
      const u = got[groups.findIndex((g) => g.title === title)];
      if (u === undefined) return { src: "", pending: true };
      const src = posterSrc(u);
      if (src && src === u) cachePoster(u);
      return { src, url: u };
    };
    const scopeLabel = scopeNow.label;
    const many = dates.length > 1 || !!picks; // 複選多天、片友挑的場次：每一場前面標日期
    const dayOf = (d: string) => dateLabel(d).replace(/ .*$/, "");
    // 收合：換了查詢條件就全部重新展開
    const foldKey = [dates.join(","), winIds.join(","), JSON.stringify(sc), this.nowFormats.join(","), films.map((f) => f.k).join(","), picks ? "picks" : ""].join("|");
    if (this.nowFoldFor !== foldKey) { this.nowFoldFor = foldKey; this.nowFolded = []; this.nowQuery = ""; this.nowPicking = false; this.nowPickSet = new Set(); }
    const shown = nowFilter(groups, this.nowQuery); // 在結果裡再搜尋（片名、影城、廳別）
    // 勾要分享的場次（挑場次分享）：點一場就勾、再點取消；片名列是「全選這部」
    const picking = this.nowPicking && !picks;
    const pickSet = this.nowPickSet;
    const folded = (t: string) => !picking && this.nowFolded.indexOf(t) >= 0;
    const allFolded = shown.length > 0 && shown.every((g) => folded(g.title));
    const open = (hit: Hit) => {
      this.runtime = hit.movie.runtime;
      this.seat = hallOf(hit.version.label);
      this.go(() => this.confirmView({ cinema: hit.cinema, address: hit.ctx.address || hit.cinema.address || "", booking: hit.ctx.booking, sourceUrl: hit.ctx.sourceUrl, date: hit.date, movie: hit.movie, version: hit.version, time: hit.time }));
    };
    const full = () => { this.ui.toast(`最多勾 ${NOW_SHOWS_MAX} 場`); };
    const flip = (h: Hit) => {
      const k = hitKey(h);
      if (pickSet.has(k)) pickSet.delete(k);
      else if (pickSet.size >= NOW_SHOWS_MAX) { full(); return; }
      else pickSet.add(k);
    };
    const allOn = (g: (typeof groups)[number]) => g.hits.length > 0 && g.hits.every((h) => pickSet.has(hitKey(h)));
    const flipAll = (g: (typeof groups)[number]) => {
      if (allOn(g)) { g.hits.forEach((h) => pickSet.delete(hitKey(h))); return; }
      for (const h of g.hits) { if (pickSet.has(hitKey(h))) continue; if (pickSet.size >= NOW_SHOWS_MAX) { full(); break; } pickSet.add(hitKey(h)); }
    };
    const pickedHits = groups.flatMap((g) => g.hits.filter((h) => pickSet.has(hitKey(h))).map((h) => ({ g, h })));
    const stopPick = () => { this.nowPicking = false; this.nowPickSet = new Set(); };
    const sharePicks = async () => {
      if (!pickedHits.length) return;
      const shows: NowShow[] = pickedHits.map(({ g, h }) => ({ c: h.cinema.id, d: h.day || h.date, t: h.time, f: g.title }));
      const q: NowLink = { dates, wins: winIds, formats: this.nowFormats.slice(), area: sc.area === "all" ? "all" : "", cities: sc.area === "near" ? [] : sc.cities.slice(), chains: sc.area === "near" ? [] : sc.chains.slice(), picks: [], films: films.map((f) => f.t), shows };
      const url = await this.nowShortUrl(nowLinkQuery(q));
      const blocks = groups.map((g) => ({ title: g.title, hits: pickedHits.filter((x) => x.g === g).map((x) => x.h) })).filter((x) => x.hits.length);
      const lines = [...this.nowShowText(blocks), `我在「片刻」挑了這 ${shows.length} 場，打開看最新時間、訂票：`, url];
      useEvent("nowpickshare");
      stopPick();
      await ShareSheet.present([lines.join("\n")]);
    };
    const leavePick = () => { if (pickSet.size) { this.leaveAsk = "nowpick"; return; } stopPick(); };
    const pickN = pickSet.size;
    const shareBtn = picking
      ? <button class={"bar-save" + (pickN ? "" : " off")} onTap={sharePicks}>分享</button>
      : IS_WEB && !picks ? <span class="bar-acts"><button class="fav share" aria-label="分享找到的場次" onTap={() => { this.nowShareOpen = true; this.nowShareAnim = true; }}>{SHARE_ICON}</button></span> : undefined;
    const fullView = () => { if (shared && shared.full) { this.nowApplyLink(shared.full, true); this.go(() => this.nowResultsView(this.nowDates, this.nowWins), "正在查詢各影城的場次…"); } };
    const lostRow = (x: NowShow) => {
      const c = this.cinemas.find((y) => y.id === x.c);
      return <Item muted title={`${dayOf(x.d)} ${x.t}${isLate(x.t) ? "（凌晨）" : ""}　${c ? c.name : x.c}`} subtitle={x.d < todayTPE() ? "這一場已經過了" : "這一場已經找不到（可能改時間或取消）"} chevron={false} />;
    };
    return (
      <Page title={picking ? "挑要分享的場次" : picks ? "片友挑的場次" : multiLabel(dates, winIds)} subtitle={picking ? (pickN ? `已選 ${pickN} 場` : "還沒選") : `${showN} 場｜${groups.length} 部電影`} onBack={picking ? leavePick : () => this.back()}
        backLabel={picking ? "取消" : undefined}
        right={shareBtn}>
        {picking ? this.leaveDlg("nowpick", { title: "要分享勾的場次嗎？", text: "現在離開的話，這次勾的場次不會分享出去。", ok: "分享", onOk: sharePicks, no: "不分享了", onNo: stopPick, stay: "繼續挑" }) : null}
        {picks ? (
          <Section>
            <Item icon="🔗" title={`片友挑了這 ${picks.length} 場給你`} subtitle="這是分享的人自己勾的幾場，不是這段時間的全部場次。時間照最新資料核對。" chevron={false} />
            {shared && shared.full ? <Item checkPad title="看這段時間的全部場次" onTap={fullView} /> : null}
          </Section>
        ) : shared ? (
          <Section>
            <Item icon="🔗" title="片友分享的找場次結果" subtitle={`條件照分享的查最新場次，不會改到你自己選的影城。${shared.note ? "\n" + shared.note : ""}`} chevron={false} />
          </Section>
        ) : null}
        {picking ? <Note text={`勾想分享的場次，最多 ${NOW_SHOWS_MAX} 場。朋友打開只會看到你勾的這幾場。`} /> : null}
        {/* 完整的查詢條件放在內文（標題列只有一行，複選多了會被截掉） */}
        {picks || picking ? null : <Note text={`${multiDetail(dates, winIds)}\n影城：${scopeLabel}${films.length ? `\n電影：${films.map((f) => f.t).join("、")}` : ""}${this.nowFormats.length ? `\n特殊廳：${this.nowFormats.join("、")}` : ""}`} />}
        {groups.length ? null : <Empty icon="🍿" text={films.length ? (linked.length ? `選的${films.length > 1 ? "這幾部" : "這部"}電影沒有符合的場次（其他電影有 ${linked.length} 部）。` : "選的電影沒有符合的場次，換個時段或範圍試試。") : "沒有符合的場次，換個時段或範圍試試。"} />}
        {!picks && !picking && films.length && linked.length > groups.length ? <Button label={`看所有電影的場次（${linked.length} 部）`} kind="secondary" onTap={() => { this.nowFilms = []; }} /> : null}
        {!picks && groups.length > 1 ? <Search mag value={this.nowQuery} placeholder="在結果裡搜尋片名、影城或廳別" onInput={(t) => { this.nowQuery = t; }} /> : null}
        {this.nowQuery.trim() ? <Note text={shown.length ? `「${this.nowQuery.trim()}」：${shown.reduce((n, g) => n + g.hits.length, 0)} 場｜${shown.length} 部電影。清空搜尋欄就回到全部結果。` : `結果裡找不到「${this.nowQuery.trim()}」。清空搜尋欄就回到全部結果。`} /> : null}
        {!picks && !picking && shown.length > 1 ? (
          <Button
            label={allFolded ? "▸ 全部展開場次" : "▾ 全部收合，只看片名"}
            kind="secondary"
            onTap={() => { this.nowFolded = allFolded ? [] : shown.map((g) => g.title); }}
          />
        ) : null}
        {shown.map((g) => (
          <Section>
            {/* 片名獨立一列（海報、大字、有底色），點下去是電影頁：簡介、預告、所有影城的場次 */}
            <Item
              head
              thumb={thumbOf(g.title)}
              title={g.title}
              subtitle={picks ? `${g.hits.length + lostOf(g).length} 場${g.runtime ? `｜${g.runtime} 分鐘` : ""}` : nowGroupLine(g) + (g.movie && !picking ? "\n點片名看電影介紹與所有場次" : "")}
              onTap={g.movie && !picking ? () => this.go(() => this.movieView(g.movie as TwMovie, ""), `讀取《${g.title}》…`) : undefined}
              action={picks ? undefined : picking ? { label: allOn(g) ? "取消全選" : "全選這部", hint: allOn(g) ? "取消勾這部片的場次" : "勾這部片的全部場次", onTap: () => flipAll(g) } : { label: folded(g.title) ? "▸" : "▾", hint: folded(g.title) ? "展開這部片的場次" : "收合這部片的場次", onTap: () => { this.nowFolded = folded(g.title) ? this.nowFolded.filter((t) => t !== g.title) : [...this.nowFolded, g.title]; } }}
            />
            {(folded(g.title) ? [] : g.hits).map((hit) => (
              <Item
                check={picking ? pickSet.has(hitKey(hit)) : undefined}
                chevron={picking ? false : undefined}
                title={`${many && (hit.day || hit.date) ? dayOf(hit.day || hit.date) + " " : ""}${hit.time}${isLate(hit.time) ? "（凌晨）" : ""}　${hit.cinema.name}`}
                subtitle={[hit.version.label, kmLabel(hit.km)].filter(Boolean).join("｜")}
                onTap={() => (picking ? flip(hit) : open(hit))}
              />
            ))}
            {picks ? lostOf(g).map(lostRow) : null}
          </Section>
        ))}
        {picking ? (
          <div class="nq-go">
            <button class={"nq-gobtn" + (pickN ? "" : " off")} onTap={sharePicks}>{pickN ? <span>{`分享 ${pickN} 場`}</span> : <span>先勾要分享的場次</span>}{pickN ? <small>文字＋連結</small> : ""}</button>
          </div>
        ) : null}
        {failed.length ? <Note kind="warn" text={`有 ${failed.length} 間讀取失敗：${failed.join("、")}`} /> : null}
        {noData.length ? <Note text={`這幾間目前沒有所選日期的場次資料（來源還沒更新），請到影城官網查詢：${noData.join("、")}`} /> : null}
        {this.nowShareOpen ? this.nowShareSheet(dates, winIds, sc, scopeNow.list, groups) : null}
      </Page>
    );
  }
  /** 結果頁的「分享找到的場次」：連結（打開的人用最新場次再查一次）或場次文字（直接貼進 LINE）。
   *  收藏影城、附近換成那幾間影城本身（打開的人看到的影城才一樣）；縣市、連鎖、特殊廳照原樣 */
  nowShortMemo = new Map<string, Promise<string>>(); // 找場次的短連結：同一份條件只問一次伺服器
  /** 找場次的短連結（/s/6 個字）：伺服器換代號；換不到（離線、伺服器忙）或 wait 毫秒內沒回來就用長連結（分享選單要在點了之後很快打開，iPhone 才肯開） */
  nowShortUrl(q: string, wait = 900): Promise<string> {
    const long = `${SITE_URL}/s?${q}`;
    let job = this.nowShortMemo.get(q);
    if (!job) {
      job = social<{ id?: string }>("nowlink-put", { q }).then((r) => (r && r.id && /^[A-Za-z0-9]{6}$/.test(r.id) ? `${SITE_URL}/s/${r.id}` : long)).catch(() => long);
      this.nowShortMemo.set(q, job);
      job.then((u) => { if (u === long) this.nowShortMemo.delete(q); }); // 沒換到：下次再試
    }
    return Promise.race([job, sleep(wait).then(() => long)]);
  }
  /** 分享出去的場次文字：電影 →（大家一樣的版本寫在片名後面）→ 日期 → 「時間 影城」，日期之間空一行。cap = 最多列幾場（超過的寫「還有 N 場」） */
  nowShowText(blocks: { title: string; hits: Hit[] }[], cap = Infinity): string[] {
    const ver = (v: string) => v.replace(/\s+(\S*語)$/, "・$1");
    const place = (c: Cinema) => c.name.replace(/影城$/, "");
    const lines: string[] = [];
    let budget = cap, films = 0;
    for (const b of blocks) {
      if (budget <= 0) break;
      films++;
      // 版本拆成「IMAX 特別場」「日語」這幾段，每一場都有的那幾段寫在片名旁，其他的寫在那一場後面
      const parts = (h: Hit) => (h.version.label ? ver(h.version.label).split("・") : []);
      const common = parts(b.hits[0]).filter((x) => b.hits.every((h) => parts(h).includes(x)));
      const list = b.hits.slice(0, budget);
      budget -= list.length;
      lines.push(`《${b.title}》${common.join("・")}`, "");
      let day = "";
      for (const h of list) {
        const d = h.day || h.date;
        if (d !== day) { if (day) lines.push(""); day = d; lines.push(dateLabel(d).replace(/ .*$/, "")); }
        const rest = parts(h).filter((x) => !common.includes(x)).join("・");
        lines.push(`${h.time}${isLate(h.time) ? "（凌晨）" : ""} ${place(h.cinema)}${rest ? `（${rest}）` : ""}`);
      }
      if (b.hits.length > list.length) lines.push(`…還有 ${b.hits.length - list.length} 場`);
      lines.push("");
    }
    if (blocks.length > films) lines.push(`還有 ${blocks.length - films} 部電影`, "");
    return lines;
  }
  nowShareSheet(dates: string[], winIds: string[], sc: NonNullable<App["nowScRaw"]>, list: { cinema: Cinema; km: number | null }[], groups: ReturnType<typeof groupByMovie>): string {
    const anim = this.nowShareAnim; this.nowShareAnim = false;
    const close = () => { this.nowShareOpen = false; };
    const near = sc.area === "near";
    const favIds = sc.fav ? this.settings.favorites.filter((id) => list.some((x) => x.cinema.id === id)) : [];
    const own = near ? list.map((x) => x.cinema.id) : favIds.concat(this.nowPicked(sc).map((c) => c.id));
    const q: NowLink = {
      dates, wins: winIds, formats: this.nowFormats.slice(),
      area: sc.area === "all" ? "all" : "", cities: near ? [] : sc.cities.slice(), chains: near ? [] : sc.chains.slice(),
      picks: Array.from(new Set(own)),
      films: this.nowFilms.map((f) => f.t),
      shows: [],
    };
    const qs = nowLinkQuery(q);
    this.nowShortUrl(qs); // 面板一打開就先換短連結：點了分享時通常已經拿到
    const title = nowLinkTitle(q);
    const tell = near ? `連結和文字會帶著你附近的那 ${own.length} 間影城（朋友看到的影城才會跟你一樣）。` : favIds.length ? `連結和文字會帶著你收藏的那 ${favIds.length} 間影城（朋友看到的影城才會跟你一樣）。` : "";
    // 場次全部列出來（使用者定的），太多才截：最多 80 場，完整的看連結
    const text = (url: string) => [title, "", ...(groups.length ? this.nowShowText(groups, 80) : ["目前沒有符合的場次", ""]), "在「片刻」看最新時間、訂票：", url].join("\n");
    const send = async (kind: "link" | "text") => {
      this.nowShareOpen = false;
      useEvent("nowshare");
      const url = await this.nowShortUrl(qs);
      await ShareSheet.present([kind === "text" ? text(url) : `${title}\n在「片刻」看最新場次、加入行事曆：\n${url}`]);
    };
    return (
      <>
        <div class="sh-bg" role="button" aria-label="關閉" onTap={close} />
        <div class={"sh fl" + (anim ? " in" : "")} role="dialog" aria-label="分享找到的場次">
          <button class="sh-grab" aria-label="關閉" onTap={close}><i aria-hidden="true" /></button>
          <div class="sh-hd"><b>分享找到的場次</b></div>
          <div class="sh-body sh-share">
            <Section hint={tell || undefined}>
              <Item title="分享連結" subtitle="朋友打開會用最新的場次再查一次" onTap={() => send("link")} />
              <Item title="分享場次文字" subtitle="整理成文字，直接貼進 LINE、訊息" onTap={() => send("text")} />
              {groups.length ? <Item title="挑場次分享" subtitle="勾幾場想一起看的，只分享這幾場" onTap={() => { this.nowShareOpen = false; this.nowPicking = true; this.nowPickSet = new Set(); }} /> : null}
            </Section>
          </div>
        </div>
      </>
    );
  }

  // 從捷徑或 Safari 分享場次通／誠品／光點網址時，直接跳到那間影城
  startFrom(url: string): boolean {
    const m = url.match(/twshowtimes\.com\/cinemas\/([^/]+)\/(?:(\d{4}-\d{2}-\d{2})\/)?/);
    let c: Cinema | undefined;
    if (m) c = this.cinemas.find((x) => x.id === m[1]);
    else if (/eslite\.com/.test(url)) c = EXTRA.find((x) => x.id === "eslite");
    else if (/spot-hs\.org\.tw/.test(url)) c = EXTRA.find((x) => x.id === "spot-hs");
    else if (/spot\.org\.tw/.test(url)) c = EXTRA.find((x) => x.id === "spot-taipei");
    else if (/luxcinema\.com\.tw/.test(url)) c = EXTRA.find((x) => x.id === "lux");
    else if (/nwac\.org\.tw/.test(url)) c = EXTRA.find((x) => x.id === "nwac");
    else if (/fuzhong15\.ntpc\.gov\.tw/.test(url)) c = EXTRA.find((x) => x.id === "fz15");
    else {
      const at = url.match(/atmovies\.com\.tw\/showtime\/(t\w+)\//);
      if (at) c = this.cinemas.find((x) => x.id === "at-" + at[1]);
    }
    if (!c) return false;
    const cinema = c;
    if (m && m[2]) this.cinemaDay[cinema.id] = m[2];
    this.go(() => this.cinemaView(cinema), `讀取 ${cinema.name} 的場次…`);
    return true;
  }
}

// 網頁版由 web/entry.ts 先放好 __webPlatform
setPlatform((globalThis as any).__webPlatform || scriptablePlatform);
if (RETIRED) {
  // Scriptable 版已停止服務：說明原因，帶使用者到網頁版（Safari）。App 本體不再執行
  const a = new Alert();
  a.title = "片刻目前只開放網頁版";
  a.message = "因為開發資源有限，Scriptable 版已停止服務，目前只開放網頁版，造成不便敬請見諒。\n\n網頁版用 Safari 打開後，可以「加入主畫面」當成 App 使用。原本存在這裡的設定與收藏不會帶過去。";
  a.addAction("用 Safari 開啟網頁版");
  a.addCancelAction("關閉");
  if ((await a.presentAlert()) === 0) Safari.open(SITE_URL);
} else await new App().run();
Script.complete();
