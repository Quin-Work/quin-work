import type { QuinProvider } from "@quin/shared";
import { ChatGLMColorIcon } from "@/lib/lobeBrandIcons.js";

export function renderProviderCliIcon(_provider: QuinProvider = "glm", className?: string) {
  // 仅剩 glm provider；图标统一换成 LobeHub 的 ChatGLM（智谱 GLM 家族）。
  // 彩色变体自带品牌蓝，不再需要原来那套「深浅两套位图 + 灰度滤镜」的处理。
  return <ChatGLMColorIcon className={className} aria-hidden="true" />;
}
