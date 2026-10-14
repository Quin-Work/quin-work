import {
  type LuanProvider,
} from "@luan/shared";

const BOT_NATIVE_MODEL_PROVIDER_PREFIX = "native:";

export function resolveTaskModel(model: string | undefined): string | undefined {
  return model && model !== "default" ? model : undefined;
}

export function getNativeModelProviderId(luanProvider: LuanProvider): string {
  return `${BOT_NATIVE_MODEL_PROVIDER_PREFIX}${luanProvider}`;
}
