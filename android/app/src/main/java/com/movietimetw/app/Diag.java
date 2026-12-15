package com.movietimetw.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.pm.verify.domain.DomainVerificationManager;
import android.content.pm.verify.domain.DomainVerificationUserState;
import android.net.Uri;
import android.os.Build;

import com.google.androidbrowserhelper.trusted.SharedPreferencesTokenStore;

import java.util.List;

/**
 * 權限轉交的自我檢查（只有狀態代碼，沒有任何個人資料）：Chrome 有沒有來找 App、來問了什麼、Android 這邊查不查得到 App。
 * 開首頁時接在網址後面（?dg=…，見 Launcher.java），網頁的診斷行會帶出來（web/shim.ts 的 __diag），查問題用。
 */
final class Diag {
    private static final String PREFS = "diag";
    private static final String HOST = "movietimetw.com";

    private Diag() {}

    /** 記一次：c 服務被建立、k 問通知權限、r 要求跳通知詢問、e 問通知開了沒、n 交付通知、l 位置指令、x 其他指令 */
    static synchronized void hit(Context c, String key) {
        try {
            SharedPreferences p = c.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            p.edit().putInt(key, Math.min(p.getInt(key, 0) + 1, 999)).apply();
        } catch (RuntimeException e) { /* 記不到就算了 */ }
    }

    private static int flag(boolean b) { return b ? 1 : 0; }

    /** 例：c2k1r0e3n1l0x0-q1v1b1s1d2a1-N1L0g0t1-u35f0-s34（數到的是這次開啟「之前」的次數） */
    static String code(Context c) {
        StringBuilder s = new StringBuilder();
        try {
            SharedPreferences p = c.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            for (String k : new String[]{"c", "k", "r", "e", "n", "l", "x"}) s.append(k).append(p.getInt(k, 0));
        } catch (RuntimeException e) { s.append("E"); }
        s.append('-');
        try {
            PackageManager pm = c.getPackageManager();
            String me = c.getPackageName();
            Uri site = Uri.parse("https://" + HOST + "/");
            // q：不指定 App 去問「誰能開這個網址」，答案裡有沒有片刻（Chrome 找轉交對象就是這樣問的）
            boolean inList = false;
            List<ResolveInfo> all = pm.queryIntentActivities(new Intent(Intent.ACTION_VIEW, site), PackageManager.MATCH_ALL);
            for (ResolveInfo i : all) if (i.activityInfo != null && me.equals(i.activityInfo.packageName)) inList = true;
            s.append('q').append(flag(inList));
            // v：同一個問題、不加任何條件（Chrome 另一處是這樣問的）
            boolean inPlain = false;
            for (ResolveInfo i : pm.queryIntentActivities(new Intent(Intent.ACTION_VIEW, site), 0)) if (i.activityInfo != null && me.equals(i.activityInfo.packageName)) inPlain = true;
            s.append('v').append(flag(inPlain));
            // b：指定片刻、當成瀏覽器連結去問，有沒有畫面能接（Chrome 登記轉交對象前先這樣問）
            Intent b = new Intent(Intent.ACTION_VIEW, site).setPackage(me).addCategory(Intent.CATEGORY_BROWSABLE);
            s.append('b').append(flag(pm.resolveActivity(b, 0) != null));
            // s：轉交服務查不查得到
            Intent sv = new Intent("android.support.customtabs.trusted.TRUSTED_WEB_ACTIVITY_SERVICE").setPackage(me);
            s.append('s').append(flag(pm.resolveService(sv, PackageManager.MATCH_ALL) != null));
            // d：網址核可狀態（2 已驗證、1 使用者自己開的、0 沒有）；a：允許開啟支援的連結
            if (Build.VERSION.SDK_INT >= 31) {
                DomainVerificationManager dm = c.getSystemService(DomainVerificationManager.class);
                DomainVerificationUserState st = dm == null ? null : dm.getDomainVerificationUserState(me);
                Integer v = st == null ? null : st.getHostToStateMap().get(HOST);
                s.append('d').append(v == null ? 9 : v).append('a').append(st == null ? 9 : flag(st.isLinkHandlingAllowed()));
            }
        } catch (Exception e) { s.append("E"); }
        s.append('-');
        try {
            // N 通知開著、L 有位置權限、g 記過「Android 不再問通知」、t 記得是哪個瀏覽器開的
            s.append('N').append(flag(DelegationService.notifyOn(c)));
            s.append('L').append(flag(c.checkSelfPermission("android.permission.ACCESS_COARSE_LOCATION") == PackageManager.PERMISSION_GRANTED));
            s.append('g').append(flag(NotifyPermissionActivity.gaveUp(c)));
            s.append('t').append(flag(new SharedPreferencesTokenStore(c).load() != null));
        } catch (Exception e) { s.append("E"); }
        try {
            // u：這一版裝了幾分鐘（最多 999）；f：是不是全新安裝（不是更新上來的）
            android.content.pm.PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            long min = Math.max(0, (System.currentTimeMillis() - pi.lastUpdateTime) / 60000);
            s.append("-u").append(Math.min(min, 999)).append('f').append(flag(pi.firstInstallTime == pi.lastUpdateTime));
        } catch (Exception e) { s.append("-E"); }
        s.append("-s").append(Build.VERSION.SDK_INT);
        return s.toString();
    }
}
