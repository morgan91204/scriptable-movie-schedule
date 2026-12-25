package org.json;

import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;

/** 測試用的替代品：Android 內建 org.json，一般的 Java 沒有。只寫 LiveCore 用到的方法，照 Android 的行為（真的那一份由模擬器測試涵蓋） */
public class JSONObject {
    public static final Object NULL = new Object() { @Override public String toString() { return "null"; } };
    final Map<String, Object> m = new LinkedHashMap<>();

    public JSONObject() { }
    public JSONObject(String s) throws JSONException { P p = new P(s); Object o = p.value(); if (!(o instanceof JSONObject)) throw new JSONException("不是物件"); m.putAll(((JSONObject) o).m); }

    public Iterator<String> keys() { return m.keySet().iterator(); }
    public JSONObject put(String k, Object v) throws JSONException { if (v == null) m.remove(k); else m.put(k, v); return this; }
    public Object opt(String k) { return m.get(k); }
    public JSONObject optJSONObject(String k) { Object o = m.get(k); return o instanceof JSONObject ? (JSONObject) o : null; }
    public JSONArray optJSONArray(String k) { Object o = m.get(k); return o instanceof JSONArray ? (JSONArray) o : null; }
    public String optString(String k) { Object o = m.get(k); return o == null ? "" : String.valueOf(o); }
    public boolean optBoolean(String k) { return Boolean.TRUE.equals(m.get(k)); }
    public int optInt(String k) { return (int) optLong(k); }
    public long optLong(String k) { Object o = m.get(k); return o instanceof Number ? ((Number) o).longValue() : 0; }
    private Object need(String k) throws JSONException { Object o = m.get(k); if (o == null) throw new JSONException("沒有 " + k); return o; }
    public String getString(String k) throws JSONException { return String.valueOf(need(k)); }
    public int getInt(String k) throws JSONException { Object o = need(k); if (!(o instanceof Number)) throw new JSONException("不是數字"); return ((Number) o).intValue(); }
    public JSONObject getJSONObject(String k) throws JSONException { Object o = need(k); if (!(o instanceof JSONObject)) throw new JSONException("不是物件"); return (JSONObject) o; }
    public JSONArray getJSONArray(String k) throws JSONException { Object o = need(k); if (!(o instanceof JSONArray)) throw new JSONException("不是陣列"); return (JSONArray) o; }
    @Override public String toString() { StringBuilder s = new StringBuilder("{"); for (Map.Entry<String, Object> e : m.entrySet()) s.append(s.length() > 1 ? "," : "").append(text(e.getKey())).append(':').append(text(e.getValue())); return s + "}"; }

    static String text(Object v) { return v instanceof String ? "\"" + ((String) v).replace("\\", "\\\\").replace("\"", "\\\"") + "\"" : String.valueOf(v); }

    private static class P {
        final String s; int i = 0;
        P(String s) { this.s = s; }
        char next() throws JSONException { while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++; if (i >= s.length()) throw new JSONException("斷掉了"); return s.charAt(i); }
        void eat(char c) throws JSONException { if (next() != c) throw new JSONException("格式不對"); i++; }
        String str() throws JSONException { eat('"'); StringBuilder o = new StringBuilder(); while (i < s.length() && s.charAt(i) != '"') { if (s.charAt(i) == '\\') i++; o.append(s.charAt(i++)); } if (i >= s.length()) throw new JSONException("斷掉了"); i++; return o.toString(); }
        Object value() throws JSONException {
            char c = next();
            if (c == '"') return str();
            if (c == '{') { JSONObject o = new JSONObject(); i++; if (next() == '}') { i++; return o; } while (true) { next(); String k = str(); eat(':'); o.m.put(k, value()); if (next() == ',') { i++; continue; } eat('}'); return o; } }
            if (c == '[') { JSONArray a = new JSONArray(); i++; if (next() == ']') { i++; return a; } while (true) { a.a.add(value()); if (next() == ',') { i++; continue; } eat(']'); return a; } }
            int f = i; while (i < s.length() && "-+.0123456789eEtrufalsn".indexOf(s.charAt(i)) >= 0) i++;
            String w = s.substring(f, i);
            if (w.equals("true")) return true; if (w.equals("false")) return false; if (w.equals("null")) return NULL;
            try { return Long.parseLong(w); } catch (NumberFormatException e) { throw new JSONException("看不懂 " + w); }
        }
    }
}
