// 手机远控输入预测（ghost hint）在 Host 侧的总开关。
// 规格：上游 docs/web-remote-control/mobile-input-prediction.md「开关」（本仓尚未迁入该文档）。
//
// 同一个判定同时决定两件事，二者必须一致：
// - v4 hello.capabilities.inputPrediction（手机据此决定是否发起预测）；
// - conversationInputPredictionV4 是否真的转发给 CLI（关闭时直接回 unavailable）。
// 两处各写一遍判定，就会出现「手机看到能力位却永远拿不到候选」的假开。

/** 环境变量名：未设置或为空时取缺省（开启）；"1" 开启；"0" 或其它任何值关闭。 */
export const REMOTE_INPUT_PREDICTION_ENV = "QUIN_REMOTE_INPUT_PREDICTION";

/**
 * 未设置环境变量时的缺省：开启。
 * 每次请求会调用一次模型，需要关闭时显式设为 "0"。
 */
export const REMOTE_INPUT_PREDICTION_DEFAULT_ENABLED = true;

/** 输入预测是否开启（缺省开启）。 */
export function isRemoteInputPredictionEnabled(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  const raw = env[REMOTE_INPUT_PREDICTION_ENV]?.trim();
  if (raw === undefined || raw === "") return REMOTE_INPUT_PREDICTION_DEFAULT_ENABLED;
  return raw === "1";
}
