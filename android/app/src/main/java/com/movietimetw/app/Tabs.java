package com.movietimetw.app;

import android.app.Activity;
import android.net.Uri;

import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsIntent;

/** 蓋在 App 上面的瀏覽器分頁：登入（Google 不讓 App 裡的網頁直接登入）、搬舊版留在瀏覽器裡的資料 */
final class Tabs {
    private Tabs() {}

    /** 打開了回傳 true。一定要指定瀏覽器：不指定的話，片刻自己的網址會被片刻自己接走 */
    static boolean open(Activity a, String url) {
        String browser = CustomTabsClient.getPackageName(a, null);
        if (browser == null) return false;
        try {
            CustomTabsIntent t = new CustomTabsIntent.Builder().setShowTitle(true).setShareState(CustomTabsIntent.SHARE_STATE_OFF).build();
            t.intent.setPackage(browser);
            t.launchUrl(a, Uri.parse(url));
            return true;
        } catch (RuntimeException e) {
            return false;
        }
    }
}
