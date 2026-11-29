/**
 * node-repl-call-ledger 模块清单（对齐上游 architecture-governance 的 managed 模块描述）。
 * 层：node-repl-host。Quin 的 architecture-policy.yaml 把 apps/quin-cli 整体登记为 unmanaged，
 * 这份清单只记录模块边界与公开面，不参与检查器的 requires 一致性校验。
 */
export declare const nodeReplCallLedgerModule: {
    readonly id: "node-repl-call-ledger";
    readonly requires: readonly ["quin-cli"];
    readonly provides: readonly ["node-repl-call-ledger"];
    readonly publicEntrypoints: readonly ["contract.ts"];
};
//# sourceMappingURL=module.d.ts.map