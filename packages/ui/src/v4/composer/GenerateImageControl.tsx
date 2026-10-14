// 输入框旁的「生成图像」入口（PRD-Quin-Work.md FR-15 的 **GUI 侧入口**）。
//
// 为什么是按钮 + 小弹层，而不是斜杠命令：斜杠命令来自 agent 的命令目录，
// 而这条动作**不经过模型**——它直接走宿主里那条与 generate_image 工具同一个
// ImageGenerationPort（同一套能力路由与计费）。放进模型侧等于绕远路。
//
// 状态与失败呈现沿用麦克风按钮那一套：提交中不可重复点、失败用 toast 并把**服务端原话**
// 带出来（"还没有勾选图像生成能力的服务商"就是这么到达用户的），不占输入框。

import { useCallback, useEffect, useState } from "react";
import { ImageIcon, LoaderIcon } from "lucide-react";
import type { CommandAck, V4GenerateImagePayload } from "@quin/shared/quin-protocol-v4";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.js";
import { toast } from "@/components/ui/toast.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useLocaleFormatters } from "@/i18n/formatters.js";
import { logger } from "@/logger.js";
import { GENERATE_IMAGE_COMMAND_MAX_COUNT } from "@quin/shared/quin-protocol-v4";
import {
  resolveGenerateImageOutcome,
  type GenerateImageOutcome,
} from "@/v4/composer/generateImageOutcome.js";

export interface GenerateImageControlProps {
  disabled?: boolean;
  /** 生成命令（宿主注入；缺省时入口不渲染——没有命令通路就没有这个入口）。 */
  generate: (payload: V4GenerateImagePayload) => Promise<CommandAck>;
  /**
   * 按产物 id 读回图片字节（宿主注入：它把 id 拼成 `quin-artifact://…` 再走附件读链路）。
   * 缺省时生成仍然可用，只是结果只报数量不显示图——不假装读得到。
   */
  readArtifactImage?: (
    artifactId: string,
  ) => Promise<{ bytes: Uint8Array; mediaType: string } | { url: string; mediaType: string }>;
}

