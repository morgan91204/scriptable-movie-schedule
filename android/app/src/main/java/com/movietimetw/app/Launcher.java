package com.movietimetw.app;

import android.net.Uri;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/**
 * 啟動畫面：跟套件的 LauncherActivity 一樣，只多一件事——開首頁（網址帶 ?av= 的那一個）時再接上自我檢查的代碼 ?dg=。
 * 從分享連結開進來的網址原樣不動。桌面圖示還是指向原本的名稱（AndroidManifest 的 activity-alias）。
 */
public class Launcher extends LauncherActivity {
    @Override
    protected Uri getLaunchingUrl() {
        Uri u = super.getLaunchingUrl();
        try {
            if (u != null && u.getQueryParameter("av") != null && u.getQueryParameter("dg") == null) {
                return u.buildUpon().appendQueryParameter("dg", Diag.code(this)).build();
            }
        } catch (RuntimeException e) { /* 接不上就用原本的網址 */ }
        return u;
    }
}
