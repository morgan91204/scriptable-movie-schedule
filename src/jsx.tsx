// 迷你 JSX runtime：把 TSX 轉成 HTML 字串，交給 Scriptable 的 WebView 顯示。
// 點擊事件用 data-act 標記，由 ui.tsx 的事件迴圈接收後呼叫對應的 handler。

import { comboRow, posterTint } from "./core";
import { emojiIcon, iconLead, lucide, LUCIDE, toggleIcon } from "./icons";

export type Handler = (vals: Record<string, string>) => void | Promise<void>;

declare global {
  namespace JSX {
    type Element = string;
    interface ElementChildrenAttribute {
      children: {};
    }
    interface IntrinsicElements {
      [tag: string]: any;
    }
  }
}

type Child = string | number | boolean | null | undefined | Child[];
type Children = Child | Child[];

/** 影集的鍵（tv:95717）當片名傳到這裡時，換成它的片名（保險用：要顯示的地方本來就該先換好，見 core 的 shownTitle） */
const tvShown = (s: unknown): unknown => (typeof s === "string" && s.length < 14 && s.charCodeAt(0) === 116 && /^tv:[1-9]\d{0,8}$/.test(s) && (globalThis as any).__tvName ? (globalThis as any).__tvName(s) : s);
/** 影集的鍵（tv:95717）混在句子裡送到畫面上之前，換成片名（保險用）。html = 整頁的 HTML：換《…》裡的和 aria-label 裡的，換進去的片名要跳脫；不是 html（提示條的字）＝出現的都換 */
const TV_IN = /tv:[1-9]\d{0,8}(?!\d)/g;
export const tvNames = (s: string, html = false): string => {
  const name = (globalThis as any).__tvName as ((k: string) => string) | undefined;
  if (!name || s.indexOf("tv:") < 0) return s;
  if (!html) return s.replace(TV_IN, (k) => name(k));
  return s.replace(/《(tv:[1-9]\d{0,8})》/g, (_m, k) => `《${esc(name(k))}》`).replace(/aria-label="[^"]*tv:[^"]*"/g, (m) => m.replace(TV_IN, (k) => esc(name(k))));
};
export const esc = (s: unknown) =>
  String(tvShown(s) ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

function flat(children: Children): string {
  if (!Array.isArray(children)) children = [children];
  let out = "";
  for (const c of children) {
    if (c === null || c === undefined || c === false || c === true) continue;
    if (Array.isArray(c)) out += flat(c);
    else out += String(c); // 子元素已經是 HTML；純文字請用 {esc(...)} 或 <Text>
  }
  return out;
}

// 事件註冊：每次畫面重繪前清空
let handlers: Record<string, Handler> = {};
let seq = 0;
export function resetHandlers() {
  handlers = {};
  seq = 0;
}
let ptrHook: () => void | Promise<void> = () => undefined;
let undoHook: () => void = () => undefined;
/** 提示條上的「復原」按了要做的事（見 ui.ts 的 toastAct） */
export function onUndo(f: () => void) { undoHook = f; }
/** 往下拉重新整理時要先做的事（清掉記在手機上的資料，重畫時就會重讀） */
export function onPullRefresh(f: () => void | Promise<void>) { ptrHook = f; }
export function getHandler(id: string): Handler | undefined {
  if (id === "__refresh") return () => undefined; // 不做事、只讓目前這一頁重畫一次（資料過期後從背景切回來時用）
  if (id === "__ptr") return () => ptrHook(); // 往下拉重新整理（有 ptr 的頁）：清掉資料再重畫這一頁
  if (id === "__undo") return () => { const f = undoHook; undoHook = () => undefined; f(); }; // 提示條上的「復原」
  return handlers[id];
}
function register(fn?: Handler): string {
  if (!fn) return "";
  const id = "a" + ++seq;
  handlers[id] = fn;
  return id;
}

const VOID = /^(br|hr|img|input|meta|link)$/;

export function h(type: string | ((props: any) => string), props: any, ...children: Child[]): string {
  if (typeof type === "function") return type({ ...(props || {}), children });
  let attrs = "";
  for (const k in props || {}) {
    const v = props[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === "onTap") {
      attrs += ` data-act="${register(v)}"`;
      continue;
    }
    if (k === "onFile") { // 選檔案：選好之後觸發，檔案內容放在 window.__files（見 ui.ts 的 data-file）
      attrs += ` data-file="${register(v)}"`;
      continue;
    }
    if (k === "onInput") { // 搜尋欄：打字停一下就觸發（見 ui.ts 的 data-live）
      attrs += ` data-live="${register(v)}"`;
      continue;
    }
    if (k === "onLongPress") {
      attrs += ` data-long="${register(v)}"`;
      continue;
    }
    attrs += ` ${k === "className" ? "class" : k}="${esc(v === true ? "" : v)}"`;
  }
  if (VOID.test(type)) return `<${type}${attrs}>`;
  return `<${type}${attrs}>${flat(children)}</${type}>`;
}

export function Fragment(props: { children?: Children }): string {
  return flat(props.children || []);
}

// ───────── 常用元件 ─────────

/** 底部分頁列：由 App 註冊（目前哪一頁、點了怎麼切換）；沒註冊就不畫 */
export interface TabBar {
  active: string;
  items: { id: string; label: string; icon: string; dot?: boolean; html?: string }[]; // html：自己畫的圖示（個人頁的大頭貼） // dot = 圖示右上角的小紅點（首頁：未讀通知；個人頁：設定裡有事要處理，更新內容不算）
  onTap: (id: string) => void;
}
let tabBarProvider: (() => TabBar | null) | null = null;
export function setTabBar(fn: () => TabBar | null): void {
  tabBarProvider = fn;
}
/** 返回鍵要不要顯示：由 App 註冊（堆疊只剩根畫面時隱藏，改用分頁列切換） */
let canGoBack: () => boolean = () => true;
export function setBackGuard(fn: () => boolean): void {
  canGoBack = fn;
}
// 分頁列的圖示：跟清單、設定頁同一套（Lucide），電影、影城跟「依電影找場次」「收藏影城」長得一樣
const tabSvg = (n: string) => `<svg viewBox="0 0 24 24">${LUCIDE[n] || ""}</svg>`;
export const TAB_ICONS: Record<string, string> = { house: tabSvg("house"), people: tabSvg("users"), bell: tabSvg("bell"), film: tabSvg("film"), building: tabSvg("building-2"), tv: tabSvg("tv"), gear: tabSvg("settings") };
// 「加到主畫面」教學用的圖示：分享（方框＋向上箭頭）、加入主畫面（方框＋加號）、更多（三個點）、完成（勾）
export const GUIDE_ICONS: Record<string, string> = {
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V3"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
  vdots: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  home: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
};
/** 一步一步的圖示教學：每一步是「編號＋圖示＋標題＋說明」 */
export function Steps(props: { items: { icon: string; title: string; text?: string }[] }): string {
  return (
    <div class="guide">
      {props.items.map((it, i) => (
        <div class="step">
          <span class="step-n">{i + 1}</span>
          <span class="step-ico">{GUIDE_ICONS[it.icon] || ""}</span>
          <div class="step-body">
            <div class="step-t">{esc(it.title)}</div>
            {it.text ? <div class="step-s">{esc(it.text)}</div> : null}
          </div>
        </div>
      ))}
    </div>
  );
}

function TabBarView(): string {
  const t = tabBarProvider ? tabBarProvider() : null;
  if (!t) return "";
  return (
    <nav class="tabbar" aria-label="分頁">
      {t.items.map((it) => (
        <button class={"tab" + (it.id === t.active ? " on" : "")} data-tab={it.id} onTap={() => t.onTap(it.id)} aria-label={it.label}>
          {it.html || TAB_ICONS[it.icon] || ""}
          {it.dot ? <i class="tab-dot" aria-label="有新內容" /> : null}
          <span>{esc(it.label)}</span>
        </button>
      ))}
    </nav>
  );
}

/** 放在每一頁內容最上面的一條（網頁版的「下載 App」）：要不要放由 src/main.tsx 的 storeBar 決定 */
let pageTop: ((live: boolean) => string) | null = null; // live = 有頁籤列的一般頁（輸入頁、讀取中、出錯的畫面不算）
export const setPageTop = (f: ((live: boolean) => string) | null): void => { pageTop = f; };

export function Page(props: {
  title: string;
  tail?: string; // 接在標題後面、不會被截掉的字（「・討論區」）：太長時只截標題
  subtitle?: string;
  onBack?: Handler;
  backLabel?: string; // 左上角不是「返回」（例如勾選模式的「取消」）：只有字、沒有箭頭
  right?: string;
  left?: string; // 沒有「返回」時放在左上角的按鈕（社群頁的「＋」）
  plain?: boolean; // 讀取中、出錯的畫面：上面不放「連不上網路」那一行
  noTabs?: boolean; // 輸入頁等不顯示分頁列
  ptr?: true | "root"; // 可以往下拉重新整理的頁（沒標的一律不能拉，使用者定的，2026-12-24）：只給呈現資料的頁。true＝有「返回」也能拉，只重讀這一頁（電影頁、影城頁、影人頁）；"root"＝當頁籤的第一頁時才能拉，整個重新整理
  still?: boolean; // 完全不能下拉（邀請、會員的各頁）：沒有下拉重新整理，也沒有瀏覽器自己的下拉回彈
  ask?: boolean; // 現在按返回會先問（有還沒存的修改），或返回不是回到上一頁：iPhone App 的返回手勢不露出上一頁
  children?: Children;
}): string {
  const back = props.onBack && canGoBack() ? props.onBack : undefined;
  return (
    <div class={"page" + (tabBarProvider && !props.noTabs ? " with-tabs" : "")} data-ptr={props.ptr === true || (props.ptr === "root" && !back) ? "1" : undefined} data-still={props.still ? "1" : undefined} data-ask={props.ask ? "1" : undefined}>
      <header class="bar">
        {back ? (
          props.backLabel ? (
            <button class="back" onTap={back}>{esc(props.backLabel)}</button>
          ) : (
            <button class="back" onTap={back}>
              <i class="cv l bk" aria-hidden="true"></i>返回
            </button>
          )
        ) : props.left ? (
          <span class="bar-left">{props.left}</span>
        ) : (
          <span class="back-spacer" />
        )}
        <div class="bar-title">
          {props.tail ? <div class="t t-tail"><span>{esc(props.title)}</span><i>{esc(props.tail)}</i></div> : <div class="t">{iconLead(esc(props.title), 20)}</div>}
          {props.subtitle ? <div class="s">{esc(props.subtitle)}</div> : null}
        </div>
        {props.right ? <span class="bar-right">{props.right}</span> : <span class="back-spacer" />}
      </header>
      <main class="content">{pageTop ? pageTop(!props.noTabs && !props.plain) : null}{props.children}</main>
      {props.noTabs ? null : <TabBarView />}
    </div>
  );
}

/** 說明文字裡的某幾個字改成連結（例如「簡介來自場次通」的「場次通」）：其餘照樣跳脫，只換第一個出現的地方；網址是空的就不換 */
export function hintWithLinks(hint: string, links?: Record<string, string>): string {
  let out = esc(hint);
  for (const [word, url] of Object.entries(links || {})) {
    if (!url || !/^https:\/\//.test(url)) continue;
    const w = esc(word), i = out.indexOf(w);
    if (i >= 0) out = out.slice(0, i) + `<a href="${esc(url)}" target="_blank" rel="noopener">${w}</a>` + out.slice(i + w.length);
  }
  return out;
}
export function Section(props: { title?: string; hint?: string; hintLinks?: Record<string, string> /* 說明裡要變成連結的字 → 網址 */; action?: { label: string; onTap: unknown }; /** 標題那一行（.lk-hd）的高度固定；有放按鈕時標題用短的、照「｜」「（」分段，放不下的整段不顯示，沒有按鈕時寫整句 */ side?: { btn: string; short: string }; children?: Children }): string {
  return (
    <section class="sec">
      {props.title && props.side ? <div class="sec-head lk-hd"><h2 class={"sec-title" + (props.side.btn ? " cut" : "")}>{props.side.btn ? props.side.short.split(/(?=｜)|(?=（)/).map((t) => `<span>${esc(t)}</span>`).join("") : esc(props.title)}</h2>{props.side.btn}</div> : props.title && props.action ? <div class="sec-head"><h2 class="sec-title">{esc(props.title)}</h2><button class="sec-act pri" onTap={props.action.onTap}>{esc(props.action.label)}</button></div> : props.title ? <h2 class="sec-title">{esc(props.title)}</h2> : null}
      <div class="group">{props.children}</div>
      {props.hint ? <p class="hint">{hintWithLinks(props.hint, props.hintLinks)}</p> : null}
    </section>
  );
}

/** 說明文字用「｜」分成幾段的：換行只換在段跟段之間（不把「82 間戲院」拆成兩行）；一段比整行還長時照常換行 */
function segs(text: string): string {
  if (text.indexOf("｜") < 0) return esc(text);
  return text.split("｜").map((t, j, all) => `<span class="sgm">${esc(t + (j < all.length - 1 ? "｜" : ""))}</span>`).join("");
}
export function Item(props: {
  title: string;
  subtitle?: string;
  /** 幾段短資訊（國別、上映日、戲院數…）：一段一段排，放不下就整段換到下一行，段和段之間畫一個小圓點；不截字 */
  segs?: string[];
  icon?: string;
  /** 收藏的（影城…）：片名後面一顆實心小愛心，不佔左邊的圖示位，名字才會對齊 */
  fav?: boolean;
  /** 副標寫的那一間是收藏的（只有一間影城的縣市）：副標後面一樣標實心小愛心 */
  subFav?: boolean;
  right?: string;
  warn?: boolean; // 右邊那幾個字要注意（讀不到…）：橘字
  av?: string; // 左邊的大頭貼（畫好的 HTML）
  badge?: string;
  onTap?: Handler;
  /** 整列是一個真正的連結（網頁版）：點的當下瀏覽器自己開，不會被 iPhone 當成不是使用者點的而擋掉（例如行事曆檔、另開分頁）；onTap 照樣會執行 */
  link?: Link;
  onLongPress?: Handler; // 長按（例如複製地址）
  muted?: boolean;
  accent?: boolean;
  chevron?: boolean;
  /** 小海報：src 是顯示來源（本機或網址），url 是載入失敗時改用的網址；空字串 = 沒有海報（灰色預設圖） */
  thumb?: { src: string; url?: string; pending?: boolean };
  deck?: string[]; // 連映場：小海報的位置改成幾部片的海報疊放（兩張以上才用）
  rank?: number; // 排行名次（前三名橘色）
  head?: boolean; // 一組資料的標題列（首頁的四種收藏）：字粗一點；展開時（open）有底色，跟底下的列分得開
  open?: boolean;
  /** kv 列右邊的值要不要框起來：pick = 可以換的平行選項（評分來源、週次…）；on = 正在篩選（不是全部），框成強調色、左邊加一條色帶 */
  tone?: "pick" | "on";
  kv?: boolean; // 「標題：內容」的資料列：左邊標題只佔自己的寬度，右邊內容用掉剩下的整行（不受 40% 寬度限制，放得下就不換行）
  /** 最右邊另外一顆小按鈕（例如收合這一組），跟整列的點擊分開 */
  action?: { label: string; icon?: string /* 換成圖示，label 給讀螢幕的人 */; hint?: string; onTap: Handler };
  /** 狀態標籤：上映中（綠底）／已下檔（紅底）。一般的列放在片名後面；kv 的資料列放在右邊 */
  tag?: { text: string; tone: string };
  /** 右邊的重點欄：目前排序依據的那個數字（評分、日期、影城數、票房），大字顯示；評分依高低變色，樣式跟電影頁的評分徽章同一套 */
  hi?: { kind: string; text: string; tier: string; note?: string };
  /** 右邊畫一顆開關（true 開、false 關）：整列點了就切換 */
  check?: boolean; // 可以勾選的列（多選或單選清單）：左邊一個圓，勾了是藍底白勾
  checkPad?: boolean; // 跟可以勾選的列放在同一張卡片、但自己不能勾（例如進下一頁的那一列）：左邊留一個勾選圈的空位，標題才對齊
  sw?: boolean;
  /** 右邊列出幾個可選的值，亮的是目前的；整列點了換下一個 */
  steps?: { list: string[]; now: string };
  danger?: boolean; // 救不回來的動作：標題紅字
  full?: boolean; // 說明不截斷，完整換行（刪除這類一定要看完後果的列）
}): string {
  const cls = ["item", props.danger ? "danger" : "", props.head ? "head" : "", props.head && props.open ? "open" : "", props.kv ? "kv" : "", props.tone || "", props.onTap ? "tap" : "", props.muted ? "muted" : "", props.accent ? "accent" : "", props.onLongPress ? "long" : ""].join(" ");
  const fallback = "if(this.dataset.url&&this.src!==this.dataset.url){this.src=this.dataset.url}else{this.remove()}";
  const Tag = props.link ? "a" : "div";
  // 連映場：有小海報的列一律照同一種畫法（片名「A＋B」、海報疊放、「連映」標籤），各個清單不用自己判斷
  // （沒有小海報的搜尋結果只換片名、加標籤）
  const cbr = (props.thumb || props.tag) && !props.deck && !props.kv ? comboRow(props.title) : null;
  if (cbr) props = { ...props, title: cbr.t, deck: props.thumb ? cbr.deck : undefined };
  return (
    <Tag class={cls} onTap={props.onTap} onLongPress={props.onLongPress} {...linkAttrs(props.link)}>
      {/* 名次：位數越多字越小，欄寬固定，四位數也不會壓到海報 */}
      {props.check !== undefined ? <span class={"ck" + (props.check ? " on" : "")} role="checkbox" aria-checked={props.check ? "true" : "false"} /> : props.checkPad ? <span class="ck pad" aria-hidden="true" /> : null}
      {props.rank ? <span class={"rank" + (props.rank <= 3 ? " top" : "") + (props.rank >= 1000 ? " d4" : props.rank >= 100 ? " d3" : "")}>{props.rank}</span> : null}
      {props.deck && props.deck.length > 1 ? <Deck cls="thumb" urls={props.deck} /> : props.thumb ? (
        props.thumb.pending && !props.thumb.src ? (
          <span class="thumb none" />
        ) : (
          <GenPoster cls="thumb" title={props.title}>
            {props.thumb.src ? <img src={props.thumb.src} data-url={props.thumb.url && props.thumb.url !== props.thumb.src ? props.thumb.url : undefined} alt="" loading="lazy" onerror={fallback} /> : null}
          </GenPoster>
        )
      ) : null}
      {props.icon ? ((svg) => (svg ? <span class="ico lu-i">{svg}</span> : <span class="ico">{props.icon}</span>))(emojiIcon(props.icon)) : null}
      {props.av || null}
      <div class="body">
        <div class={(props.tag && !props.kv) || cbr ? "title tagged" : "title"}>{props.fav ? ((cs) => esc(cs.slice(0, -1).join("")) + `<span class="fav-g">${esc(cs.slice(-1).join(""))}${lucide("heart!", 14, "fav-mk")}</span>`)(Array.from(props.title)) : props.tag && !props.kv ? <span class="tg-t">{esc(props.title)}</span> : esc(props.title)}{cbr ? <span class="cb-tag">連映</span> : null}{props.tag && !props.kv ? <span class={"pill " + props.tag.tone}>{esc(props.tag.text)}</span> : null}</div>
        {/* 多行說明（用換行分開）：每行各自一行、太長就截斷，第二行起淡一階 */}
        {props.segs && props.segs.length ? <div class="sub segs"><div>{props.segs.map((t) => `<span>${esc(t)}</span>`).join("")}</div></div> : null}
        {props.subtitle ? (props.subtitle.includes("\n") ? props.subtitle.split("\n").map((l, i) => <div class={"sub one" + (i ? " dim" : "")}>{segs(l)}</div>) : <div class={props.full ? "sub full" : "sub"}>{esc(props.subtitle)}{props.subFav ? lucide("heart!", 12, "fav-mk") : null}</div>) : null}
      </div>
      {props.badge ? <span class="badge">{esc(props.badge)}</span> : null}
      {props.right ? <span class={"right" + (props.warn ? " warn" : "")}>{props.tone ? <span class="rv">{iconLead(esc(props.right), 15)}</span> : /^● /.test(props.right) ? <><i class="it-dot" aria-hidden="true" />{esc(props.right.slice(2))}</> /* 「● 」開頭＝要告知的事：畫成紅點 */ : iconLead(esc(props.right), 15)}</span> : null}
      {props.steps ? <span class="steps" aria-label={"目前 " + props.steps.now + "，點一下換下一個"}>{props.steps.list.map((v) => <i class={v === props.steps!.now ? "on" : ""}>{esc(v)}</i>)}</span> : null}
      {props.sw !== undefined ? <span class={"tg" + (props.sw ? " on" : "")} role="switch" aria-checked={props.sw ? "true" : "false"}><i /></span> : null}
      {props.tag && props.kv ? <span class="right"><span class={"pill " + props.tag.tone}>{esc(props.tag.text)}</span></span> : null}
      {props.hi ? (
        <span class={`hi ${props.hi.kind} ${props.hi.tier}`}>
          <span class="hv">
            {props.hi.kind === "tmdb" ? <i class="tmdb">TMDB</i> : props.hi.kind === "imdb" ? <i class="imdb">IMDb</i> : props.hi.kind === "tomato" || props.hi.kind === "popcorn" ? <i class="emo">{rateIcon(props.hi.kind, props.hi.tier)}</i> : props.hi.kind === "community" ? <i class="emo star">{lucide("star!", 13)}</i> : null}
            <b>{esc(props.hi.text)}</b>
          </span>
          {props.hi.note ? <small>{esc(props.hi.note)}</small> : null}
        </span>
      ) : null}
      {props.onTap && props.chevron !== false && !props.action ? <i class="cv r chev" aria-hidden="true" /> : null}
      {props.action ? <button class="act" aria-label={props.action.hint || props.action.label} onTap={props.action.onTap}>{(props.action.icon && lucide(props.action.icon, 20)) || toggleIcon(props.action.label) || esc(props.action.label)}</button> : null}
    </Tag>
  );
}

export function Chips(props: { children?: Children; tabs?: boolean; scroll?: boolean }): string {
  // scroll：選項很多時排成一行、可左右滑（選中的那一顆會自動捲到中間），不往下疊好幾行
  return <div class={props.tabs ? "chips tabs" : props.scroll ? "chips scroll" : "chips"}>{props.children}</div>; // tabs：分類列，平分寬度排成一行不換行
}

export function Chip(props: { label: string; sub?: string; onTap?: Handler; muted?: boolean; warn?: boolean; dot?: string }): string {
  // dot：右上角一顆橘點（例如那一天有特別場），文字給讀螢幕的人
  return (
    <button class={["chip", props.muted ? "muted" : "", props.warn ? "warn" : "", props.dot ? "dotted" : ""].join(" ")} onTap={props.onTap}>
      <span class="l">{esc(props.label)}</span>
      {props.sub ? <span class="s">{esc(props.sub)}</span> : null}
      {props.dot ? <><i class="chip-dot" aria-hidden="true" /><span class="sr">{esc("，" + props.dot)}</span></> : null}
    </button>
  );
}

/** 分段控制（社群頁的 動態｜通知｜搜尋片友）：一條底、選中的底色滑到點的那一格（點下去馬上滑，不等資料）。dot = 旁邊一顆小藍點（有未讀） */
export function Seg(props: { active: string; items: { id: string; label: string; n?: number /* 後面的數量：放不下時整組不寫（segFit） */; dot?: boolean; aria?: string }[]; onPick: (id: string) => void }): string {
  const i = Math.max(0, props.items.findIndex((x) => x.id === props.active));
  return (
    <div class="seg" role="tablist" style={`--n:${props.items.length};--i:${i}`}>
      <i class="seg-thumb" aria-hidden="true" />
      {props.items.map((it, k) => (
        <button role="tab" class={k === i ? "on" : ""} aria-selected={k === i ? "true" : "false"} aria-label={it.aria || (it.n !== undefined ? `${it.label} ${it.n}` : undefined)}
          onclick={`var p=this.parentNode;p.style.setProperty('--i',${k});var b=p.querySelectorAll('button');for(var j=0;j<b.length;j++)b[j].classList.toggle('on',b[j]===this)`}
          onTap={() => props.onPick(it.id)}>
          {esc(it.label)}{it.n !== undefined ? <span class="seg-n"> {it.n}</span> : null}{it.dot ? <i class="seg-dot" aria-hidden="true" /> : null}
        </button>
      ))}
    </div>
  );
}

/** 搜尋欄：沒有「搜尋」按鈕，打字停一下結果就跟著變（輸入法還在選字時不會動）。清空就回到全部 */
export function Search(props: { value: string; placeholder: string; onInput: (text: string) => void; autofocus?: boolean; mag?: boolean }): string {
  return <input class={props.mag ? "field mag" : "field"} name="q" type="search" enterkeyhint="search" autocomplete="off" value={props.value} placeholder={props.placeholder} autofocus={props.autofocus} onInput={(v: Record<string, string>) => props.onInput(v.q || "")} />;
}

/** 一列「標題＋下拉選單」：用系統的選單選（例如時間）；name 在同一頁不能重複 */
export function PickRow(props: { title: string; name: string; value: string; options: { id: string; label: string }[]; onPick: (id: string) => void }): string {
  return (
    <div class="item kv">
      <div class="body"><div class="title">{esc(props.title)}</div></div>
      <select class="sel" name={props.name} onInput={(v: Record<string, string>) => props.onPick(v[props.name] || "")}>
        {props.options.map((o) => <option value={o.id} selected={o.id === props.value}>{esc(o.label)}</option>)}
      </select>
    </div>
  );
}

/** 真正的連結：href 網址；blank 另開（分頁或蓋在上面的瀏覽器）；download 存成檔案時的檔名 */
export interface Link { href: string; blank?: boolean; download?: string }
const linkAttrs = (l?: Link) => (l ? { href: l.href, target: l.blank ? "_blank" : undefined, rel: l.blank ? "noopener" : undefined, download: l.download } : {});

export function Button(props: { label: string; onTap?: Handler; kind?: "primary" | "secondary" | "danger"; enter?: boolean; link?: Link }): string {
  const Tag = props.link ? "a" : "button";
  return (
    <Tag class={"btn " + (props.kind || "primary")} onTap={props.onTap} data-enter={props.enter ? "" : undefined} {...linkAttrs(props.link)}>
      {iconLead(esc(props.label))}
    </Tag>
  );
}

/** 電影頁頂端：海報＋資訊＋預告按鈕 */
/** 評分徽章：IMDb／番茄指數／爆米花指數，背景顏色依分數高低（綠／黃／紅） */
export interface RatingBadge {
  kind: "tmdb" | "imdb" | "tomato" | "popcorn";
  value: string; // 顯示的分數，例如 8.5、94%
  tier: "good" | "mid" | "bad" | "none"; // none = 沒有這項評分
  note?: string; // 例如「新鮮認證」
  cap?: string[]; // 分數下面那行小字（幾個人評的），分段寫，放不下就在段之間換行
  onTap?: Handler;
}
// 評分圖示（自己畫的，不是爛番茄的商標圖）：番茄＝認證新鮮／新鮮／腐爛，爆米花＝認證熱門／熱門／冷掉。大小跟著字
const RATE_ICON: Record<string, string> = {
  "tomato:good": "<ellipse cx=\"12\" cy=\"13.6\" rx=\"9.2\" ry=\"8.2\" fill=\"#e8372c\"/><ellipse cx=\"8.4\" cy=\"10.6\" rx=\"2.6\" ry=\"1.5\" fill=\"#ff8a7d\" opacity=\".75\" transform=\"rotate(-28 8.4 10.6)\"/><path d=\"M12 7.4c-1.6-2.4-4.3-2.9-6-2.1 1.5.5 2.4 1.5 2.9 2.7-1.2-.1-2.4.4-3.2 1.3 2.2-.5 4.2-.3 6.3.6 2.1-.9 4.1-1.1 6.3-.6-.8-.9-2-1.4-3.2-1.3.5-1.2 1.4-2.2 2.9-2.7-1.7-.8-4.4-.3-6 2.1z\" fill=\"#2f9e44\"/><path d=\"M12 7.6V4.2\" stroke=\"#2b8a3e\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><g transform=\"translate(13.2 13.2)\"><circle cx=\"5.4\" cy=\"5.4\" r=\"5.4\" fill=\"#f5b301\" stroke=\"#fff\" stroke-width=\"1.2\"/><path d=\"M2.9 5.5l1.8 1.8 3.3-3.6\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g>",
  "tomato:mid": "<ellipse cx=\"12\" cy=\"13.6\" rx=\"9.2\" ry=\"8.2\" fill=\"#e8372c\"/><ellipse cx=\"8.4\" cy=\"10.6\" rx=\"2.6\" ry=\"1.5\" fill=\"#ff8a7d\" opacity=\".75\" transform=\"rotate(-28 8.4 10.6)\"/><path d=\"M12 7.4c-1.6-2.4-4.3-2.9-6-2.1 1.5.5 2.4 1.5 2.9 2.7-1.2-.1-2.4.4-3.2 1.3 2.2-.5 4.2-.3 6.3.6 2.1-.9 4.1-1.1 6.3-.6-.8-.9-2-1.4-3.2-1.3.5-1.2 1.4-2.2 2.9-2.7-1.7-.8-4.4-.3-6 2.1z\" fill=\"#2f9e44\"/><path d=\"M12 7.6V4.2\" stroke=\"#2b8a3e\" stroke-width=\"1.5\" stroke-linecap=\"round\"/>",
  "tomato:bad": "<g fill=\"#3fb950\"><circle cx=\"12\" cy=\"12.4\" r=\"6.3\"/><g stroke=\"#3fb950\" stroke-linecap=\"round\"><path d=\"M12 12L5.2 6.6\" stroke-width=\"5\"/><path d=\"M12 12l6.6-6\" stroke-width=\"4.2\"/><path d=\"M12 12l8 3.4\" stroke-width=\"5\"/><path d=\"M12 12l1.4 8.2\" stroke-width=\"4.4\"/><path d=\"M12 12L5.4 18\" stroke-width=\"4\"/></g><circle cx=\"4.8\" cy=\"6.2\" r=\"3\"/><circle cx=\"19\" cy=\"5.6\" r=\"2.5\"/><circle cx=\"20.4\" cy=\"15.6\" r=\"2.9\"/><circle cx=\"13.5\" cy=\"20.6\" r=\"2.5\"/><circle cx=\"5\" cy=\"18.4\" r=\"2.3\"/><circle cx=\"2.2\" cy=\"12.2\" r=\"1.1\"/><circle cx=\"21.6\" cy=\"21.4\" r=\"1\"/><circle cx=\"11.6\" cy=\"2.2\" r=\"1\"/></g><ellipse cx=\"9.6\" cy=\"9.6\" rx=\"2\" ry=\"1.1\" fill=\"#8ee69b\" opacity=\".8\" transform=\"rotate(-30 9.6 9.6)\"/>",
  "popcorn:good": "<circle cx=\"7.4\" cy=\"7.6\" r=\"2.5\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"12\" cy=\"5.4\" r=\"3\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"16.6\" cy=\"7.6\" r=\"2.5\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"9.8\" cy=\"8.6\" r=\"2.2\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"14.3\" cy=\"8.6\" r=\"2.2\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><path d=\"M5.6 10h12.8l-1.6 11.2a1 1 0 0 1-1 .8H8.2a1 1 0 0 1-1-.8z\" fill=\"#e8372c\"/><path d=\"M8.6 10h2.2l.5 12H9.4zM13.2 10h2.2l-.8 12h-1.9z\" fill=\"#fff\"/><path d=\"M5.2 9.2h13.6v1.6H5.2z\" fill=\"#c92a20\"/><g transform=\"translate(13.2 13.2)\"><circle cx=\"5.4\" cy=\"5.4\" r=\"5.4\" fill=\"#f5b301\" stroke=\"#fff\" stroke-width=\"1.2\"/><path d=\"M2.9 5.5l1.8 1.8 3.3-3.6\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g>",
  "popcorn:mid": "<circle cx=\"7.4\" cy=\"7.6\" r=\"2.5\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"12\" cy=\"5.4\" r=\"3\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"16.6\" cy=\"7.6\" r=\"2.5\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"9.8\" cy=\"8.6\" r=\"2.2\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"14.3\" cy=\"8.6\" r=\"2.2\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><path d=\"M5.6 10h12.8l-1.6 11.2a1 1 0 0 1-1 .8H8.2a1 1 0 0 1-1-.8z\" fill=\"#e8372c\"/><path d=\"M8.6 10h2.2l.5 12H9.4zM13.2 10h2.2l-.8 12h-1.9z\" fill=\"#fff\"/><path d=\"M5.2 9.2h13.6v1.6H5.2z\" fill=\"#c92a20\"/>",
  "popcorn:bad": "<g transform=\"rotate(-9 8 14)\"><path d=\"M2 10.4L13.4 7.6v12.8L2 17.6a1 1 0 0 1-.8-1v-5.2a1 1 0 0 1 .8-1z\" fill=\"#e8372c\"/><path d=\"M1.2 12.6l12.2-1.5v2.4L1.2 14.4zM1.6 16.2l11.8 1.6v2.2L2 17.6z\" fill=\"#fff\"/><path d=\"M1.6 10.6l11.8-2.6v1.9L1.2 11.6z\" fill=\"#fff\" opacity=\"0\"/><ellipse cx=\"13.6\" cy=\"14\" rx=\"1.5\" ry=\"6.6\" fill=\"#8f1f18\"/></g><circle cx=\"15.2\" cy=\"10.6\" r=\"1.9\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"17.2\" cy=\"17.2\" r=\"2.6\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"20.8\" cy=\"19.4\" r=\"2.1\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"17.6\" cy=\"13\" r=\"1.9\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"21.2\" cy=\"15.6\" r=\"1.7\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/><circle cx=\"13.6\" cy=\"20.4\" r=\"1.8\" fill=\"#fff3c4\" stroke=\"#e6b94a\" stroke-width=\".7\"/>",
};
/** 一個評分圖示：tier 是 good（認證）／mid（及格）／bad（不及格）；none（沒有評分）用及格的那個圖，外面會轉成灰色 */
export function rateIcon(kind: "tomato" | "popcorn", tier: string): string {
  const inner = RATE_ICON[`${kind}:${tier === "none" ? "mid" : tier}`] || RATE_ICON[`${kind}:mid`];
  return `<svg class="ri" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
}
/** 評分來源的標誌：IMDb、TMDB 的字，番茄、爆米花的圖 */
export const RateMark = (p: { kind: RatingBadge["kind"]; tier: string }): string => (p.kind === "tmdb" ? <span class="tmdb">TMDB</span> : p.kind === "imdb" ? <span class="imdb">IMDb</span> : <span class="emo">{rateIcon(p.kind, p.tier)}</span>);
/** 評分徽章列：tier 為 none 表示沒有這項評分（顯示「-」，灰色、不可點） */
export function Badges(props: { items: RatingBadge[]; cap?: boolean /* 每個徽章下面寫幾個人評的 */ }): string {
  if (!props.items.length) return "";
  return (
    <div class={"ratings" + (props.cap ? " cap" : "")}>
      {props.items.map((b) => (
        <button class={"rate " + b.tier} onTap={b.onTap} aria-label={`${b.kind === "tmdb" ? "TMDB" : b.kind === "imdb" ? "IMDb" : b.kind === "tomato" ? "番茄指數" : "爆米花指數"}${b.cap ? (b.tier === "none" ? "，沒有評分" : ` ${b.value}，${b.cap.join("")}`) : ""}`}>
          <RateMark kind={b.kind} tier={b.tier} />
          <span class="v">{esc(b.value)}</span>
          {b.note ? <span class="n">{esc(b.note)}</span> : null}
          {/* 人數分兩段：放得下就同一行，窄螢幕四個擠一排時自動換成兩行（「14.4 萬」／「人評」），不會被截掉 */}
          {props.cap && b.cap ? <span class="cap">{b.cap.map((t) => <i>{esc(t)}</i>)}</span> : null}
        </button>
      ))}
    </div>
  );
}

/** 電影頁頂端：海報在左（沒海報時是灰色預設圖，還在查時先留空的灰框），資訊、評分、預告按鈕在右 */
/** 預設海報：場記板斜紋＋片名＋膠卷孔，底色依片名固定。真的海報圖疊在上面，圖讀不到（或根本沒有）就看到它 */
export function GenPoster(props: { cls: string; title: string; children?: Children }): string {
  const n = Array.from(props.title).length;
  return (
    <span class={`${props.cls} gen g${posterTint(props.title)}`}>
      <i class="clap" />
      <span class={"gt" + (n > 16 ? " l" : n > 7 ? " m" : "")}>
        <span>{esc(props.title)}</span>
      </span>
      <i class="perf" />
      {props.children}
    </span>
  );
}

/** 連映場的海報：幾部片的海報疊放，第一部在最前面（左下），後面的往右上錯開。最多畫 3 張；圖讀不到的那一張拿掉 */
export function Deck(props: { cls: string; urls: string[] }): string {
  const u = props.urls.slice(0, 3);
  return (
    <span class={`${props.cls} deck n${u.length}`}>
      {u.map((x, i) => <img class={"dk" + i} src={x} alt="" onerror="this.remove()" />).reverse()}
    </span>
  );
}
/** 電影頁海報旁資訊欄的一行：一個字串，或一組用「｜」隔開的資訊（放不下時整段換到下一行，換行處不留分隔線）。
 *  nw = 這一段不可以從中間斷開（片長、日期）；tag = 畫成有外框的小標籤（分級只有一兩個字，要看得清楚） */
export type HeroSeg = string | { t: string; nw?: boolean; tag?: boolean };
export type HeroLine = string | HeroSeg[];
/** 分享鍵的圖示：電影頁、影人頁共用同一個 */
export const SHARE_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3"/><path d="M8 7l4-4 4 4"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>';

/** 影展的桂冠：資訊欄最下面，一個影展一行（最多兩行；三個以上寫最近的一個＋「還有 N 個影展」），點了看完整的清單。只代表放映過，不代表得獎 */
const LAUREL = (() => {
  let s = "";
  for (let i = 0; i < 6; i++) for (const k of [1, -1]) {
    const d = 112 + i * 21, a = (d * Math.PI) / 180, h = d + 90 + k * 38, q = (h * Math.PI) / 180;
    const x = (27 + 19 * Math.cos(a) + 4 * Math.cos(q)).toFixed(1), y = (24 + 19 * Math.sin(a) + 4 * Math.sin(q)).toFixed(1);
    s += `<ellipse cx="${x}" cy="${y}" rx="4.2" ry="1.7" transform="rotate(${h} ${x} ${y})"/>`;
  }
  return `<svg viewBox="0 0 26 48" width="12" height="22" fill="currentColor" aria-hidden="true">${s}</svg>`;
})();
export function FestMark(props: { list: { name: string; year: string }[]; onTap: Handler }) {
  const n = props.list.length, show = n > 2 ? props.list.slice(0, 1) : props.list;
  // 名稱後面括號裡的城市：最窄的手機放不下，只在那裡藏起來（清單裡有完整的）
  const name = (t: string) => esc(t).replace(/（[^（）]*）$/, (c) => `<i>${c}</i>`);
  return (
    <button class="hero-fest" aria-label={`參加過的影展：${props.list.map((x) => `${x.year} ${x.name}`).join("、")}`} onTap={props.onTap}>
      {show.map((x) => <span class="hf-row">{LAUREL}<b>{x.year} {name(x.name)}</b>{LAUREL}</span>)}
      {n > 2 ? <span class="hf-more">還有 {String(n - 1)} 個影展<i class="cv r" /></span> : null}
    </button>
  );
}
/** 國外影展：一行小字（電影頁上不畫桂冠，免得「坎城」配桂冠被看成入選、得獎），接在台灣影展的桂冠下面 */
export function AbroadLine(props: { text: string; onTap: Handler }) {
  return <button class="hero-abr" onTap={props.onTap}><span>{esc(props.text)}<i class="cv r" /></span></button>;
}
/** 影展紀錄清單的一列：左邊桂冠和影展名稱、右邊日期，放不下時日期換到下一行。能點的（台灣的影展）才有箭頭 */
export function FestRow(props: { name: string; day: string; onTap?: Handler }) {
  const body = <><span class="fr-n">{LAUREL}<b>{esc(props.name)}</b>{LAUREL}</span><span class="fr-d">{esc(props.day)}{props.onTap ? <i class="cv r" /> : null}</span></>;
  return props.onTap ? <button class="fr" onTap={props.onTap}>{body}</button> : <div class="fr">{body}</div>;
}
export function Hero(props: { tag?: string /* 片名後面的灰色標籤（影集、TV 動畫） */; go?: { label: string; onTap: Handler; dim?: boolean /* 查過、知道沒有：不用最醒目的顏色 */ } /* 主按鈕不是捲到場次區，而是直接做一件事（影集頁的「哪裡可以線上看」） */; what?: string /* 這是什麼（讀螢幕用）：預設「電影」 */; fest?: string /* 影展的桂冠（FestMark） */;  deck?: string[] /* 連映場：幾部片的海報疊放（第一部在最前面） */; mid?: string /* 放在評分徽章位置的一塊（連映內容） */; title?: string; poster?: string; posterUrl?: string; posterPending?: boolean; lines: HeroLine[]; trailerLabel?: string; onTrailer?: Handler; badges?: RatingBadge[]; fav?: { on: boolean; onTap: Handler }; watch?: { on: boolean; onTap: Handler }; onShare?: Handler; onStream?: Handler /* 哪些串流可以看這部片（開 streamap.cc） */; onPoster?: Handler /* 沒有海報時點預設圖：幫忙補海報 */; notes?: string[] /* 評分下面的小字補充 */; primary?: { label: string; target: string } /* 全寬主按鈕：捲到這一頁的某一區（例如場次） */; onReport?: Handler /* 資料不對：「資料有誤？」（按鈕列下一行的右邊） */; talk?: { n: number | null /* null = 還沒讀好：先不寫數字 */; faces: string /* 發過文的人的頭像（已經是 HTML） */; onTap: Handler } /* 分享鍵右邊的貼文按鈕，撐滿到右緣 */; still?: boolean /* 這張是劇照不是直式海報：整張顯示不裁切，空的地方用同一張圖的模糊版墊底 */ }): string {
  // 海報：本機快取（file://）讀不到就改用網址，網址也讀不到就拿掉，露出底下的預設海報
  const fallback = "if(this.dataset.url&&this.src!==this.dataset.url){this.src=this.dataset.url}else{this.remove()}";
  return (
    <div class="hero-wrap">
    <div class="hero">
      {props.deck && props.deck.length > 1 ? (
        <Deck cls="poster" urls={props.deck} />
      ) : props.posterPending && !props.poster ? (
        <div class="poster none pending" />
      ) : (
        !props.poster && props.onPoster ? (
          <button class="poster-add" aria-label="這部片還沒有海報，點一下幫忙補" onTap={props.onPoster}>
            <GenPoster cls="poster" title={props.title || ""} />
            <span class="poster-add-tag">＋ 補海報</span>
          </button>
        ) : (
        <GenPoster cls="poster" title={props.title || ""}>
          {props.poster && props.still ? <img class="still-bg" src={props.poster} alt="" onerror="this.remove()" /> : null}
          {props.poster ? <img class={props.still ? "still" : undefined} src={props.poster} data-url={props.posterUrl && props.posterUrl !== props.poster ? props.posterUrl : undefined} alt="" onerror={fallback} /> : null}
        </GenPoster>
        )
      )}
      <div class="hero-info">
        {/* 片名放在海報右邊、跟海報頂端對齊（長片名可以換行）；頂欄的片名等這一行捲出畫面才出現，不重複 */}
        {props.title ? <h2 class="hero-title">{esc(props.title)}{props.tag ? <span class="pill none hero-tag">{esc(props.tag)}</span> : null}</h2> : null}
        {props.lines.map((l) => {
          if (typeof l === "string") return l ? <div class="hero-line">{esc(l)}</div> : null;
          const segs = l.map((x) => (typeof x === "string" ? { t: x } : x)).filter((x) => x.t) as { t: string; nw?: boolean; tag?: boolean }[];
          return segs.length ? <div class="hero-line segs"><span class="hl">{segs.map((x) => <span class={x.tag ? "nw hl-tag" : x.nw ? "nw" : undefined}>{x.tag ? <b class="rt-tag">{esc(x.t)}</b> : esc(x.t)}</span>)}</span></div> : null;
        })}
        {props.fest || null}
      </div>
    </div>
      {/* 評分徽章獨立一列，每個下面寫清楚是誰的分數（IMDb／影評／觀眾），不用靠圖示猜 */}
      {props.badges ? <Badges items={props.badges} cap /> : null}
      {props.mid || null}
      {props.notes && props.notes.filter(Boolean).length ? <div class="hero-notes">{props.notes.filter(Boolean).map((n) => <div>{esc(n)}</div>)}</div> : null}
      {/* 主按鈕：查場次（捲到這一頁的場次區）。預告是次要按鈕，旁邊是收藏、分享 */}
      {props.primary ? (
        <button class="hero-go" onclick={`var t=document.getElementById('${props.primary.target}');if(t){var n=t.nextElementSibling;t=(n&&n.querySelector('.group'))||t;var b=document.querySelector('.bar'),y=t.getBoundingClientRect().top+window.scrollY-(b?b.getBoundingClientRect().bottom:0)-8;window.scrollTo({top:Math.max(0,y),behavior:'smooth'})}`}>
          {esc(props.primary.label)}
        </button>
      ) : null}
      {props.go ? <button class={"hero-go" + (props.go.dim ? " dim" : "")} onTap={props.go.onTap}>{esc(props.go.label)}</button> : null}
      {props.onTrailer || props.fav || props.onShare || props.talk ? (
        <div class={"hero-acts" + (props.primary || props.go ? " sub" : "")}>
          {props.onTrailer ? (
            <button class="trailer" onTap={props.onTrailer}>
              {lucide("play!", 13, "lead")}<span class="lg">{esc(props.trailerLabel || "觀看預告")}</span><span class="sm">預告</span>
            </button>
          ) : null}
          {props.fav ? (
            <button class={"fav" + (props.fav.on ? " on" : "")} aria-label={props.fav.on ? "取消收藏" : `收藏這部${props.what || "電影"}`} aria-pressed={props.fav.on ? "true" : "false"} onTap={props.fav.onTap}>
              {lucide(props.fav.on ? "heart!" : "heart", 18)}
            </button>
          ) : null}
          {props.watch ? (
            <button class={"fav watch" + (props.watch.on ? " on" : "")} aria-label={props.watch.on ? "已在待看，按一下拿掉" : "加入待看"} aria-pressed={props.watch.on ? "true" : "false"} onTap={props.watch.onTap}>
              {lucide(props.watch.on ? "bookmark!" : "bookmark", 18)}
            </button>
          ) : null}
          {props.onShare ? (
            <button class="fav share" aria-label={`分享這部${props.what || "電影"}`} onTap={props.onShare}>
              {SHARE_ICON}
            </button>
          ) : null}
          {props.talk ? (
            <button class={"hero-talk" + (props.talk.n !== 0 ? "" : " zero")} aria-label={props.talk.n === null ? "到討論區" : props.talk.n ? `到討論區（${props.talk.n} 則貼文）` : "寫第一則貼文"} onTap={props.talk.onTap}>
              {props.talk.n !== 0
                ? (props.talk.faces ? <span class="hero-faces">{props.talk.faces}</span> : "") + '<svg class="bub' + (props.talk.faces ? " alt" : "") + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z"/></svg>' + "<span>討論區</span>" + (props.talk.n ? "<b>" + props.talk.n + "</b>" : "")
                : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg><span class="tk-l">寫第一則貼文</span><span class="tk-s">寫貼文</span>'}
            </button>
          ) : null}
        </div>
      ) : null}
      {props.onStream || props.onReport ? (
        <div class="hero-sub">
          {props.onStream ? <button class="hero-stream" onTap={props.onStream}>{lucide("tv", 16, "lead")}哪裡可以線上看 ›</button> : null}
          {props.onReport ? (
            <button class="hero-report" aria-label="海報、類別或評分不對？修正資料" onTap={props.onReport}>
              {'<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 4h11l-1.5 4L16 12H5"/></svg>'}
              <span>資料有誤？</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** 一段內文（劇情簡介）；dim 是底下顏色較淡的補充（導演、演員） */
export function Para(props: { text: string; dim?: string }): string {
  return (
    <div class="para">
      <div class="para-text">{esc(props.text)}</div>
      {props.dim ? <div class="dim">{esc(props.dim)}</div> : null}
    </div>
  );
}

export function Note(props: { text: string; kind?: "info" | "warn" | "error" }): string {
  return <p class={"note " + (props.kind || "info")}>{iconLead(esc(props.text), 16)}</p>;
}

export function Loading(props: { text?: string }): string {
  return (
    <div class="loading">
      {/* 場記板：樣子照 App 圖示（深色板身、斜紋、橘色播放鍵）。板蓋掀開、扣下，扣到的那一下板身一沉、播放鍵彈一下，每 1.8 秒一次。
          開機畫面（web/public/index.html）是同一個，要一起改。開了「減少動態效果」就是板蓋半開、不動 */}
      <svg class="clap" viewBox="0 0 64 60" aria-hidden="true">
        <g class="clap-arm">
          <rect class="clap-d" x="4" y="7" width="56" height="11.5" rx="3" />
          <path class="clap-w" d="M16.5 8.5h8l-4 8.5h-8zM32.5 8.5h8l-4 8.5h-8zM48.5 8.5h8l-4 8.5h-8z" />
        </g>
        <g class="clap-base">
          <path class="clap-d" d="M7 19.5h50a3 3 0 0 1 3 3V50a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V22.5a3 3 0 0 1 3-3z" />
          <path class="clap-w" d="M12.5 21h8l4 8.5h-8zM28.5 21h8l4 8.5h-8zM44.5 21h8l4 8.5h-8z" />
          <path class="clap-p" d="M28 38l11 6-11 6z" />
        </g>
      </svg>
      <div>{esc(props.text || "讀取中…")}</div>
    </div>
  );
}

export function Empty(props: { icon?: string; text: string }): string {
  return (
    <div class="empty">
      <div class="big">{emojiIcon(props.icon || "🎬", 44, "big-i") || esc(props.icon || "")}</div>
      <div>{esc(props.text)}</div>
    </div>
  );
}
