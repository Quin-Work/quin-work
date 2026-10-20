/* @brand-check-exempt: 本文件注释记录浅色主题空态 logo 曾是上游 ZCode 的线框 Z 标记、以及为何换掉，必须点名才能说明品牌迁移的动机。 */
/**
 * 草稿态空态问候：时间问候语 + Quin Logo。
 * 自旧版 ChatView/ChatViewEmptyState.tsx 恢复（该组件随旧 ChatView 删除，
 * i18n key `chat.empty.greeting.*` 一直保留）；边界时刻自动换档逻辑保真。
 * 手机远控复用同一组件，但继续保留 20px 紧凑标题；桌面草稿首页才按标题自身宽度适配。
 */
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import emptyStateAnimationUrl from "@/assets/home-task-loop.webp";
import { cn } from "@/components/lib/utils.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useIsOfficeMode } from "@/hooks/useInterfaceMode.js";
import { logger } from "@/logger.js";

const GREETING_BOUNDARY_HOURS = [5, 9, 12, 14, 18, 23] as const;
const GREETING_MIN_FONT_SIZE_PX = 20;
const GREETING_MAX_FONT_SIZE_PX = 30;

export type ChatEmptyGreetingMessageId =
  | "chat.empty.greeting.morningEarly"
  | "chat.empty.greeting.morning"
  | "chat.empty.greeting.noon"
  | "chat.empty.greeting.afternoon"
  | "chat.empty.greeting.evening"
  | "chat.empty.greeting.lateNight";

export function getChatEmptyGreetingMessageId(
  date: Date = new Date(),
): ChatEmptyGreetingMessageId {
  const hour = date.getHours();

  if (hour >= 5 && hour < 9) return "chat.empty.greeting.morningEarly";
  if (hour >= 9 && hour < 12) return "chat.empty.greeting.morning";
  if (hour >= 12 && hour < 14) return "chat.empty.greeting.noon";
  if (hour >= 14 && hour < 18) return "chat.empty.greeting.afternoon";
  if (hour >= 18 && hour < 23) return "chat.empty.greeting.evening";

  return "chat.empty.greeting.lateNight";
}

export function getNextChatEmptyGreetingDelayMs(date: Date = new Date()) {
  const candidates = GREETING_BOUNDARY_HOURS.map((hour) => {
    const boundary = new Date(date);
    boundary.setHours(hour, 0, 0, 0);
    return boundary;
  });
  const tomorrowFirstBoundary = new Date(date);
  tomorrowFirstBoundary.setDate(tomorrowFirstBoundary.getDate() + 1);
  tomorrowFirstBoundary.setHours(GREETING_BOUNDARY_HOURS[0], 0, 0, 0);

  const nextBoundary =
    candidates.find((candidate) => candidate.getTime() > date.getTime()) ??
    tomorrowFirstBoundary;

  return Math.max(1, nextBoundary.getTime() - date.getTime());
}

export function resolveGreetingFontSizePx({
  availableWidthPx,
  naturalTextWidthPx,
  compactForRemoteControl = false,
}: {
  availableWidthPx: number;
  naturalTextWidthPx: number;
  compactForRemoteControl?: boolean;
}) {
  if (compactForRemoteControl) {
    return GREETING_MIN_FONT_SIZE_PX;
  }
  if (
    !Number.isFinite(availableWidthPx) ||
    !Number.isFinite(naturalTextWidthPx) ||
    availableWidthPx <= 0 ||
    naturalTextWidthPx <= 0 ||
    availableWidthPx >= naturalTextWidthPx
  ) {
    return GREETING_MAX_FONT_SIZE_PX;
  }

  return Math.max(
    GREETING_MIN_FONT_SIZE_PX,
    Math.min(
      GREETING_MAX_FONT_SIZE_PX,
      Math.floor(
        GREETING_MAX_FONT_SIZE_PX * (availableWidthPx / naturalTextWidthPx),
      ),
    ),
  );
}

