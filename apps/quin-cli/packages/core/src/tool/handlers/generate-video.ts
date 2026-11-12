// ============================================================
// GenerateVideo Tool Handler（PRD-Quin-Work.md FR-15.3 / FR-15.6）
// ============================================================

import type {
  ModelMessageContent,
  VideoGenerationOutcome,
  VideoGenerationPort,
  VideoGenerationRequest,
} from "@quin/contracts";
import {
  createMediaUsage,
  GENERATE_VIDEO_TOOL_DESCRIPTION,
  GENERATE_VIDEO_TOOL_LIMITS,
  GENERATE_VIDEO_TOOL_NAME,
  generateVideoInputSchema,
  generateVideoRuntimeOutputSchema,
  usagePatch,
} from "@quin/shared";
import type { ToolEntry, ToolExecutionContext, ToolHandler } from "../types.js";

/**
 * 视频生成工具。
 *
 * 与 `generate_image` 同构：校验输入 → 交给端口 → 映射成模型的形状。区别在"等得久"——
 * 一次出片几分钟，所以工具**不在这里等**（FR-15.6）：端口交出后台任务句柄，工具立刻返回
 * `{status:"backgrounded", backgroundTaskId}`，出片在后台继续跑。
 *
 * 取消语义随之下移，但**没有丢**：句柄交出之后，停止动作走后台任务那条唯一的路
 * （TaskStop / GUI 的 cancelBackgroundWork → runtime.stopBackgroundTask → 端口 cancelTask →
 * abort 传给 provider 的信号，轮询立刻停），所以不会出现"工具已取消、后台还在烧额度"。
 * 端口只实现同步 `generate`（老宿主 / stub）时退回**同步阻塞**的旧行为——那条路径上
 * abortSignal 直通端口，与后台化之前逐字节一致。
 *
 * 端口缺席（未配置任何视频 provider）时返回**业务失败**而不是抛异常：对模型来说这是
 * "这个能力现在不可用，去做别的"。
 */

/**
 * provider 可见说明。
 *
 * 共享常量（`@quin/shared` 的 `GENERATE_VIDEO_TOOL_DESCRIPTION`）描述的是**同步**形态
 * （"the call waits for the task to finish"）——那句话只对没接后台面的宿主成立。后台化之后
 * 模型最需要知道的是"别等"：句柄立刻回来，结果以通知形式到达。所以这里在共享文案之上补一句
 * 实际行为，而不是让模型按旧说明去轮询等待。共享文案本体重写属于根 `@quin/shared` 的范围，
 * 不在本次改动内（见交付说明）。
 */
const GENERATE_VIDEO_BACKGROUND_TOOL_DESCRIPTION = [
  GENERATE_VIDEO_TOOL_DESCRIPTION,
  "When the host supports background generation (the normal case) this call returns immediately with a background task id instead of waiting:",
  "read progress and the finished artifact ids with TaskOutput(task_id), and stop a running generation with TaskStop.",
].join(" ");

/** 后台句柄返回给模型的那段话：给 id、说清仍在跑、**并明确劝阻默认轮询**（同 CreateWorkflow）。 */
function backgroundedResponse(taskId: string): string {
  return [
    `The video generation started in the background with ID: ${taskId}. It is still running — you will be notified with the result when it completes.`,
    `Read progress with TaskOutput(task_id="${taskId}") if the user asks how it is going, and do not start a second generation for the same request.`,
  ].join(" ");
}

/**
 * 模型面内容：后台形态只说那段话（模型要读的是"别等、怎么查"），同步形态保持 JSON——
 * 那条路径的输出形状里带 cost / videos / usage，转成散文会丢字段。
 */
function formatGenerateVideoModelContent(output: unknown): ModelMessageContent {
  if (
    typeof output === "object" &&
    output !== null &&
    (output as { status?: unknown }).status === "backgrounded" &&
    typeof (output as { response?: unknown }).response === "string"
  ) {
    return (output as { response: string }).response;
  }
  try {
    return JSON.stringify(output) ?? "";
  } catch {
    return String(output);
  }
}

