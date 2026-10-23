import { Menu, type BrowserWindow } from "electron";
import {
  DesktopCommandIds,
  PlatformChannels,
  desktopMenuMessageIds,
  getDesktopMenuMessage,
  type DesktopAppMenuId,
  type DesktopMenuCommand,
  type Locale,
} from "@quin/shared";
import { resolveMenuAccelerator } from "./desktopApplicationMenu.js";

/** 菜单触发后需要由 renderer 执行的界面动作（main 进程无法直接改界面状态）。 */
function sendMenuCommand(
  window: BrowserWindow,
  command: DesktopMenuCommand,
): void {
  if (window.isDestroyed()) {
    return;
  }
  window.webContents.send(PlatformChannels.DesktopMenuCommand, command);
}

function buildEditMenuTemplate(
  locale: Locale,
): Electron.MenuItemConstructorOptions[] {
  const label = (id: keyof typeof desktopMenuMessageIds) =>
    getDesktopMenuMessage(locale, desktopMenuMessageIds[id]);
  return [
    { label: label("editUndo"), role: "undo" },
    { label: label("editRedo"), role: "redo" },
    { type: "separator" },
    { label: label("editCut"), role: "cut" },
    { label: label("editCopy"), role: "copy" },
    { label: label("editPaste"), role: "paste" },
    { label: label("editDelete"), role: "delete" },
    { type: "separator" },
    { label: label("editSelectAll"), role: "selectAll" },
  ];
}

/**
 * 构建并弹出标题栏原生菜单。
 *
 * 只服务 Windows / Linux（macOS 使用系统菜单栏）；
 * 所有渲染与交互由 Electron 原生菜单负责，renderer 只提供 menuId 与坐标。
 */
export function popupDesktopAppMenu({
  window,
  menuId,
  position,
  locale,
  executeDesktopCommand,
  shortcutBindings,
  disableShortcutAccelerators,
}: {
  window: BrowserWindow | null;
  menuId: DesktopAppMenuId;
  position: { x: number; y: number };
  locale: Locale;
  executeDesktopCommand: (command: string) => Promise<unknown>;
  /** setting.json 里的快捷键用户覆盖：菜单右侧的 accelerator 与设置页保持同一来源。 */
  shortcutBindings?: Record<string, string[]>;
  /** 快捷键录制态：摘掉 accelerator，避免录制按键直接触发命令。 */
  disableShortcutAccelerators?: boolean;
}): void {
  if (!window || window.isDestroyed()) {
    return;
  }

  const label = (id: keyof typeof desktopMenuMessageIds) =>
    getDesktopMenuMessage(locale, desktopMenuMessageIds[id]);
  const accelerator = (commandId: string, fallback: string) =>
    resolveMenuAccelerator(
      { shortcutBindings, disableShortcutAccelerators },
      commandId,
      fallback,
    );

  const template: Electron.MenuItemConstructorOptions[] = [];

  if (menuId === "file") {
    template.push(
      {
        label: label("fileNewTask"),
        accelerator: accelerator("newTask", "CmdOrCtrl+N"),
        click: () => sendMenuCommand(window, "newTask"),
      },
      {
        label: label("fileOpenWorkspace"),
        accelerator: accelerator("openWorkspace", "CmdOrCtrl+O"),
        click: () => void executeDesktopCommand(DesktopCommandIds.OpenWorkspace),
      },
      { type: "separator" },
      {
        label: label("fileCloseWindow"),
        // Ctrl+W 走 closeActiveContext：先关当前上下文（右侧面板 tab），
        // 没有可关的上下文时才由 Root 关闭窗口。两者共用同一绑定，避免双快捷键。
        accelerator: accelerator("closeActiveContext", "CmdOrCtrl+W"),
        click: () => void executeDesktopCommand(DesktopCommandIds.CloseWindow),
      },
    );
  } else if (menuId === "edit") {
    template.push(...buildEditMenuTemplate(locale));
  } else if (menuId === "view") {
    template.push(
      {
        label: label("viewToggleSidebar"),
        accelerator: accelerator("toggleSidebar", "CmdOrCtrl+B"),
        click: () => sendMenuCommand(window, "toggleSidebar"),
      },
      {
        label: label("viewToggleTerminal"),
        accelerator: accelerator("toggleTerminal", "CmdOrCtrl+J"),
        click: () => sendMenuCommand(window, "toggleTerminal"),
      },
      {
        label: label("viewToggleSidePane"),
        accelerator: accelerator("toggleSidePane", "CmdOrCtrl+Alt+B"),
        click: () => sendMenuCommand(window, "toggleSidePane"),
      },
      { type: "separator" },
      {
        label: label("viewActualSize"),
        accelerator: accelerator("resetZoom", "CmdOrCtrl+0"),
        click: () => void executeDesktopCommand(DesktopCommandIds.ResetZoom),
      },
      {
        label: label("viewZoomIn"),
        accelerator: accelerator("zoomIn", "CmdOrCtrl+="),
        click: () => void executeDesktopCommand(DesktopCommandIds.ZoomIn),
      },
      {
        label: label("viewZoomOut"),
        accelerator: accelerator("zoomOut", "CmdOrCtrl+-"),
        click: () => void executeDesktopCommand(DesktopCommandIds.ZoomOut),
      },
      { type: "separator" },
      {
        label: label("viewToggleFullScreen"),
        accelerator: accelerator("toggleFullScreen", "F11"),
        click: () => void executeDesktopCommand(DesktopCommandIds.ToggleFullScreen),
      },
    );
  } else {
    template.push(
      {
        label: label("helpCheckForUpdates"),
        click: () => void executeDesktopCommand(DesktopCommandIds.CheckForUpdates),
      },
      {
        label: label("helpFeedback"),
        click: () => void executeDesktopCommand(DesktopCommandIds.OpenFeedback),
      },
      {
        label: label("helpExportLogs"),
        click: () => void executeDesktopCommand(DesktopCommandIds.ExportLogs),
      },
      { type: "separator" },
      {
        label: label("helpResourceManager"),
        click: () => void executeDesktopCommand(DesktopCommandIds.OpenResourceManager),
      },
      // 关于固定放在最后，与资源管理器之间留一条分隔线：它是信息项，不是操作项。
      { type: "separator" },
      {
        label: label("helpAbout"),
        click: () => void executeDesktopCommand(DesktopCommandIds.ShowAbout),
      },
    );
  }

  const menu = Menu.buildFromTemplate(template);
  menu.popup({
    window,
    x: Math.round(position.x),
    y: Math.round(position.y),
  });
}