/** 生成结果里的单张缩略图：自己读字节、自己管 objectURL 的生死。 */
function GeneratedImageThumb({
  artifactId,
  readArtifactImage,
}: {
  artifactId: string;
  readArtifactImage: NonNullable<GenerateImageControlProps["readArtifactImage"]>;
}) {
  const { intl } = useQuinIntl();
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let disposed = false;
    let objectUrl: string | null = null;
    readArtifactImage(artifactId)
      .then((result) => {
        if (disposed) return;
        if ("url" in result) {
          setSrc(result.url);
          return;
        }
        objectUrl = URL.createObjectURL(
          new Blob([Uint8Array.from(result.bytes)], { type: result.mediaType }),
        );
        setSrc(objectUrl);
      })
      .catch((error: unknown) => {
        if (disposed) return;
        // 读取失败要显式说出来：一张空白缩略图会被读成"模型没出图"。
        setFailed(true);
        logger.warn("[generate-image] 读取生成结果失败", error);
      });
    return () => {
      disposed = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [artifactId, readArtifactImage]);

  if (failed) {
    return (
      <span className="text-ui-xs text-foreground-subtlest">
        {intl.formatMessage({ id: "chat.generateImage.imageReadFailed" })}
      </span>
    );
  }
  if (!src) {
    return (
      <span className="flex size-20 items-center justify-center rounded-md border border-border bg-surface">
        <LoaderIcon className="size-4 animate-spin text-foreground-subtle" />
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      data-generated-image={artifactId}
      className="size-20 rounded-md border border-border object-cover"
    />
  );
}

export function GenerateImageControl({
  disabled = false,
  generate,
  readArtifactImage,
}: GenerateImageControlProps) {
  const { intl } = useQuinIntl();
  const formatters = useLocaleFormatters();
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [count, setCount] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<Extract<GenerateImageOutcome, { ok: true }> | null>(null);

  const costText = useCallback(
    (cost: { amount: number } | { unknown: true }): string =>
      "amount" in cost
        ? intl.formatMessage(
            { id: "chat.generateImage.cost" },
            { amount: formatters.number(cost.amount, { maximumFractionDigits: 4 }) },
          )
        : intl.formatMessage({ id: "chat.generateImage.costUnknown" }),
    [formatters, intl],
  );

  const submit = useCallback(async () => {
    const trimmed = prompt.trim();
    if (trimmed.length === 0) return;
    setGenerating(true);
    try {
      const ack = await generate({ count, prompt: trimmed });
      const outcome = resolveGenerateImageOutcome(ack);
      if (outcome.ok) {
        toast(
          intl.formatMessage(
            { id: "chat.generateImage.success" },
            { cost: costText(outcome.cost), count: formatters.number(outcome.images.length) },
          ),
          { position: "top-center", variant: "info" },
        );
        setPrompt("");
        // 生成完**不关弹层**：结果就显示在这里。关掉它等于把刚出的图藏起来，
        // 用户还得自己去别处找（当前还没有"生成结果"的落点）。
        setResult(outcome);
        return;
      }
      toast(outcome.message ?? intl.formatMessage({ id: "chat.generateImage.failed" }), {
        durationMs: 8000,
        position: "top-center",
        variant: "info",
      });
    } catch (error) {
      // 传输层异常与业务拒绝分开：前者是"话没送到"，后者是"送到了被拒"。
      logger.warn("[generate-image] 生成图像命令失败", error);
      toast(intl.formatMessage({ id: "chat.generateImage.failed" }), {
        durationMs: 8000,
        position: "top-center",
        variant: "info",
      });
    } finally {
      setGenerating(false);
    }
  }, [costText, count, formatters, generate, intl, prompt]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <ControlHintTooltip title={intl.formatMessage({ id: "chat.generateImage.action" })}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-md"
            disabled={disabled}
            data-testid="v4-generate-image-trigger"
            aria-label={intl.formatMessage({ id: "chat.generateImage.action" })}
          >
            {generating ? (
              <LoaderIcon className="size-4 animate-spin" />
            ) : (
              <ImageIcon className="size-4" />
            )}
            <span className="sr-only">
              {intl.formatMessage({ id: "chat.generateImage.action" })}
            </span>
          </Button>
        </PopoverTrigger>
      </ControlHintTooltip>
      <PopoverContent align="start" className="w-80 space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="generate-image-prompt">
            {intl.formatMessage({ id: "chat.generateImage.promptLabel" })}
          </Label>
          <Input
            id="generate-image-prompt"
            value={prompt}
            placeholder={intl.formatMessage({ id: "chat.generateImage.promptPlaceholder" })}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !generating) {
                void submit();
              }
            }}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="generate-image-count">
            {intl.formatMessage({ id: "chat.generateImage.count" })}
          </Label>
          <Input
            id="generate-image-count"
            type="number"
            min={1}
            max={GENERATE_IMAGE_COMMAND_MAX_COUNT}
            value={count}
            onChange={(event) => {
              // 上限与协议同一个常量：界面允许填的数必须能被协议接受。
              const next = Number.parseInt(event.target.value, 10);
              setCount(
                Number.isFinite(next)
                  ? Math.min(GENERATE_IMAGE_COMMAND_MAX_COUNT, Math.max(1, next))
                  : 1,
              );
            }}
          />
        </div>
        <Button
          type="button"
          className="w-full"
          disabled={generating || prompt.trim().length === 0}
          onClick={() => void submit()}
        >
          {generating ? <LoaderIcon className="size-4 animate-spin" /> : null}
          {intl.formatMessage({ id: "chat.generateImage.submit" })}
        </Button>
        {result ? (
          <div className="space-y-1.5" data-generate-image-result="true">
            <div className="text-ui-xs font-medium text-foreground-subtle">
              {intl.formatMessage({ id: "chat.generateImage.resultLabel" })}
            </div>
            {result.routing?.downgraded ? (
              // 降级必须标注（FR-10.8）：用户有权知道这次不是走他排在前面的那家。
              <div
                className="text-ui-xs text-warning"
                data-generate-image-downgraded={result.routing.providerId}
              >
                {intl.formatMessage(
                  { id: "chat.generateImage.downgraded" },
                  {
                    provider: result.routing.providerId,
                    tried: formatters.number(result.routing.attempted.length),
                  },
                )}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {result.images.map((image) =>
                readArtifactImage ? (
                  <GeneratedImageThumb
                    key={image.artifactId}
                    artifactId={image.artifactId}
                    readArtifactImage={readArtifactImage}
                  />
                ) : (
                  // 宿主没注入读取器时不假装画得出来：如实说"读不到"。
                  <span
                    key={image.artifactId}
                    className="flex size-20 items-center justify-center rounded-md border border-border bg-surface text-ui-xs text-foreground-subtlest"
                  >
                    {intl.formatMessage({ id: "chat.generateImage.imageReadFailed" })}
                  </span>
                ),
              )}
            </div>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
