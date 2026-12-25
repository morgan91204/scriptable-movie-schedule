package com.movietimetw.app;

import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 手機設定的字級。WebView 自己會把所有文字直接放大，按鈕、框不跟著變，版面會壞掉：把它關掉，
 * 改由網頁讀系統的倍率、連版面一起調（web/shim.ts 的 __fs）。開機第一格畫面前就要知道，所以做成網頁可以馬上讀到的值（window.PkText），只有一個數字。
 */
@CapacitorPlugin(name = "TextSize")
public class TextSizePlugin extends Plugin {
    @Override
    public void load() { // 在網頁載入之前執行
        WebView w = getBridge().getWebView();
        w.getSettings().setTextZoom(100);
        w.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public float scale() { return getActivity().getResources().getConfiguration().fontScale; }
        }, "PkText");
    }
}