export function ConversationDraftEmptyState({
  className,
  compactForRemoteControl = false,
}: {
  className?: string;
  compactForRemoteControl?: boolean;
}) {
  const { intl } = useQuinIntl();
  const isOfficeMode = useIsOfficeMode();
  const [greetingDate, setGreetingDate] = useState(() => new Date());
  const [greetingFontSizePx, setGreetingFontSizePx] = useState(
    GREETING_MAX_FONT_SIZE_PX,
  );
  const greetingContainerRef = useRef<HTMLParagraphElement | null>(null);
  const greetingMeasurementRef = useRef<HTMLSpanElement | null>(null);
  const greeting = intl.formatMessage({
    id: isOfficeMode
      ? "chat.empty.greeting.office"
      : getChatEmptyGreetingMessageId(greetingDate),
  });

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setGreetingDate(new Date());
    }, getNextChatEmptyGreetingDelayMs(greetingDate));

    return () => {
      window.clearTimeout(timeout);
    };
  }, [greetingDate]);

  useLayoutEffect(() => {
    if (compactForRemoteControl) {
      setGreetingFontSizePx(GREETING_MIN_FONT_SIZE_PX);
      return;
    }
    const container = greetingContainerRef.current;
    const measurement = greetingMeasurementRef.current;
    if (!container || !measurement) {
      return;
    }

    let frameId: number | null = null;
    const measure = () => {
      frameId = null;
      const containerStyle = window.getComputedStyle(container);
      const horizontalPaddingPx =
        Number.parseFloat(containerStyle.paddingLeft) +
        Number.parseFloat(containerStyle.paddingRight);
      const availableWidthPx = Math.max(
        0,
        container.getBoundingClientRect().width - horizontalPaddingPx,
      );
      const naturalTextWidthPx = measurement.getBoundingClientRect().width;
      const nextFontSizePx = resolveGreetingFontSizePx({
        availableWidthPx,
        naturalTextWidthPx,
      });

      setGreetingFontSizePx((currentFontSizePx) => {
        if (currentFontSizePx === nextFontSizePx) {
          return currentFontSizePx;
        }
        logger.debug("[v4-draft-greeting] 标题自身可用宽度变化，更新字号", {
          availableWidthPx: Math.round(availableWidthPx),
          naturalTextWidthPx: Math.round(naturalTextWidthPx),
          previousFontSizePx: currentFontSizePx,
          nextFontSizePx,
        });
        return nextFontSizePx;
      });
    };
    const scheduleMeasure = () => {
      if (frameId !== null) {
        return;
      }
      frameId = window.requestAnimationFrame(measure);
    };

    measure();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", scheduleMeasure);
      return () => {
        if (frameId !== null) {
          window.cancelAnimationFrame(frameId);
        }
        window.removeEventListener("resize", scheduleMeasure);
      };
    }

    // 标题字号曾直接绑定整个视口宽度，最小窗口里文字两侧仍有大量空间却被
    // 强制缩到 20px。分别观察标题容器和 30px 原始文案，只在两者真实相撞时缩小。
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(container);
    observer.observe(measurement);
    return () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
      observer.disconnect();
    };
  }, [compactForRemoteControl, greeting]);

  return (
    <div
      className={cn(
        "relative mb-10 flex w-full max-w-2xl flex-col items-center justify-center gap-6 text-foreground sm:mb-8",
        className,
      )}
    >
      {/*
       * Logo 落在问候语**正上方**，且不进文档流（`absolute` + `bottom-full`）——
       * 这样问候语与输入框的位置一个像素都不动，而 Logo 不会再压住文字。
       *
       * 为什么不能再当居中水印：原设计的水印是浅色线框 `Z.svg`，压在文字下只增一层底纹；
       * 换成实心彩色 `quin-mark.png` 后同一位置会把标题糊掉。尺寸也从 `min(72vw,25rem)`
       * 收到 `min(42vw,11rem)`（深色方图在 5:4 框内由 `object-contain` 等比收口，不变形）。
       */}
      <div
        aria-hidden="true"
        // 动画是 1:1 方图（旧素材是 5:4），容器比例随之改方正；它 absolute 在问候语
        // 上方，变高只会向上伸展，不会挤压下方问候语与输入框的位置。
        className={cn(
          "pointer-events-none absolute bottom-full left-1/2 mb-8 aspect-square w-[min(42vw,11rem)]",
          "-translate-x-1/2 text-foreground-subtlest",
        )}
      >
        <QuinEmptyStateLogo className="h-full w-full" />
      </div>
      <p
        ref={greetingContainerRef}
        data-v4-draft-greeting="true"
        style={
          {
            "--v4-draft-greeting-font-size": `${greetingFontSizePx}px`,
          } as CSSProperties
        }
        className={cn(
          "relative z-10 w-full px-4 text-center font-medium text-foreground",
          compactForRemoteControl
            ? "text-xl/[1.2]"
            : "text-[length:var(--v4-draft-greeting-font-size)]/[1.2]",
        )}
      >
        <span
          ref={greetingMeasurementRef}
          aria-hidden="true"
          className="pointer-events-none invisible absolute whitespace-nowrap text-3xl/[1.2]"
        >
          {greeting}
        </span>
        <span>{greeting}</span>
      </p>
    </div>
  );
}

