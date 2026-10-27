import assert from "node:assert/strict";
import test from "node:test";
import {
  assertLaunchableApplication,
  CuaAppTargetAmbiguousError,
  CuaAppTargetNotFoundError,
  classifyInstalledApplication,
  isValidCuaAumid,
  parseInstalledApplicationList,
  pickPrimaryWindowForProcess,
  resolveCuaAppTarget,
  type CuaInstalledApplication,
} from "../src/cua/windowsCuaAppIdentity.js";
import { createWindowsCuaAppSurface, parseLaunchOutput } from "../src/cua/windowsCuaAppSurface.js";
import type { CuaCommandResult, CuaWindowInfo } from "../src/cua/windowsCuaCapabilities.js";

/**
 * Windows 应用身份解析 + 透明拉起（对齐上游 app identity spec 的语义，实现走 PowerShell）。
 *
 * 这组用例盯的是**不许猜**：名字多命中要报歧义、解析不到要报找不到、卸载程序要拒绝、
 * 焦点代价只报实测事实。任何一条退化成"取第一个最像的"都会在这里红。
 */

function window(overrides: Partial<CuaWindowInfo> = {}): CuaWindowInfo {
  return {
    cloaked: false,
    handle: 1,
    iconic: false,
    processId: 100,
    rect: { height: 600, width: 800, x: 0, y: 0 },
    title: "示例窗口",
    ...overrides,
  };
}

function app(overrides: Partial<CuaInstalledApplication> = {}): CuaInstalledApplication {
  return { aumid: null, name: "记事本", targetPath: null, ...overrides };
}

test("AUMID 口径：恰好一个 `!` 才算；`Chrome` 这类没有 `!` 的必须走目标路径", () => {
  assert.equal(isValidCuaAumid("Microsoft.WindowsCalculator_8wekyb3d8bbwe!App"), true);
  assert.equal(isValidCuaAumid("Chrome"), false);
  assert.equal(isValidCuaAumid("com.ccswitch.desktop"), false);
  assert.equal(isValidCuaAumid("a!b!c"), false, "两个 `!` 不是合法 AUMID");
  assert.equal(isValidCuaAumid("!App"), false, "空包名不是合法 AUMID");
  assert.equal(isValidCuaAumid("pkg!App "), true, "首尾空白先裁掉");
});

test("清单分类：AUMID / `.exe` 目标 / 两者皆无（`.url`、`.msc` 不可拉起）", () => {
  assert.deepEqual(
    classifyInstalledApplication({
      aumid: "Microsoft.WindowsCalculator_8wekyb3d8bbwe!App",
      name: "计算器",
      targetPath: "",
    }),
    {
      aumid: "Microsoft.WindowsCalculator_8wekyb3d8bbwe!App",
      name: "计算器",
      targetPath: null,
    },
  );
  assert.deepEqual(
    classifyInstalledApplication({ aumid: "", name: "微信", targetPath: "D:\\Weixin\\Weixin.exe" }),
    { aumid: null, name: "微信", targetPath: "D:\\Weixin\\Weixin.exe" },
  );
  assert.deepEqual(
    classifyInstalledApplication({
      aumid: "",
      name: "文档链接",
      targetPath: "https://example.com/a.html",
    }),
    { aumid: null, name: "文档链接", targetPath: null },
  );
  assert.equal(
    classifyInstalledApplication({ aumid: "", name: "   ", targetPath: "" }),
    undefined,
  );
});

test("清单解析：三列 TSV，坏行跳过，重复条目去重", () => {
  const parsed = parseInstalledApplicationList(
    [
      "计算器\tMicrosoft.WindowsCalculator_8wekyb3d8bbwe!App\t",
      "坏行",
      "微信\t\tD:\\Weixin\\Weixin.exe",
      "计算器\tMicrosoft.WindowsCalculator_8wekyb3d8bbwe!App\t",
    ].join("\n"),
  );
  assert.deepEqual(parsed, [
    { aumid: "Microsoft.WindowsCalculator_8wekyb3d8bbwe!App", name: "计算器", targetPath: null },
    { aumid: null, name: "微信", targetPath: "D:\\Weixin\\Weixin.exe" },
  ]);
});

test("名字解析：已安装名精确匹配优先于窗口标题子串", () => {
  const resolved = resolveCuaAppTarget({
    installed: [app({ name: "Notepad", targetPath: "C:\\Windows\\notepad.exe" })],
    name: "Notepad",
    windows: [
      window({ processId: 7, title: "Notepad 帮助 - 文档" }),
      window({ processId: 9, processPath: "C:\\Windows\\notepad.exe", title: "无标题 - Notepad" }),
    ],
  });

  assert.equal(resolved.kind, "installed");
  if (resolved.kind !== "installed") return;
  assert.equal(resolved.app.name, "Notepad");
  assert.equal(resolved.window?.handle, 1, "按可执行路径绑定到活窗口");
});

