// apps/quin-cli/packages/core/tests/helpers/runtime-entries.ts

// 测试工具：构造带 source 元数据的真实/合成用户消息 RuntimeMessageEntry。
// 复用 message-history 的正式工厂函数与 metadata 构造器，保证与生产形态一致；
// 后续 Task 6 / Task 9 的测试同样复用本文件。
import type { RuntimeMessageEntry } from "../../src/agent/message-history.js";
import {
  createRuntimeUserEntry,
  legacySyntheticRuntimeMetadata,
  realUserRuntimeMetadata,
} from "../../src/agent/message-history.js";

/** 构造 source=real_user 的用户消息 entry（真实用户输入，handoff 切分的收集对象）。 */
export function realUserRuntimeEntry(text: string): RuntimeMessageEntry {
  return createRuntimeUserEntry(text, realUserRuntimeMetadata());
}

/** 构造 source=legacy_synthetic 的用户消息 entry（旧合成口径，handoff 收集时应被跳过）。 */
export function legacySyntheticRuntimeEntry(text: string): RuntimeMessageEntry {
  return createRuntimeUserEntry(text, legacySyntheticRuntimeMetadata());
}
