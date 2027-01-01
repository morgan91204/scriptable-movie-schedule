import CryptoKit
import Foundation

/// App 自己換新版網頁程式的規則（Android 的 LiveCore.java 是同一套，改一邊要改另一邊；test/live.mjs 可以單獨測）。
/// 站長按「放給手機 App」後，網站的 /live/latest.json 會列出那一版的每個檔和指紋（sha256）；App 只下載跟自己內建那一份不同的檔，下次打開才換上。
/// 換上的版本沒有在時限內回報「畫面出來了」（ready）就退回上一個能用的版本，而且不再裝那一版。
final class LiveCore {
    /// 這個外殼有哪些原生功能：加了網頁一定要用到的原生功能時加一，ios-app/live-need.json 也跟著改，舊的 App 就不會拿到它跑不動的程式
    static let level = 2 // 2：底部頁籤的「影集」圖示（GlassTabsPlugin）
    static let tries = 3 // 連續打開幾次都沒撐到畫面出來就算壞掉（每次都在時限前就被關掉）
    static let every: Double = 600 // 多久才再問一次有沒有新版（秒）
    private static let most = 12 << 20

    struct Release: Codable { var v: String; var files: [String: String] } // files：路徑 → 檔名（指紋＋副檔名），只列跟內建不同的
    private struct State: Codable {
        var base = "", cur: Release?, next: Release?, prev: Release?
        var ok = true, told = true, tries = 0, at: Double = 0, bad: [String] = [], seen = ""
    }
    private struct Need: Decodable { var ios: Int }
    private struct Entry: Decodable {
        var h: String, n: Int
        init(from d: Decoder) throws { var c = try d.unkeyedContainer(); h = try c.decode(String.self); n = try c.decode(Int.self) }
    }
    private struct Manifest: Decodable { var v: String; var need: Need; var files: [String: Entry]; var hold: Bool? }

    typealias Progress = (_ state: String, _ v: String, _ percent: Int) -> Void

    private let dir: URL, url: URL, base: String, own: [String: String]
    /// 測試版（從 wip/ 分支建的，內建的 live.json 有 hold）：裡面有正式站還沒有的功能，不換成正式站放出的程式
    private let hold: Bool
    private let lock = NSRecursiveLock()
    private var st = State()
    private var map: [String: String] = [:]
    private var busy = false

    /// builtin = 打包在 App 裡的 live.json；url = 網站放新版的地方（結尾有 /）
    init(dir: URL, builtin: Data?, url: URL) {
        self.dir = dir
        self.url = url
        let m = builtin.flatMap { try? JSONDecoder().decode(Manifest.self, from: $0) } // 沒有清單就永遠用內建的
        base = m?.v ?? ""
        own = m?.files.mapValues { $0.h } ?? [:]
        hold = m?.hold ?? false
    }

    /// App 打開時決定用哪一版。要在網頁開始讀之前呼叫
    func begin() {
        lock.lock(); defer { lock.unlock() }
        st = (try? Data(contentsOf: dir.appendingPathComponent("state.json"))).flatMap { try? JSONDecoder().decode(State.self, from: $0) } ?? State()
        // App 本身更新過：以前下載的都作廢，用新的內建那一份
        if st.base != base { clean(keep: []); st = State(); st.base = base }
        if let next = st.next {
            if st.ok { st.prev = st.cur }
            st.cur = next.v.isEmpty ? nil : next // 沒有版本號 = 收回，回到內建的
            st.next = nil
            st.ok = st.cur == nil
            st.tries = 0
            st.told = false
        }
        if st.cur != nil, !st.ok {
            if st.tries >= Self.tries { drop() } else { st.tries += 1 }
        }
        // 檔案少了、壞了：退回內建的（不算那一版的錯，之後可以再下載）
        if let cur = st.cur, !whole(cur) { st.cur = nil; st.ok = true }
        use()
        if !busy { clean(keep: [st.cur, st.prev, st.next].compactMap { $0 }.flatMap { Array($0.files.values) } + ["state.json"]) } // 正在下載的不要刪
        save()
    }

