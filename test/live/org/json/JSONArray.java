package org.json;

import java.util.ArrayList;
import java.util.List;

/** 測試用的替代品（見 JSONObject） */
public class JSONArray {
    final List<Object> a = new ArrayList<>();
    public JSONArray put(Object v) { a.add(v); return this; }
    public int length() { return a.size(); }
    public String optString(int i) { return i < a.size() ? String.valueOf(a.get(i)) : ""; }
    public String getString(int i) throws JSONException { if (i >= a.size()) throw new JSONException("沒有第 " + i + " 個"); return String.valueOf(a.get(i)); }
    public int getInt(int i) throws JSONException { if (i >= a.size() || !(a.get(i) instanceof Number)) throw new JSONException("不是數字"); return ((Number) a.get(i)).intValue(); }
    @Override public String toString() { StringBuilder s = new StringBuilder("["); for (Object v : a) s.append(s.length() > 1 ? "," : "").append(JSONObject.text(v)); return s + "]"; }
}
