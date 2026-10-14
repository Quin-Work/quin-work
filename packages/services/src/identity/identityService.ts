import { Emitter, type Event } from "@quin/rpc";
import { createIdentityStore, type IdentityFileContents, type IdentityStore } from "@quin/identity";
import { getQuinDataRootDir } from "../paths.js";
import type {
  IdentityExportResult,
  IdentityFilePatch,
  IdentityImportResult,
  IdentityOverlayInput,
  IdentitySoulPatch,
  IdentityUserPatch,
  IdentityView,
  IdentityWriteResult,
  IIdentityService,
} from "./identity.js";

/**
 * 称呼与身份的服务实现（PRD-Quin-Work.md FR-19.6 / 19.7 / 19.9）。
 *
 * 三条边界：
 *
 * 1. **根目录只在这里解析**：身份是 per-user 的（N7① 裁决），所以取
 *    `getQuinDataRootDir()`（`~/.quin`），在它下面建 `identity/`；
 *    调用方可以显式传 `dataRootDir`（测试，以及未来"每个用户各自的目录"）。
 * 2. **写完立刻回读**：把"读到的就是刚写进去的"做成返回值的一部分，
 *    免得 UI 再发一次读请求，中间还夹着别的写入者。
 * 3. **订阅不建目录**：`subscribeIdentityChanges` 只转发 store 的监听；
 *    让目录真正出现的是 `ensureIdentityFiles()` 或任何一次写入。
 */

export interface CreateIdentityServiceOptions {
  /** Quin 数据根目录；默认 `getQuinDataRootDir()`（即 `~/.quin`）。 */
  dataRootDir?: string;
  env?: NodeJS.ProcessEnv;
}

export function createIdentityService(
  options: CreateIdentityServiceOptions = {},
): IIdentityService {
  const store: IdentityStore = createIdentityStore({
    dataRootDir: options.dataRootDir ?? getQuinDataRootDir(),
    ...(options.env === undefined ? {} : { env: options.env }),
  });

  async function buildView(
    files: IdentityFileContents,
    params?: { overlay?: IdentityOverlayInput; availableTools?: string[] },
  ): Promise<IdentityView> {
    const snapshot = await store.snapshot({
      ...(params?.overlay === undefined ? {} : { overlay: params.overlay }),
      ...(params?.availableTools === undefined
        ? {}
        : { availableTools: new Set(params.availableTools) }),
    });
    return { directory: store.directory(), files, snapshot };
  }

  async function reread(): Promise<IdentityWriteResult> {
    return { view: await buildView(await store.read()) };
  }

  let watchHandle: { dispose(): void } | undefined;
  const changeEmitter = new Emitter<void>({
    // 监听**懒启动、没订阅就停**：没人看的时候不该占着 fs.watch 句柄——
    // 常驻句柄会让"设置页早就关了"的宿主一直醒着（测试进程也不会退出）。
    onDidRemoveLastListener: () => {
      watchHandle?.dispose();
      watchHandle = undefined;
    },
    onWillAddFirstListener: () => {
      if (!watchHandle) {
        watchHandle = store.watch(() => changeEmitter.fire());
      }
    },
  });
  const onIdentityChange: Event<void> = changeEmitter.event;

  return {
    async readIdentity(params) {
      return buildView(await store.read(), params);
    },
    async ensureIdentityFiles() {
      const created = await store.ensure();
      return { created: [...created], view: await buildView(await store.read()) };
    },
    async writeIdentity(patch: IdentityFilePatch) {
      await store.writeIdentity(patch);
      return reread();
    },
    async writeSoul(patch: IdentitySoulPatch) {
      await store.writeSoul(patch);
      return reread();
    },
    async writeUser(patch: IdentityUserPatch) {
      await store.writeUser(patch);
      return reread();
    },
    async importIdentity(params): Promise<IdentityImportResult> {
      const result = await store.importFrom(
        params.sourceDirectory,
        params.mode === undefined ? {} : { mode: params.mode },
      );
      return { imported: [...result.imported], skipped: [...result.skipped] };
    },
    async exportIdentity(params): Promise<IdentityExportResult> {
      const exported = await store.exportTo(params.targetDirectory);
      return { directory: params.targetDirectory, exported: [...exported] };
    },
    onIdentityChange,
  };
}
