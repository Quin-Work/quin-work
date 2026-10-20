import { app, shell } from "electron";
import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Windows 开发态的任务栏身份（dev-only）。
 *
 * 背景：Windows 11 的任务栏把**未打包进程**的窗口按可执行文件归类——按钮图标取
 * electron.exe 的图标（Electron 原子）、名字取它的 FileDescription（"Electron"），
 * 窗口自带的 `BrowserWindow.icon` 只影响 Alt+Tab / 标题栏，不参与任务栏渲染。
 * 把它变成"Quin Work + Quin图标"的唯一正规途径是：给这套身份注册一个**开始菜单
 * 快捷方式**（图标 + AppUserModelID），运行时窗口声明同一个 AUMID，Shell 就按快捷方式
 * 渲染按钮。正式安装包由 NSIS 完成这件事；开发态由这里补上。
 *
 * 三条纪律：
 * - 只在 Windows + 未打包时执行（正式包不需要、也不该覆盖 NSIS 的快捷方式）；
 * - **幂等**：`replace` 覆盖写，内容不变时重复写也无害；
 * - **绝不阻塞启动**：写不进去（权限/路径）只记 warn，开发态任务栏退回 Electron 图标。
 */
export function ensureWindowsDevTaskbarShortcut(input: {
  /** 应用根目录（`app.getAppPath()`），作为 electron.exe 的启动参数。 */
  appPath: string;
  /** 快捷方式图标（dev 用 `build/icon.ico`）。 */
  iconPath: string;
  /** 与运行中窗口声明的一致的 AUMID。 */
  appUserModelId: string;
  logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
}): void {
  if (process.platform !== "win32" || app.isPackaged) {
    return;
  }
  try {
    const linkPath = join(
      app.getPath("appData"),
      "Microsoft",
      "Windows",
      "Start Menu",
      "Programs",
      "Quin Work (Dev).lnk",
    );
    const written = shell.writeShortcutLink(
      linkPath,
      // 已存在时用 replace：旧快捷方式可能指向已移动的 Electron 或旧图标，
      // 单纯 create 在部分 Windows 版本上不会刷新 Shell 缓存，任务栏会继续显示原子图标。
      existsSync(linkPath) ? "replace" : "create",
      {
        appUserModelId: input.appUserModelId,
        args: `"${input.appPath}"`,
        cwd: input.appPath,
        description: "Quin Work development instance",
        icon: input.iconPath,
        iconIndex: 0,
        target: process.execPath,
      },
    );
    if (written) {
      input.logger.info("[dev-taskbar] dev shortcut ensured", { linkPath });
    } else {
      input.logger.warn("[dev-taskbar] writeShortcutLink 返回 false", { linkPath });
    }
  } catch (error) {
    input.logger.warn("[dev-taskbar] failed to write dev shortcut", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