interface EmptyStateDecodedFrame {
  image: CanvasImageSource & { close(): void };
}

interface EmptyStateImageDecoder {
  tracks: {
    ready: Promise<void>;
    selectedTrack: { frameCount: number } | null;
  };
  decode(options: { frameIndex: number }): Promise<EmptyStateDecodedFrame>;
  close(): void;
}

type EmptyStateImageDecoderConstructor = new (init: {
  data: ArrayBuffer;
  type: string;
}) => EmptyStateImageDecoder;

/**
 * 找到动画所在页面的实际背景色。
 *
 * 透明 canvas 的空白区域在 Windows DWM 合成下可能残留上一层的低 alpha 像素
 * （表现为左下角暗块）；每帧先用页面背景色铺底，就不再依赖窗口透明合成。
 */
function resolveAnimationBackground(canvas: HTMLCanvasElement): string {
  let element: HTMLElement | null = canvas.parentElement;
  while (element) {
    const color = getComputedStyle(element).backgroundColor;
    const isOpaque =
      color !== "transparent" &&
      color !== "rgba(0, 0, 0, 0)" &&
      !/rgba\([^)]*,\s*0(?:\.0+)?\)$/u.test(color);
    if (isOpaque) return color;
    element = element.parentElement;
  }
  const bodyColor = getComputedStyle(document.body).backgroundColor;
  return bodyColor && bodyColor !== "rgba(0, 0, 0, 0)" ? bodyColor : "#1a1a1c";
}

/**
 * 用 canvas 逐帧播放 WebP 动画。
 *
 * 直接交给 `<img>` 播放时，WebP 帧切换可能把上一帧的低 alpha 像素残留在
 * 合成层，表现为动画左下角的暗块（桌宠窗口此前有同样问题）。这里每帧
 * 显式 `clearRect` 后再绘制，透明区域由 canvas 自己清空。
 *
 * 无 WebCodecs 的环境回退到原始 `<img>`，至少保留动画本身。
 */
function QuinEmptyStateLogo({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !context) {
      setUseFallback(true);
      return;
    }
    const Decoder = (
      window as unknown as { ImageDecoder?: EmptyStateImageDecoderConstructor }
    ).ImageDecoder;
    if (!Decoder) {
      setUseFallback(true);
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let decoder: EmptyStateImageDecoder | null = null;
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const run = async () => {
      try {
        const response = await fetch(emptyStateAnimationUrl);
        if (!response.ok) throw new Error("empty-state animation fetch failed");
        const data = await response.arrayBuffer();
        decoder = new Decoder({ data, type: "image/webp" });
        await decoder.tracks.ready;
        const frameCount = Math.max(1, decoder.tracks.selectedTrack?.frameCount ?? 1);
        let frame = 0;

        const draw = async () => {
          if (cancelled || !decoder) return;
          try {
            const decoded = await decoder.decode({ frameIndex: frame });
            if (cancelled) {
              decoded.image.close();
              return;
            }
            context.clearRect(0, 0, canvas.width, canvas.height);
            // 用页面背景色铺满画布，避免透明区域触发 DWM 残留暗块。
            context.fillStyle = resolveAnimationBackground(canvas);
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(decoded.image, 0, 0, canvas.width, canvas.height);
            decoded.image.close();
          } catch {
            if (!cancelled) setUseFallback(true);
            return;
          }
          if (reducedMotion) return;
          frame = (frame + 1) % frameCount;
          timer = setTimeout(() => {
            void draw();
          }, 1000 / 24);
        };

        void draw();
      } catch {
        if (!cancelled) setUseFallback(true);
      }
    };

    void run();
    return () => {
      cancelled = true;
      if (timer !== null) clearTimeout(timer);
      decoder?.close();
    };
  }, []);


  if (useFallback) {
    return (
      <img
        aria-hidden="true"
        className={cn(className, "object-contain")}
        data-v4-draft-logo="brand"
        src={emptyStateAnimationUrl}
        alt=""
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(className, "object-contain")}
      data-v4-draft-logo="brand"
      width={240}
      height={240}
    />
  );
}
