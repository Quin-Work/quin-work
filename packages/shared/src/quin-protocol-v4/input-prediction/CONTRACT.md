# remote-input-prediction

手机远控输入预测（ghost hint）：手机按草稿向桌面发起 `v4/conversation/inputPrediction` 只读查询，桌面 Host 转发给 CLI 旁路调用模型，返回最多 3 个续写候选。上游规格文档 `docs/web-remote-control/mobile-input-prediction.md` **本仓尚未迁入**。

本模块由四处组成：

- 本目录 `contract.ts`：线格式 schema 与纯函数（本轮已落）。
- CLI `apps/quin-cli/packages/core/src/input-prediction/`：提示词、上下文组装、候选收敛、决策与一次模型调用的编排壳（纯函数，模型执行面由调用方注入，本轮已落）。
- CLI `bootstrap/src/quin-protocol/input-prediction-handler.ts`：`v4/conversation/inputPrediction` 协议处理（**未移植**，待接线）。
- `packages/services/src/quin-agent/inputPredictionSwitch.ts`：Host 侧开关，决定 hello 的能力位与请求是否转发（**未移植**，待接线）。

不变量：

- 只读：预测不写会话、不进历史、不产生任务事件。
- 失败静默：开关关闭、无模型、超时或报错一律回 `unavailable`，不向手机报错。
- hello 里的 `capabilities.inputPrediction` 和请求是否真的转发由同一个开关决定，二者必须一致。Quin 的 `clientHello`/subscribe 参数里已有该能力位，尚无写入方。
- 同会话新请求会取消旧请求；`requestId` 原样回显，手机据此丢弃过期响应。
