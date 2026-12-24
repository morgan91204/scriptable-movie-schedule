package com.movietimetw.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 翻譯簡介：把文字交給手機上的「Google 翻譯」App，它會在片刻上面開一個小視窗（跟選字後按「翻譯」同一個）。
 * 沒裝就回 "none"，網頁那一端（web/shim.ts 的 __translate）照舊開 Google 翻譯的網頁
 */
@CapacitorPlugin(name = "Translate")
public class TranslatePlugin extends Plugin {
    @PluginMethod
    public void open(PluginCall call) {
        String text = call.getString("text", "");
        if (text == null || text.isEmpty()) { call.reject("no text", "failed"); return; }
        try {
            getActivity().startActivity(new Intent(Intent.ACTION_PROCESS_TEXT)
                .setPackage("com.google.android.apps.translate")
                .setType("text/plain")
                .putExtra(Intent.EXTRA_PROCESS_TEXT, text)
                .putExtra(Intent.EXTRA_PROCESS_TEXT_READONLY, true));
            call.resolve();
        } catch (ActivityNotFoundException | SecurityException e) {
            call.reject("none", "none");
        }
    }
}
