package com.movietimetw.app;

import android.view.HapticFeedbackConstants;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** 觸覺回饋：轉東西時一格一格的「咔」（web/shim.ts 的 __tick）。照手機的「觸控震動」設定，不用權限 */
@CapacitorPlugin(name = "Haptic")
public class HapticPlugin extends Plugin {
    @PluginMethod
    public void tick(PluginCall call) {
        getActivity().runOnUiThread(() -> getBridge().getWebView().performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK));
        call.resolve();
    }
}
