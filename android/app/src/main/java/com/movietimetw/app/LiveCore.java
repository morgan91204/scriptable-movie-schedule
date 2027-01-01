package com.movietimetw.app;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * App 自己換新版網頁程式的規則（不碰 Android 的東西，test/live.mjs 可以單獨測；iOS 的 LiveCore.swift 是同一套，改一邊要改另一邊）。
 * 站長按「放給手機 App」後，網站的 /live/latest.json 會列出那一版的每個檔和指紋（sha256）；App 只下載跟自己內建那一份不同的檔，下次打開才換上。
 * 換上的版本沒有在時限內回報「畫面出來了」（ready）就退回上一個能用的版本，而且不再裝那一版。
 */
class LiveCore {
    /** 這個外殼有哪些原生功能：加了網頁一定要用到的原生功能時加一，ios-app/live-need.json 也跟著改，舊的 App 就不會拿到它跑不動的程式 */
    static final int LEVEL = 1;
    static final int TRIES = 3; // 連續打開幾次都沒撐到畫面出來就算壞掉（每次都在時限前就被關掉）
    static final long EVERY = 600_000L; // 多久才再問一次有沒有新版
    private static final long MAX = 12L << 20;
    private static final Pattern VER = Pattern.compile("20\\d\\d\\.\\d\\d\\.\\d\\d-\\d{4}");
    private static final Pattern PATH = Pattern.compile("/[\\w-]+(\\.[\\w-]+)*\\.[a-z0-9]+");
    private static final Pattern HASH = Pattern.compile("[0-9a-f]{64}");

    interface Progress { void at(String state, String v, int percent); }

    private final File dir;
    private final String base; // 內建那一份的版本
    private final boolean hold; // 測試版（從 wip/ 分支建的，內建的 live.json 有 hold）：裡面有正式站還沒有的功能，不換成正式站放出的程式
    private final Map<String, String> own = new HashMap<>(); // 內建那一份：路徑 → 指紋
    private final String url;
    private JSONObject st = new JSONObject();
    private volatile Map<String, String> map = new HashMap<>(); // 現在用的：路徑 → 檔案位置（只有跟內建不同的）
    private boolean busy = false;

    /** builtin = 打包在 App 裡的 live.json；url = 網站放新版的地方（結尾有 /） */
    LiveCore(File dir, String builtin, String url) {
        this.dir = dir;
        this.url = url;
        String b = "";
        boolean h = false;
        try {
            JSONObject o = new JSONObject(builtin), f = o.getJSONObject("files");
            for (Iterator<String> i = f.keys(); i.hasNext(); ) { String p = i.next(); own.put(p, f.getJSONArray(p).getString(0)); }
            b = o.getString("v");
            h = o.optBoolean("hold");
        } catch (Exception e) { b = ""; } // 沒有清單就永遠用內建的
        base = b;
        hold = h;
    }

    /** App 打開（或畫面重建）時決定用哪一版。要在網頁開始讀之前呼叫 */
    synchronized void begin() {
        try { st = new JSONObject(new String(read(new File(dir, "state.json")), StandardCharsets.UTF_8)); } catch (Exception e) { st = new JSONObject(); }
        // App 本身更新過：以前下載的都作廢，用新的內建那一份
        if (!base.equals(st.optString("base"))) { wipe(); st = new JSONObject(); put("base", base); }
        JSONObject next = st.optJSONObject("next");
        if (next != null) {
            if (st.optBoolean("ok")) put("prev", st.opt("cur"));
            put("cur", next.optString("v").isEmpty() ? null : next); // 沒有版本號 = 收回，回到內建的
            put("next", null);
            put("ok", st.optJSONObject("cur") == null);
            put("tries", 0);
            put("told", false);
        }
        JSONObject cur = st.optJSONObject("cur");
        if (cur != null && !st.optBoolean("ok")) {
            if (st.optInt("tries") >= TRIES) drop(); else put("tries", st.optInt("tries") + 1);
        }
        // 檔案少了、壞了：退回內建的（不算那一版的錯，之後可以再下載）
        if (st.optJSONObject("cur") != null && !whole(st.optJSONObject("cur"))) { put("cur", null); put("ok", true); }
        use();
        if (!busy) clean(); // 正在下載的不要刪
        save();
    }

    /** 網頁要的檔有沒有下載過的新版；沒有回 null（用內建的） */
    String file(String path) { return map.get(path); }

