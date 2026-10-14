import type { ModelConnectivityResult } from "@quin/shared";
import type { ModelDiscoveryDetails } from "./providerFacadeServices.js";
import type { ProviderSettingsConnectivityTester } from "./providerFacadeServices.js";

interface FormalModelConnectivityInput {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
  readonly selection: {
    readonly providerId: string;
    readonly modelId: string;
  };
}

type FormalModelConnectivityExecutor = (
  input: FormalModelConnectivityInput,
) => Promise<{ readonly success: true }>;

/**
 * 设置页只负责把已经落盘并进入 Registry 的 ModelSelection 交给目标 Environment。
 * Provider 鉴权、headers、reasoning 映射和流消费全部由正式 Model 执行链负责。
 */
export function createProviderSettingsConnectivityTester(dependencies: {
  readonly testModelConnectivity: FormalModelConnectivityExecutor;
}): ProviderSettingsConnectivityTester {
  return async (input) => {
    try {
      await dependencies.testModelConnectivity({
        workspacePath: input.workspacePath,
        ...(input.workspaceIdentity ? { workspaceIdentity: input.workspaceIdentity } : {}),
        selection: {
          providerId: input.providerId,
          modelId: input.modelId,
        },
      });
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: { message: error instanceof Error ? error.message : String(error) },
      };
    }
  };
}

export type { ModelConnectivityResult };

interface FormalModelDiscoveryInput {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
  readonly providerId: string;
  readonly protocol?: "openai-models" | "ollama-tags";
}

type FormalModelDiscoveryExecutor = (input: FormalModelDiscoveryInput) => Promise<{
  readonly details?: Record<string, ModelDiscoveryDetails>;
  readonly endpoint: string;
  readonly models: string[];
  readonly protocol: "openai-models" | "ollama-tags";
}>;

/**
 * 端点模型探测（FR-3.3）：与连通性测试同一条"交给目标 Environment"的边界，
 * 但**不需要 provider 可执行**——探测只是问端点有哪些模型，是配好 baseUrl 之后的第一件事。
 *
 * 失败原样带回端口那句话（"探测失败：<url> 返回 <status>…"），
 * 界面直接显示即可，不在这里改写成第二套文案。
 */
export function createProviderSettingsModelDiscoveryTester(dependencies: {
  readonly discoverModels: FormalModelDiscoveryExecutor;
}): (input: FormalModelDiscoveryInput) => Promise<
  | {
      readonly details?: Record<string, ModelDiscoveryDetails>;
      readonly endpoint: string;
      readonly models: string[];
      readonly protocol: "openai-models" | "ollama-tags";
      readonly success: true;
    }
  | { readonly error: { readonly message: string }; readonly success: false }
> {
  return async (input) => {
    try {
      const result = await dependencies.discoverModels(input);
      return { ...result, success: true };
    } catch (error) {
      return {
        error: { message: error instanceof Error ? error.message : String(error) },
        success: false,
      };
    }
  };
}
