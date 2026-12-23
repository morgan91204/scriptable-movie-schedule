import Capacitor
import EventKit
import EventKitUI
import UIKit

/// 加入行事曆：打開系統的「新增行程」畫面，內容先填好，由使用者自己按右上角加入（網頁那一端是 web/shim.ts 的 __calSheet）。
/// iOS 17 起這個畫面由系統開，不用行事曆權限、App 也讀不到行事曆；iOS 16 要先要整份行事曆的權限，所以不用，網頁那端改走行事曆檔
@objc(CalendarPlugin)
class CalendarPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "CalendarPlugin"
    let jsName = "CalendarSheet"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "add", returnType: CAPPluginReturnPromise)
    ]
    private var current: CAPPluginCall?

    @objc func add(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else {
            call.reject("old", "old")
            return
        }
        guard let title = call.getString("title"), !title.isEmpty,
              let start = call.getDouble("start"), let end = call.getDouble("end"), end > start else {
            call.reject("bad event", "failed")
            return
        }
        DispatchQueue.main.async {
            guard self.current == nil, let host = self.bridge?.viewController, host.presentedViewController == nil else {
                call.reject("busy", "busy")
                return
            }
            let store = EKEventStore()
            let event = EKEvent(eventStore: store)
            event.title = title
            event.startDate = Date(timeIntervalSince1970: start / 1000)
            event.endDate = Date(timeIntervalSince1970: end / 1000)
            event.timeZone = TimeZone(identifier: "Asia/Taipei")
            event.location = call.getString("location")
            event.notes = call.getString("notes")
            event.addAlarm(EKAlarm(relativeOffset: -30 * 60))

            let sheet = EKEventEditViewController()
            sheet.eventStore = store
            sheet.event = event
            sheet.editViewDelegate = self
            // 用往下滑關掉時系統不會通知我們，網頁會一直等：只能按左上角或右上角關
            sheet.isModalInPresentation = true
            self.current = call
            host.present(sheet, animated: true)
        }
    }
}

extension CalendarPlugin: EKEventEditViewDelegate {
    func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) {
        let call = current
        current = nil
        controller.dismiss(animated: true) {
            call?.resolve(["saved": action == .saved])
        }
    }
}
