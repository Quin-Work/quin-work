import { useEffect } from "react";
import { buildLocalMediaPreviewUrl, type SkinSettings } from "@quin/shared";
import { applySkinSettings } from "@/skin/skinEngine.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useSettings } from "@/hooks/useSettingService.js";

/**
 * 皮肤应用器：挂在 React 根部，监听 AppSettings.skin 变化并驱动引擎重放。
 *
 * 为什么独立于设置页：皮肤是全局外观，任何窗口/设置入口改了都要即时生效；
 * applySkinSettings 幂等（壁纸 URL 未变不重建媒体元素），重放成本可控。
 *
 * 壁纸路径必须先经 `authorizeSkinMedia` 登记进 quin-media:// 白名单（登记有 30 分钟
 * TTL）——所以除了设置变化时应用，还在壁纸长挂时每 20 分钟续期一次，避免
 * 「挂了半小时壁纸突然消失」。
 */
export function SkinSettingsApplier() {
  const { settings } = useSettings();
  const platform = usePlatform();
  const skin: SkinSettings | undefined = settings?.skin;
  const authorize = platform.authorizeSkinMedia;

  useEffect(() => {
    const apply = () => {
      void applySkinSettings(skin ?? { enabled: false }, async (path) => {
        if (!authorize) throw new Error("authorizeSkinMedia unavailable");
        const canonicalPath = await authorize(path);
        return buildLocalMediaPreviewUrl(canonicalPath);
      });
    };
    apply();
    let interval: ReturnType<typeof setInterval> | null = null;
    if (skin?.enabled && skin.wallpaper && authorize) {
      interval = setInterval(apply, 20 * 60 * 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [authorize, skin]);

  return null;
}
