import Capacitor
import SwiftUI
import Translation
import UIKit

/// 翻譯簡介：從畫面下方跳出 Apple 的翻譯面板，不用離開片刻（網頁那一端是 web/shim.ts 的 __translate）。
/// 這個面板 iOS 17.4 才有；比較舊的回 "old"，網頁那端照舊開 Google 翻譯的網頁
@objc(TranslatePlugin)
class TranslatePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "TranslatePlugin"
    let jsName = "Translate"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise)
    ]
    private var current: UIViewController?
    private var openedAt = Date.distantPast

    @objc func open(_ call: CAPPluginCall) {
        guard #available(iOS 17.4, *) else {
            call.reject("old", "old")
            return
        }
        guard let text = call.getString("text"), !text.isEmpty else {
            call.reject("no text", "failed")
            return
        }
        DispatchQueue.main.async {
            guard let host = self.bridge?.viewController else {
                call.reject("no view", "failed")
                return
            }
            // 連點兩下、面板還開著：當作已經開了，不要再開一個，也不要退回網頁
            if host.presentedViewController != nil || Date().timeIntervalSince(self.openedAt) < 1 {
                call.resolve()
                return
            }
            self.openedAt = Date()
            self.close()
            // 翻譯面板只能從 SwiftUI 開：在畫面中間放一個看不見的小點當起點（iPad 的面板會指著它）
            let anchor = UIHostingController(rootView: TranslateAnchor(text: text) { [weak self] in self?.close() })
            anchor.view.backgroundColor = .clear
            anchor.view.isUserInteractionEnabled = false
            anchor.view.frame = CGRect(x: host.view.bounds.midX, y: host.view.bounds.midY, width: 1, height: 1)
            anchor.view.autoresizingMask = [.flexibleLeftMargin, .flexibleRightMargin, .flexibleTopMargin, .flexibleBottomMargin]
            host.addChild(anchor)
            host.view.addSubview(anchor.view)
            anchor.didMove(toParent: host)
            self.current = anchor
            call.resolve()
        }
    }

    private func close() {
        guard let old = current else { return }
        current = nil
        old.willMove(toParent: nil)
        old.view.removeFromSuperview()
        old.removeFromParent()
    }
}

@available(iOS 17.4, *)
private struct TranslateAnchor: View {
    let text: String
    let done: () -> Void
    @State private var shown = false

    var body: some View {
        Color.clear
            .translationPresentation(isPresented: $shown, text: text)
            .onAppear { shown = true }
            .onChange(of: shown) { _, now in if !now { done() } }
    }
}
