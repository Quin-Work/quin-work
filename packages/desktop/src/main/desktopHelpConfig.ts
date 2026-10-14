import { net } from "electron";
import {
  buildHelpAppConfigUrl,
  buildQuinSourceHeadersFromContext,
  createHelpAppConfigReader,
  QUIN_ENV,
} from "@quin/shared";

export function createDesktopHelpConfigReader(options: {
  resolveEndpointOrigin: () => Promise<string>;
  appVersion: string;
  deviceMid: string;
}) {
  // Electron 的 net.fetch 只接受 string | Request，不接受 URL；
  // fetch(URL) 与 fetch(url.href) 等价，这里显式转成字符串。
  const read = createHelpAppConfigReader({
    fetchImpl: (input, init) =>
      net.fetch(typeof input === "string" || input instanceof Request ? input : input.href, init),
  });
  return async () => {
    const endpointOrigin = await options.resolveEndpointOrigin();
    return read(
      buildHelpAppConfigUrl(
        endpointOrigin,
        options.appVersion,
        `${process.platform}-${process.arch}`,
      ),
      buildQuinSourceHeadersFromContext({
        endpointOrigin,
        appVersion: options.appVersion,
        deviceMid: options.deviceMid,
        platform: process.platform,
        arch: process.arch,
        releaseChannel: QUIN_ENV,
        sourceTitle: "electron",
      }),
    );
  };
}
