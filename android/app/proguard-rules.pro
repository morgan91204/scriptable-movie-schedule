# 權限轉交（通知、位置）：Chrome 從外面呼叫這些類別，全部原樣保留，不讓 R8 合併或改名（保險用，體積只多一點）
-keep class com.movietimetw.app.** { *; }
-keep class com.google.androidbrowserhelper.** { *; }
-keep class androidx.browser.trusted.** { *; }
-keep class android.support.customtabs.trusted.** { *; }
