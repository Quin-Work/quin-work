/**
 * Win32 绑定的统一加载入口。
 *
 * 每个绑定模块（令牌 / 目录标签 / 进程）都只需要写自己的 `koffi` 声明，平台判断、koffi 加载与
 * 异常归一化在这里做一次。**不可用时必须带原因**：沙箱能力要如实回答"这台机器上到底有没有"，
 * 不能把"绑定加载失败"说成"平台不支持"。
 *
 * 一条约束（踩过）：koffi 的**命名类型是进程级全局**的，同名重复声明会抛 `Duplicate type name`。
 * 所以各绑定模块里的类型名必须全局唯一（本目录统一用 `LUAN_` 前缀分区命名）；函数声明不受影响，
 * 可以各自声明。
 */

import { loadKoffiSync, type KoffiModule } from "./koffi-availability.js";

export type Win32Binding<T> =
  | { readonly ok: true; readonly api: T }
  | { readonly ok: false; readonly reason: string };

export function bindWin32<T>(label: string, create: (koffi: KoffiModule) => T): Win32Binding<T> {
  if (process.platform !== "win32") return { ok: false, reason: "当前平台不是 Windows" };
  try {
    const koffi = loadKoffiSync();
    if (!koffi) return { ok: false, reason: "koffi 不可用（原生桥缺失）" };
    return { ok: true, api: create(koffi) };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return { ok: false, reason: `Win32 绑定加载失败（${label}）：${detail}` };
  }
}
