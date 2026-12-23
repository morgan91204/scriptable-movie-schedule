import AuthenticationServices
import Capacitor
import UIKit

/// App 的主畫面：多掛幾個自己寫的外掛：登入、加入行事曆、觸覺回饋（網頁那一端是 web/shim.ts 的 capPlugin("SignIn")、capPlugin("CalendarSheet")、capPlugin("Haptic")）
class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(SignInPlugin())
        bridge?.registerPluginInstance(CalendarPlugin())
        bridge?.registerPluginInstance(HapticPlugin())
    }
}

/// 登入：web = 系統登入視窗（Google 不讓 App 裡的網頁直接登入）；apple = 原生的「用 Apple 登入」。
/// 只負責把身分憑證交給網頁，驗證由伺服器做（web/push.js 的 identity）。使用者自己關掉視窗時，錯誤代碼是 "cancel"
@objc(SignInPlugin)
class SignInPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "SignInPlugin"
    let jsName = "SignIn"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "web", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "apple", returnType: CAPPluginReturnPromise)
    ]
    private static let scheme = "com.movietimetw.app"
    private var webSession: ASWebAuthenticationSession?
    private var appleCall: CAPPluginCall?
    private var appleController: ASAuthorizationController?

    @objc func web(_ call: CAPPluginCall) {
        guard let text = call.getString("url"), let url = URL(string: text), url.scheme == "https", url.host == "accounts.google.com" else {
            call.reject("bad url")
            return
        }
        DispatchQueue.main.async {
            self.webSession?.cancel()
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: Self.scheme) { [weak self] back, error in
                self?.webSession = nil
                if let back = back {
                    call.resolve(["url": back.absoluteString])
                } else if (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin {
                    call.reject("cancel", "cancel")
                } else {
                    call.reject("failed", "failed", error)
                }
            }
            session.presentationContextProvider = self
            self.webSession = session
            if !session.start() {
                self.webSession = nil
                call.reject("failed", "failed")
            }
        }
    }

    @objc func apple(_ call: CAPPluginCall) {
        guard let nonce = call.getString("nonce"), !nonce.isEmpty else {
            call.reject("no nonce")
            return
        }
        DispatchQueue.main.async {
            if self.appleCall != nil {
                call.reject("busy", "busy")
                return
            }
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.fullName, .email]
            request.nonce = nonce
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            self.appleCall = call
            self.appleController = controller
            controller.performRequests()
        }
    }

    private func finishApple() -> CAPPluginCall? {
        let call = appleCall
        appleCall = nil
        appleController = nil
        return call
    }
}

extension SignInPlugin: ASAuthorizationControllerDelegate {
    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        let call = finishApple()
        guard let id = authorization.credential as? ASAuthorizationAppleIDCredential,
              let data = id.identityToken, let token = String(data: data, encoding: .utf8) else {
            call?.reject("failed", "failed")
            return
        }
        // 名字只有第一次登入時才會給
        var name = ""
        if let parts = id.fullName { name = PersonNameComponentsFormatter().string(from: parts) }
        let code = id.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? ""
        call?.resolve(["idToken": token, "code": code, "name": name])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let call = finishApple()
        if (error as? ASAuthorizationError)?.code == .canceled {
            call?.reject("cancel", "cancel")
        } else {
            call?.reject("failed", "failed", error)
        }
    }
}

extension SignInPlugin: ASWebAuthenticationPresentationContextProviding, ASAuthorizationControllerPresentationContextProviding {
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        return bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }
}
