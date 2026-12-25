package com.movietimetw.app;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.nio.file.Files;

/** test/live.mjs 用：一行一個指令操作 LiveCore。參數：資料夾 內建的 live.json 網址 */
public class Main {
    public static void main(String[] a) throws Exception {
        LiveCore c = new LiveCore(new File(a[0]), Files.readString(new File(a[1]).toPath()), a[2]);
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        for (String l; (l = in.readLine()) != null; ) {
            String[] w = l.split(" ", 2);
            String arg = w.length > 1 ? w[1] : "";
            StringBuilder out = new StringBuilder();
            switch (w[0]) {
                case "begin": c.begin(); break;
                case "ready": out.append(c.ready(arg)); break;
                case "fail": c.fail(); break;
                case "trying": out.append(c.trying()); break;
                case "next": out.append(c.nextVersion()); break;
                case "file": out.append(c.file(arg)); break;
                case "check": c.check(System.currentTimeMillis(), arg.equals("force"), (s, v, p) -> out.append(s).append(p).append(' ')); break;
                case "ask": out.append(c.check(System.currentTimeMillis(), arg.equals("force"), (s, v, p) -> { })); break;
                default: break;
            }
            System.out.println("=" + out.toString().trim());
        }
    }
}