async function generateVideoHandler(
  input: unknown,
  context: Pick<ToolExecutionContext, "abortSignal" | "toolCallId"> & {
    videoGenerationPort?: VideoGenerationPort;
  },
) {
  const parsed = generateVideoInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      errorCode: 1,
      message: `Invalid input: ${parsed.error.issues.map((issue: { message: string }) => issue.message).join("; ")}`,
      result: false as const,
    };
  }

  const port = context.videoGenerationPort;
  if (!port) {
    return {
      errorCode: 2,
      message:
        "Video generation is not configured. Add a provider in settings and tick its「视频生成」capability.",
      result: false as const,
    };
  }

  const request: VideoGenerationRequest = {
    prompt: parsed.data.prompt,
    ...(parsed.data.provider_id === undefined ? {} : { providerId: parsed.data.provider_id }),
    ...(parsed.data.seconds === undefined ? {} : { seconds: parsed.data.seconds }),
    ...(parsed.data.size === undefined ? {} : { size: parsed.data.size }),
    signal: context.abortSignal,
    toolCallId: context.toolCallId,
  };

  // 后台形态（FR-15.6）：只登记，不等出片。端口"这次一定成不了"的预检失败与同步路径
  // 的失败同形（同一条文案、同一个 errorCode 3），模型看到的是同一句话。
  if (typeof port.startBackground === "function") {
    const started = await port.startBackground(request);
    if (!started.ok) return { errorCode: 3, message: started.message, result: false as const };
    return {
      backgroundTaskId: started.taskId,
      response: backgroundedResponse(started.taskId),
      status: "backgrounded" as const,
    };
  }

  const outcome = await port.generate(request);
  if (!outcome.ok) {
    return { errorCode: 3, message: outcome.message, result: false as const };
  }
  return videoGenerationModelOutput(outcome);
}

/**
 * 终态结果 → 模型面形状。**这条映射只此一份**：同步路径直接返回它，后台路径由
 * `background-task-registry` 序列化进 runtime task registry 的 `resultText`（TaskOutput 读它）——
 * 两条路各自写一遍迟早会漂移（一个带 routing、一个不带）。
 */
export function videoGenerationModelOutput(
  outcome: Extract<VideoGenerationOutcome, { ok: true }>,
): Record<string, unknown> {
  return {
    cost: outcome.cost,
    videos: outcome.videos.map((video) => ({
      artifact_id: video.artifactId,
      byte_size: video.byteSize,
      mime_type: video.mimeType,
      ...(video.modelId ? { model_id: video.modelId } : {}),
      provider_id: video.providerId,
      ...(video.seconds === undefined ? {} : { seconds: video.seconds }),
    })),
    // 降级要能被标注（FR-10.8）：只在真降级时出现。
    ...(outcome.routing?.downgraded
      ? {
          routing: {
            attempted: [...outcome.routing.attempted],
            downgraded: true as const,
            provider_id: outcome.routing.providerId,
          },
        }
      : {}),
    // 用量（FR-10.12）：视频按秒。任一段时长未知就整项缺席——不拿已知的那几段凑一个和。
    ...usagePatch(videoSecondsUsage(outcome.videos)),
  };
}

/** 全部片段都给出时长时才有"总秒数"这个事实；缺一段就返回 undefined（未知）。 */
export function videoSecondsUsage(videos: readonly { seconds?: number }[]) {
  const known = videos.filter((video) => video.seconds !== undefined);
  if (videos.length === 0 || known.length !== videos.length) return undefined;
  return createMediaUsage(
    "video",
    known.reduce((sum, video) => sum + (video.seconds ?? 0), 0),
  );
}

