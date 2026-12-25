package com.movietimetw.app;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;

import com.getcapacitor.Bridge;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.ProcessedRoute;
import com.getcapacitor.RouteProcessor;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** App 自己換新版網頁程式（規則在 LiveCore；網頁那一端是 web/shim.ts 的「手機 App 換新版」）。檢查由這裡自己做，網頁壞了也換得回來 */
@CapacitorPlugin(name = "Live")
public class LivePlugin extends Plugin {
    static final String URL = "https://movietimetw.com/live/";
    private static final int WAIT = 20; // 開在前景幾秒還沒畫出來就算打不開
    private static LiveCore core;
    private final Handler main = new Handler(Looper.getMainLooper());
    private boolean front = false;
    private int waited = 0;

    /** 每次建立畫面、網頁開始讀之前 */
    static synchronized void begin(Context c) {
        if (core == null) {
            String own = "";
            try (InputStream i = c.getAssets().open("public/live.json")) {
                java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
                byte[] b = new byte[8192];
                for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
                own = new String(o.toByteArray(), StandardCharsets.UTF_8);
            } catch (Exception ignored) { }
            core = new LiveCore(new File(c.getFilesDir(), "live"), own, URL); // 要放在 files：Capacitor 只讀得到這裡和 cache
        }
        core.begin();
    }

    /** 網頁要的檔從哪裡讀：下載過新版的讀新版，其他讀 App 裡的 */
    static final RouteProcessor ROUTES = (basePath, path) -> {
        ProcessedRoute r = new ProcessedRoute();
        String f = core == null ? null : core.file(path);
        if (basePath.isEmpty()) {
            // isAsset 是整個伺服器共用的變數，好幾個檔同時讀會互相蓋掉：一律當成內建的檔，新版的檔改走 Capacitor 讀手機檔案的路徑
            r.setAsset(true);
            r.setPath(f == null ? path : Bridge.CAPACITOR_FILE_START + f);
        } else { // 首頁（index.html）那一條路要的是完整的位置
            r.setAsset(f == null);
            r.setPath(f == null ? basePath + path : f);
        }
        return r;
    };

    @Override
    public void load() { main.postDelayed(this::tick, 1000); }

    private void tick() {
        if (core == null || !core.trying()) return;
        if (front && ++waited >= WAIT) { core.fail(); getBridge().reload(); return; }
        main.postDelayed(this::tick, 1000);
    }

    @Override
    protected void handleOnResume() {
        front = true;
        main.postDelayed(() -> { if (core != null) new Thread(() -> ask(false)).start(); }, 5000); // 先讓首頁讀完
    }

    @Override
    protected void handleOnPause() { front = false; }

    @Override
    protected void handleOnDestroy() { main.removeCallbacksAndMessages(null); }

    private String ask(boolean force) {
        return core.check(System.currentTimeMillis(), force, (state, v, percent) -> {
            JSObject o = new JSObject();
            o.put("state", state);
            o.put("v", v);
            o.put("percent", percent);
            main.post(() -> notifyListeners("progress", o));
        });
    }

    /** 使用者在設定頁按「檢查更新」：馬上問一次，不管間隔 */
    @PluginMethod
    public void check(PluginCall call) {
        new Thread(() -> {
            JSObject o = new JSObject();
            o.put("state", core == null ? "app" : ask(true));
            call.resolve(o);
        }).start();
    }

    @PluginMethod
    public void ready(PluginCall call) {
        JSObject o = new JSObject();
        o.put("first", core != null && core.ready(call.getString("v", "")));
        call.resolve(o);
    }

    /** 使用者按「現在換」 */
    @PluginMethod
    public void apply(PluginCall call) {
        call.resolve();
        if (core == null || core.nextVersion().isEmpty()) return;
        main.post(() -> {
            core.begin();
            waited = 0;
            main.postDelayed(this::tick, 1000);
            getBridge().reload();
        });
    }
}
