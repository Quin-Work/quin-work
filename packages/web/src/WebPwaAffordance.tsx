import { useEffect, useState, useSyncExternalStore } from "react";
import { PwaAffordance } from "@luan/ui/pwa-affordance";
import { useLuanIntl } from "@luan/ui";
import {
  createWebPwaAffordanceStore,
  type WebPwaAffordanceStore,
  type WebPwaSnapshot,
} from "./pwaWiring.js";

/**
 * Web 的 PWA 提示条（PRD-Luan-Work.md FR-8.2 / FR-8.4）：可安装、有新版本。
 *
 * 只在浏览器里渲染；桌面端（Electron）不挂它——那边有自己的更新器，两套提示同时出现只会互相干扰。
 */

const EMPTY: WebPwaSnapshot = { install: false, installHintOnly: false, update: false };

function useWebPwaAffordance(): { store: WebPwaAffordanceStore | null; snapshot: WebPwaSnapshot } {
  const [store] = useState<WebPwaAffordanceStore | null>(() => {
    if (typeof window === "undefined") return null;
    // 生产才注册 SW（与 `registerWebServiceWorker` 同一条理由：开发态注册会让改完刷新看不到新代码）。
    if (import.meta.env.PROD !== true) return null;
    if (!("serviceWorker" in navigator)) return null;
    return createWebPwaAffordanceStore({ navigator, window });
  });
  const snapshot = useSyncExternalStore(
    (listener) => store?.subscribe(listener) ?? (() => undefined),
    () => store?.getSnapshot() ?? EMPTY,
    () => EMPTY,
  );
  useEffect(() => () => store?.dispose(), [store]);
  return { snapshot, store };
}

export function WebPwaAffordance() {
  const { intl } = useLuanIntl();
  const { snapshot, store } = useWebPwaAffordance();

  if (store === null) return null;

  if (snapshot.update) {
    return (
      <PwaAffordance
        copy={{
          description: intl.formatMessage({ id: "pwa.update.description" }),
          dismissLabel: intl.formatMessage({ id: "pwa.update.dismiss" }),
          primaryLabel: intl.formatMessage({ id: "pwa.update.action" }),
          title: intl.formatMessage({ id: "pwa.update.title" }),
        }}
        onDismiss={() => store.controller.dismiss()}
        onPrimary={() => store.applyUpdate()}
      />
    );
  }

  if (snapshot.installHintOnly) {
    return (
      <PwaAffordance
        copy={{
          description: intl.formatMessage({ id: "pwa.install.iosHint" }),
          dismissLabel: intl.formatMessage({ id: "pwa.install.dismiss" }),
          primaryLabel: intl.formatMessage({ id: "pwa.install.dismiss" }),
          title: intl.formatMessage({ id: "pwa.install.title" }),
        }}
        onDismiss={() => store.dismissInstall()}
        onPrimary={() => store.dismissInstall()}
      />
    );
  }

  if (!snapshot.install) return null;

  return (
    <PwaAffordance
      copy={{
        description: intl.formatMessage({ id: "pwa.install.description" }),
        dismissLabel: intl.formatMessage({ id: "pwa.install.dismiss" }),
        primaryLabel: intl.formatMessage({ id: "pwa.install.action" }),
        title: intl.formatMessage({ id: "pwa.install.title" }),
      }}
      onDismiss={() => store.dismissInstall()}
      onPrimary={() => void store.install()}
    />
  );
}
