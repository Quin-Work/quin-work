/**
 * topic-resource-tool 模块清单（对齐上游 architecture-governance 的 managed 模块描述）。
 * 层：app。Quin 的 architecture-policy.yaml 把 apps/quin-cli 整体登记为 unmanaged，
 * 这份清单只记录模块边界与公开面，不参与检查器的 requires 一致性校验。
 */
export const topicResourceToolModule = {
  id: "topic-resource-tool",
  requires: ["shared", "quin-cli"],
  provides: ["topic-resource-tool"],
  publicEntrypoints: ["../handlers/read-topic-resource.ts", "contract.ts"],
} as const;
