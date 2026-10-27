/**
 * identity 标准调用示例：三个身份文件 + 设置页显式值 → 一份唯一快照。
 *
 * 优先级是**字段级**的（设置页 > 身份文件 > 默认值），调用方只从 `contract.ts` 取符号。
 */
import {
  IDENTITY_FILE_NAMES,
  findRelationshipPreset,
  resolveIdentity,
  type IdentityFileContents,
  type IdentityOverlay,
  type IdentitySnapshot,
  type RelationshipPreset,
} from "./contract.js";

/** IDE 新建身份文件时用的三个名字。 */
export const exampleIdentityFileNames = IDENTITY_FILE_NAMES;

/** 用户磁盘上的三个文件内容（缺文件用 null，不要用空串冒充）。 */
export const exampleIdentityFiles: IdentityFileContents = {
  identity: "---\nname: 小囊\n---\n\n我是小囊。\n",
  soul: "---\nname: 深夜模式\nbehavior:\n  proactiveness: high\n---\n\n先确认再动手。\n",
  user: "---\naddress: 老板\nrelationship: colleague\n---\n\n习惯先看结论。\n",
};

/** 解析成唯一快照；overlay 只覆盖用户显式设置过的字段。 */
export function exampleResolveIdentity(overlay?: IdentityOverlay): IdentitySnapshot {
  return resolveIdentity({ files: exampleIdentityFiles, overlay });
}

/** 关系档位只是默认值，用户改了就以用户的为准。 */
export function exampleRelationshipPreset(id: string): RelationshipPreset | undefined {
  return findRelationshipPreset(id);
}
