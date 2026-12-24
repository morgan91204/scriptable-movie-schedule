package com.movietimetw.app;

import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebView;

import androidx.core.splashscreen.SplashScreen;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

/** App 的主畫面：網頁打包在 App 裡（assets/public），這裡掛上自己寫的外掛。網頁那一端是 web/shim.ts 的 capPlugin(名稱) */
public class MainActivity extends BridgeActivity {
    private volatile boolean drawn = false;

    @Override
    protected void onCreate(Bundle saved) {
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
        super.onCreate(saved);
        if (bridge == null) { drawn = true; return; } // 手機的 WebView 壞了：Capacitor 會顯示說明
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageCommitVisible(WebView view, String url) { drawn = true; }
        });
        bridge.getWebView().setBackgroundColor(getColor(R.color.bg));
    }

    @Override
    public void onConfigurationChanged(android.content.res.Configuration c) {
        super.onConfigurationChanged(c);
        if (bridge != null) bridge.getWebView().setBackgroundColor(getColor(R.color.bg)); // 切換深淺色
    }
}
