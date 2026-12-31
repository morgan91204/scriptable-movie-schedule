# 參考用：把模型打包成 badge3d.js（授權文字放在最前面）。路徑照自己的資料夾改，先裝 package.json 的套件和 three、esbuild
cd "$(dirname "$0")" && NODE_PATH=../lab/node_modules ../lab/node_modules/.bin/esbuild index.js --bundle --format=iife --global-name=Badge3D --target=safari16 --minify --legal-comments=none --log-level=warning --banner:js="$(cat LICENSES.txt)" --outfile=../proposal-badges/proto/badge3d.js
