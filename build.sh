#!/bin/sh
# 型別檢查 → esbuild 編譯 → dist/movie.js（Scriptable 可直接執行）與 dist/電影行程.scriptable（匯入檔）
set -e
cd "$(dirname "$0")"
# 版本號＝時間。GitHub Actions 上用這個提交的時間：同一份程式不管建置幾次（部署網站、放給手機 App）都是同一個版本號。
# 在自己電腦上建置時程式還沒提交，用現在的時間
if [ -n "$GITHUB_ACTIONS" ]; then VERSION=$(TZ=Asia/Taipei git log -1 --date=format-local:%Y.%m.%d-%H%M --format=%cd)
else VERSION=$(TZ=Asia/Taipei date +%Y.%m.%d-%H%M); fi
case "$VERSION" in 20[0-9][0-9].[0-9][0-9].[0-9][0-9]-[0-9][0-9][0-9][0-9]) ;; *) echo "版本號不對：'$VERSION'"; exit 1;; esac
node gen-parsers.mjs
npx tsc -p tsconfig.json
npx tsc -p tsconfig.parsers.json
npx esbuild src/main.tsx --bundle --format=esm --target=es2022 --jsx-factory=h --jsx-fragment=Fragment --charset=utf8 --legal-comments=none --log-level=warning \
  --define:APP_VERSION="\"$VERSION\"" --define:IS_WEB=false --define:RETIRED=true \
  --banner:js="// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-purple; icon-glyph: film; share-sheet-inputs: url, plain-text;
// @movie-schedule-app 電影行程 v$VERSION
// 由 src/main.tsx 編譯產生（esbuild），請改原始碼後重新編譯。" --outfile=dist/movie.js
node -e '
const fs=require("fs");const js=fs.readFileSync("dist/movie.js","utf8");
fs.writeFileSync("dist/電影行程.scriptable",JSON.stringify({always_run_in_app:false,icon:{color:"deep-purple",glyph:"film"},name:"電影行程",script:js,share_sheet_inputs:["url","plain-text"]},null,1));'
printf '{"version":"%s"}\n' "$VERSION" > dist/version.json  # 兩版 App 用來判斷是否為最新版
echo "built v$VERSION"

# ── Scripting 版：把共用資料層與 scripting-src/ 組成 scripting/（GitHub 匯入、自動更新用的腳本資料夾）
SHARED="src/core.ts src/platform.ts src/parsers.ts src/parsers.gen.ts src/at-list.ts src/geo.ts src/flows.ts src/event-name.ts src/changelog.ts"
rm -rf build/scripting-check && mkdir -p build/scripting-check
cp $SHARED scripting-src/index.tsx scripting-src/platform-scripting.ts scripting-src/scripting-shim.d.ts src/dom-shim.d.ts build/scripting-check/
npx tsc -p tsconfig.scripting.json
npx tsc -p tsconfig.ios.json   # 原生 App 的資料層入口（ios/bridge.ts）：少了函式、打錯名字在這裡就會擋下來
rm -rf scripting && mkdir scripting
cp $SHARED scripting-src/index.tsx scripting-src/platform-scripting.ts scripting/
node -e '
const fs=require("fs");const m=JSON.parse(fs.readFileSync("scripting-src/script.json","utf8"));
m.version=process.argv[1];fs.writeFileSync("scripting/script.json",JSON.stringify(m,null,2)+"\n");' "$(echo $VERSION | tr - .)"
# Scripting 版自己更新時用的清單：有哪些檔、各多長（下載完對長度，確認沒有缺）
node -e '
const fs=require("fs");const files=fs.readdirSync("scripting").filter(n=>/\.(ts|tsx|json)$/.test(n)).sort().map(n=>({name:n,chars:fs.readFileSync("scripting/"+n,"utf8").length}));
fs.writeFileSync("dist/scripting-files.json",JSON.stringify({version:process.argv[1],files})+"\n");' "$VERSION"
echo "scripting/ ready"

# ── 原生 iOS App：共用資料層包成一支 JS（ios/MovieSchedule/Resources/core.js），在 App 內的 WKWebView 執行
npx esbuild ios/bridge.ts --bundle --format=iife --target=safari16 --charset=utf8 --legal-comments=none --log-level=warning \
  --define:APP_VERSION="\"$VERSION\"" --outfile=ios/MovieSchedule/Resources/core.js
