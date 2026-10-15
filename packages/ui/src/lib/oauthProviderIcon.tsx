import type { OAuthProviderId } from "@quin/shared";
import { BIGMODEL_PROVIDER_ID, ZAI_PROVIDER_ID } from "@quin/shared";
import { LogInIcon } from "lucide-react";
import type { ComponentType } from "react";
import { cn } from "@/components/lib/utils.js";
import { ZAIMonoIcon } from "@/lib/lobeBrandIcons.js";
import bigModelIcon from "@/assets/provider-icons/logo-bigmodel.svg";

type OAuthProviderIconProps = { className?: string };

function BigModelOAuthIcon({ className }: OAuthProviderIconProps) {
  // LobeHub 无 BigModel 条目；最近的 Zhipu 是点阵标识，在按钮里的 16px 尺寸下只剩噪点，保留原素材。
  return (
    <img
      src={bigModelIcon}
      alt=""
      aria-hidden="true"
      className={cn("shrink-0 object-contain", className)}
    />
  );
}

function ZaiOAuthIcon({ className }: OAuthProviderIconProps) {
  // 换成 LobeHub 的 Z.AI 单色图标：跟随 currentColor，不再依赖原来的黑底圆角位图。
  return <ZAIMonoIcon className={cn("shrink-0", className)} aria-hidden="true" />;
}

const OAUTH_PROVIDER_ICONS: Partial<Record<OAuthProviderId, ComponentType<OAuthProviderIconProps>>> =
  {
    [BIGMODEL_PROVIDER_ID]: BigModelOAuthIcon,
    [ZAI_PROVIDER_ID]: ZaiOAuthIcon,
  };

export function renderOAuthProviderIcon(provider: OAuthProviderId, className?: string) {
  const Icon = OAUTH_PROVIDER_ICONS[provider];
  if (!Icon) {
    return <LogInIcon className={cn("shrink-0", className)} />;
  }

  return <Icon className={className} />;
}
