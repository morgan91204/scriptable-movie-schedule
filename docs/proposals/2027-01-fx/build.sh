#!/bin/sh
# 用法：build.sh <postprocessing 套件的資料夾> <輸出資料夾>；套件沒有加進 package.json（還沒決定要用）
set -e; cd "$(dirname "$0")/../../.."; mkdir -p "$2"
NODE_PATH="$PWD/node_modules" npx esbuild docs/proposals/2027-01-fx/fx.js --bundle --format=esm --target=safari16 --minify --legal-comments=eof --alias:postprocessing="$1/build/index.js" --outfile="$2/fx.js"
cp docs/proposals/2027-01-fx/index.html "$2/index.html"
