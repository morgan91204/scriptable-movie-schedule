import Capacitor
import UIKit
import WebKit

/// 底部頁籤列用系統自己的（iOS 26 起的玻璃樣式；玻璃、滑動、選取的動畫都是 UITabBar 內建的）。
/// 網頁照舊畫自己的那一條，只是變透明（src/ui.ts 的 html.ntab）：要不要出現、選到哪一格、紅點、大頭貼、主題色都由網頁說了算（web/shim.ts 的 GlassTabs），
/// 這裡只負責顯示，點了就告訴網頁點了哪一格。iOS 26 以前的系統不啟用，看到的還是網頁那一條
@objc(GlassTabsPlugin)
class GlassTabsPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "GlassTabsPlugin"
    let jsName = "GlassTabs"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)
    ]
    private static let symbols = ["home": "house.fill", "movies": "film.fill", "cinemas": "building.2.fill", "shows": "tv.fill", "activity": "person.2.fill", "me": "person.crop.circle.fill", "settings": "gearshape.fill"]
    private static let faceSize: CGFloat = 27

    private var bar: GlassTabBar?
    private var ids: [String] = []
    private var shown = false
    private var faceKey = ""
    private var photos: [String: UIImage] = [:]

    /// 網頁一開始就要知道這台有沒有系統頁籤列，才不會先閃一下自己畫的那一條
    override func load() {
        guard #available(iOS 26.0, *) else { return }
        let script = WKUserScript(source: "window.__ntab=1", injectionTime: .atDocumentStart, forMainFrameOnly: true)
        bridge?.webView?.configuration.userContentController.addUserScript(script)
    }

    /// 網頁把現在該有的樣子整份傳過來：show、active、tint（#rrggbb）、items [{id, label, dot}]、face（自己的大頭貼，沒登入就沒有）
    @objc func set(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard #available(iOS 26.0, *), let host = self.bridge?.viewController?.view else {
                call.reject("unsupported")
                return
            }
            let bar = self.bar ?? self.make(in: host)
            if call.getBool("show") ?? false {
                self.update(bar, call)
                self.show(true, bar)
            } else {
                self.show(false, bar)
            }
            call.resolve()
        }
    }

    private func make(in host: UIView) -> GlassTabBar {
        let bar = GlassTabBar()
        bar.delegate = self
        bar.alpha = 0
        bar.isHidden = true
        bar.translatesAutoresizingMaskIntoConstraints = false
        host.addSubview(bar)
        NSLayoutConstraint.activate([
            bar.leadingAnchor.constraint(equalTo: host.leadingAnchor),
            bar.trailingAnchor.constraint(equalTo: host.trailingAnchor),
            bar.bottomAnchor.constraint(equalTo: host.bottomAnchor)
        ])
        self.bar = bar
        return bar
    }

    private func update(_ bar: GlassTabBar, _ call: CAPPluginCall) {
        let list = (call.getArray("items") ?? []).compactMap { $0 as? JSObject }
        let next = list.compactMap { $0["id"] as? String }
        if next != ids {
            ids = next
            faceKey = ""
            bar.setItems(list.enumerated().map { index, item in
                let id = item["id"] as? String ?? ""
                return UITabBarItem(title: item["label"] as? String, image: UIImage(systemName: Self.symbols[id] ?? "circle.fill"), tag: index)
            }, animated: false)
        }
        for (index, item) in list.enumerated() {
            guard let tab = bar.items?[index] else { continue }
            mark(tab, (item["dot"] as? Bool) ?? false)
        }
        if let tint = Self.color(call.getString("tint")), tint != bar.tintColor { bar.tintColor = tint }
        if let index = ids.firstIndex(of: call.getString("active") ?? ""), let tab = bar.items?[index], bar.selectedItem !== tab { bar.selectedItem = tab }
        if let index = ids.firstIndex(of: "me"), let tab = bar.items?[index] { face(tab, call.getObject("face")) }
    }

    /// 小紅點：系統只有帶字的紅圈，用一個紅色的「●」、圈本身透明
    private func mark(_ tab: UITabBarItem, _ on: Bool) {
        guard (tab.badgeValue != nil) != on else { return }
        tab.badgeColor = .clear
        for state in [UIControl.State.normal, .selected] {
            tab.setBadgeTextAttributes([.foregroundColor: UIColor.systemRed, .font: UIFont.systemFont(ofSize: 11)], for: state)
        }
        tab.badgeValue = on ? "●" : nil
        tab.accessibilityValue = on ? "有新內容" : nil
    }

    private func show(_ on: Bool, _ bar: GlassTabBar) {
        guard on != shown else { return }
        shown = on
        if on { bar.isHidden = false }
        bar.isUserInteractionEnabled = on
        UIView.animate(withDuration: on ? 0.2 : 0.12, delay: 0, options: [.beginFromCurrentState, .allowUserInteraction], animations: { bar.alpha = on ? 1 : 0 }, completion: { _ in
            if !self.shown { bar.isHidden = true }
        })
    }

    // MARK: 大頭貼

    /// face：text（表情符號或第一個字）、back（底色）、ink（字的顏色）、photo（照片網址，可沒有）、ring（會員外框）
    private func face(_ tab: UITabBarItem, _ spec: JSObject?) {
        guard let spec = spec else {
            if faceKey != "none" {
                faceKey = "none"
                tab.image = UIImage(systemName: Self.symbols["me"] ?? "person.fill")
                tab.selectedImage = tab.image
            }
            return
        }
        let text = spec["text"] as? String ?? "", photo = spec["photo"] as? String ?? "", ring = spec["ring"] as? Bool ?? false
        let back = spec["back"] as? String ?? "", ink = spec["ink"] as? String ?? ""
        let key = [text, photo, ring ? "1" : "0", back, ink].joined(separator: "|")
        guard key != faceKey else { return }
        faceKey = key
        let draw = { [weak tab] (picture: UIImage?, word: String) in
            let image = Self.drawFace(text: word, back: Self.color(back) ?? .systemGray, ink: Self.color(ink) ?? .white, photo: picture, ring: ring)
            tab?.image = image
            tab?.selectedImage = image
        }
        if let picture = photos[photo] { draw(picture, ""); return }
        guard let url = Self.photoURL(photo) else { draw(nil, text); return }
        // 跟網頁的頭像一樣：照片下載時先放素色的圓，拿不到才顯示表情符號
        draw(nil, "")
        URLSession.shared.dataTask(with: url) { [weak self] data, _, _ in
            let picture = data.flatMap { UIImage(data: $0) }
            DispatchQueue.main.async {
                guard let self = self else { return }
                if let picture = picture { self.photos[photo] = picture }
                guard self.faceKey == key else { return }
                draw(picture, text)
                if picture == nil { self.faceKey = "" } // 沒下載成功：下次網頁再傳來時重試
            }
        }.resume()
    }

    /// 只下載大頭貼：網頁給的是自己網站轉送的 /img/…（src/ui.ts 的 viaSite、web/worker.js 的 userImg），直接給 ImgBB 的網址也收
    private static func photoURL(_ text: String) -> URL? {
        guard let url = URL(string: text), url.scheme == "https" else { return nil }
        if url.host == "i.ibb.co" { return url }
        return url.host == "movietimetw.com" && url.path.hasPrefix("/img/") ? url : nil
    }

    private static func drawFace(text: String, back: UIColor, ink: UIColor, photo: UIImage?, ring: Bool) -> UIImage {
        let full = CGRect(x: 0, y: 0, width: faceSize, height: faceSize)
        return UIGraphicsImageRenderer(size: full.size).image { context in
            let cg = context.cgContext
            if ring { // 會員外框：跟網頁的 .av.mb 同一組顏色
                let colors = ["#ffb03a", "#ff6a4d", "#d94fa0", "#6d7cff"].compactMap { color($0)?.cgColor }
                cg.saveGState()
                cg.addEllipse(in: full)
                cg.clip()
                if let shade = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors as CFArray, locations: nil) {
                    cg.drawLinearGradient(shade, start: .zero, end: CGPoint(x: full.maxX, y: full.maxY), options: [])
                }
                cg.restoreGState()
                cg.setBlendMode(.clear)
                cg.fillEllipse(in: full.insetBy(dx: 1.6, dy: 1.6))
                cg.setBlendMode(.normal)
            }
            let box = ring ? full.insetBy(dx: 3, dy: 3) : full
            cg.addEllipse(in: box)
            cg.clip()
            back.setFill()
            cg.fill(box)
            if let photo = photo, photo.size.width > 0, photo.size.height > 0 {
                let scale = max(box.width / photo.size.width, box.height / photo.size.height)
                let size = CGSize(width: photo.size.width * scale, height: photo.size.height * scale)
                photo.draw(in: CGRect(x: box.midX - size.width / 2, y: box.midY - size.height / 2, width: size.width, height: size.height))
            } else {
                let word = NSAttributedString(string: text, attributes: [.font: UIFont.systemFont(ofSize: box.width * 0.56, weight: .semibold), .foregroundColor: ink])
                let size = word.size()
                word.draw(at: CGPoint(x: box.midX - size.width / 2, y: box.midY - size.height / 2))
            }
        }.withRenderingMode(.alwaysOriginal)
    }

    private static func color(_ hex: String?) -> UIColor? {
        guard let hex = hex, hex.count == 7, hex.hasPrefix("#"), let value = Int(hex.dropFirst(), radix: 16) else { return nil }
        return UIColor(red: CGFloat(value >> 16 & 255) / 255, green: CGFloat(value >> 8 & 255) / 255, blue: CGFloat(value & 255) / 255, alpha: 1)
    }
}

extension GlassTabsPlugin: UITabBarDelegate {
    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) {
        guard ids.indices.contains(item.tag) else { return }
        notifyListeners("tap", data: ["id": ids[item.tag]])
    }
}

/// 玻璃膠囊左右、下面留白的地方不接觸控，讓底下的網頁照常可以點、可以捲
final class GlassTabBar: UITabBar {
    override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
        return bounds.inset(by: UIEdgeInsets(top: 0, left: 16, bottom: max(0, safeAreaInsets.bottom - 14), right: 16)).contains(point)
    }
}
