import type { RuntimeAttachmentEntry, RuntimeMessageEntry } from "../../agent/message-history.js";
import { collectSkillsListingAttachment } from "../../skills/listing.js";
import type { AgentRuntimeInternal } from "../internal.js";
import { currentSkillCatalog } from "../methods/context.js";

/**
 * skill 列表增量：按实时目录的当前快照，对给定历史回放已公告的行。
 *
 * 两条调用路径都必须用它：普通请求收集对比整段历史，compact 重建对比保留段
 * （否则 compact 后第一次请求没有 skill 名单）。已恢复的列表不改写——冷恢复、rewind 后
 * 变化的行由下一次收集追加，prompt 前缀保持字节稳定。
 */
export function collectSkillsListing(
  runtime: AgentRuntimeInternal,
  entries: readonly RuntimeMessageEntry[],
  tools: readonly { name: string }[],
): RuntimeAttachmentEntry | undefined {
  return collectSkillsListingAttachment({
    outcome: currentSkillCatalog(runtime),
    entries,
    tools,
    metadataBudget: runtime.config.skillMetadataBudget,
  });
}
