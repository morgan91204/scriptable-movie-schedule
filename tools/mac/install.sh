#!/bin/zsh
# 片刻：在站長的 Mac Mini 安裝「每 2 小時讀一次秀泰、新光、威秀（和環球中華、高雄環球、威尼斯）官網場次」。重跑一次＝重新安裝（金鑰不會換）。
# 用法（終端機）：curl -fsSL https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/main/tools/mac/install.sh | zsh
# 移除：launchctl bootout gui/$(id -u)/tw.pianke.mac; rm -rf ~/pianke-mac ~/Library/LaunchAgents/tw.pianke.mac.plist
set -e
SRC="https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/${PIANKE_REF:-main}/tools/mac"
DIR="$HOME/pianke-mac"; PL="$HOME/Library/LaunchAgents/tw.pianke.mac.plist"
mkdir -p "$DIR" "$HOME/Library/LaunchAgents"
curl -fsSL "$SRC/run.sh" -o "$DIR/run.sh"
curl -fsSL "$SRC/vs.applescript" -o "$DIR/vs.applescript"
chmod +x "$DIR/run.sh"; touch "$DIR/updated" "$DIR/first"

# 金鑰：只有這個帳號讀得到的檔案（不放鑰匙圈：鑰匙圈有時會跳出密碼詢問，就得有人去按）
NEW=""
if [ ! -s "$DIR/key" ]; then NEW=$(openssl rand -hex 24); printf '%s' "$NEW" > "$DIR/key"; fi
chmod 600 "$DIR/key"

# 排程：登入後馬上跑一次（重開機、停電恢復後也一樣），之後每 2 小時一次
cat > "$PL" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>tw.pianke.mac</string>
  <key>ProgramArguments</key><array><string>/bin/zsh</string><string>$DIR/run.sh</string></array>
  <key>RunAtLoad</key><true/>
  <key>StartInterval</key><integer>7200</integer>
  <key>ProcessType</key><string>Background</string>
  <key>StandardErrorPath</key><string>$DIR/err.txt</string>
</dict></plist>
PLIST
launchctl bootout "gui/$(id -u)/tw.pianke.mac" 2>/dev/null || true
sleep 1
launchctl bootstrap "gui/$(id -u)" "$PL" || launchctl load -w "$PL"

# 不睡眠、停電恢復後自動開機（要輸入一次這台電腦的密碼；不想設可以按 Control+C 跳過，其他都已經裝好）
echo ""
echo "接下來設定「不睡眠、停電後自動開機」，請輸入這台 Mac 的登入密碼（輸入時畫面不會顯示）："
sudo pmset -a sleep 0 disksleep 0 autorestart 1 womp 1 || echo "（略過了電源設定）"

echo ""
echo "✅ 裝好了：登入後馬上讀一次、之後每 2 小時一次（半夜也讀），紀錄在 ~/pianke-mac/log.txt"
if [ -n "$NEW" ]; then
  echo ""
  echo "🔑 這台 Mac 的上傳金鑰（只顯示這一次）："
  echo ""
  echo "   $NEW"
  echo ""
  echo "   貼到 GitHub 程式庫 Settings → Secrets and variables → Actions → New repository secret，名稱 MAC_KEY；"
  echo "   再到 Actions 執行「把 Mac Mini 的金鑰交給網頁版伺服器」。"
fi
AUTO=$(defaults read /Library/Preferences/com.apple.loginwindow autoLoginUser 2>/dev/null || true)
if [ "$AUTO" != "$(id -un)" ]; then
  echo ""
  echo "⚠️  還沒設定開機自動登入：重開機後要有人登入才會開始跑（威秀要用 Safari，一定要在登入狀態）。"
  echo "   系統設定 → 使用者與群組 → 「自動以此身分登入」選你的帳號（FileVault 開著的話這個選項不能用，要先關掉 FileVault）。"
fi
echo ""
echo "現在用排程本身跑第一次（約 3～5 分鐘，Safari 會開一個視窗讀威秀，讀完自己關掉）。"
echo "如果跳出「想要控制 Safari」或「想要取用…」的詢問，請按「好／允許」——只有這一次，之後就不會再問。"
launchctl kickstart -k "gui/$(id -u)/tw.pianke.mac"
