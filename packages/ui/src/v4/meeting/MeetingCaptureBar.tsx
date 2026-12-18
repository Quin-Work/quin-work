import type { MeetingCaptureStatus } from "@quin/shared";

/** 录制中的采集状态条：麦克风/系统回放是否有数据 + 引擎与降级提示。 */
export function MeetingCaptureBar({
  capture,
  systemAudioDegraded,
  label,
}: {
  capture: MeetingCaptureStatus | null;
  systemAudioDegraded: boolean;
  label: (id: string, values?: Record<string, string>) => string;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-border px-4 py-2">
      <span className="flex flex-wrap items-center gap-3 text-ui-sm text-foreground-subtle">
        <span>
          {capture?.localAudioActive
            ? label("meeting.capture.localActive")
            : label("meeting.capture.localIdle")}
        </span>
        <span>
          {capture?.remoteAudioActive
            ? label("meeting.capture.remoteActive")
            : label("meeting.capture.remoteIdle")}
        </span>
        {capture && !capture.engineReady ? (
          <span className="text-warning">{label("meeting.capture.engineMissing")}</span>
        ) : null}
        {systemAudioDegraded ? (
          <span className="text-warning">{label("meeting.capture.systemAudioDegraded")}</span>
        ) : null}
      </span>
    </div>
  );
}
