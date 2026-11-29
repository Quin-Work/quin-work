// input-prediction（CLI core 部分）公开入口。
//
// 手机远控输入预测的纯函数面：草稿归一、轮数门槛、上下文组装、提示词、响应解析、
// 候选收敛、决策与一次模型调用的编排壳。模型执行面由调用方注入，本目录不碰 runtime 状态。
// 规格：上游 docs/web-remote-control/mobile-input-prediction.md（本仓尚未迁入该文档）。
export {
  INPUT_PREDICTION_QUERY_SOURCE,
  INPUT_PREDICTION_MODEL_TIMEOUT_MS,
  INPUT_PREDICTION_CONTEXT_TURNS,
  INPUT_PREDICTION_ASSISTANT_MAX_CHARS,
  INPUT_PREDICTION_CONTEXT_MAX_CHARS,
  INPUT_PREDICTION_CONFIDENCE_THRESHOLD,
  INPUT_PREDICTION_NEXT_INPUT_MIN_TURNS,
  INPUT_PREDICTION_DRAFT_MIN_TURNS,
  buildInputPredictionContext,
  buildInputPredictionMessages,
  decideInputPrediction,
  generateInputPredictionCandidates,
  inputPredictionMinTurns,
  normalizeInputPredictionDraft,
  parseInputPredictionResponse,
  toInputPredictionSuffix,
  type InputPredictionCandidate,
  type InputPredictionModelCall,
  type InputPredictionModelMessage,
  type InputPredictionOutcome,
  type InputPredictionTurnContext,
} from "./sidecar.js";
