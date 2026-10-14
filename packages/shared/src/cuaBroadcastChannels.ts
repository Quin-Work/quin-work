import { z } from "zod";

/**
 * Computer Use 的两条广播频道名。
 *
 * 为什么放在 `@luan/shared`：发的人在宿主（services），收的人在界面（ui），
 * 两边都要按**同一个字面量**比对频道名。放在其中一边，另一边就得反向依赖——
 * 广播频道这类"两端共用的约定"在仓库里统一归 shared（见 `app-runtime-preferences.ts`）。
 */

/** 宿主 → 界面：有一条动作前确认等着人答复（界面据此弹确认框，不必轮询）。 */
export const CUA_ACTION_CONFIRMATION_CHANNEL = "state:cua-action-confirmation";

/** 宿主 → 界面：应用授权表变了（"始终允许"落表之后），界面据此重读设置快照。 */
export const CUA_APP_GRANTS_CHANGED_CHANNEL = "state:cua-app-grants";

export const cuaAppGrantsChangedBroadcastPayloadSchema = z
  .object({
    /** 本次新授权的可执行文件路径（原样，不归一化大小写——展示用）。 */
    exePath: z.string().min(1),
  })
  .strict();

export type CuaAppGrantsChangedBroadcastPayload = z.infer<
  typeof cuaAppGrantsChangedBroadcastPayloadSchema
>;
