export { App } from "./App.js";
export { AppErrorBoundary, ScopedErrorBoundary } from "./ErrorBoundary.js";
export type { ScopedErrorBoundaryVariant } from "./ErrorBoundary.js";
export { Button, buttonVariants } from "./components/ui/button.js";
export { Checkbox } from "./components/ui/checkbox.js";
export { DesktopWindowFrame } from "./DesktopWindowFrame.js";
export { WebRemoteControlDialog } from "./WebRemoteControlDialog.js";
export {
  WebRemoteControlFeatureProvider,
  useWebRemoteControlFeatureEnabled,
} from "./WebRemoteControlFeatureProvider.js";
export {
  AssistantCodeCommentFeatureProvider,
  useAssistantCodeCommentFeatureEnabled,
} from "./AssistantCodeCommentFeatureProvider.js";
export { Root } from "./Root.js";
export { UpdateStatusWindowRoot } from "./UpdateStatusWindowRoot.js";
export type { WebRemoteControlTerminalTransportState } from "./root/types.js";
export { setWebRemoteControlTerminalTransportState } from "./webRemoteControlTerminalTransportState.js";
export { ConfirmDialogHost } from "./ConfirmDialog.js";
export { Terminal } from "./Terminal.js";
export { GitGraphPane } from "./git-graph/GitGraphPane.js";
export { layoutGitGraph } from "./git-graph/layout.js";
export type {
  GitGraphCommit,
  GitGraphLayout,
  GitGraphLayoutEdge,
  GitGraphLayoutOptions,
  GitGraphLayoutRow,
  GitGraphRef,
  GitGraphRefKind,
} from "./git-graph/layout.js";
export { SSHDialog, RemoteConnectionDialog } from "./SSHDialog.js";
export { useTheme } from "./useTheme.js";
export type { Theme } from "./useTheme.js";
export { useTestActions } from "./test-actions.js";
export type { TestActions } from "./test-actions.js";
export { StoreProvider, useQuinStore } from "./store/StoreProvider.js";
export type { QuinState } from "./store/index.js";
export {
  bindRemoteWorkspacePath,
  getRemoteWorkspaceSession,
  registerBaseWorkspaceServices,
  registerRemoteWorkspaceSession,
  unbindRemoteWorkspacePath,
  unregisterRemoteWorkspaceSession,
  useRemoteWorkspaceSessionStore,
} from "./store/remoteWorkspaceSessionStore.js";
export {
  REMOTE_WORKSPACE_DISCONNECTED_ERROR_CODE,
  createRemoteWorkspaceDisconnectedError,
} from "./lib/remoteWorkspaceServiceError.js";

// Hooks —— 统一的服务和平台操作访问层
export {
  ServiceProvider,
  useServices,
  useWorkspaceServices,
  PlatformProvider,
  usePlatform,
  useSelectDirectory,
  useConnectRemote,
  useReaddir,
  useSystemInfo,
  useIntranetProbe,
  useTerminal,
  useSettings,
  useRecentProjects,
  useConfirmDialog,
  useCredentials,
  useAuthToken,
  useGitRepository,
  useGitActions,
} from "./hooks/index.js";

export { QuinIntlProvider, useQuinIntl, LocaleSwitcher } from "./i18n/index.js";
export { ResourceManagerApp } from "./resource-manager/ResourceManagerApp.js";
export type {
  ResourceManagerAppProps,
  ResourceManagerTab,
} from "./resource-manager/ResourceManagerApp.js";
export type { IntlInstance } from "./i18n/index.js";
export {
  FileDisplayInline,
  createFileDisplayDom,
  getFileDisplayPath,
  resolveFileDisplayDescriptor,
  setDefaultFileDisplayBasePath,
} from "./lib/fileDisplay.js";
export type { FileDisplayDescriptor, FileDisplayOptions } from "./lib/fileDisplay.js";
export { playTaskNotificationSound } from "./lib/taskNotificationSound.js";
export { installDocumentHiddenMotionPause } from "./lib/documentHiddenMotionPause.js";
export {
  applyUiFontSizePx,
  loadUiFontSizePx,
  subscribeToUiFontSizeStorageChanges,
} from "./lib/uiFontSize.js";
export {
  generateMobileDeviceFingerprint,
  getStreamClientId,
  setStreamClientId,
} from "./lib/streamClientId.js";
export { GlobalDatabaseStartupLoading } from "./root/GlobalDatabaseStartupLoading.js";
export { QuinAboutLogo, QuinWordmarkLogo } from "./components/ui/QuinAboutLogo.js";

// 移动端外壳标准件：Web 远控页（packages/web）与手机 UI 共用同一批组件，
// 之前只有 mobile-ui 内部 barrel 导出，包外只能深导入；这里补到包级入口。
export { QuinAppLogo } from "./components/mobile-ui/QuinAppLogo.js";
export {
  DevicePlatformIcon,
  getDevicePlatformLabel,
} from "./components/mobile-ui/DevicePlatformIcon.js";
export {
  BottomSheet,
  BottomSheetClose,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetHeader,
  BottomSheetTitle,
  BottomSheetTrigger,
} from "./components/mobile-ui/bottom-sheet.js";
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "./components/ui/dialog.js";

// 数据同步：设备 source-settings 附件服务登记（renderer 收 MessagePort 后写入）。
export {
  ensureSourceSettingsServices,
  getSourceSettingsServices,
  registerSourceSettingsServices,
  useSourceSettingsServices,
} from "./store/sourceSettingsServiceStore.js";

// 桌面启动器 / 截图 / 录屏独立窗口复用的标准件与工具。
export { toast, dismissToast, updateToast } from "./components/ui/toast.js";
export type { ToastOptions } from "./components/ui/toast.js";
export { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "./components/ui/popover.js";
export { Textarea } from "./components/ui/textarea.js";
export { Kbd, KbdGroup } from "./components/ui/kbd.js";
export { createStandaloneTranslator } from "./i18n/standalone.js";
export type { StandaloneTranslate } from "./i18n/standalone.js";
export { playLauncherSound } from "./lib/launcherSounds.js";
export type { LauncherSound } from "./lib/launcherSounds.js";
