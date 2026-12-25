import XCTest

/// 測的是已經裝在模擬器裡的 App（com.movietimetw.app）。截圖存到 TEST_RUNNER_SHOTS 指的資料夾
final class TabBarTests: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.movietimetw.app")
    var fails = 0
    var bar: XCUIElement { app.tabBars.firstMatch }

    override func setUp() { continueAfterFailure = true }

    func shot(_ name: String) {
        guard let dir = ProcessInfo.processInfo.environment["SHOTS"] else { return }
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: dir).appendingPathComponent(name + ".png"))
    }

    func wait(_ seconds: TimeInterval, _ what: String, _ ok: () -> Bool) {
        let end = Date().addingTimeInterval(seconds)
        while Date() < end { if ok() { print("✓ \(what)"); return }; usleep(200_000) }
        print("✗ \(what)")
        shot("fail-\(fails)"); fails += 1
        print("頁籤：畫面上的按鈕", app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH '上映時間' OR label BEGINSWITH '即將上映' OR label CONTAINS '讀取中'")).allElementsBoundByIndex.prefix(12).map { "\($0.elementType.rawValue) \($0.label.prefix(20)) \($0.frame)" })
        XCTFail(what)
    }

    func tab(_ name: String) -> XCUIElement { bar.buttons[name] }

    /// 第一次打開會有示範、說明視窗：關掉
    func clearIntro() {
        for _ in 0..<6 {
            guard let b = ["略過", "知道了", "先不要", "稍後", "之後再說"].map({ app.webViews.buttons[$0].firstMatch }).first(where: { $0.exists && $0.isHittable }) else { return }
            b.tap(); sleep(1)
        }
    }

    func testTabs() {
        app.launch()
        wait(120, "打開後看得到系統頁籤列") { clearIntro(); return bar.exists && tab("首頁").isHittable }
        sleep(8); clearIntro()
        print("頁籤：", bar.buttons.allElementsBoundByIndex.map { "\($0.label) \($0.frame)" })
        shot("10-home")
        XCTAssertEqual(bar.buttons.count, 5)
        for name in ["電影", "影城", "社群", "個人頁", "首頁"] {
            tab(name).tap()
            wait(20, "點「\(name)」會選到它") { tab(name).isSelected }
            sleep(3); clearIntro()
            wait(5, "「\(name)」留在選取狀態") { tab(name).isSelected }
            shot("11-" + ["電影": "movies", "影城": "cinemas", "社群": "activity", "個人頁": "me", "首頁": "home"][name]!)
        }
        // 按住滑過去
        tab("首頁").press(forDuration: 0.4, thenDragTo: tab("影城"), withVelocity: .slow, thenHoldForDuration: 0.3)
        wait(20, "按住滑到「影城」放開會切過去") { tab("影城").isSelected }
        shot("12-drag")
        // 面板蓋上來要收起，關掉要回來
        tab("電影").tap()
        wait(20, "回到「電影」") { tab("電影").isSelected }
        sleep(12); clearIntro(); shot("13-movies")
        app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH '即將上映'")).firstMatch.tap()
        // 帶選單的按鈕（aria-haspopup）iOS 不一定歸在 buttons，不分類型找
        let when = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH '上映時間'")).firstMatch
        wait(30, "即將上映讀好了") { when.exists && when.isHittable }
        guard when.exists else { return }
        when.tap()
        wait(5, "面板蓋上來，頁籤列收起") { !bar.exists || !bar.isHittable }
        sleep(1); shot("14-sheet")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12)).tap()
        wait(8, "面板關掉，頁籤列回來") { bar.exists && tab("電影").isHittable }
        // 捲動時頁籤列不動
        let y = bar.frame.minY
        app.swipeUp(); app.swipeUp(); shot("15-scrolled")
        XCTAssertEqual(bar.frame.minY, y, accuracy: 0.5)
        // 打字：鍵盤收起來之後頁籤列要在原位
        app.swipeDown(); app.swipeDown(); app.swipeDown()
        let field = app.webViews.textFields.firstMatch, search = app.webViews.searchFields.firstMatch
        (search.exists ? search : field).tap(); sleep(2); shot("16-keyboard")
        app.typeText("\n"); sleep(2)
        tab("首頁").exists ? () : app.swipeDown()
        wait(8, "鍵盤收起來，頁籤列在原位") { bar.exists && abs(bar.frame.minY - y) < 0.5 && tab("首頁").isHittable }
        shot("17-after-keyboard")
        // 深色、淺色
        XCUIDevice.shared.appearance = .dark; sleep(3); shot("18-dark")
        XCUIDevice.shared.appearance = .light
        // 切出去再回來
        XCUIDevice.shared.press(.home); sleep(2); app.activate()
        // 切回來的動畫還沒跑完時，按鈕的位置是空的，直接問 isHittable 會讓整個測試中斷：先等 App 回到前面、按鈕在畫面裡
        _ = app.wait(for: .runningForeground, timeout: 10)
        wait(10, "切回 App 頁籤列還在") {
            guard bar.exists, tab("首頁").exists else { return false }
            let f = tab("首頁").frame
            return !f.isEmpty && app.frame.contains(f) && tab("首頁").isHittable
        }
    }

    var web: XCUIElement { app.webViews.firstMatch }
    var kb: XCUIElement { app.keyboards.firstMatch }
    /// 打字時看得到的範圍到哪裡為止：鍵盤和上面那條浮動工具列，取比較高的那個
    func edge() -> CGFloat {
        let bars = app.toolbars.allElementsBoundByIndex.filter { $0.exists && $0.frame.minY > 60 && $0.frame.height > 20 }.map { $0.frame.minY }
        return min(kb.frame.minY, bars.min() ?? .greatestFiniteMagnitude)
    }

    /// 捲到標題列和底部頁籤列之間再點：標題列是半透明的，藏在後面時系統也說「點得到」，實際會點到標題列
    func reveal(_ e: XCUIElement) {
        for _ in 0..<8 {
            let f = e.frame
            if !f.isEmpty && f.minY > 130 && f.maxY < app.frame.height - 130 { return }
            let up = f.minY > 130, a = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: up ? 0.65 : 0.4)), b = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: up ? 0.4 : 0.65))
            a.press(forDuration: 0.05, thenDragTo: b, withVelocity: .slow, thenHoldForDuration: 0.2); sleep(1)
        }
    }

    /// 打字的地方不可以被真的鍵盤（連同上面那條「︿﹀✓」）蓋住：寫貼文、意見回饋。電腦版的模擬在 test/kb.mjs
    func testTyping() {
        app.launch()
        wait(120, "打字：打開 App") { clearIntro(); return bar.exists && tab("電影").isHittable }
        tab("電影").tap(); sleep(12); clearIntro()
        // 一列的「12/15 上映」「151 分鐘」在 iOS 是分開的幾段文字，點哪一段都會打開那部片；找不到就直接點第二列的位置
        let film = web.staticTexts.matching(NSPredicate(format: "label CONTAINS '分鐘'")).allElementsBoundByIndex.prefix(8).first { $0.isHittable && $0.frame.minY > 300 && $0.frame.maxY < 760 }
        if let film = film { film.tap() } else { app.coordinate(withNormalizedOffset: CGVector(dx: 0.45, dy: 0.59)).tap() }
        sleep(8); clearIntro(); shot("19-film")
        let write = web.buttons["寫貼文"].firstMatch
        wait(20, "電影頁有「寫貼文」") { clearIntro(); return write.exists }
        guard write.exists else { return }
        reveal(write); print("頁籤：寫貼文按鈕", write.frame); write.tap(); sleep(3); clearIntro(); shot("20-write")
        XCTAssertFalse(kb.exists, "進到寫貼文，還沒點輸入框就跳出鍵盤")
        let box = web.textViews["貼文"].firstMatch
        wait(10, "有貼文的輸入框") { box.exists }
        guard box.exists else { return }
        if !box.isHittable { app.swipeUp(); sleep(1) }
        box.tap(); sleep(3); shot("21-typing")
        let tool = web.buttons.matching(NSPredicate(format: "label BEGINSWITH '文字格式'")).firstMatch
        print("頁籤：鍵盤", kb.frame, "看得到的到", edge(), "輸入框", box.frame, "工具列", tool.exists ? "\(tool.frame)" : "沒有")
        wait(5, "貼文輸入框在鍵盤上面") { kb.exists && box.frame.minY > 80 && box.frame.minY + 48 <= edge() }
        wait(5, "格式工具列在鍵盤上面") { tool.exists && tool.frame.maxY <= edge() + 1 }
        app.typeText("one\ntwo\nthree\nfour\nfive\nsix"); sleep(1); shot("22-typed")
        print("頁籤：寫滿六行", box.frame, "看得到的到", edge())
        wait(5, "寫滿六行，最後一行還看得到") { box.frame.maxY <= edge() + 1 }
    }

    /// 意見回饋：一般頁面裡的輸入框（整頁往下捲的那種）
    func testTypingFeedback() {
        app.launch()
        wait(120, "意見回饋：打開 App") { clearIntro(); return bar.exists && tab("個人頁").isHittable }
        tab("個人頁").tap(); sleep(4); clearIntro()
        let any = { (t: String) in self.web.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", t)).allElementsBoundByIndex.first { $0.isHittable } }
        if let set = any("設定") { set.tap(); sleep(3); clearIntro() }
        for _ in 0..<6 where any("意見回饋") == nil { app.swipeUp(); sleep(1) }
        guard let fb = any("意見回饋") else { shot("fail-feedback"); return XCTFail("找不到「意見回饋」") }
        reveal(fb); fb.tap(); sleep(4); clearIntro(); shot("23-feedback-open")
        let area = web.textViews.firstMatch
        wait(10, "意見回饋有輸入框") { area.exists }
        guard area.exists else { return }
        area.tap(); sleep(3); app.typeText("one\ntwo\nthree\nfour\nfive\nsix"); sleep(1); shot("23-feedback")
        print("頁籤：意見回饋", area.frame, "看得到的到", edge())
        wait(5, "意見回饋：寫滿六行，最後一行還看得到") { kb.exists && area.frame.minY > 60 && area.frame.minY + 150 <= edge() }
    }
}
