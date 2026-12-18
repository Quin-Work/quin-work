import { Mic } from "lucide-react";
import { Button } from "@/components/ui/button.js";

/** 未选中会议时的空态：标题 + 说明 + 绿色「开始收听」主按钮。 */
export function MeetingEmptyState({
  disabled,
  onStart,
  label,
}: {
  disabled: boolean;
  onStart: () => void;
  label: (id: string, values?: Record<string, string>) => string;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="m-0 text-ui-lg font-medium text-foreground">{label("meeting.empty.title")}</p>
      <p className="m-0 max-w-md text-ui-base text-foreground-subtle">
        {label("meeting.empty.description")}
      </p>
      <Button
        type="button"
        size="default"
        variant="default"
        className="border-transparent bg-success text-success-foreground hover:bg-success/80"
        disabled={disabled}
        onClick={onStart}
      >
        <Mic data-icon="inline-start" className="size-4" />
        {label("meeting.start")}
      </Button>
    </div>
  );
}
