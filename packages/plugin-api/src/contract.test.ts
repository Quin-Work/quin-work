// plugin-api 的契约测试（architecture-governance 对 managed 模块的必需产物）。
// 本包的核心约束是「只有类型、没有运行时代码」：四个入口在运行时必须没有任何导出。
// 一旦有人写了运行时的值导出，扩展作者就会以为包里带实现，而发布产物里并没有 JS。
import { describe, expect, it } from "vitest";
import * as contractEntry from "./contract.js";
import * as manifestEntry from "./manifest.js";
import * as sessionsEntry from "./sessions.js";
import * as protocolV4Entry from "./protocol-v4.js";
import { exampleExtension, exampleSend, exampleSlots } from "./contract.example.js";
import { pluginApiModule } from "./module.js";

/** 四个入口的运行时命名空间：类型包的每一条导出都应是 type-only，命名空间因此为空。 */
const RUNTIME_NAMESPACES: ReadonlyArray<readonly [string, object]> = [
  ["根入口", contractEntry],
  ["/manifest", manifestEntry],
  ["/sessions", sessionsEntry],
  ["/protocol-v4", protocolV4Entry],
];

describe("@quin-dev/plugin-api contract", () => {
  for (const [entry, namespace] of RUNTIME_NAMESPACES) {
    it(`${entry} 只有类型导出（运行时命名空间为空）`, () => {
      expect(Object.keys(namespace)).toEqual([]);
    });
  }

  it("模块清单的公开入口是四个类型入口", () => {
    expect(pluginApiModule.publicEntrypoints).toEqual([
      "contract.ts",
      "manifest.ts",
      "sessions.ts",
      "protocol-v4.ts",
    ]);
  });

  // 示例插件是发给插件作者的写法样例：它必须能真的加载（类型导入在编译期由 tsc 校验）。
  it("示例插件可加载，且保持清单插槽 / 会话动作 / 入口模块的形状", () => {
    expect(exampleSlots["composer.status"]?.[0]?.target).toEqual({ command: "showRate" });
    expect(exampleSend.sessionId).toBe("sess_example");
    expect(typeof exampleExtension.activate).toBe("function");
  });
});
