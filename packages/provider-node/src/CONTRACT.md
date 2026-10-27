# provider-node

Node 侧的 provider 配置运行时（PRD-Quin-Work.md FR-12.5 / 12.12）：内置 provider 配置的
下载 / 缓存 / 物化、个人配置读写，以及模型选择解析。只服务持有文件系统与网络的 Node 宿主，
渲染进程不直接导入。

## 公开入口

跨模块只从 `packages/provider-node/src/contract.ts` 进入（包级入口 `index.ts` 服务既有调用方）：

- 路径与环境：`resolveNodeProviderRuntimePaths`、`createNodeProviderRuntimePathEnv`、
  `QUIN_BUILTIN_PROVIDER_CONFIG_FILE_ENV`、`QUIN_PERSONAL_PROVIDER_CONFIG_FILE_ENV`、
  `PERSONAL_PROVIDER_CONFIG_FILE_NAME`；
- 文件格式：`decodeProviderConfigFile`、`encodeProviderConfigFile`、
  `UnsupportedProviderConfigVersionError`；
- 内置配置源：`NodeQuinBuiltinProviderConfigSource`、`materializeQuinBuiltinProviderConfig`、
  `resolveQuinBuiltinCachePaths`、`QuinBuiltinRemoteSynchronizer`；
- 个人配置仓库：`NodePersonalProviderConfigRepository` / `createNodePersonalProviderConfigRepository`；
- 运行时装配：`NodeProviderConfigRuntime`、`NodeProviderRegistryRuntime`、
  `createNodeModelSelectionFacade`。

## 最小示例

```ts
const paths = resolveNodeProviderRuntimePaths(process.env);
// { quinBuiltinFilePath: "...", personalFilePath: "..." } 或 null

const env = createNodeProviderRuntimePathEnv(paths!); // 传给子进程

const next = encodeProviderConfigFile(decodeProviderConfigFile(fileJson));
// 规范化后仍是同一个 { schemaVersion, config } 信封
```

完整可编译版本见 `contract.example.ts`。

## 关键不变量

- **路径成对出现**：内置配置与个人配置路径必须同时存在；只给一半直接抛错，都不给返回 `null`；
  读取时 trim，空串按未设置处理。
- **信封版本化**：缺少 `schemaVersion`、版本高于当前支持、或结构不合法的文件一律拒绝；
  错误类型为 `UnsupportedProviderConfigVersionError`，并带上 `version`（缺失时为 `null`）。
- **编解码对称**：`encodeProviderConfigFile(decodeProviderConfigFile(x))` 保留 `providerOrder`
  与 `defaultModelSelection`，不把内部 `ProviderConfigMap` / `ModelConfigRules` 泄漏到文件里。
- **不改调用方数据**：解码/编码返回新对象，原始文件内容保持不变。
- **旧手动规则只在文件边界规范化**：合法旧形状可读，未知/缺少必填字段仍拒绝（不靠删字段伪装成功）。

## 边界

- 不定义 provider 的语义类型与校验规则（属于 `provider`），不承载 UI 展示逻辑。
- 不决定内置配置"从哪台机器来"；远端同步由调用方注入，网络与磁盘失败都要显式上抛。