# 原生 App 自動換用新版資料層時看的清單：版本、相容等級（ios/bridge.ts 的 BRIDGE_LEVEL）、長度
node -e '
const fs=require("fs");const js=fs.readFileSync("ios/MovieSchedule/Resources/core.js","utf8");
const level=Number((fs.readFileSync("ios/bridge.ts","utf8").match(/const BRIDGE_LEVEL = (\d+)/)||[])[1])||0;
if(!level)throw new Error("ios/bridge.ts 找不到 BRIDGE_LEVEL");
fs.writeFileSync("dist/ios-core.json",JSON.stringify({version:process.argv[1],level,chars:js.length})+"\n");' "$VERSION"
echo "ios core.js ready"

# ── 網頁版：同一份 App（src/main.tsx）加上瀏覽器版的 Scriptable 全域物件（web/shim.ts）→ web/public/app.js
# 立體徽章（three.js＋web/badge3d/）另外包一支，打開收藏盒或徽章才下載；網址帶內容算出來的版本
npx esbuild web/badge3d/index.js --bundle --format=esm --target=safari16 --minify --legal-comments=none --log-level=warning --banner:js="/* three.js
$(cat node_modules/three/LICENSE)

mp4-muxer
$(cat node_modules/mp4-muxer/LICENSE) */" --outfile=web/public/badge3d.js
BADGE3D_V=$(sha256sum web/public/badge3d.js 2>/dev/null || shasum -a 256 web/public/badge3d.js); BADGE3D_V=$(printf %.10s "$BADGE3D_V")
npx esbuild web/entry.ts --bundle --format=esm --target=safari16 --jsx-factory=h --jsx-fragment=Fragment --charset=utf8 --legal-comments=none --log-level=warning \
  --define:APP_VERSION="\"$VERSION\"" --define:IS_WEB=true --define:RETIRED=false --define:BADGE3D_V="\"$BADGE3D_V\"" --minify --banner:js="/* motion（只用 spring）
$(cat node_modules/motion/LICENSE*)

