package com.movietimetw.app;

import android.content.ClipData;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.ArrayList;

/**
 * 分享：App 裡的網頁沒有瀏覽器的分享功能（navigator.share），改開 Android 的分享選單。
 * send { text, files: [{ name, type, data(base64) }] }；save = 直接存到手機（圖片進相簿、其他進「下載」）。
 * 分享檔案時選單上多一個「儲存到手機」（SaveActivity）：Android 的分享選單沒有這一項
 */
@CapacitorPlugin(name = "ShareOut")
public class SharePlugin extends Plugin {
    private static final int MAX = 12;

    @PluginMethod
    public void send(PluginCall call) {
        try {
            String text = call.getString("text", ""), mime = "";
            JSArray files = call.getArray("files", new JSArray());
            ArrayList<Uri> uris = new ArrayList<>();
            File dir = new File(getContext().getCacheDir(), "share");
            sweep(dir);
            for (int i = 0; i < files.length() && i < MAX; i++) {
                JSONObject f = files.getJSONObject(i);
                String name = safe(f.optString("name")), type = f.optString("type", "application/octet-stream");
                File box = new File(dir, System.currentTimeMillis() + "-" + i); // 各自一個資料夾：檔名照原本的，同名的不會互相蓋掉
                if (!box.mkdirs()) throw new IOException("mkdir");
                File out = new File(box, name);
                try (FileOutputStream o = new FileOutputStream(out)) { o.write(Base64.decode(f.getString("data"), Base64.DEFAULT)); }
                uris.add(FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", out));
                mime = mime.isEmpty() || mime.equals(type) ? type : "*/*";
            }
            if (uris.isEmpty() && text.isEmpty()) { call.reject("nothing", "failed"); return; }
            Intent i = new Intent(uris.size() > 1 ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND);
            i.setType(uris.isEmpty() ? "text/plain" : mime);
            if (!text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
            if (uris.size() > 1) i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
            else if (uris.size() == 1) i.putExtra(Intent.EXTRA_STREAM, uris.get(0));
            if (!uris.isEmpty()) {
                ClipData c = ClipData.newRawUri("", uris.get(0));
                for (int k = 1; k < uris.size(); k++) c.addItem(new ClipData.Item(uris.get(k)));
                i.setClipData(c);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            }
            Intent menu = Intent.createChooser(i, null);
            if (!uris.isEmpty() && Build.VERSION.SDK_INT >= 29) {
                Intent s = new Intent(i).setComponent(new ComponentName(getContext(), SaveActivity.class));
                menu.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{s});
            }
            getActivity().runOnUiThread(() -> {
                try { getActivity().startActivity(menu); call.resolve(); } catch (RuntimeException e) { call.reject("open", "failed"); }
            });
        } catch (JSONException | IOException | IllegalArgumentException e) {
            call.reject("files", "failed");
        }
    }

    @PluginMethod
    public void save(PluginCall call) {
        if (Build.VERSION.SDK_INT < 29) { call.reject("old", "old"); return; } // 舊版要整個儲存空間的權限：不要，網頁那端改開分享選單
        try {
            JSArray files = call.getArray("files", new JSArray());
            for (int i = 0; i < files.length() && i < MAX; i++) {
                JSONObject f = files.getJSONObject(i);
                byte[] b = Base64.decode(f.getString("data"), Base64.DEFAULT);
                SaveActivity.put(getContext(), safe(f.optString("name")), f.optString("type"), o -> o.write(b));
            }
            call.resolve(new JSObject());
        } catch (JSONException | IOException | RuntimeException e) {
            call.reject("save", "failed");
        }
    }

    private static String safe(String name) {
        String s = name.replaceAll("[\\\\/:*?\"<>|\\x00-\\x1f]", "").replaceAll("^\\.+", "");
        return s.isEmpty() ? "movietimetw" : s.length() > 80 ? s.substring(s.length() - 80) : s;
    }

    /** 一小時以前分享過的暫存檔清掉 */
    private static void sweep(File dir) {
        File[] old = dir.listFiles();
        if (old == null) return;
        for (File d : old) {
            if (System.currentTimeMillis() - d.lastModified() < 3600e3) continue;
            File[] in = d.listFiles();
            if (in != null) for (File f : in) f.delete();
            d.delete();
        }
    }
}
