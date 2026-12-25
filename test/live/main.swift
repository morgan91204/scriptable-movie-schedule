import Foundation

// test/live.mjs 用：一行一個指令操作 LiveCore。參數：資料夾 內建的 live.json 網址
let a = CommandLine.arguments
let core = LiveCore(dir: URL(fileURLWithPath: a[1], isDirectory: true), builtin: try? Data(contentsOf: URL(fileURLWithPath: a[2])), url: URL(string: a[3])!)
while let l = readLine() {
    let w = l.split(separator: " ", maxSplits: 1).map(String.init), arg = w.count > 1 ? w[1] : ""
    var out = ""
    switch w[0] {
    case "begin": core.begin()
    case "ready": out = String(core.ready(arg))
    case "fail": core.fail()
    case "trying": out = String(core.trying)
    case "next": out = core.nextVersion
    case "file": out = core.file(arg) ?? "null"
    case "check", "ask":
        let r = core.check(now: Date().timeIntervalSince1970, force: arg == "force") { s, _, p in out += "\(s)\(p) " }
        if w[0] == "ask" { out = r }
    default: break
    }
    print("=" + out.trimmingCharacters(in: .whitespaces))
    fflush(stdout)
}