export const generateVideoToolEntry: ToolEntry = {
  capability: "generate a short video from a text prompt via the configured video provider",
  metadata: {
    // 值不变，理由变了：不再是"调用会占住这段调度几分钟"（FR-15.6 之后调用秒回），而是
    // 花钱、占 provider 额度——两个同 prompt 的并发生成没有任何好处。
    concurrentSafe: false,
    description: GENERATE_VIDEO_BACKGROUND_TOOL_DESCRIPTION,
    destructive: false,
    maxOutputBytes: GENERATE_VIDEO_TOOL_LIMITS.maxOutputBytes,
    name: GENERATE_VIDEO_TOOL_NAME,
    needsApproval: GENERATE_VIDEO_TOOL_LIMITS.needsApproval,
    readOnly: false,
    riskLevel: GENERATE_VIDEO_TOOL_LIMITS.riskLevel,
    sideEffectScope: GENERATE_VIDEO_TOOL_LIMITS.sideEffectScope,
    timeoutMs: GENERATE_VIDEO_TOOL_LIMITS.timeoutMs,
  },
  handler: generateVideoHandler as ToolHandler,
  formatModelContent: formatGenerateVideoModelContent,
  inputSchema: {
    additionalProperties: false,
    properties: {
      prompt: { description: "What the video should show.", type: "string" },
      provider_id: { description: "Optional video provider id.", type: "string" },
      seconds: {
        description: `Target duration in seconds (${GENERATE_VIDEO_TOOL_LIMITS.minSeconds}-${GENERATE_VIDEO_TOOL_LIMITS.maxSeconds}).`,
        maximum: GENERATE_VIDEO_TOOL_LIMITS.maxSeconds,
        minimum: GENERATE_VIDEO_TOOL_LIMITS.minSeconds,
        type: "number",
      },
      size: {
        description: "Optional video size, e.g. 1280x720 or 720x1280.",
        type: "string",
      },
    },
    required: ["prompt"],
    type: "object",
  },
  runtimeInputSchema: generateVideoInputSchema,
  // 两种返回形态（同步成品 / 后台句柄）都要被运行期校验接受。
  runtimeOutputSchema: generateVideoRuntimeOutputSchema,
  permission: {
    denyPriority: "beforeAsk",
    needsApproval: GENERATE_VIDEO_TOOL_LIMITS.needsApproval,
    patternSources: ["toolName", "input"],
    permission: "generateVideo.create",
    reason: "Video generation calls an external provider, costs money and takes minutes",
    riskLevel: GENERATE_VIDEO_TOOL_LIMITS.riskLevel,
    sideEffectScope: GENERATE_VIDEO_TOOL_LIMITS.sideEffectScope,
  },
  resultBudget: {
    maxInlineBytes: GENERATE_VIDEO_TOOL_LIMITS.maxOutputBytes,
    maxModelBytes: GENERATE_VIDEO_TOOL_LIMITS.maxOutputBytes,
    strategy: "truncate",
  },
  // 超时收口地点随 FR-15.6 下移：**出片的等待上限在后台任务侧**（端口 maxWaitMs = 9 分钟，
  // 到点把任务结算成 failed 并带回原因，用户/模型从 TaskOutput 读到的那句话就是它）。
  // 这条 10 分钟保留原值，覆盖两种宿主：
  //   - 接了后台面（生产宿主，create-app 装配）：它只兜住句柄返回前那一段（校验 + 端口预检 +
  //     登记，实际毫秒级）——超时数字大不是谎话，只是这段路走不到；
  //   - 没接后台面（stub / 老宿主）：同步路径仍是"一次等到出片"，它仍是真正的收口点，
  //     缩短它会把这些宿主的正常出片在 30 秒处掐断。
  timeout: {
    allowCallOverride: false,
    defaultMs: GENERATE_VIDEO_TOOL_LIMITS.timeoutMs,
    kind: "timed",
    maxMs: GENERATE_VIDEO_TOOL_LIMITS.timeoutMs,
  },
  // 取消对象随 FR-15.6 分成两段，声明按"当前这次调用"说：句柄交出去之前（预检与登记）
  // abortSignal 照旧直通端口；句柄交出之后，停止动作落在**后台任务**上
  // （TaskStop / GUI 的 cancelBackgroundWork → 端口 cancelTask → abort provider 轮询）。
  // 所以 `supported: true` 仍然成立——工具调用确实可被中断，只是它已经不再是"等几分钟的那一段"。
  cancellation: {
    cleanup: "none",
    supported: true,
    userVisibleMessage: "Video generation was cancelled",
  },
  trace: {
    propagateToAdapters: false,
    recordInput: "summary",
    recordOutput: "summary",
    required: true,
  },
  // 两种成功形状（FR-15.6）：后台形态回句柄（status/backgroundTaskId/response），同步降级形态回
  // 产物引用（cost/videos）。两者互斥，所以 `required` 整条不写——写死任何一组都会让另一条
  // 被 `validateOutput` 判为非法输出（业务失败走 `{result:false}` 的异常控制流，不经过这里）。
  outputSchema: {
    additionalProperties: false,
    properties: {
      cost: {
        description: "Cost of this generation, or {unknown:true} when no price is configured.",
        type: "object",
      },
      videos: {
        items: {
          additionalProperties: false,
          properties: {
            artifact_id: { type: "string" },
            byte_size: { type: "number" },
            mime_type: { type: "string" },
            model_id: { type: "string" },
            provider_id: { type: "string" },
            seconds: { type: "number" },
          },
          required: ["artifact_id", "byte_size", "mime_type", "provider_id"],
          type: "object",
        },
        type: "array",
      },
      status: {
        description:
          'Set to "backgrounded" when the generation runs as a background task; the artifacts arrive later, through TaskOutput.',
        enum: ["backgrounded"],
        type: "string",
      },
      backgroundTaskId: {
        description:
          "Background task id: read progress and the result with TaskOutput(task_id), stop it with TaskStop.",
        type: "string",
      },
      response: {
        description: "One-paragraph note on what happened and what to do next.",
        type: "string",
      },
    },
    type: "object",
  },
};

/**
 * 端口契约在 `@quin/contracts`，这里只做转发，避免同一端口出现两份定义。
 */
export type { VideoGenerationPort } from "@quin/contracts";
