import Capacitor
import UIKit

/// App 自己換新版網頁程式（規則在 LiveCore；網頁那一端是 web/shim.ts 的「手機 App 換新版」）。檢查由這裡自己做，網頁壞了也換得回來
@objc(LivePlugin)
class LivePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "LivePlugin"
    let jsName = "Live"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "ready", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "apply", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "check", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "os", returnType: CAPPluginReturnPromise)
    ]
    private static let wait = 20 // 開在前景幾秒還沒畫出來就算打不開

    static let core: LiveCore = {
        let own = Bundle.main.url(forResource: "live", withExtension: "json", subdirectory: "public").flatMap { try? Data(contentsOf: $0) }
        let home = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        return LiveCore(dir: home.appendingPathComponent("live", isDirectory: true), builtin: own, url: URL(string: "https://movietimetw.com/live/")!)
    }()

    private var timer: Timer?
    private var waited = 0

    override func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(front), name: UIApplication.didBecomeActiveNotification, object: nil)
        DispatchQueue.main.async { self.watch() }
    }

    @objc private func front() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { // 先讓首頁讀完
            guard UIApplication.shared.applicationState == .active else { return }
            DispatchQueue.global(qos: .utility).async {
                self.ask(force: false)
            }
        }
    }

    @discardableResult
    private func ask(force: Bool) -> String {
        Self.core.check(now: Date().timeIntervalSince1970, force: force) { state, v, percent in
            DispatchQueue.main.async { self.notifyListeners("progress", data: ["state": state, "v": v, "percent": percent]) }
        }
    }

    /// 新換上的版本：等它回報畫面出來了，太久沒有就退回去
    private func watch() {
        timer?.invalidate()
        waited = 0
        guard Self.core.trying else { return }
        timer = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] t in
            guard let self, Self.core.trying else { t.invalidate(); return }
            guard UIApplication.shared.applicationState == .active else { return }
            self.waited += 1
            if self.waited >= Self.wait { t.invalidate(); Self.core.fail(); self.reload() }
        }
    }

    private func reload() { (bridge?.viewController as? CAPBridgeViewController)?.loadWebView() }

    @objc func ready(_ call: CAPPluginCall) { call.resolve(["first": Self.core.ready(call.getString("v") ?? "")]) }

    /// 使用者在設定頁按「檢查更新」：馬上問一次，不管間隔
    @objc func check(_ call: CAPPluginCall) {
        DispatchQueue.global(qos: .userInitiated).async { call.resolve(["state": self.ask(force: true)]) }
    }

    /// 系統版本（意見回饋用）：iOS 26 起網頁自己讀到的停在 18，要問系統
    @objc func os(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["v": UIDevice.current.systemVersion]) }
    }

    /// 使用者按「現在換」
    @objc func apply(_ call: CAPPluginCall) {
        call.resolve()
        DispatchQueue.main.async {
            guard !Self.core.nextVersion.isEmpty else { return }
            Self.core.begin()
            self.watch()
            self.reload()
        }
    }
}

/// 網頁要的檔從哪裡讀：下載過新版的讀新版，其他讀 App 裡的
struct LiveRouter: Router {
    var basePath = ""
    func route(for path: String) -> String {
        let p = (path as NSString).pathExtension.isEmpty ? "/index.html" : path
        return LivePlugin.core.file(p) ?? basePath + p
    }
}
