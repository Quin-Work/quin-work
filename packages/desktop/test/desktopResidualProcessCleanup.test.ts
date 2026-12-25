import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  collectSelfTreePids,
  parsePsProcessTable,
  selectResidualQuinProcessPids,
  terminateResidualQuinProcesses,
} from "../src/main/desktopResidualProcessCleanup.js";

const EXEC_PATH = "/Applications/Quin Work.app/Contents/MacOS/Quin Work";

const PS_OUTPUT = [
  "    1     0 /sbin/launchd",
  ` 100     1 ${EXEC_PATH}`,
  // 自身树里的 Electron 子进程（renderer / utility）：不得误杀。
  " 101   100 /Applications/Quin Work.app/Contents/Frameworks/Quin Work Helper (Renderer).app/Contents/MacOS/Quin Work Helper (Renderer) --type=renderer",
  ` 102   100 ${EXEC_PATH} --type=utility --utility-sub-type=node.mojom.NodeService`,
  // 自身树里没停掉的独立子进程（钩子 helper / 配对 server）：命中独立标记，允许回收。
  " 103   100 /Applications/Quin Work.app/Contents/Resources/keyboard-hook/quin-keyboard-hook --keycode 61",
  ` 104   100 ${EXEC_PATH} /Applications/Quin Work.app/Contents/Resources/app.asar/dist/entry-http.js`,
  // 另一份旧实例（不在自身树）：命中当前可执行文件路径，回收。
  ` 105     1 ${EXEC_PATH}`,
  " 106     1 /usr/bin/python3 something.py",
  " 107   105 /Applications/Quin Work.app/Contents/Resources/keyboard-hook/quin-keyboard-hook --keycode 61",
].join("\n");

describe("desktopResidualProcessCleanup", () => {
  it("解析 ps 表并按自身进程树排除 Electron 自带子进程", () => {
    const rows = parsePsProcessTable(PS_OUTPUT);
    expect(rows.length).toBe(9);
    expect(rows.find((row) => row.pid === 103)).toEqual({
      pid: 103,
      ppid: 100,
      command:
        "/Applications/Quin Work.app/Contents/Resources/keyboard-hook/quin-keyboard-hook --keycode 61",
    });
    expect([...collectSelfTreePids(rows, 100)].sort((a, b) => a - b)).toEqual([
      100, 101, 102, 103, 104,
    ]);

    const pids = selectResidualQuinProcessPids(rows, {
      selfPid: 100,
      executablePath: EXEC_PATH,
    });
    // 103/104：自身树里的独立子进程；105/107：旧实例与其 helper；101/102/106 与自身不选。
    expect(pids).toEqual([103, 104, 105, 107]);
  });

  it("Windows 表格按命令行匹配独立标记与可执行文件路径", () => {
    const exe = "C:\\Program Files\\Quin Work\\Quin Work.exe";
    const rows = [
      { pid: 10, ppid: 1, command: `"${exe}" --type=renderer` },
      { pid: 11, ppid: 10, command: `"${exe}" --type=utility` },
      { pid: 12, ppid: 10, command: `"${exe}" "C:\\Program Files\\Quin Work\\resources\\app.asar\\dist\\entry-http.js"` },
      { pid: 13, ppid: 1, command: `"${exe}"` },
      { pid: 14, ppid: 1, command: `"${exe}" --type=renderer` },
    ];
    const pids = selectResidualQuinProcessPids(rows, {
      selfPid: 10,
      executablePath: exe,
    });
    // 11（自身树 utility）排除；12（entry-http.js）回收；13 旧实例回收；14 另一个 renderer 也命中路径且不在树 → 回收。
    expect(pids).toEqual([12, 13, 14]);
  });

  it("posix 终止：先 SIGTERM，未退出者再 SIGKILL（fail-open）", async () => {
    const rows = parsePsProcessTable(PS_OUTPUT);
    const killed: Array<[number, string]> = [];
    const warn = vi.fn();
    const pids = await terminateResidualQuinProcesses({
      platform: "darwin",
      selfPid: 100,
      executablePath: EXEC_PATH,
      reason: "update-install",
      logger: { info: vi.fn(), warn },
      listProcessTable: async () => rows,
      killPid: (pid, signal) => killed.push([pid, signal]),
      isAlive: (pid) => pid === 104,
      delay: async () => {},
    });
    expect(pids).toEqual([103, 104, 105, 107]);
    expect(killed.filter(([, signal]) => signal === "SIGTERM").map(([pid]) => pid)).toEqual([
      103, 104, 105, 107,
    ]);
    expect(killed.filter(([, signal]) => signal === "SIGKILL")).toEqual([[104, "SIGKILL"]]);
    expect(warn).not.toHaveBeenCalled();
  });

  it("Windows 终止走 taskkill /T /F（逐 pid）", async () => {
    const exe = "C:\\Program Files\\Quin Work\\Quin Work.exe";
    const taskkilled: number[] = [];
    await terminateResidualQuinProcesses({
      platform: "win32",
      selfPid: 10,
      executablePath: exe,
      reason: "startup",
      logger: { info: vi.fn(), warn: vi.fn() },
      listProcessTable: async () => [
        { pid: 12, ppid: 10, command: `"${exe}" ...entry-http.js` },
        { pid: 13, ppid: 1, command: `"${exe}"` },
      ],
      runTaskkill: async (pid) => {
        taskkilled.push(pid);
      },
      delay: async () => {},
    });
    expect(taskkilled).toEqual([12, 13]);
  });

  it("扫描失败 fail-open：返回空列表并告警，不抛出", async () => {
    const warn = vi.fn();
    const pids = await terminateResidualQuinProcesses({
      platform: "linux",
      selfPid: 1,
      executablePath: "/opt/Quin Work/quin-work",
      reason: "startup",
      logger: { info: vi.fn(), warn },
      listProcessTable: async () => {
        throw new Error("ps missing");
      },
    });
    expect(pids).toEqual([]);
    expect(warn).toHaveBeenCalled();
  });
});

describe("退出/更新安装接线守卫（源码断言）", () => {
  const indexSource = readFileSync(new URL("../src/main/index.ts", import.meta.url), "utf8");
  const ipcPlatformSource = readFileSync(
    new URL("../src/main/desktopMainIpcPlatform.ts", import.meta.url),
    "utf8",
  );

  it("配对 server 的 onShutdown 已接线，且退出屏障会执行统一清理", () => {
    expect(ipcPlatformSource).toMatch(
      /registerDesktopMobilePairingIpc\(\{[\s\S]*?onShutdown: options\.onShutdown/u,
    );
    expect(indexSource).toMatch(
      /async function prepareAppQuit[\s\S]*?runAppShutdownCleanups\(reason\)/u,
    );
  });

  it("更新安装前做三平台残留进程清理；启动时做自愈；second-instance 无窗口时兜底建窗", () => {
    expect(indexSource).toMatch(
      /prepareAppQuit\("auto-update quitAndInstall", "update-install"\)[\s\S]*?prepareWindowsProcessesForUpdateInstall\(\)[\s\S]*?terminateResidualQuinProcesses\(\{[\s\S]*?reason: "update-install"/u,
    );
    expect(indexSource).toMatch(
      /app\.whenReady\(\)\.then\(async \(\) => \{[\s\S]*?terminateResidualQuinProcesses\(\{[\s\S]*?reason: "startup"/u,
    );
    expect(indexSource).toMatch(
      /ensurePrimaryWindow\("second-instance"\)/u,
    );
  });
});