    /** 現在這一版是下載來的、還沒確認能用 */
    synchronized boolean trying() { return st.optJSONObject("cur") != null && !st.optBoolean("ok"); }

    /** 畫面出來了：這一版能用。回傳「剛換成新版、第一次打開」 */
    synchronized boolean ready(String v) {
        put("seen", v);
        JSONObject cur = st.optJSONObject("cur");
        if (cur != null && !cur.optString("v").equals(v)) { save(); return false; } // 換版前的那一頁還在回報
        put("ok", true);
        boolean first = cur != null && !st.optBoolean("told");
        put("told", true);
        save();
        return first;
    }

    /** 這一版打不開：退回上一個能用的，不再裝它。呼叫的人接著重新載入 */
    synchronized void fail() {
        if (!trying()) return;
        drop();
        if (st.optJSONObject("cur") != null && !whole(st.optJSONObject("cur"))) put("cur", null);
        use();
        save();
    }

    private void drop() {
        JSONArray bad = st.optJSONArray("bad");
        if (bad == null) bad = new JSONArray();
        bad.put(st.optJSONObject("cur").optString("v"));
        put("bad", bad);
        put("cur", st.opt("prev"));
        put("prev", null);
        put("ok", true); // prev 一定是用過、能用的
        put("told", true);
    }

    synchronized String nextVersion() { JSONObject n = st.optJSONObject("next"); return n == null ? "" : n.optString("v"); }

    /**
     * 問一次有沒有新版，有就下載好等下次打開。會連線，不可以在畫面的執行緒呼叫。force = 使用者自己按的，不管間隔。
     * 回傳：next 新版下載好了、latest 沒有新的、back 下次打開換回內建的、app 要先更新 App、busy 正在下載、wait 還沒到間隔、fail 沒成功
     */
    String check(long now, boolean force, Progress tell) {
        synchronized (this) {
            if (hold) return "latest";
            if (busy) return "busy";
            if (base.isEmpty()) return "app";
            long at = st.optLong("at");
            if (!force && at <= now && now - at < EVERY) return "wait";
            busy = true;
            put("at", now); // 失敗也等下一次（EVERY），不連續重試
            save();
        }
        String v = "";
        boolean told = false;
        try {
            JSONObject m = new JSONObject(new String(get(url + "latest.json", 200_000, null), StandardCharsets.UTF_8));
            v = m.getString("v");
            if (!VER.matcher(v).matches()) return "fail";
            if (m.getJSONObject("need").getInt("android") > LEVEL) return "app";
            JSONObject files = m.getJSONObject("files"), rel = new JSONObject(), diff = new JSONObject();
            Map<String, Integer> todo = new HashMap<>();
            long total = 0;
            boolean recall = v.compareTo(base) <= 0; // 放出的比內建的舊（收回，或 App 本身比較新）：用內建的
            if (!recall) for (Iterator<String> i = files.keys(); i.hasNext(); ) {
                String p = i.next(), h = files.getJSONArray(p).getString(0);
                int n = files.getJSONArray(p).getInt(1);
                if (!PATH.matcher(p).matches() || !HASH.matcher(h).matches() || n <= 0 || n > MAX) throw new IOException("清單的格式不對");
                if (h.equals(own.get(p))) continue;
                String name = h + p.substring(p.lastIndexOf('.'));
                diff.put(p, name);
                if (!h.equals(hash(new File(dir, name))) && todo.put(name, n) == null) total += n;
            }
            synchronized (this) {
                JSONObject cur = st.optJSONObject("cur"), next = st.optJSONObject("next");
                String now1 = cur == null ? "" : cur.optString("v"), want = recall ? "" : v;
                if (want.equals(next == null ? now1 : next.optString("v"))) { // 已經是（或已經下載好）這一版
                    if (next == null) return "latest";
                    if (want.isEmpty()) return "back";
                    if (force) tell.at("done", v, 100); // 早就下載好了：讓畫面再放一次「現在換」
                    return "next";
                }
                if (want.equals(now1)) { put("next", null); save(); return "latest"; } // 下載好還沒換上就收回了
                if (recall) { put("next", new JSONObject().put("v", "").put("files", new JSONObject())); save(); return "back"; }
                JSONArray bad = st.optJSONArray("bad");
                for (int i = 0; bad != null && i < bad.length(); i++) if (v.equals(bad.optString(i))) return "latest"; // 這台裝過、打不開
            }
            if (total > MAX * 2) throw new IOException("太大");
            final String ver = v;
            final long all = Math.max(1, total);
            final long[] done = { 0 };
            final int[] last = { 0 };
            told = true;
            tell.at("load", v, 0);
            dir.mkdirs();
            for (Map.Entry<String, Integer> e : todo.entrySet()) {
                byte[] b = get(url + e.getKey(), e.getValue(), n -> {
                    done[0] += n;
                    int pc = (int) Math.min(99, done[0] * 100 / all);
                    if (pc > last[0]) { last[0] = pc; tell.at("load", ver, pc); }
                });
                if (b.length != e.getValue() || !e.getKey().startsWith(sha(b))) throw new IOException("檔案內容不對：" + e.getKey());
                write(new File(dir, e.getKey()), b);
            }
            rel.put("v", v).put("files", diff);
            synchronized (this) { put("next", rel); save(); }
            tell.at("done", v, 100);
            return "next";
        } catch (Exception e) {
            if (told) tell.at("fail", v, 0);
            return "fail";
        } finally {
            synchronized (this) { busy = false; }
        }
    }