    /// 網頁要的檔有沒有下載過的新版；沒有回 nil（用內建的）
    func file(_ path: String) -> String? { lock.lock(); defer { lock.unlock() }; return map[path] }

    /// 現在這一版是下載來的、還沒確認能用
    var trying: Bool { lock.lock(); defer { lock.unlock() }; return st.cur != nil && !st.ok }

    var nextVersion: String { lock.lock(); defer { lock.unlock() }; return st.next?.v ?? "" }

    /// 畫面出來了：這一版能用。回傳「剛換成新版、第一次打開」
    func ready(_ v: String) -> Bool {
        lock.lock(); defer { lock.unlock() }
        st.seen = v
        if let cur = st.cur, cur.v != v { save(); return false } // 換版前的那一頁還在回報
        st.ok = true
        let first = st.cur != nil && !st.told
        st.told = true
        save()
        return first
    }

    /// 這一版打不開：退回上一個能用的，不再裝它。呼叫的人接著重新載入
    func fail() {
        lock.lock(); defer { lock.unlock() }
        guard st.cur != nil, !st.ok else { return }
        drop()
        if let cur = st.cur, !whole(cur) { st.cur = nil }
        use()
        save()
    }

    private func drop() {
        if let v = st.cur?.v { st.bad.append(v) }
        st.cur = st.prev
        st.prev = nil
        st.ok = true // prev 一定是用過、能用的
        st.told = true
    }

    /// 問一次有沒有新版，有就下載好等下次打開。會連線，不可以在畫面的執行緒呼叫。force = 使用者自己按的，不管間隔。
    /// 回傳：next 新版下載好了、latest 沒有新的、back 下次打開換回內建的、app 要先更新 App、busy 正在下載、wait 還沒到間隔、fail 沒成功
    @discardableResult
    func check(now: Double, force: Bool, tell: @escaping Progress) -> String {
        lock.lock()
        if hold { lock.unlock(); return "latest" }
        if busy || base.isEmpty || (!force && st.at <= now && now - st.at < Self.every) { defer { lock.unlock() }; return busy ? "busy" : base.isEmpty ? "app" : "wait" }
        busy = true
        st.at = now // 失敗也等下一次（every），不連續重試
        save()
        lock.unlock()
        defer { lock.lock(); busy = false; lock.unlock() }
        var v = "", told = false
        do {
            let m = try JSONDecoder().decode(Manifest.self, from: try get("latest.json", max: 200_000, got: nil))
            v = m.v
            guard Self.like(v, "20\\d\\d\\.\\d\\d\\.\\d\\d-\\d{4}") else { return "fail" }
            guard m.need.ios <= Self.level else { return "app" }
            var diff: [String: String] = [:], todo: [String: Int] = [:]
            let recall = v <= base // 放出的比內建的舊（收回，或 App 本身比較新）：用內建的
            if !recall {
                for (p, e) in m.files {
                    guard Self.like(p, "/[\\w-]+(\\.[\\w-]+)*\\.[a-z0-9]+"), Self.like(e.h, "[0-9a-f]{64}"), e.n > 0, e.n <= Self.most else { throw URLError(.cannotParseResponse) }
                    if own[p] == e.h { continue }
                    let name = e.h + "." + (p as NSString).pathExtension
                    diff[p] = name
                    if hash(name) != e.h { todo[name] = e.n }
                }
            }
            lock.lock()
            let cur = st.cur?.v ?? "", want = recall ? "" : v
            var stop = "latest"
            if want == (st.next?.v ?? cur) { if let n = st.next { stop = n.v.isEmpty ? "back" : "next" } } // 已經是（或已經下載好）這一版
            else if want == cur { st.next = nil; save() } // 下載好還沒換上就收回了
            else if recall { st.next = Release(v: "", files: [:]); save(); stop = "back" }
            else if st.bad.contains(v) { } // 這台裝過、打不開
            else { stop = "" }
            lock.unlock()
            if !stop.isEmpty {
                if force, stop == "next" { tell("done", v, 100) } // 早就下載好了：讓畫面再放一次「現在換」
                return stop
            }
            let total = todo.values.reduce(0, +)
            if total > Self.most * 2 { throw URLError(.dataLengthExceedsMaximum) }
            var done = 0, last = 0
            told = true
            tell("load", v, 0)
            try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            for (name, n) in todo {
                let b = try get(name, max: n) { got in
                    done += got
                    let pc = min(99, done * 100 / max(1, total))
                    if pc > last { last = pc; tell("load", v, pc) }
                }
                guard b.count == n, name.hasPrefix(Self.sha(b)) else { throw URLError(.cannotDecodeContentData) }
                try b.write(to: dir.appendingPathComponent(name), options: .atomic)
            }
            lock.lock()
            st.next = Release(v: v, files: diff)
            save()
            lock.unlock()
            tell("done", v, 100)
            return "next"
        } catch {
            if told { tell("fail", v, 0) }
            return "fail"
        }
    }

