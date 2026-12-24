package com.movietimetw.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.FirebaseMessaging;

/**
 * 通知外掛。名稱、方法、事件跟 iPhone App 用的 Capacitor 推播外掛一樣，網頁那一端（web/shim.ts）兩邊共用同一段。
 * 差在通知由片刻自己顯示（Notes），所以分得了類別、留得下紀錄
 */
@CapacitorPlugin(name = "PushNotifications", permissions = @Permission(strings = {Manifest.permission.POST_NOTIFICATIONS}, alias = "receive"))
public class PushPlugin extends Plugin {
    /** 接上 Firebase；建置時沒給專案設定回傳 false（通知開不了，其他功能照常） */
    static synchronized boolean ready(Context c) {
        if (BuildConfig.FCM_APP.isEmpty()) return false;
        try {
            if (FirebaseApp.getApps(c).isEmpty()) {
                FirebaseApp.initializeApp(c.getApplicationContext(), new FirebaseOptions.Builder()
                    .setProjectId(BuildConfig.FCM_PROJECT).setApplicationId(BuildConfig.FCM_APP)
                    .setApiKey(BuildConfig.FCM_KEY).setGcmSenderId(BuildConfig.FCM_SENDER).build());
            }
            return true;
        } catch (RuntimeException e) {
            return false;
        }
    }

    @Override
    public void load() {
        Notes.channels(getContext());
    }

    private String perm() {
        if (NotificationManagerCompat.from(getContext()).areNotificationsEnabled()) return "granted";
        if (Build.VERSION.SDK_INT < 33) return "denied"; // 舊版 Android 沒有詢問：關掉的要到系統設定打開
        PermissionState s = getPermissionState("receive");
        return s == PermissionState.GRANTED ? "denied" : s.toString(); // 有權限、但在系統設定關掉了
    }

    private void answer(PluginCall call) {
        JSObject r = new JSObject();
        r.put("receive", perm());
        call.resolve(r);
    }

    @Override
    @PluginMethod
    public void checkPermissions(PluginCall call) { answer(call); }

    @Override
    @PluginMethod
    public void requestPermissions(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 || "granted".equals(perm())) answer(call);
        else requestPermissionForAlias("receive", call, "asked");
    }

    @PermissionCallback
    private void asked(PluginCall call) { answer(call); }

    @PluginMethod
    public void register(PluginCall call) {
        call.resolve();
        if (!ready(getContext())) { fail(); return; }
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(t -> {
            if (!t.isSuccessful() || t.getResult() == null) { fail(); return; }
            JSObject r = new JSObject();
            r.put("value", t.getResult());
            notifyListeners("registration", r, true);
        });
    }

    private void fail() {
        JSObject r = new JSObject();
        r.put("error", "no token");
        notifyListeners("registrationError", r, true);
    }

    @PluginMethod
    public void unregister(PluginCall call) {
        if (ready(getContext())) FirebaseMessaging.getInstance().deleteToken();
        call.resolve();
    }

    /** 收過、還沒補進通知紀錄的 */
    @PluginMethod
    public void getDeliveredNotifications(PluginCall call) {
        JSObject r = new JSObject();
        r.put("notifications", Notes.kept(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void removeAllDeliveredNotifications(PluginCall call) {
        Notes.clear(getContext());
        call.resolve();
    }

    /** 點了通知：交給網頁開那一頁（App 剛被叫起來、網頁還沒好也收得到） */
    @Override
    protected void handleOnNewIntent(Intent intent) {
        String url = intent.getStringExtra(Notes.OPEN);
        if (url == null || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return; // 從最近使用的 App 回來：不是點通知
        intent.removeExtra(Notes.OPEN); // 畫面重建時不要再開一次
        JSObject d = new JSObject(), n = new JSObject(), r = new JSObject();
        d.put("url", url);
        d.put("tag", intent.getStringExtra(Notes.TAG));
        n.put("title", intent.getStringExtra(Notes.TITLE));
        n.put("body", intent.getStringExtra(Notes.BODY));
        n.put("data", d);
        r.put("notification", n);
        notifyListeners("pushNotificationActionPerformed", r, true);
    }
}
