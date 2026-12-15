package com.movietimetw.app;

import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Message;
import android.os.Messenger;
import android.os.RemoteException;
import android.os.SystemClock;

import java.io.File;
import java.io.IOException;

/**
 * 透明的小畫面：跳出 Android 內建的通知權限詢問，把結果回給 Chrome（Chrome 放在 intent 裡的 messenger）就關掉。
 * 跟套件內建的那一個差在「沒拿到權限」怎麼記：
 * - 詢問有跳出來、使用者按了不允許：這次回「封鎖」，但不記下來，下次還可以再問（Android 自己會決定要不要再跳）
 * - 詢問根本沒跳出來（Android 已經不再問了，結果馬上回來）：記下記號，之後一律回「封鎖」，要使用者到系統設定打開
 * 記號放在不會被備份的資料夾，換手機、重裝都從頭來。
 */
public class NotifyPermissionActivity extends Activity {
    private static final String PERMISSION = "android.permission.POST_NOTIFICATIONS";
    private static final String KEY_STARTED = "started";
    private static final long NO_DIALOG_MS = 1200; // 比這個快就回來、Android 也說不用再說明的，當作沒有跳出詢問

    private Messenger messenger;
    private long started;

    private static File mark(Context c) {
        return new File(c.getApplicationContext().getNoBackupFilesDir(), "notify-gave-up");
    }

    /** Android 已經不會再跳通知詢問了（要到系統設定才能打開） */
    static boolean gaveUp(Context c) {
        return mark(c).exists();
    }

    static void clearGaveUp(Context c) {
        try { mark(c).delete(); } catch (RuntimeException e) { /* 刪不掉就算了 */ }
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        messenger = getIntent().getParcelableExtra("messenger");
        if (messenger == null) { finish(); return; }
        if (saved != null) { started = saved.getLong(KEY_STARTED); return; } // 畫面被系統重建：等原本那次詢問的結果
        started = SystemClock.elapsedRealtime();
        requestPermissions(new String[]{PERMISSION}, 0);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putLong(KEY_STARTED, started);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        boolean on = DelegationService.notifyOn(this);
        for (int i = 0; i < permissions.length && i < results.length; i++) {
            if (PERMISSION.equals(permissions[i]) && results[i] == PackageManager.PERMISSION_GRANTED) on = true;
        }
        boolean interrupted = permissions.length == 0; // 詢問被打斷（沒有結果）：下次再問
        boolean noDialog = !on && !interrupted && SystemClock.elapsedRealtime() - started < NO_DIALOG_MS
                && !shouldShowRequestPermissionRationale(PERMISSION);
        File f = mark(this);
        try {
            if (noDialog) f.createNewFile(); else f.delete();
        } catch (IOException | RuntimeException e) {
            // 記不下來沒關係，下次再問一次而已
        }
        Bundle data = new Bundle();
        data.putInt(DelegationService.KEY_STATUS, on ? DelegationService.ALLOW : interrupted ? DelegationService.ASK : DelegationService.BLOCK);
        Message m = Message.obtain();
        m.setData(data);
        try { messenger.send(m); } catch (RemoteException e) { /* Chrome 不在了，不用回 */ }
        finish();
    }
}
