package com.movietimetw.app;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

/** 收 Google 推播（FCM）。伺服器只送資料、由片刻自己顯示（web/push.js 的 fcmSend） */
public class PushService extends FirebaseMessagingService {
    @Override
    public void onCreate() {
        PushPlugin.ready(this); // App 沒開著時由推播叫起來：先把 Firebase 接好
        super.onCreate();
    }

    @Override
    public void onMessageReceived(RemoteMessage m) {
        if (!m.getData().isEmpty()) Notes.show(this, m.getData());
    }

    // 裝置代號換了：下次打開 App 時網頁會重新要一次、送給伺服器（web/shim.ts 的 sync）
    @Override
    public void onNewToken(String t) {}
}
