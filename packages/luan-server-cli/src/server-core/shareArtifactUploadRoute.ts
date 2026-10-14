import type { Hono } from "hono";
import { writeFile } from "node:fs/promises";
import { conversationShareArtifactDescriptorSchema } from "@luan/shared";
import {
  ERROR_CODES,
  REQUEST_ID_HEADER,
  artifactStorageName,
  failure,
  isAllowedArtifact,
  sha256Hex,
  success,
} from "./shareWire.js";
import { createShareAuditEmitters } from "./shareAudit.js";
import type { ConversationShareRoutesOptions } from "./shareRouteOptions.js";
import { DEFAULT_CONVERSATION_SHARE_LIMITS, type StoredArtifact } from "./shareStore.js";

/**
 * 结果物上传（FR-4.8）：`POST /shares/preparations/:preparationId/artifacts`。
 *
 * 单独成文件是因为它是**唯一**处理 multipart 与字节的端点，四条校验都在这里：
 * 白名单（capabilities 的承诺必须真的执行）、逐项与总量限额、id 去重、摘要与实收字节一致。
 * 把它们和发布流程混在一个文件里时，任何一处改动都要在 400 行里找上下文。
 */
export function registerConversationShareArtifactUploadRoute(
  app: Hono,
  options: ConversationShareRoutesOptions,
): void {
  const { store, logger } = options;
  const limits = options.limits ?? DEFAULT_CONVERSATION_SHARE_LIMITS;
  const audit = createShareAuditEmitters(options);

  app.post("/shares/preparations/:preparationId/artifacts", async (context) => {
    const preparationId = context.req.param("preparationId");
    const preparation = await store.getPreparation(preparationId);
    if (!preparation) {
      return failure(context, 404, ERROR_CODES.not_found, "Unknown preparation");
    }

    let form: Record<string, unknown>;
    try {
      form = (await context.req.parseBody()) as Record<string, unknown>;
    } catch {
      return failure(
        context,
        400,
        ERROR_CODES.invalid_request,
        "Request body is not valid form data",
      );
    }
    const rawDescriptor = form["descriptor"];
    const file = form["file"];
    if (typeof rawDescriptor !== "string" || !(file instanceof File)) {
      return failure(context, 400, ERROR_CODES.invalid_request, "descriptor and file are required");
    }
    let descriptor: unknown;
    try {
      descriptor = JSON.parse(rawDescriptor);
    } catch {
      return failure(context, 400, ERROR_CODES.invalid_request, "descriptor is not valid JSON");
    }
    const parsedDescriptor = conversationShareArtifactDescriptorSchema.safeParse(descriptor);
    if (!parsedDescriptor.success) {
      return failure(context, 400, ERROR_CODES.invalid_request, "Invalid artifact descriptor");
    }
    const artifactDescriptor = parsedDescriptor.data;

    // 白名单是**承诺**：capabilities 用它告诉客户端「允许什么」，这里必须真的按它执行，
    // 否则自托管实例可以被人拿来存任意扩展名/MIME 的字节，再凭分享链接分发。
    if (!isAllowedArtifact(artifactDescriptor)) {
      audit.rejection(context, preparationId, "artifact_not_allowed");
      return failure(
        context,
        415,
        ERROR_CODES.artifact_not_allowed,
        "This artifact type is not allowed",
      );
    }

    const uploadedBytes = preparation.artifacts.reduce((total, item) => total + item.sizeBytes, 0);
    if (preparation.artifacts.length >= limits.maxArtifactCount) {
      audit.rejection(context, preparationId, "limit_exceeded");
      return failure(context, 413, ERROR_CODES.limit_exceeded, "Artifact count exceeds the limit");
    }
    if (file.size > limits.maxArtifactBytes) {
      return failure(
        context,
        413,
        ERROR_CODES.limit_exceeded,
        "Artifact exceeds the per-file limit",
      );
    }
    if (uploadedBytes + file.size > limits.maxTotalArtifactBytes) {
      return failure(
        context,
        413,
        ERROR_CODES.limit_exceeded,
        "Total artifact bytes exceed the limit",
      );
    }
    // 同一个 id 重复上传会覆盖同一条记录，而客户端按 id 记账——直接拒掉，避免出现
    // 「集合摘要与预期间隔一次上传」这种只能靠日志复盘的错。
    if (
      preparation.artifacts.some(
        (item) => item.descriptor.artifact_id === artifactDescriptor.artifact_id,
      )
    ) {
      audit.rejection(context, preparationId, "integrity_mismatch");
      return failure(context, 409, ERROR_CODES.integrity_mismatch, "Artifact id already uploaded");
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const digest = sha256Hex(bytes);
    // descriptor 自带声明值，与实收字节不符时**不能入库**：preview 回显的 sha256/size
    // 是服务端权威值，一旦两者不一致，客户端按摘要做的完整性校验就会永久失败。
    if (
      digest !== artifactDescriptor.sha256 ||
      bytes.byteLength !== artifactDescriptor.size_bytes
    ) {
      audit.rejection(context, preparationId, "artifact_digest_mismatch");
      logger.warn(
        context.req.header(REQUEST_ID_HEADER),
        "[conversation-share] artifact digest mismatch",
        {
          preparationId,
          artifactId: artifactDescriptor.artifact_id,
          declaredSha256: artifactDescriptor.sha256,
          actualSha256: digest,
          declaredSizeBytes: artifactDescriptor.size_bytes,
          actualSizeBytes: bytes.byteLength,
        },
      );
      return failure(
        context,
        409,
        ERROR_CODES.integrity_mismatch,
        "Artifact bytes do not match the descriptor",
      );
    }

    const storedPath = store.artifactPath(
      preparationId,
      artifactStorageName(artifactDescriptor.artifact_id),
    );
    await store.ensureArtifactDirectory(preparationId);
    await writeFile(storedPath, bytes);
    const artifact: StoredArtifact = {
      descriptor: artifactDescriptor,
      sha256: digest,
      sizeBytes: bytes.byteLength,
      storedPath,
    };
    await store.addArtifact(preparationId, artifact);
    return success(context, {
      artifact_id: artifactDescriptor.artifact_id,
      // 自托管实例不做内容扫描；如实回传 unscanned，而不是伪造一个 passed。
      safety_status: "unscanned",
      sha256: digest,
      size_bytes: bytes.byteLength,
      status: "uploaded",
    });
  });
}
