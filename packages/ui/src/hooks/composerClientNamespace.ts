/**
 * Composer 客户端命名空间：同一份 localStorage 可能被多台设备复用（手机同源连多台桌面），
 * 草稿归属作用域必须按设备隔离，不能用临时 bridge ID 当命名空间。
 *
 * 单独成模块（而不是挂在 useServices 里）有两个原因：
 * 1. 大量测试会 `vi.mock("@/hooks/useServices.js")` 只提供 `useServices`，把本 hook 放在那里
 *    会让所有这类 mock 在导入期就报「没有该导出」；
 * 2. 它不依赖 `IServiceAccessor`，与 useServices 没有必然耦合。
 */
import { createContext, useContext } from "react";

const ComposerClientNamespaceContext = createContext("desktop");

export const ComposerClientNamespaceProvider = ComposerClientNamespaceContext.Provider;

export function useComposerClientNamespace(): string {
  return useContext(ComposerClientNamespaceContext);
}
