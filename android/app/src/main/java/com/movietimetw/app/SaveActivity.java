package com.movietimetw.app;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.widget.Toast;

import androidx.annotation.RequiresApi;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;

/** 分享選單裡的「儲存到手機」：圖片存進相簿的「片刻」、其他檔案存進「下載」。沒有畫面，存完提示一行就關 */
public class SaveActivity extends Activity {
    interface Fill { void to(OutputStream o) throws IOException; }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        Intent i = getIntent();
        ArrayList<Uri> l = new ArrayList<>();
        if (Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) {
            ArrayList<Uri> m = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (m != null) l.addAll(m);
        } else {
            Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
            if (u != null) l.add(u);
        }
        boolean ok = !l.isEmpty() && Build.VERSION.SDK_INT >= 29, image = true;
        try {
            for (Uri u : l) {
                if (!ok || !(getPackageName() + ".fileprovider").equals(u.getAuthority())) { ok = false; break; } // 只存片刻自己產生的檔
                String type = getContentResolver().getType(u);
                if (type == null || !type.startsWith("image/")) image = false;
                put(this, nameOf(u), type, o -> {
                    try (InputStream in = getContentResolver().openInputStream(u)) {
                        byte[] b = new byte[65536];
                        for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
                    }
                });
            }
        } catch (IOException | RuntimeException e) {
            ok = false;
        }
        Toast.makeText(getApplicationContext(), !ok ? "沒有存成功，請再試一次" : image ? "已存到相簿" : "已存到「下載」", Toast.LENGTH_SHORT).show();
        finish();
    }

    private String nameOf(Uri u) {
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) return c.getString(0);
        }
        return "movietimetw";
    }

    @RequiresApi(29)
    static void put(Context c, String name, String type, Fill fill) throws IOException {
        boolean image = type != null && type.startsWith("image/");
        ContentResolver r = c.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        v.put(MediaStore.MediaColumns.MIME_TYPE, type == null || type.isEmpty() ? "application/octet-stream" : type);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, image ? Environment.DIRECTORY_PICTURES + "/片刻" : Environment.DIRECTORY_DOWNLOADS);
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri at = r.insert(image ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI : MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (at == null) throw new IOException("insert");
        try (OutputStream o = r.openOutputStream(at)) {
            if (o == null) throw new IOException("open");
            fill.to(o);
        } catch (IOException | RuntimeException e) {
            r.delete(at, null, null);
            throw e;
        }
        v.clear();
        v.put(MediaStore.MediaColumns.IS_PENDING, 0);
        r.update(at, v, null, null);
    }
}
