import type { CommandAck, V4GenerateImageResult } from "@luan/shared/luan-protocol-v4";

/**
 * 「生成图像」命令回执 → 界面要说的话（FR-15 GUI 侧入口的展示层）。
 *
 * 抽成纯函数的原因与语音转写同一套：**ACK 的形状是协议事实**，而"成功是几张、
 * 成本是 0.02 还是未知、失败该显示哪句话"是展示判断——两者混在组件里，
 * 改文案时最容易顺手改坏判定。
 *
 * 判定沿用仓库既有惯例（见 `useVoiceTranscription`）：**看 `result.type` 对不对得上**，
 * 而不是看 `status` 的字面值——`accepted` 只承诺"命令被受理"，结果在 `result` 里。
 * 失败一律把服务端原话带出来（能力缺席、端口拒绝都靠这句到达用户）；
 * 成功把**图片引用一起带出来**，界面据此渲染缩略图（不必再解析一次 ack）。
 */

export type GenerateImageOutcome =
  | {
      ok: true;
      images: V4GenerateImageResult["images"];
      cost: V4GenerateImageResult["cost"];
      /** 降级事实（FR-10.8）：`undefined` = 旧 host 没带这个字段。 */
      routing: V4GenerateImageResult["routing"];
    }
  | { ok: false; message: string | null };

export function resolveGenerateImageOutcome(ack: CommandAck): GenerateImageOutcome {
  const result = ack.result;
  if (result?.type === "generateImage") {
    return { cost: result.cost, images: result.images, ok: true, routing: result.routing };
  }
  const message =
    typeof ack.message === "string" && ack.message.trim().length > 0 ? ack.message : null;
  return { message, ok: false };
}
