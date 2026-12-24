package com.movietimetw.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.BitmapFactory;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Map;

/** 通知：片刻自己顯示（名稱、圖示、類別都是片刻的），並記下收過哪幾則，App 打開時補進通知紀錄 */
final class Notes {
    static final String OPEN = "note_url", TAG = "note_tag", TITLE = "note_title", BODY = "note_body";
    private static final int KEEP = 50;

    private Notes() {}

    /** 三種類別：手機的「設定 → 應用程式 → 片刻 → 通知」可以各自開關 */
    static void channels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager m = c.getSystemService(NotificationManager.class);
        for (String[] x : new String[][]{
            {"films", "電影通知", "收藏的電影和影城、影展、每週新片"},
            {"social", "社群通知", "有人回覆、提到或追蹤你"},
            {"news", "片刻公告", "站長公告、意見回饋的回覆"},
        }) {
            NotificationChannel ch = new NotificationChannel(x[0], x[1], NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription(x[2]);
            m.createNotificationChannel(ch);
        }
    }

    static void show(Context c, Map<String, String> d) {
        String title = d.get("title"), body = d.get("body"), url = d.get("url"), tag = d.get("tag"), ch = d.get("ch");
        if (title == null || title.isEmpty()) title = "片刻";
        if (body == null) body = "";
        if (url == null || url.isEmpty()) url = "/";
        if (tag == null) tag = "";
        if (!"social".equals(ch) && !"news".equals(ch)) ch = "films";
        keep(c, title, body, url, tag);
        channels(c);
        Intent i = new Intent(c, MainActivity.class).setAction(Intent.ACTION_VIEW)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(OPEN, url).putExtra(TAG, tag).putExtra(TITLE, title).putExtra(BODY, body);
        String id = tag.isEmpty() ? String.valueOf(System.currentTimeMillis()) : tag;
        PendingIntent p = PendingIntent.getActivity(c, id.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new NotificationCompat.Builder(c, ch)
            .setSmallIcon(R.drawable.ic_notify).setColor(c.getColor(R.color.brand))
            .setContentTitle(title).setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(p).setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .build();
        // 同一種通知（tag 一樣）新的一則蓋掉舊的，跟 iPhone、網頁版一樣
        c.getSystemService(NotificationManager.class).notify(id, 0, n);
    }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("notes", Context.MODE_PRIVATE); }

    static synchronized JSONArray kept(Context c) {
        try { return new JSONArray(prefs(c).getString("l", "[]")); } catch (JSONException e) { return new JSONArray(); }
    }

    private static synchronized void keep(Context c, String title, String body, String url, String tag) {
        try {
            JSONArray l = kept(c), out = new JSONArray();
            for (int k = Math.max(0, l.length() - KEEP + 1); k < l.length(); k++) out.put(l.get(k));
            out.put(new JSONObject().put("title", title).put("body", body).put("at", System.currentTimeMillis())
                .put("data", new JSONObject().put("url", url).put("tag", tag)));
            prefs(c).edit().putString("l", out.toString()).commit();
        } catch (JSONException e) { /* 記不下來沒關係，通知照樣顯示 */ }
    }

    static synchronized void clear(Context c) {
        prefs(c).edit().remove("l").apply();
        c.getSystemService(NotificationManager.class).cancelAll();
    }
}
