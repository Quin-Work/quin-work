// 旧协议目录的兼容薄壳：实现已下沉到 `quin-protocol-v4/commands/prompt-rejection.ts`
// （v4 原生层不得 import 旧协议目录；方向只允许旧 → 新）。
export { describePromptAdmissionRejection } from "../quin-protocol-v4/commands/prompt-rejection.js";
