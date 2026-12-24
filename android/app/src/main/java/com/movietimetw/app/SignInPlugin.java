package com.movietimetw.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 登入：在瀏覽器分頁裡用 Google 或 Apple 登入，完成後由網頁伺服器（/api/auth/google）指名交回片刻。
 * 只負責把身分憑證交給網頁，驗證由伺服器做（web/push.js 的 identity）。使用者自己關掉分頁時，錯誤代碼是 "cancel"
 */
@CapacitorPlugin(name = "SignIn")
public class SignInPlugin extends Plugin {
    private PluginCall waiting;
    private boolean left; // 已經離開 App 去登入了
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable gaveUp = () -> { // 回到 App、但沒有帶登入結果：使用者自己關掉的
        PluginCall c = take();
        if (c != null) c.reject("cancel", "cancel");
    };

    private PluginCall take() {
        PluginCall c = waiting;
        waiting = null;
        left = false;
        return c;
    }

    @PluginMethod
    public void web(PluginCall call) {
        Uri u = Uri.parse(call.getString("url", ""));
        String host = String.valueOf(u.getHost());
        if (!"https".equals(u.getScheme()) || !(host.equals("accounts.google.com") || host.equals("appleid.apple.com"))) {
            call.reject("bad url");
            return;
        }
        main.post(() -> {
            main.removeCallbacks(gaveUp);
            PluginCall old = take();
            if (old != null) old.reject("cancel", "cancel");
            waiting = call;
            if (!Tabs.open(getActivity(), u.toString())) {
                take();
                call.reject("no browser", "failed");
            }
        });
    }

    @Override
    protected void handleOnPause() {
        if (waiting != null) left = true;
    }

    @Override
    protected void handleOnResume() {
        if (waiting != null && left) main.postDelayed(gaveUp, 800);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        Uri u = intent.getData();
        if (u == null || !"com.movietimetw.app".equals(u.getScheme()) || !"/auth".equals(u.getPath()) || waiting == null) return;
        String h = u.getQueryParameter("h");
        main.removeCallbacks(gaveUp);
        PluginCall c = take();
        JSObject r = new JSObject();
        r.put("url", "com.movietimetw.app:/auth#" + (h == null ? "" : h));
        c.resolve(r);
    }
}
