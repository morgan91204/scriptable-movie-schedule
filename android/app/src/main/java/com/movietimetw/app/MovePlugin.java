package com.movietimetw.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 從舊版（借用瀏覽器顯示網站的那一種）更新上來的人：收藏、設定、登入都還存在瀏覽器裡。
 * 打開網站的「搬到 App」那一頁，使用者按了才交過來（web/shim.ts 的 toApp）。
 * 每次搬帶一組隨機的代號，對得上才收：別的網頁不能塞資料進來。
 */
@CapacitorPlugin(name = "Move")
public class MovePlugin extends Plugin {
    private SharedPreferences prefs() {
        return getContext().getSharedPreferences("move", Context.MODE_PRIVATE);
    }

    @Override
    public void load() {
        SharedPreferences p = prefs();
        if (p.contains("old")) return;
        boolean old = false; // 這一版第一次開：之前裝過舊版才需要搬
        try {
            PackageInfo i = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            old = i.firstInstallTime != i.lastUpdateTime;
        } catch (PackageManager.NameNotFoundException e) { /* 不會發生 */ }
        p.edit().putBoolean("old", old).apply();
    }

    @PluginMethod
    public void state(PluginCall call) {
        JSObject r = new JSObject();
        r.put("old", prefs().getBoolean("old", false));
        call.resolve(r);
    }

    /** 搬好了、或不搬了：以後不再問 */
    @PluginMethod
    public void done(PluginCall call) {
        prefs().edit().putBoolean("old", false).remove("nonce").apply();
        call.resolve();
    }

    @PluginMethod
    public void start(PluginCall call) {
        byte[] b = new byte[16];
        new java.security.SecureRandom().nextBytes(b);
        StringBuilder n = new StringBuilder();
        for (byte x : b) n.append(String.format("%02x", x));
        prefs().edit().putString("nonce", n.toString()).commit(); // 開瀏覽器時 App 可能被系統收掉：先存好
        getActivity().runOnUiThread(() -> {
            if (Tabs.open(getActivity(), "https://movietimetw.com/?toapp=" + n)) call.resolve();
            else call.reject("no browser", "failed");
        });
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        Uri u = intent.getData();
        if (u == null || !"com.movietimetw.app".equals(u.getScheme()) || !"/move".equals(u.getPath())) return;
        String want = prefs().getString("nonce", ""), got = u.getQueryParameter("n"), d = u.getQueryParameter("d");
        if (want.isEmpty() || !want.equals(got) || d == null) return;
        prefs().edit().remove("nonce").apply(); // 一次有效
        JSObject r = new JSObject();
        r.put("data", d);
        notifyListeners("moved", r, true);
    }
}