test("名字解析：中文应用名精确命中（上游实测 `{name:\"记事本\"}` 今天必然失败）", () => {
  const resolved = resolveCuaAppTarget({
    installed: [app({ name: "记事本", targetPath: "C:\\Windows\\system32\\notepad.exe" })],
    name: "记事本",
    windows: [window({ processPath: "C:\\Windows\\system32\\notepad.exe", title: "无标题 - Notepad" })],
  });
  assert.equal(resolved.kind, "installed");
});

test("名字解析：已安装清单没命中时退回窗口标题子串（保留既有用法）", () => {
  const resolved = resolveCuaAppTarget({
    installed: [],
    name: "notepad",
    windows: [window({ title: "无标题 - Notepad", handle: 42 })],
  });
  assert.equal(resolved.kind, "window");
  if (resolved.kind !== "window") return;
  assert.equal(resolved.window.handle, 42);
  assert.equal(resolved.matchedBy, "title-substring");
});

test("歧义：标题多命中报歧义并列候选，绝不静默择一", () => {
  assert.throws(
    () =>
      resolveCuaAppTarget({
        installed: [],
        name: "cli",
        windows: [window({ title: "◐ agent-cli" }), window({ title: "agent-cli changelog" })],
      }),
    (error: unknown) => {
      assert.ok(error instanceof CuaAppTargetAmbiguousError);
      assert.deepEqual(error.candidates, ["◐ agent-cli", "agent-cli changelog"]);
      return true;
    },
  );
});

test("歧义：已安装名重复也报歧义（共享宿主/重复注册）", () => {
  assert.throws(
    () =>
      resolveCuaAppTarget({
        installed: [app({ name: "设置" }), app({ name: "设置", aumid: "x!y" })],
        name: "设置",
        windows: [],
      }),
    CuaAppTargetAmbiguousError,
  );
});

test("找不到：明确报 not found（不返回 null 让调用方猜）", () => {
  assert.throws(
    () => resolveCuaAppTarget({ installed: [], name: "不存在的应用", windows: [] }),
    CuaAppTargetNotFoundError,
  );
  assert.throws(
    () => resolveCuaAppTarget({ installed: [], name: "   ", windows: [] }),
    CuaAppTargetNotFoundError,
  );
});

test("卸载程序不得被拉起（该设计唯一的新增危险面）", () => {
  assert.throws(
    () => assertLaunchableApplication(app({ name: "卸载微信" })),
    /拒绝拉起卸载程序/u,
  );
  assert.throws(
    () =>
      assertLaunchableApplication(
        app({ name: "某应用", targetPath: "C:\\App\\uninstall.exe" }),
      ),
    /拒绝拉起卸载程序/u,
  );
  assert.equal(
    assertLaunchableApplication(app({ aumid: "pkg!App", name: "计算器" })),
    "aumid",
  );
  assert.equal(
    assertLaunchableApplication(app({ name: "微信", targetPath: "D:\\Weixin\\Weixin.exe" })),
    "create_process",
  );
  assert.throws(() => assertLaunchableApplication(app({ name: "文档" })), /无法拉起/u);
});

test("主窗口选择：排除 cloaked，优先非最小化，再按面积", () => {
  const primary = pickPrimaryWindowForProcess(
    [
      window({ cloaked: true, handle: 1, rect: { height: 900, width: 1200, x: 0, y: 0 } }),
      window({ handle: 2, iconic: true, rect: { height: 700, width: 900, x: 0, y: 0 } }),
      window({ handle: 3, rect: { height: 400, width: 500, x: 0, y: 0 } }),
      window({ handle: 4, processId: 999 }),
    ],
    100,
  );
  assert.equal(primary?.handle, 3, "cloaked 面积最大也不能选；最小化排在后面");
});

test("主窗口选择：全是 cloaked 时仍如实报一个（存在但挂起这个事实不能丢）", () => {
  const primary = pickPrimaryWindowForProcess([window({ cloaked: true, handle: 5 })], 100);
  assert.equal(primary?.handle, 5);
  assert.equal(pickPrimaryWindowForProcess([], 100), null);
});

test("拉起输出解析：pid 与实测前台变化；解析不出就是 null，不编", () => {
  assert.deepEqual(parseLaunchOutput("1936\t1\n"), { foregroundChanged: true, processId: 1936 });
  assert.deepEqual(parseLaunchOutput("1936\t0"), { foregroundChanged: false, processId: 1936 });
  assert.deepEqual(parseLaunchOutput("0\t1"), { foregroundChanged: true, processId: null });
  assert.deepEqual(parseLaunchOutput(""), { foregroundChanged: null, processId: null });
});

