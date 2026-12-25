package com.movietimetw.app;

import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;

import androidx.core.splashscreen.SplashScreen;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

/** App 的主畫面：網頁打包在 App 裡（assets/public），這裡掛上自己寫的外掛。網頁那一端是 web/shim.ts 的 capPlugin(名稱) */
public class MainActivity extends BridgeActivity {
    private volatile boolean drawn = false;

    @Override
    protected void onCreate(Bundle saved) {
        // 畫面重建（手機設定變了、從最近使用的 App 叫回來）：當初點的連結已經開過，不要再開一次
        if (saved != null) setIntent(new Intent(this, MainActivity.class));
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        long t0 = SystemClock.elapsedRealtime();
        // 開啟畫面留到網頁畫出第一格（最多 2.5 秒），中間不會閃一下空白
        splash.setKeepOnScreenCondition(() -> !drawn && SystemClock.elapsedRealtime() - t0 < 2500);
        registerPlugin(SignInPlugin.class);
        registerPlugin(PushPlugin.class);
        registerPlugin(SharePlugin.class);
        registerPlugin(CalendarPlugin.class);
        registerPlugin(HapticPlugin.class);
        registerPlugin(MovePlugin.class);
        registerPlugin(TranslatePlugin.class);
        registerPlugin(TextSizePlugin.class);
        registerPlugin(LivePlugin.class);
        LivePlugin.begin(getApplicationContext()); // 決定這次用哪一版網頁程式，要在網頁開始讀之前
        bridgeBuilder.setRouteProcessor(LivePlugin.ROUTES);
        super.onCreate(saved);
        if (bridge == null) { drawn = true; return; } // 手機的 WebView 壞了：Capacitor 會顯示說明
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageCommitVisible(WebView view, String url) { drawn = true; }

            // 手機記憶體不夠時，系統會收掉負責畫面的程序：重開畫面，不處理的話整個 App 會關掉
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                setIntent(new Intent(MainActivity.this, MainActivity.class)); // 不要再開一次當初點的連結或通知
                recreate();
                return true;
            }
        });
        bridge.getWebView().setBackgroundColor(getColor(R.color.bg));
    }

    @Override
    public void onConfigurationChanged(android.content.res.Configuration c) {
        super.onConfigurationChanged(c);
        if (bridge != null) bridge.getWebView().setBackgroundColor(getColor(R.color.bg)); // 切換深淺色
    }
}
