// 独立截图窗口：透明全屏，等待主进程 capture-start 后进入冻结帧与标注编辑。
import "@quin/ui/styles.css";
import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import type { ScreenshotCaptureStartPayload } from "@quin/shared";
import { applyPageTheme, createPageTranslator } from "../pageRuntime.js";
import { CaptureSurface, type CaptureApi } from "./CaptureSurface.js";

function StandaloneCaptureApp() {
  const [payload, setPayload] = useState<ScreenshotCaptureStartPayload | null>(null);
  const t = useMemo(() => createPageTranslator(), []);
  const api = useMemo<CaptureApi>(
    () => ({
      freeze: window.captureAPI.freeze,
      save: window.captureAPI.save,
      download: window.captureAPI.download,
      copyText: window.captureAPI.copyText,
      pin: window.captureAPI.pin,
      ocr: window.captureAPI.ocr,
      cancel: window.captureAPI.cancel,
      selectRegion: window.captureAPI.selectRegion,
      scrollStart: window.captureAPI.scrollStart,
      scrollStop: window.captureAPI.scrollStop,
      onScrollState: window.captureAPI.onScrollState,
      onScrollFrame: window.captureAPI.onScrollFrame,
      openLauncher: window.captureAPI.openLauncherWithScreenshot,
      historyList: window.captureAPI.historyList,
      historyPin: window.captureAPI.historyPin,
      historyDelete: window.captureAPI.historyDelete,
      markOnboardingSeen: window.captureAPI.markOnboardingSeen,
    }),
    [],
  );

  useEffect(() => {
    applyPageTheme();
    // 先订阅再上报就绪：主进程在收到 ScreenshotRendererReady 后才投递 capture-start。
    const unsubscribe = window.captureAPI.onCaptureStart((next) => {
      if (next.source === "standalone" || next.source === "region") setPayload(next);
    });
    void window.captureAPI.rendererReady();
    return unsubscribe;
  }, []);

  if (!payload) return null;
  return (
    <CaptureSurface
      api={api}
      t={t}
      source={payload.source === "region" ? "region" : "standalone"}
      displayId={payload.displayId}
      delaySeconds={payload.delaySeconds ?? 0}
      afterCopyAction={payload.afterCopyAction}
      onboardingCard={payload.onboardingCard}
      suggestedSelection={payload.suggestedSelection}
      soundEnabled={payload.soundEnabled !== false}
      onExit={() => undefined}
    />
  );
}

createRoot(document.getElementById("root")!).render(<StandaloneCaptureApp />);
