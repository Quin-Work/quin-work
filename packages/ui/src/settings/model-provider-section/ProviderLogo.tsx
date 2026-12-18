import type { ProviderConfigObject } from "@quin/provider";
import { PackageIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/components/lib/utils.js";
import {
  AlibabaCloudColorIcon,
  AnthropicMonoIcon,
  DeepSeekColorIcon,
  GoogleColorIcon,
  KimiMonoIcon,
  MinimaxColorIcon,
  OpenAIMonoIcon,
  OpenCodeMonoIcon,
  TencentColorIcon,
  XAIMonoIcon,
  ZAIMonoIcon,
  type LobeBrandIcon,
} from "@/lib/lobeBrandIcons.js";
import { useQuinStoreWithDefault } from "@/store/StoreProvider.js";
import { resolveTheme, type ResolvedTheme } from "@/useTheme.js";
import bigModelLogo from "@/assets/provider-icons/logo-bigmodel.svg";
import openrouterLight from "@/assets/provider-icons/model-provider-openrouter-light.svg";
import openrouterDark from "@/assets/provider-icons/model-provider-openrouter-dark.svg";
import startPlanLogo from "@/assets/provider-icons/model-provider-start-plan.png";
import xiaomiMimoLogo from "@/assets/provider-icons/model-provider-xiaomi-mimo.png";

type ProviderLogoRef = NonNullable<ProviderConfigObject["logo"]>;

interface BuiltinProviderLogoAsset {
  readonly light: LobeBrandIcon;
  readonly dark?: LobeBrandIcon;
}

/**
 * LobeHub 没有对应品牌、或对应变体在小尺寸下不可辨时，继续使用打包素材。
 * 素材加载失败时回退通用图标，避免出现破图。
 */
function createImageLogo(src: string): LobeBrandIcon {
  return function PackagedImageLogo({ className }) {
    const [failed, setFailed] = useState(false);
    if (failed) {
      return <PackageIcon className={cn("shrink-0", className)} aria-hidden="true" />;
    }
    return (
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className={cn("shrink-0 object-contain", className)}
        onError={() => setFailed(true)}
      />
    );
  };
}

// 这里只负责把 Config 中的资源 key 解析为 LobeHub 图标或打包素材；禁止加入 Provider ID、名称或排序逻辑。
// 变体口径见 @/lib/lobeBrandIcons.js：优先彩色，品牌色是纯白/纯黑或图形不适合小尺寸时才用单色。
const BUILTIN_PROVIDER_LOGO_ASSETS: Readonly<Record<string, BuiltinProviderLogoAsset>> = {
  // LobeHub 的 Z.AI 只有单色变体；跟随 currentColor 比原来的黑底圆角图标更耐深色主题。
  zai: { light: ZAIMonoIcon },
  // LobeHub 无 BigModel 条目；最近的 Zhipu 是点阵标识，缩到 16~20px 后只剩噪点，保留原素材。
  bigmodel: { light: createImageLogo(bigModelLogo) },
  // LobeHub 无 Start Plan 条目。
  "start-plan": { light: createImageLogo(startPlanLogo) },
  // Kimi 的彩色变体主体填充是纯白，浅色主题下只剩一个小蓝点，改用单色。
  "moonshot-kimi": { light: KimiMonoIcon },
  minimax: { light: MinimaxColorIcon },
  deepseek: { light: DeepSeekColorIcon },
  // 沿用原素材的阿里云品牌口径：LobeHub 的 AlibabaCloud 就是同款橙色方形标识。
  "alibaba-model-studio": { light: AlibabaCloudColorIcon },
  // LobeHub 的 XiaomiMiMo 是横向字标，缩到 16~20px 后不可辨，保留原素材。
  "xiaomi-mimo": { light: createImageLogo(xiaomiMimoLogo) },
  // OpenAI / Anthropic / xAI / opencode 在 LobeHub 都没有彩色变体，单色即可。
  openai: { light: OpenAIMonoIcon },
  anthropic: { light: AnthropicMonoIcon },
  xai: { light: XAIMonoIcon },
  // OpenRouter 的 LobeHub 彩色变体是 #C8FF00 荧光绿，浅色主题对比度不足；
  // 官方素材本来就给了深浅两套（Grape / Volt），继续沿用。
  openrouter: {
    light: createImageLogo(openrouterLight),
    dark: createImageLogo(openrouterDark),
  },
  opencode: { light: OpenCodeMonoIcon },
  google: { light: GoogleColorIcon },
  "tencent-cloud": { light: TencentColorIcon },
};

/** 名字沿用历史导出，返回的是「图标组件」而不是资源地址：LobeHub 图标没有可回退的 URL。 */
export function resolveBuiltinProviderLogoAsset(
  logo: ProviderLogoRef | null | undefined,
  theme: ResolvedTheme,
): LobeBrandIcon | null {
  if (logo?.type !== "builtin") {
    return null;
  }
  const asset = BUILTIN_PROVIDER_LOGO_ASSETS[logo.key];
  return asset ? (theme === "dark" ? (asset.dark ?? asset.light) : asset.light) : null;
}

export function ProviderLogo({
  logo,
  className,
}: {
  logo?: ProviderLogoRef | null;
  className?: string;
}) {
  const theme = useQuinStoreWithDefault((state) => state.theme, "zai-dark");
  const Icon = resolveBuiltinProviderLogoAsset(logo, resolveTheme(theme));
  if (!Icon) {
    return <PackageIcon className={cn("shrink-0", className)} aria-hidden="true" />;
  }
  return <Icon className={className} aria-hidden="true" />;
}
