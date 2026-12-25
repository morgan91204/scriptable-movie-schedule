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
}
