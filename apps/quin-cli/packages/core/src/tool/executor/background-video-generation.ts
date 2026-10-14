// ============================================================
// 视频生成的后台面接线（PRD-Quin-Work.md FR-15.6）
// ============================================================
// 工具层只交句柄，生命周期其余四件事在后台追踪器里按工具名分派：观察（getSnapshot）、
// 等待终态（waitForTerminal）、可取消性（cancellable）与终态通知文案。
//
// 集中成一个小模块是为了让 background-tasks.ts 只多三行分派（与 background-stop-*.ts
// 对 background.ts 的处理同款）：那边已经顶到 max-lines，视频这一支的细节留在本文件里
// 更容易读，也避免它继续膨胀。
//
// 取消**不在这里**：停止动作走 runtime.stopBackgroundTask 的 `local_video_generation` 分支
// （background-stop-video-generation.ts），最终落到同一个端口的 cancelTask。

import type { VideoGenerationPort, VideoGenerationTaskSnapshot } from "@quin/contracts";
import { GENERATE_VIDEO_TOOL_NAME } from "@quin/shared";
import { formatTaskNotification } from "../../runtime-task/notification.js";
import type { ExecutableToolCall } from "../types.js";
import { videoGenerationModelOutput } from "../handlers/generate-video.js";
import { isRecord } from "./utils.js";

/** 通知里题名的截断上限：prompt 可以很长，通知行是给人扫一眼的。 */
const VIDEO_SUBJECT_MAX_CHARS = 200;

/**
 * 生命周期提供者（观察 / 等待 / 取消）。形状与 background-tasks.ts 的同名接口结构一致。
 *
 * 端口没接后台面（没有 startBackground）时四件事整组缺席——追踪器会把任务判成 lost，
 * 不会假装能观察一个不存在的快照来源。
 */
export interface VideoGenerationLifecycleProvider {
  cancellable: boolean;
  getSnapshot?: (taskId: string) => Promise<VideoGenerationTaskSnapshot | undefined>;
  waitForTerminal?: (taskId: string) => Promise<VideoGenerationTaskSnapshot | undefined>;
}

export function videoGenerationLifecycleProvider(
  port: VideoGenerationPort | undefined,
): VideoGenerationLifecycleProvider {
  if (port?.startBackground === undefined) return { cancellable: false };
  return {
    ...(typeof port.getTask === "function"
      ? {
          getSnapshot: (taskId: string) => Promise.resolve(port.getTask?.(taskId)),
        }
      : {}),
    ...(typeof port.waitForTask === "function"
      ? { waitForTerminal: (taskId: string) => Promise.resolve(port.waitForTask?.(taskId)) }
      : {}),
    // 取消能力以方法存在为准（与 dwf 分支同一纪律）：端口在场即可取消——详情页停止与
    // 后台面板停止共用同一条路。
    cancellable: typeof port.cancelTask === "function",
  };
}

export function isVideoGenerationTool(name: string): boolean {
  return name === GENERATE_VIDEO_TOOL_NAME;
}

/**
 * 判别一个快照是不是视频任务的：`progress` 是它的专属字段（每次快照都会带一行进度），
 * 拿它当判别位比按 taskType 猜更稳——快照是跨包契约，`in` 收窄 + typeof 两道检查都要。
 */
export function isVideoGenerationTaskSnapshot(
  value: unknown,
): value is VideoGenerationTaskSnapshot {
  return isRecord(value) && typeof value.progress === "string";
}

export function formatVideoGenerationTaskNotification(input: {
  /** 追踪器的三词（completed / failed / killed），由调用方归一化后传入。 */
  notificationStatus: "completed" | "failed" | "killed";
  snapshot: VideoGenerationTaskSnapshot | undefined;
  taskId: string;
  toolCall: ExecutableToolCall;
}): string {
  const subject = videoGenerationSubject(input.toolCall, input.taskId);
  const outcome = input.snapshot?.outcome;
  return formatTaskNotification({
    description: subject,
    ...(input.snapshot?.error === undefined ? {} : { error: input.snapshot.error }),
    // 产物只在真的拿到片时给：失败/取消时 `result` 缺席，说明落到 `<error>` 那一句。
    ...(outcome?.ok ? { result: JSON.stringify(videoGenerationModelOutput(outcome)) } : {}),
    status: input.notificationStatus,
    summary: videoGenerationSummary(subject, input.notificationStatus),
    taskId: input.taskId,
    // 与 legacy `Workflow` / dwf 共用同一张格式器：这一支走通用形状（task-id / status /
    // summary / result / error），没有 bash 的 stdout 尾也没有 workflow 的 reports。
    taskType: "local_video_generation",
    toolUseId: input.toolCall.id,
  });
}

/** 题名只能是 prompt（视频生成没有 description 参数）；过长就截断，别让通知行被一段提示词占满。 */
function videoGenerationSubject(toolCall: ExecutableToolCall, taskId: string): string {
  const input = isRecord(toolCall.input) ? toolCall.input : {};
  const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";
  if (prompt.length === 0) return taskId;
  return prompt.length > VIDEO_SUBJECT_MAX_CHARS
    ? `${prompt.slice(0, VIDEO_SUBJECT_MAX_CHARS)}…`
    : prompt;
}

function videoGenerationSummary(
  subject: string,
  status: "completed" | "failed" | "killed",
): string {
  const prefix = `Background video generation "${subject}"`;
  switch (status) {
    case "completed":
      return `${prefix} completed; the videos are in the result below.`;
    case "killed":
      return `${prefix} was stopped.`;
    case "failed":
      return `${prefix} failed.`;
  }
}
