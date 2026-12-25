import AuthenticationServices
import Capacitor
import UIKit

/// App 的主畫面：多掛幾個自己寫的外掛：登入、加入行事曆、觸覺回饋、翻譯、底部頁籤列（網頁那一端是 web/shim.ts 的 capPlugin("SignIn")、capPlugin("CalendarSheet")、capPlugin("Haptic")），並顧好整頁的位置。
/// 網頁只捲裡面的 #root、整頁固定不動（src/ui.ts 的 html.boxed），所以整頁的位置除了打字時，永遠該是 0：
/// 鍵盤收起來、切回 App 之後沒有歸位的話，底部的頁籤列會浮在畫面中間，在這裡直接推回去
class MainViewController: CAPBridgeViewController {
    private var keyboardUp = false

    /// 決定這次用哪一版網頁程式（LivePlugin）；系統在網頁開始讀之前會來要這個
    override func router() -> Router {
        LivePlugin.core.begin()
        return LiveRouter()
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(LivePlugin())
        bridge?.registerPluginInstance(SignInPlugin())
        bridge?.registerPluginInstance(CalendarPlugin())
        bridge?.registerPluginInstance(HapticPlugin())
        bridge?.registerPluginInstance(TranslatePlugin())
        bridge?.registerPluginInstance(GlassTabsPlugin())
        matchBackground()
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(keyboardWillShow), name: UIResponder.keyboardWillShowNotification, object: nil)
        center.addObserver(self, selector: #selector(keyboardDidHide), name: UIResponder.keyboardDidHideNotification, object: nil)
        center.addObserver(self, selector: #selector(settle), name: UIApplication.didBecomeActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(statusBarTapped), name: .capacitorStatusBarTapped, object: nil)
    }

    /// 網頁後面的底色跟著深淺色走（跟開啟畫面同一個顏色）。capacitor.config.json 只能寫一個顏色（淺灰），
    /// iOS 26 起系統會拿它在狀態列後面畫一層漸層，深色模式就會看到一片灰。頂端的導覽列網頁自己有畫，系統那層也關掉
    private func matchBackground() {
        guard let web = webView, let color = UIColor(named: "LaunchBG") else { return }
        web.backgroundColor = color
        web.scrollView.backgroundColor = color
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) {
            web.scrollView.topEdgeEffect.isHidden = true
        }
        #endif
    }

    @objc private func keyboardWillShow() {
        keyboardUp = true
    }

    @objc private func keyboardDidHide() {
        keyboardUp = false
        settle()
    }

    /// 整頁推回原位（鍵盤開著、或兩指放大時不動）
    @objc private func settle() {
        guard !keyboardUp, let scroll = webView?.scrollView, scroll.zoomScale <= scroll.minimumZoomScale + 0.01, scroll.contentOffset != .zero else { return }
        scroll.setContentOffset(.zero, animated: false)
    }

    /// 點螢幕最上面的狀態列：回到頁面頂端（系統只會捲整頁，現在捲的是裡面的 #root，要自己來）
    @objc private func statusBarTapped() {
        webView?.evaluateJavaScript("window.__toTop&&window.__toTop()")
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
