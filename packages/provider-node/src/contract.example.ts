/**
 * provider-node 标准调用示例：宿主在启动时解析配置路径，在文件边界做版本化编解码。
 *
 * 只依赖 `contract.ts` 的符号：内置配置的下载/缓存/物化对调用方是黑盒，
 * 契约只承诺"路径怎么给"与"文件怎么写回"。
 */
import {
  createNodeProviderRuntimePathEnv,
  decodeProviderConfigFile,
  encodeProviderConfigFile,
  resolveNodeProviderRuntimePaths,
  type NodeProviderRuntimePaths,
} from "./contract.js";

/** 启动入口从环境变量取路径；两者必须同时提供，否则返回 null / 抛错。 */
export function exampleResolveProviderPaths(
  env: Readonly<Record<string, string | undefined>>,
): NodeProviderRuntimePaths | null {
  return resolveNodeProviderRuntimePaths(env);
}

/** 子进程/代理需要把同一组路径传下去时，用这里生成环境变量。 */
export function exampleProviderPathEnv(paths: NodeProviderRuntimePaths): Record<string, string> {
  return createNodeProviderRuntimePathEnv(paths);
}

/** 文件边界：读入版本化信封 → 规范化 → 写回同一信封（不泄漏内部模型）。 */
export function exampleNormalizeProviderConfigFile(input: unknown): unknown {
  return encodeProviderConfigFile(decodeProviderConfigFile(input));
}
