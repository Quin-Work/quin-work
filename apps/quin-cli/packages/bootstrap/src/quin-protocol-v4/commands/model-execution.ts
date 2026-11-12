import type { ModelRequestAuth } from "@quin/contracts";
import type { CommandPayloadMap } from "@quin/shared/quin-protocol-v4";
import type { SendInputOptions } from "../../app/types.js";

/**
 * 两种输入协议共用执行材料投影；不把 Secret/Ticket 放入可持久化的 intent。
 *
 * 归属：v4 原生层自己的执行材料投影。原文件在 `quin-protocol/`（旧协议目录），
 * 会被 v4 boundary 测试判为「新调老」；逻辑本身只依赖 contracts/shared/app 类型，
 * 因此下沉到 v4 目录，旧目录保留同名薄壳给 legacy 入口。
 */
export function createModelExecutionContext(
  input: NonNullable<CommandPayloadMap["sendText"]["modelExecution"]>,
): NonNullable<SendInputOptions["modelExecution"]> {
  const requestAuth = input.requestAuth ? freezeRequestAuth(input.requestAuth) : undefined;
  return {
    ...(input.memoryExtraction ? { memoryExtraction: input.memoryExtraction } : {}),
    selectionScope: "execution",
    ...(requestAuth
      ? {
          requestDependencies: { requestAuth: { source: { resolve: async () => requestAuth } } },
        }
      : {}),
    ...(input.subagents ? { subagents: input.subagents } : {}),
    ...(input.selectionFallback ? { selectionFallback: input.selectionFallback } : {}),
  };
}

function freezeRequestAuth(input: ModelRequestAuth): ModelRequestAuth {
  return Object.freeze({
    ...(input.accountScope ? { accountScope: input.accountScope } : {}),
    ...(input.apiKey ? { apiKey: input.apiKey } : {}),
    ...(input.apiKeyId ? { apiKeyId: input.apiKeyId } : {}),
    ...(input.headers ? { headers: Object.freeze({ ...input.headers }) } : {}),
  });
}
