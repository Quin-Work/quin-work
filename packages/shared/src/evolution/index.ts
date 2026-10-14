/**
 * 进化（PRD-Quin-Work.md FR-18.E 组）的**声明式资产修改管线**。
 *
 * 与其他 node 实现同属「子路径导出」约定：本模块用 `node:fs`，因此**不走根入口**
 * （根入口必须 browser-safe）。
 *
 * 边界（E7）在 `proposal.ts`：只允许改 Markdown 声明式资产，绝不触碰程序代码；
 * 应用与回滚（E5）在 `apply.ts`：先记账后动手、回滚前校验内容、写入原子。
 */
export {
  AGENTS_FILE_NAME,
  EVOLUTION_ASSET_KINDS,
  EVOLUTION_ROOT_SUBDIR,
  classifyEvolutionTarget,
  parseEvolutionProposal,
  validateEvolutionProposal,
  type EvolutionAssetKind,
  type EvolutionProposal,
  type EvolutionTargetClassification,
} from "./proposal.js";
export {
  EVOLUTION_SIGNAL_MIN_COUNT,
  buildEvolutionPrompt,
  candidateIdForProposal,
  parseEvolutionProposalsResponse,
  selectEvolutionCandidates,
  stripCodeFence,
  type BuildEvolutionPromptInput,
  type EvolutionCandidate,
  type EvolutionPrompt,
  type EvolutionSignalInput,
  type EvolutionSignalKind,
  type ParseProposalResponseResult,
  type SelectEvolutionCandidatesOptions,
} from "./generate.js";
export {
  EVOLUTION_CYCLE_STEPS,
  advanceEvolutionCycle,
  createEvolutionCycleRun,
  formatEvolutionCycleSummary,
  nextEvolutionCycleStep,
  readEvolutionCycleRun,
  readEvolutionCycleRuns,
  resetEvolutionCycleSteps,
  resolveEvolutionRunPath,
  writeEvolutionCycleRun,
  type EvolutionCycleRun,
  type EvolutionCycleStep,
  type EvolutionCycleStepRecord,
  type EvolutionCycleStepStatus,
} from "./cycle.js";
export {
  DEFAULT_EVOLUTION_AUTO_APPLY_POLICY,
  EVOLUTION_RISKS,
  evaluateAutoApply,
  readEvolutionAutoApplyPolicy,
  resolveEvolutionPolicyPath,
  writeEvolutionAutoApplyPolicy,
  type EvolutionAutoApplyDecision,
  type EvolutionAutoApplyPolicy,
  type EvolutionRisk,
} from "./auto-apply.js";
export {
  EVOLUTION_GENERATE_WORKFLOW_NAME,
  EVOLUTION_GENERATE_WORKFLOW_SCRIPT,
} from "./workflow-template.js";
export {
  MIN_IMPACT_SAMPLE,
  compareEvolutionImpact,
  evaluateRollbackSuggestion,
  type EvolutionImpactComparison,
  type EvolutionImpactDirection,
  type EvolutionImpactMetric,
  type EvolutionImpactSignals,
} from "./impact.js";
export {
  BEHAVIOR_SHRINK_RATIO,
  compareBehaviorReplay,
  type BehaviorReplayComparison,
  type BehaviorReplaySample,
} from "./replay-compare.js";
export {
  REPLAY_VERDICTS,
  createReplaySandbox,
  evaluateReplayGate,
  readReplayResults,
  recordReplayResult,
  resolveReplayResultPath,
  runEvolutionReplay,
  staticReplayRunner,
  type ReplayCheck,
  type ReplayResult,
  type ReplayRunner,
  type ReplayVerdict,
} from "./replay.js";
export {
  applyEvolutionProposal,
  listEvolutionAssetPaths,
  readEvolutionApplications,
  readEvolutionProposals,
  resolveEvolutionJournalPath,
  resolveEvolutionProposalPath,
  resolveEvolutionRoot,
  resolveEvolutionTargetPath,
  revertEvolutionApplication,
  writeEvolutionProposal,
  type EvolutionApplication,
  type EvolutionJournalEvent,
  type EvolutionReplayRecord,
  type EvolutionJournalEventType,
} from "./apply.js";
