# identity

称呼与身份（PRD-Quin-Work.md FR-19）：三个身份文件（`IDENTITY.md` / `SOUL.md` / `USER.md`）
的读写、四要素解析、行为白名单与硬底线、自由文本软策略扫描。只依赖 `@quin/shared`。

## 公开入口

跨模块只从 `packages/identity/src/contract.ts` 进入（子路径导出 `@quin/identity/*` 服务既有调用方）：

- `types.ts`：`IDENTITY_FILE_NAMES`、`RelationshipPreset`、`RELATIONSHIP_PRESETS`、`findRelationshipPreset`；
- `resolve.ts`：`resolveIdentity(options) → IdentitySnapshot`、`IdentityFileContents`、`IdentityOverlay`；
- `documents.ts`：`parseIdentityDocument`、`readAssistantName` / `readSoulFields` / `readUserFields`、
  `applyIdentityFrontmatterPatch`、三个模板函数；
- `behavior.ts`：`parseBehavior`、`proactivenessToAutonomy`、`EffectiveBehavior`；
- `scan.ts`：`scanIdentityText` / `scanIdentitySections`（只告警，不拒绝）；
- `store.ts` / `storeWatch.ts`：`createIdentityStore`、`IdentityStore`、目录解析与文件监听。

## 最小示例

```ts
const snapshot = resolveIdentity({
  files: {
    identity: "---\nname: 小囊\n---\n\n我是小囊。\n",
    soul: "---\nname: 深夜模式\nbehavior:\n  proactiveness: high\n---\n\n先确认再动手。\n",
    user: "---\naddress: 老板\nrelationship: colleague\n---\n\n习惯先看结论。\n",
  },
  overlay: { assistantName: "设置名字" }, // 设置页显式值优先
});

snapshot.assistantName; // "设置名字"（来源 setting）
snapshot.userAddress; // "老板"（来源 file）
```

完整可编译版本见 `contract.example.ts`；行为语义的补充说明见 `SPEC.md`。

## 关键不变量

- **字段级优先级**：设置页显式值 > 身份文件 > 默认值；空白覆盖值按"未设置"处理，不会清掉文件值。
- **不编造称呼**：没配置 `userAddress` 就是 `undefined`，本模块与下游都不填占位称呼；
  只有助手名有产品默认值（`DEFAULT_ASSISTANT_NAME`）。
- **关系只给默认值**：关系档位提供默认语气与称呼偏好，文件里的显式 `addressStyle` 优先。
- **不静默丢弃**：未知关系 / 无效称呼偏好 / frontmatter 异常都会进入 `warnings`。
- **硬底线不可放宽**：`behavior` 里的安全类旋钮被丢弃并标成 `hard_bottom_line`；
  破坏性操作审批、计划模式只读、自动测试不出沙箱是常量。
- **扫描是软策略**：自由文本命中只产生告警（`scanHits` 与 `scan-*` warnings），不拒绝加载。

## 边界

- 不是安全边界：真正的边界在结构化 `behavior` + 白名单 + 硬底线，不解析 prompt 文本。
- 不决定注入到哪段 prompt、不管理会话；写入磁盘只经 `IdentityStore`。
