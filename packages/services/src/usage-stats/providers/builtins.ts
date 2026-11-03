import type { UsageBalanceAdapter } from "./types.js";
import { bigmodelZaiAdapter } from "./adapters/bigmodelZai.js";
import { deepseekAdapter } from "./adapters/deepseek.js";
import { minimaxAdapter } from "./adapters/minimax.js";
import { moonshotKimiAdapter } from "./adapters/moonshotKimi.js";
import { opencodeGoAdapter } from "./adapters/opencodeGo.js";
import { openrouterAdapter } from "./adapters/openrouter.js";
import { xiaomiMimoAdapter } from "./adapters/xiaomiMimo.js";

/**
 * 本构建内置的额度查询运行期适配器清单。
 *
 * 集中放在一处，新增适配器只需追加到数组，不必再改服务接线。
 * 顺序即命中优先级（`resolveUsageBalanceAdapter` 取首个命中项）。
 */
export const BUILTIN_ADAPTERS: readonly UsageBalanceAdapter[] = [
  deepseekAdapter,
  openrouterAdapter,
  bigmodelZaiAdapter,
  moonshotKimiAdapter,
  minimaxAdapter,
  xiaomiMimoAdapter,
  opencodeGoAdapter,
];
