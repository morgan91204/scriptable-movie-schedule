package com.movietimetw.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;

import androidx.browser.trusted.TrustedWebActivityCallbackRemote;

import com.google.androidbrowserhelper.locationdelegation.LocationDelegationExtraCommandHandler;
import com.google.androidbrowserhelper.trusted.ExtraCommandHandler;
import com.google.androidbrowserhelper.trusted.NotificationUtils;

/**
 * 網頁要權限時由 Chrome 轉交給 App，跳出 Android 內建的詢問：
 * 通知由上層的 DelegationService 處理，這裡再加上位置（「附近的影城」）。
 *
 * 通知另外自己回答兩個指令（Android 13 以上）：套件 2.5.0 只要問過一次、沒拿到權限，之後就一直跟 Chrome 說「封鎖」，
 * Chrome 記下來以後網頁就再也跳不出詢問（上游 2026-12 才修、還沒發佈）。這裡改成：Android 還會問的時候回「可以問」，
 * 確定不會再問了（NotifyPermissionActivity 記下的記號）才回「封鎖」。
 */
public class DelegationService extends com.google.androidbrowserhelper.trusted.DelegationService {
    // Chrome 和套件約好的字串、數值（androidbrowserhelper 的 NotificationDelegationExtraCommandHandler、PermissionStatus）
    private static final String CHECK = "checkNotificationPermission";
    private static final String REQUEST = "getNotificationPermissionRequestPendingIntent";
    private static final String KEY_PENDING = "notificationPermissionRequestPendingIntent";
    static final String KEY_STATUS = "permissionStatus";
    static final int ALLOW = 0, BLOCK = 1, ASK = 2;

    public DelegationService() {
        registerExtraCommandHandler(new LocationDelegationExtraCommandHandler());
    }

    static boolean notifyOn(Context c) {
        NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        return m != null && m.areNotificationsEnabled();
    }

    @Override
    public void onCreate() {
        super.onCreate();
        Diag.hit(this, "c");
    }

    @Override
    public boolean onAreNotificationsEnabled(String channelName) {
        Diag.hit(this, "e");
        return super.onAreNotificationsEnabled(channelName);
    }

    @Override
    public boolean onNotifyNotificationWithChannel(String platformTag, int platformId, Notification notification, String channelName) {
        Diag.hit(this, "n");
        return super.onNotifyNotificationWithChannel(platformTag, platformId, notification, channelName);
    }

    @Override
    public Bundle onExtraCommand(String name, Bundle args, TrustedWebActivityCallbackRemote callback) {
        Diag.hit(this, CHECK.equals(name) ? "k" : REQUEST.equals(name) ? "r" : name != null && name.toLowerCase().contains("location") ? "l" : "x");
        try {
            if (Build.VERSION.SDK_INT >= 33 && CHECK.equals(name)) {
                String channel = args == null ? null : args.getString("notificationChannelName");
                if (channel == null || channel.isEmpty()) return super.onExtraCommand(name, args, callback);
                // 「開著」照套件的算法（App 的總開關＋這個通知類別都要開），發通知時 Chrome 也是這樣問的
                boolean on = NotificationUtils.areNotificationsEnabled(this, channel);
                if (on) NotifyPermissionActivity.clearGaveUp(this); // 使用者到系統設定打開了：之後再關掉可以重新問
                // 總開關關著、Android 還會問：可以問。總開關開著只關了類別、或 Android 不再問了：封鎖（要到系統設定改）
                Bundle r = new Bundle();
                r.putInt(KEY_STATUS, on ? ALLOW : !notifyOn(this) && !NotifyPermissionActivity.gaveUp(this) ? ASK : BLOCK);
                r.putBoolean(ExtraCommandHandler.EXTRA_COMMAND_SUCCESS, true);
                return r;
            }
            if (Build.VERSION.SDK_INT >= 33 && REQUEST.equals(name)) {
                Intent i = new Intent(getApplicationContext(), NotifyPermissionActivity.class);
                Bundle r = new Bundle();
                // 要能改（FLAG_MUTABLE）：Chrome 會在裡面放回傳結果用的 messenger
                r.putParcelable(KEY_PENDING, PendingIntent.getActivity(getApplicationContext(), 0, i, PendingIntent.FLAG_MUTABLE));
                r.putBoolean(ExtraCommandHandler.EXTRA_COMMAND_SUCCESS, true);
                return r;
            }
        } catch (RuntimeException e) {
            // 自己這段出錯就照套件原本的做法
        }
        return super.onExtraCommand(name, args, callback);
    }
}
