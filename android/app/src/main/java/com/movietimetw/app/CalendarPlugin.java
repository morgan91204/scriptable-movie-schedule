package com.movietimetw.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.provider.CalendarContract;

import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Locale;
import java.util.TimeZone;

/**
 * 加入行事曆：網頁上「Google 日曆」的連結（src/main.tsx 的 googleCalUrl）改開手機行事曆 App 的「新增活動」畫面，內容先填好，
 * 由使用者自己按儲存。不用行事曆權限。手機沒有行事曆 App 時照舊用瀏覽器開
 */
@CapacitorPlugin(name = "CalendarLink")
public class CalendarPlugin extends Plugin {
    @Override
    public Boolean shouldOverrideLoad(Uri u) {
        if (!"calendar.google.com".equals(u.getHost()) || !"/calendar/render".equals(u.getPath())) return null;
        String text = u.getQueryParameter("text"), dates = u.getQueryParameter("dates");
        if (text == null || dates == null) return null;
        String[] at = dates.split("/");
        if (at.length != 2) return null;
        try {
            SimpleDateFormat f = new SimpleDateFormat("yyyyMMdd'T'HHmmss'Z'", Locale.US);
            f.setTimeZone(TimeZone.getTimeZone("UTC"));
            Intent i = new Intent(Intent.ACTION_INSERT)
                .setDataAndType(CalendarContract.Events.CONTENT_URI, "vnd.android.cursor.dir/event")
                .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, f.parse(at[0]).getTime())
                .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, f.parse(at[1]).getTime())
                .putExtra(CalendarContract.Events.TITLE, text)
                .putExtra(CalendarContract.Events.EVENT_LOCATION, u.getQueryParameter("location"))
                .putExtra(CalendarContract.Events.DESCRIPTION, u.getQueryParameter("details"));
            getActivity().startActivity(i);
            return true;
        } catch (ParseException | ActivityNotFoundException | SecurityException e) {
            return null;
        }
    }
}
