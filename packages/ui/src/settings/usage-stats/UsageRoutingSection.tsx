import { useState } from "react";
import {
  CAPABILITY_ROUTING_STRATEGIES,
  type CapabilityRoutingStrategy,
  type UsageRoutingSettings,
} from "@quin/shared";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";

/**
 * 路由策略（PRD-Quin-Work.md FR-10.7）。
 *
 * 各选项的**后果**必须写在界面上，而不是只给一个下拉框：
 * 这一个选择决定"以后默认用哪家 provider 干活"，用户需要知道自己在换什么。
 *
 * 选项列表直接来自 `CAPABILITY_ROUTING_STRATEGIES`，所以**加了新策略这里自动出现**，
 * 不会出现"改了后端忘了改界面"——`fastest`（最快）就是这样接上的：它的实测延迟来自
 * `@quin/provider` 的能力延迟账本，账本冷启动时没有样本，该项等价于用户顺序（界面上的
 * 提示文案把这条说清楚，避免用户以为"选了最快却没变"是坏了）。
 */

export function UsageRoutingSection({
  routing,
  onSave,
}: {
  routing: UsageRoutingSettings | undefined;
  onSave: (next: UsageRoutingSettings) => Promise<void>;
}) {
  const { intl } = useQuinIntl();
  // 缺省 local-first：与 agent 侧对"没配"的解读一致（不写死进配置）。
  const [strategy, setStrategy] = useState<CapabilityRoutingStrategy>(
    routing?.strategy ?? "local-first",
  );
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const save = (next: CapabilityRoutingStrategy) => {
    setStrategy(next);
    setStatus("idle");
    void onSave({ strategy: next }).then(
      () => {
        setErrorMessage(null);
        setStatus("saved");
      },
      (error: unknown) => {
        setStatus("error");
        setErrorMessage(error instanceof Error ? error.message : String(error));
      },
    );
  };

  return (
    <section className="overflow-hidden rounded-xl bg-surface" data-usage-routing="true">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
        <div className="text-ui-base font-medium text-foreground">
          {intl.formatMessage({ id: "settings.usage.routing.title" })}
        </div>
        <Select
          onValueChange={(value) => save(value as CapabilityRoutingStrategy)}
          value={strategy}
        >
          <SelectTrigger className="h-8 w-44 rounded-md text-ui-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {CAPABILITY_ROUTING_STRATEGIES.map((value) => (
              <SelectItem key={value} value={value}>
                {intl.formatMessage({ id: `settings.usage.routing.strategy.${value}` })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <p className="px-4 pb-3 pt-1 text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: `settings.usage.routing.hint.${strategy}` })}
      </p>

      {status === "saved" ? (
        <p className="px-4 pb-3 text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "settings.usage.routing.saved" })}
        </p>
      ) : null}
      {status === "error" ? (
        <p className="px-4 pb-3 text-ui-sm text-danger">
          {intl.formatMessage(
            { id: "settings.usage.routing.saveFailed" },
            { message: errorMessage ?? "" },
          )}
        </p>
      ) : null}
    </section>
  );
}
