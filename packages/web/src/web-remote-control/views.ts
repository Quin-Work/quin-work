// 上游 a4b44451 packages/web/src/web-remote-control/views.ts
//
// 上游 views.ts 同时导出 domain 屏幕文案与 8 个 ui/*.tsx 视图。
// 第 1 批只迁了底层模块，8 行 ui 导出先注释；第 2 批补完 ui/ 子目录后已按上游顺序恢复。
export * from "./domain/webRemoteControlScreenCopy.js";
export * from "./ui/webRemoteControlBrand.js";
export * from "./ui/webRemoteControlConnectingScreen.js";
export * from "./ui/webRemoteControlConnectionSheet.js";
export * from "./ui/webRemoteControlDeviceListPage.js";
export * from "./ui/webRemoteControlFailureScreen.js";
export * from "./ui/webRemoteControlScanPage.js";
export * from "./ui/webRemoteControlSwitchAccountDialog.js";
export * from "./ui/webRemoteControlVersionNotice.js";
