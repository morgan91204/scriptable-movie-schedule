// 星橋國際影城（at-t03302）：跟哈拉同一套 Vista 網頁售票系統，影城頁 https://www.sbcmovies.com.tw/browsing/Cinemas/Details/1001
// 預設是英文片名；網站右上角「中文」切換是存在 UserLanguage 這個 cookie（IsPrimaryLanguage: false），帶上它拿中文片名
import { vistaWeb } from "./halar.mjs";

export default async function (ctx) {
  return vistaWeb(ctx, "https://www.sbcmovies.com.tw/browsing/Cinemas/Details/1001", { headers: { Cookie: 'UserLanguage={"IsPrimaryLanguage":false,"UserLanguageTag":null}' } });
}
