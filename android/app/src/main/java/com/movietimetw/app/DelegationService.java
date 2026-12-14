package com.movietimetw.app;

import com.google.androidbrowserhelper.locationdelegation.LocationDelegationExtraCommandHandler;

/**
 * 網頁要權限時由 Chrome 轉交給 App，跳出 Android 內建的詢問：
 * 通知由上層的 DelegationService 處理，這裡再加上位置（「附近的影城」）。
 */
public class DelegationService extends com.google.androidbrowserhelper.trusted.DelegationService {
    public DelegationService() {
        registerExtraCommandHandler(new LocationDelegationExtraCommandHandler());
    }
}