    // MARK: 檔案

    private func use() { map = st.cur?.files.mapValues { dir.appendingPathComponent($0).path } ?? [:] }

    private func whole(_ r: Release) -> Bool { r.files.values.allSatisfy { name in let h = hash(name); return !h.isEmpty && name.hasPrefix(h) } }

    /// 沒有哪一版在用的檔刪掉
    private func clean(keep: [String]) {
        for f in (try? FileManager.default.contentsOfDirectory(atPath: dir.path)) ?? [] where !keep.contains(f) { try? FileManager.default.removeItem(at: dir.appendingPathComponent(f)) }
    }

    private func save() {
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        var d = dir, r = URLResourceValues()
        r.isExcludedFromBackup = true // 重新下載就有，不佔 iCloud 備份
        try? d.setResourceValues(r)
        try? JSONEncoder().encode(st).write(to: dir.appendingPathComponent("state.json"), options: .atomic)
    }

    private func hash(_ name: String) -> String { (try? Data(contentsOf: dir.appendingPathComponent(name))).map(Self.sha) ?? "" }

    private static func sha(_ b: Data) -> String { SHA256.hash(data: b).map { String(format: "%02x", $0) }.joined() }

    private static func like(_ s: String, _ re: String) -> Bool { s.range(of: "^(?:" + re + ")$", options: .regularExpression) != nil && !s.contains("\n") }

    private func get(_ name: String, max: Int, got: ((Int) -> Void)?) throws -> Data {
        let job = LiveLoad(max: max, got: got)
        return try job.run(url.appendingPathComponent(name))
    }
}

/// 下載一個檔，邊下載邊回報拿到多少（解壓縮後的大小）
private final class LiveLoad: NSObject, URLSessionDataDelegate {
    private let max: Int, got: ((Int) -> Void)?
    private let wait = DispatchSemaphore(value: 0)
    private var data = Data(), failed: Error?

    init(max: Int, got: ((Int) -> Void)?) { self.max = max; self.got = got }

    func run(_ url: URL) throws -> Data {
        let conf = URLSessionConfiguration.ephemeral
        conf.timeoutIntervalForRequest = 20
        conf.timeoutIntervalForResource = 180
        conf.requestCachePolicy = .reloadIgnoringLocalCacheData
        let session = URLSession(configuration: conf, delegate: self, delegateQueue: nil)
        session.dataTask(with: url).resume()
        wait.wait()
        session.finishTasksAndInvalidate()
        if let failed { throw failed }
        return data
    }

    func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive response: URLResponse, completionHandler: @escaping (URLSession.ResponseDisposition) -> Void) {
        let good = (response as? HTTPURLResponse)?.statusCode == 200
        if !good { failed = URLError(.badServerResponse) }
        completionHandler(good ? .allow : .cancel)
    }

    func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive d: Data) {
        data.append(d)
        if data.count > max { failed = URLError(.dataLengthExceedsMaximum); dataTask.cancel(); return }
        got?(d.count)
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        if failed == nil { failed = error }
        wait.signal()
    }
}
