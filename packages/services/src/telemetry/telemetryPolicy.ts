import { QUIN_ARMS_RUM_ENDPOINT, QUIN_TELEMETRY_ENABLED, type AppSettings } from "@quin/shared";
import { createServiceLogger } from "../logger/serviceLogger.js";
import { createSettingService } from "../setting/settingService.js";

/**
 * 遥测是否启用的**运行期**判定（PRD-Quin-Work.md FR-3.6）。
 *
 * 为什么需要运行期判定：用户设置只有在应用启动、读到设置文件之后才知道。此前
 * `QUIN_TELEMETRY_ENABLED` 是模块导入期求值的编译期常量，ARMS 也在 main 的模块顶层初始化——
 * 于是设置页上的开关无论怎么点都不可能生效（点了没反应，比没有开关更糟）。
 *
 * 放在 services 而不是 desktop/main 的理由很直接：**这样它有测试**。桌面包没有 test 脚本，
 * 把"是否上报"的判断写在那里等于写在一个永不被执行的地方。
 *
 * 判定顺序与语义：
 * 1. **端点必须已配置**（`QUIN_ARMS_RUM_ENDPOINT`）：编译产物不内嵌端点，没配就是不自报；
 * 2. 用户设置 `telemetryEnabled === true` **或** 运维 env 显式打开（`QUIN_TELEMETRY=1`）；
 * 3. 读设置失败一律**当成关闭**（失败关闭）：读不到用户意图时不该替他决定上报。
 *
 * 结果是模块级缓存，因为几个消费点（ARMS init、身份同步、稳定性/资源采集）分处不同阶段，
 * 而它们必须拿到**同一个**答案。
 */

const log = createServiceLogger("telemetry-policy");

let enabled = false;
let resolved = false;

export function isTelemetryEnabled(): boolean {
  return enabled;
}

export interface ResolveTelemetryOptions {
  /** 读取用户设置；测试注入用。缺省用真实 SettingService。 */
  readSettings?: () => Promise<Pick<AppSettings, "telemetryEnabled">>;
  /** 端点是否已配置；缺省读环境变量。 */
  endpointConfigured?: boolean;
}

export async function resolveTelemetryEnabled(
  options: ResolveTelemetryOptions = {},
): Promise<boolean> {
  const endpointConfigured = options.endpointConfigured ?? QUIN_ARMS_RUM_ENDPOINT.trim().length > 0;
  if (!endpointConfigured) {
    enabled = false;
    resolved = true;
    return false;
  }

  let settingsEnabled = false;
  try {
    const read =
      options.readSettings ?? (() => createSettingService().get() as Promise<AppSettings>);
    settingsEnabled = (await read()).telemetryEnabled === true;
  } catch (error) {
    // 失败关闭：读不到就当成用户没同意。
    log.warn(`telemetry settings unavailable, treating as disabled: ${String(error)}`);
    settingsEnabled = false;
  }

  enabled = settingsEnabled || QUIN_TELEMETRY_ENABLED;
  resolved = true;
  log.info(`telemetry ${enabled ? "enabled" : "disabled"} (settings=${settingsEnabled})`);
  return enabled;
}

/** 是否已经判定过（测试与断言用；生产路径只关心结果）。 */
export function isTelemetryResolved(): boolean {
  return resolved;
}
