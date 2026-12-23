import Capacitor
import UIKit

/// 觸覺回饋：轉東西時一格一格的「咔」（網頁那一端是 web/shim.ts 的 __tick）
@objc(HapticPlugin)
class HapticPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "HapticPlugin"
    let jsName = "Haptic"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "tick", returnType: CAPPluginReturnPromise)
    ]
    private var feedback: UIImpactFeedbackGenerator?

    @objc func tick(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let tap = self.feedback ?? UIImpactFeedbackGenerator(style: .rigid)
            self.feedback = tap
            tap.impactOccurred(intensity: 0.7)
            tap.prepare()
            call.resolve()
        }
    }
}
