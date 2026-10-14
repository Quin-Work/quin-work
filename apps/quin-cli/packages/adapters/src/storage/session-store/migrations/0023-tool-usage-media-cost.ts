// 媒体成本与用量进工具账本（PRD-Quin-Work.md FR-10.12）。
//
// 为什么是四列而不是一列"用量"：文本按 token、图像按张、视频按秒、语音按分钟或千字符——
// **单位不同的数字不能相加**。把 3 张图和 3 秒视频都记成 quantity=3，求和得到的是没有意义的 6；
// 所以用量必须自带单位，聚合时按 (capability, unit) 分组。
//
// 四列都允许为空：**缺省 = 未计算/未知，不是 0**（口径见 session-store.port.ts 的 ToolUsageRecord）。
export const TOOL_USAGE_MEDIA_COST_MIGRATION_SQL = `
      alter table tool_usage add column cost_amount real;
      alter table tool_usage add column usage_capability text;
      alter table tool_usage add column usage_unit text;
      alter table tool_usage add column usage_quantity real;
`;