// ---- 能力面：拉起分流（AUMID → ActivateApplication；.exe → CreateProcess） ----

function fakeSurface(options: {
  readonly installed?: readonly string[];
  readonly launchOutput?: string;
  readonly windows?: readonly CuaWindowInfo[];
}) {
  const scripts: string[] = [];
  let installedEnumerations = 0;
  const installedLines = options.installed ?? [];
  const run = async (script: string): Promise<CuaCommandResult> => {
    scripts.push(script);
    if (script.includes("shell:AppsFolder")) {
      installedEnumerations += 1;
      return { exitCode: 0, stderr: "", stdout: installedLines.join("\n") };
    }
    if (script.includes("ActivateApplication") || script.includes("ProcessStartInfo")) {
      return { exitCode: 0, stderr: "", stdout: options.launchOutput ?? "1234\t0" };
    }
    return { exitCode: 0, stderr: "", stdout: "ok" };
  };
  const surface = createWindowsCuaAppSurface({
    listWindows: async () => options.windows ?? [],
    run,
  });
  return { installedEnumerations: () => installedEnumerations, scripts, surface };
}

test("拉起分流：AUMID 走 ActivateApplication(AO_NONE)，不声称能抑制焦点", async () => {
  const { scripts, surface } = fakeSurface({ launchOutput: "1936\t0" });
  const result = await surface.launchApp({
    target: "Microsoft.Paint_8wekyb3d8bbwe!App",
  });

  assert.equal(result.strategy, "aumid");
  assert.equal(result.foreground_changed, false, "只报实测结果");
  assert.equal(result.process_id, 1936);
  assert.match(scripts[0] ?? "", /ActivateApplication/u);
  assert.match(scripts[0] ?? "", /GetForegroundWindow/u, "焦点变化要测，不靠假设");
  assert.equal(/SW_SHOWNOACTIVATE|PreventActivation/u.test(scripts[0] ?? ""), false, "不伪造可抑制焦点");
});

test("拉起分流：`.exe` 走 CreateProcess（UseShellExecute=$false），并如实记录会抢焦点", async () => {
  const { scripts, surface } = fakeSurface({ launchOutput: "4242\t1" });
  const result = await surface.launchApp({ target: "C:\\Windows\\notepad.exe" });

  assert.equal(result.strategy, "create_process");
  assert.equal(result.foreground_changed, true);
  assert.equal(result.target_path, "C:\\Windows\\notepad.exe");
  assert.match(scripts[0] ?? "", /UseShellExecute=\$false/u);
});

test("拉起分流：协议目标走 ShellExecute 且不假装知道前台变化", async () => {
  const { surface } = fakeSurface({});
  const result = await surface.launchApp({ target: "ms-settings:" });
  assert.equal(result.strategy, "shell_execute");
  assert.equal(result.foreground_changed, null);
});

test("拉起分流：名字先查已安装清单；miss 时重枚举一次再判失败", async () => {
  const { installedEnumerations, surface } = fakeSurface({ installed: [] });
  await assert.rejects(() => surface.launchApp({ target: "不存在的应用" }), CuaAppTargetNotFoundError);
  assert.equal(installedEnumerations(), 2, "miss 后重枚举一次（新装的应用不用重启 Helper）");
});

test("拉起分流：清单命中 AUMID 项 → ActivateApplication；清单缓存只枚举一次", async () => {
  const { installedEnumerations, scripts, surface } = fakeSurface({
    installed: ["计算器\tMicrosoft.WindowsCalculator_8wekyb3d8bbwe!App\t"],
  });
  await surface.launchApp({ target: "计算器" });
  await surface.launchApp({ target: "计算器" });

  assert.equal(installedEnumerations(), 1, "清单在 Helper 生命周期内缓存");
  assert.match(scripts.at(-1) ?? "", /ActivateApplication/u);
});

test("拉起分流：直接传路径时也拒绝卸载程序", async () => {
  const { scripts, surface } = fakeSurface({});
  await assert.rejects(
    () => surface.launchApp({ target: "C:\\App\\uninstall.exe" }),
    /拒绝拉起卸载程序/u,
  );
  assert.equal(scripts.length, 0, "拒绝时不该执行任何脚本");
});

test("恢复窗口：句柄必须是正整数（不猜、不传 0）", async () => {
  const { scripts, surface } = fakeSurface({});
  await assert.rejects(() => surface.restoreWindow(0), /正整数/u);
  await surface.restoreWindow(77);
  assert.equal(scripts.length, 1);
  assert.match(scripts[0] ?? "", /SW_RESTORE|ShowWindow/u);
  assert.equal(/SetForegroundWindow/u.test(scripts[0] ?? ""), false, "不假装能控制前台");
});