    // ── 檔案 ──
    private void use() {
        Map<String, String> m = new HashMap<>();
        JSONObject cur = st.optJSONObject("cur"), f = cur == null ? null : cur.optJSONObject("files");
        if (f != null) for (Iterator<String> i = f.keys(); i.hasNext(); ) { String p = i.next(); m.put(p, new File(dir, f.optString(p)).getPath()); }
        map = m;
    }

    private boolean whole(JSONObject rel) {
        JSONObject f = rel.optJSONObject("files");
        if (f == null) return false;
        for (Iterator<String> i = f.keys(); i.hasNext(); ) {
            String name = f.optString(i.next()), h = hash(new File(dir, name));
            if (h.isEmpty() || !name.startsWith(h)) return false;
        }
        return true;
    }

    /** 沒有哪一版在用的檔刪掉 */
    private void clean() {
        Set<String> keep = new HashSet<>();
        keep.add("state.json");
        for (String k : new String[] { "cur", "prev", "next" }) {
            JSONObject r = st.optJSONObject(k), f = r == null ? null : r.optJSONObject("files");
            if (f != null) for (Iterator<String> i = f.keys(); i.hasNext(); ) keep.add(f.optString(i.next()));
        }
        File[] all = dir.listFiles();
        if (all != null) for (File f : all) if (!keep.contains(f.getName())) f.delete();
    }

    private void wipe() { File[] all = dir.listFiles(); if (all != null) for (File f : all) f.delete(); }

    private void put(String k, Object v) { try { st.put(k, v == null ? JSONObject.NULL : v); } catch (JSONException e) { throw new IllegalStateException(e); } }

    private void save() { try { dir.mkdirs(); write(new File(dir, "state.json"), st.toString().getBytes(StandardCharsets.UTF_8)); } catch (IOException ignored) { } }

    /** 先寫到旁邊再換過去：寫到一半斷電不會留下半個檔 */
    private static void write(File f, byte[] b) throws IOException {
        File t = new File(f.getPath() + ".tmp");
        try (FileOutputStream o = new FileOutputStream(t)) { o.write(b); o.getFD().sync(); }
        if (!t.renameTo(f)) throw new IOException("存不進去");
    }

    private static byte[] read(File f) throws IOException { try (InputStream i = new FileInputStream(f)) { return all(i, MAX, null); } }

    private interface Got { void bytes(int n); }

    private static byte[] all(InputStream i, long max, Got got) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[32768];
        for (int n; (n = i.read(b)) > 0; ) {
            o.write(b, 0, n);
            if (o.size() > max) throw new IOException("太大");
            if (got != null) got.bytes(n);
        }
        return o.toByteArray();
    }

    private static byte[] get(String u, long max, Got got) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(20000);
        c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
            try (InputStream i = c.getInputStream()) { return all(i, max, got); }
        } finally { c.disconnect(); }
    }

    private static String hash(File f) { try { return sha(read(f)); } catch (IOException e) { return ""; } }

    private static String sha(byte[] b) {
        try {
            StringBuilder s = new StringBuilder();
            for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(Character.forDigit((x >> 4) & 15, 16)).append(Character.forDigit(x & 15, 16));
            return s.toString();
        } catch (java.security.NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
}