number-flow
$(cat node_modules/number-flow/LICENSE*) */" --outfile=web/public/app.js
# Worker 只需要知道上線的是哪一版（/api/version）：寫成一個小檔給它，App 本體不再打包進 Worker（太大，會撐爆 Worker 的 3 MB 上限）
printf 'export const DEPLOYED = "%s";\n' "$VERSION" > web/version.js
# 靜態檔另外整理一份到 web/site/：部署時當成 Cloudflare 的靜態資源上傳，由 Cloudflare 直接送出，
# 不經過 Worker、不算每天的請求額度（使用者再多，首頁、程式本體、圖示都不會吃到額度）。這個資料夾每次重建，不進版本庫
rm -rf web/site && mkdir -p web/site/about web/site/privacy web/site/terms web/site/delete-account web/site/test
cp web/public/index.html web/public/app.js web/public/manifest.webmanifest web/public/icon-180.png web/public/icon-192.png web/public/icon-512.png web/public/og.png web/public/og.jpg web/public/tmdb.svg web/public/invite-hall.jpg web/public/invite-card.jpg web/public/invite-thumb.jpg web/public/invite-og.jpg web/public/member-corona.webp web/public/member-aura.jpg web/public/member-dusk.jpg web/public/member-seats.webp web/public/badges.webp web/public/badge-ama.webp web/public/badge-hist.webp web/public/badge3d.js web/site/
cp web/public/sw.js.txt web/site/sw.js
# 分享圖卡用的字型：思源黑體（Noto Sans TC，SIL Open Font License，可商用）。照 Unicode 範圍切成很多小檔，
# 畫圖卡時只下載用到的那幾塊；只放 400／600／700 三種粗細（500、800 會自動對到最接近的）。授權書一起放
mkdir -p web/site/fonts/nst
NST=node_modules/@fontsource/noto-sans-tc
for w in 400 600 700; do cp $NST/files/noto-sans-tc-*-$w-normal.woff2 web/site/fonts/nst/; done
for w in 900; do cp $NST/files/noto-sans-tc-*-$w-normal.woff2 web/site/fonts/nst/; done # 畫面上疊在圖片上的大標題（src/main.tsx 的 imgFont）
sed 's#url(./files/#url(/fonts/nst/#g; s#, url([^)]*\.woff)[^;]*##g' $NST/900.css > web/site/fonts/nst9.css
cat $NST/400.css $NST/600.css $NST/700.css | sed 's#url(./files/#url(/fonts/nst/#g; s#, url([^)]*\.woff)[^;]*##g' > web/site/fonts/nst.css
cp $NST/LICENSE web/site/fonts/OFL.txt
# 徽章吊牌上的手寫字（web/badge3d/own/tag.js）：辰宇落雁體切好的小塊放在 web/hand/（改名 BadgeSign，切法在 tools/hand-font.py）、
# 沒有的字用芫荽（Iansui）補，都是 SIL Open Font License。App 不打包這些，從網站讀，所以要開放跨網域
mkdir -p web/site/fonts/hand
IAN=node_modules/@fontsource/iansui
cp web/hand/*.woff2 web/site/fonts/hand/
cp $IAN/files/iansui-*-400-normal*.woff2 web/site/fonts/hand/
{ cat web/hand/sign.css; sed 's#url(./files/#url(hand/#g; s#, url([^)]*\.woff)[^;]*##g' $IAN/400.css; } > web/site/fonts/hand.css
cp web/hand/OFL.txt web/site/fonts/hand/OFL.txt
printf '/fonts/hand/*\n  Access-Control-Allow-Origin: *\n' > web/site/_headers
# 安全標頭：跟 web/worker.js 的 SAFE 同一份內容，要改一起改（test/headers.mjs 會比對）
printf "/*\n  X-Frame-Options: SAMEORIGIN\n  Content-Security-Policy: frame-ancestors 'self'\n  Strict-Transport-Security: max-age=604800\n  X-Content-Type-Options: nosniff\n" >> web/site/_headers
cp web/pages/app-links.js web/site/app-links.js
cp web/pages/about.html.txt web/site/about/index.html
cp web/pages/privacy.html.txt web/site/privacy/index.html
cp web/pages/terms.html.txt web/site/terms/index.html
cp web/pages/delete.html.txt web/site/delete-account/index.html
cp web/pages/test.html.txt web/site/test/index.html # 測試招募頁（Android 封閉測試、iPhone TestFlight）
# 搜尋引擎用：公開的頁面清單（新增公開頁面要加進來；電影頁、影城頁在 /sitemap-pages.xml，由 tools/pages.mjs 產生）和 robots.txt
SITE=https://movietimetw.com
printf '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' > web/site/sitemap.xml
for u in / /about/ /privacy/ /terms/ /delete-account/ /test/; do printf '  <url><loc>%s%s</loc></url>\n' "$SITE" "$u" >> web/site/sitemap.xml; done
printf '</urlset>\n' >> web/site/sitemap.xml
printf 'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /live/\n\nSitemap: %s/sitemap.xml\nSitemap: %s/sitemap-pages.xml\n' "$SITE" "$SITE" > web/site/robots.txt
# App 上架後（src/stores.ts）：iPhone 的 Safari 用系統自己的下載橫幅、Android 的 Chrome 改裝 Google Play 的 App。只改網站這一份，App 打包用的 web/public/ 不動
node - <<'STORES'
const fs=require("fs"),s=fs.readFileSync("src/stores.ts","utf8"),ios=(s.match(/ios: "(\d*)"/)||[])[1]||"",play=/STORES = \{[^}]*play: true/.test(s);
if(ios){const f="web/site/index.html",h=fs.readFileSync(f,"utf8"),n=h.replace("</title>",`</title>\n<meta name="apple-itunes-app" content="app-id=${ios}">\n<script>document.querySelector('meta[name="apple-itunes-app"]').content+=", app-argument="+location.href.replace(/,/g,"%2C")</script>`);if(n===h)throw new Error("index.html 找不到 </title>");fs.writeFileSync(f,n);}
if(play){const f="web/site/manifest.webmanifest",m=JSON.parse(fs.readFileSync(f,"utf8"));m.related_applications=[{platform:"play",id:"com.movietimetw.app",url:"https://play.google.com/store/apps/details?id=com.movietimetw.app"}];m.prefer_related_applications=true;fs.writeFileSync(f,JSON.stringify(m));}
STORES
printf '{"version":"%s"}\n' "$VERSION" > web/site/version.json  # 網頁版用來判斷「現在上線的是哪一版」
echo "web/public/app.js ready"
