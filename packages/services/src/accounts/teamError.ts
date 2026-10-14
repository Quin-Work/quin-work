/**
 * 团队仓库的错误类型（`kind` 决定 HTTP 状态码，见路由层）。
 *
 * 单独成文件的理由与 `inviteRepo.ts` 一样（本仓库自己的 400 行上限），但还有一个
 * 更要紧的原因：它是 `teamRepo` / `teamLifecycle` / `inviteRepo` 三方共用的**叶子模块**。
 * 放在 `teamRepo.ts` 里的话，`teamLifecycle.ts` 与 `teamRepo.ts` 就得互相 import——
 * 形成运行时循环依赖（ESM 能跑通，但那是靠"调用发生在两个模块都求值之后"的巧合，
 * 不是设计）。放到这里，依赖方向永远是单向的。
 *
 * `teamRepo.ts` 仍然**再导出一遍**这个类：既有的 import 路径（含 `@luan/services/node`）
 * 一行都不用改。
 */
export class TeamError extends Error {
  readonly kind: "conflict" | "invalid" | "not_found";

  constructor(kind: "conflict" | "invalid" | "not_found", message: string) {
    super(message);
    this.name = "TeamError";
    this.kind = kind;
  }
}
