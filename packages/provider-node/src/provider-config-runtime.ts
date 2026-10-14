import {
  ProviderConfigService,
  type ProviderConfigLayerSnapshot,
  type ProviderConfigLayerUpdate,
} from "@quin/provider";
import { NodeQuinBuiltinProviderConfigSource } from "./quin-builtin-provider-config-source.js";
import {
  EndpointScopedQuinBuiltinSource,
  type EndpointScopedQuinBuiltinSourceOptions,
} from "./endpoint-scoped-quin-builtin-source.js";
import {
  QuinBuiltinRemoteSynchronizer,
  type QuinBuiltinRemoteSynchronizerOptions,
  type QuinBuiltinRefreshResult,
} from "./quin-builtin-remote-synchronizer.js";
import {
  NodePersonalProviderConfigRepository,
  type PersonalProviderConfigRecoveryEvent,
} from "./personal-provider-config-repository.js";

export interface NodeProviderConfigRuntimeOptions {
  readonly quinBuiltinFilePath: string;
  readonly quinBuiltinActiveFilePath?: string;
  readonly quinBuiltinRemote?: Omit<QuinBuiltinRemoteSynchronizerOptions, "source">;
  readonly quinBuiltinEnvironment?: Omit<EndpointScopedQuinBuiltinSourceOptions, "bundledFilePath">;
  readonly onQuinBuiltinRefreshError?: (error: unknown) => void;
  readonly onPersonalConfigRecovery?: (event: PersonalProviderConfigRecoveryEvent) => void;
  readonly onPersonalConfigPollingError?: (error: unknown) => void;
  readonly personalFilePath: string;
  readonly personalPollingIntervalMs?: number | false;
  readonly importLegacy?: (
    quinBuiltin: ProviderConfigLayerSnapshot,
  ) => Promise<ProviderConfigLayerUpdate | null>;
  readonly watch?: boolean;
}

/** 组装一个 Node.js 进程内共享的 Quin Built-in/Personal Config 运行边界。 */
export class NodeProviderConfigRuntime {
  readonly configService: ProviderConfigService;
  readonly #quinBuiltinSource:
    | NodeQuinBuiltinProviderConfigSource
    | EndpointScopedQuinBuiltinSource;
  readonly #personalRepository: NodePersonalProviderConfigRepository;
  readonly #remoteSynchronizer?: QuinBuiltinRemoteSynchronizer;
  readonly #onRemoteRefreshError?: (error: unknown) => void;
  #startPromise: Promise<void> | null = null;
  #disposed = false;
  readonly #checkListeners = new Set<() => Promise<void>>();
  #checkTimer: ReturnType<typeof setInterval> | null = null;
  #checkInFlight: Promise<void> | null = null;

  constructor(options: NodeProviderConfigRuntimeOptions) {
    this.#quinBuiltinSource = options.quinBuiltinEnvironment
      ? new EndpointScopedQuinBuiltinSource({
          bundledFilePath: options.quinBuiltinFilePath,
          ...options.quinBuiltinEnvironment,
        })
      : new NodeQuinBuiltinProviderConfigSource({
          bundledFilePath: options.quinBuiltinFilePath,
          activeFilePath: options.quinBuiltinActiveFilePath,
          watch: options.watch,
        });
    this.#remoteSynchronizer =
      options.quinBuiltinRemote &&
      this.#quinBuiltinSource instanceof NodeQuinBuiltinProviderConfigSource
        ? new QuinBuiltinRemoteSynchronizer({
            source: this.#quinBuiltinSource,
            ...options.quinBuiltinRemote,
          })
        : undefined;
    this.#onRemoteRefreshError = options.onQuinBuiltinRefreshError;
    this.#personalRepository = new NodePersonalProviderConfigRepository({
      filePath: options.personalFilePath,
      onRecovery: options.onPersonalConfigRecovery,
      onPollingError: options.onPersonalConfigPollingError,
      pollingIntervalMs: options.personalPollingIntervalMs,
      ...(options.importLegacy
        ? {
            importLegacy: async () => options.importLegacy!(await this.#quinBuiltinSource.read()),
          }
        : {}),
    });
    this.configService = new ProviderConfigService({
      quinBuiltinSource: this.#quinBuiltinSource,
      personalRepository: this.#personalRepository,
    });
  }

  resolveQuinBuiltinActiveFilePath(): Promise<string> {
    return this.#quinBuiltinSource instanceof NodeQuinBuiltinProviderConfigSource
      ? Promise.resolve(this.#quinBuiltinSource.activeFilePath)
      : this.#quinBuiltinSource.resolveActiveFilePath();
  }

  get personalRepository(): import("@quin/provider").PersonalProviderConfigRepository {
    return this.#personalRepository;
  }

  /** Environment 同一周期检查中恢复未对齐依赖，不被下载 TTL 或失败挡住。 */
  onDidCheckQuinBuiltin(listener: () => Promise<void>): () => void {
    this.#checkListeners.add(listener);
    return () => this.#checkListeners.delete(listener);
  }

  start(): Promise<void> {
    if (this.#disposed) throw new Error("NodeProviderConfigRuntime 已 dispose");
    if (this.#startPromise) return this.#startPromise;
    const startPromise = this.configService.read().then(() => {
      if (this.#disposed) return;
      void this.#checkBackground();
      // Managed Worker 无下载配置也无恢复 owner，不建立周期任务。
      if (
        this.#remoteSynchronizer ||
        this.#quinBuiltinSource instanceof EndpointScopedQuinBuiltinSource ||
        this.#checkListeners.size > 0
      ) {
        this.#checkTimer = setInterval(() => {
          void this.#checkBackground();
        }, 60_000);
        this.#checkTimer.unref?.();
      }
    });
    this.#startPromise = startPromise;
    void startPromise.catch(() => {
      if (this.#startPromise === startPromise) this.#startPromise = null;
    });
    return startPromise;
  }

  refreshQuinBuiltin(options?: { readonly force?: boolean }): Promise<QuinBuiltinRefreshResult> {
    if (this.#disposed) return Promise.resolve("disposed");
    if (this.#quinBuiltinSource instanceof EndpointScopedQuinBuiltinSource) {
      return this.#quinBuiltinSource.refresh(options);
    }
    return this.#remoteSynchronizer?.refresh(options) ?? Promise.resolve("skipped");
  }

  #checkBackground(): Promise<void> {
    if (this.#disposed) return Promise.resolve();
    if (this.#checkInFlight) return this.#checkInFlight;
    const check = Promise.allSettled([
      this.refreshQuinBuiltin(),
      ...[...this.#checkListeners].map((listener) => Promise.resolve().then(listener)),
    ])
      .then((results) => {
        if (this.#disposed) return;
        for (const result of results)
          if (result.status === "rejected") this.#onRemoteRefreshError?.(result.reason);
      })
      .finally(() => {
        if (this.#checkInFlight === check) this.#checkInFlight = null;
      });
    this.#checkInFlight = check;
    return check;
  }

  dispose(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    if (this.#checkTimer) clearInterval(this.#checkTimer);
    this.#checkTimer = null;
    this.#checkListeners.clear();
    this.#remoteSynchronizer?.dispose();
    this.configService.dispose();
    this.#personalRepository.dispose();
    this.#quinBuiltinSource.dispose();
  }
}

export function createNodeProviderConfigRuntime(
  options: NodeProviderConfigRuntimeOptions,
): NodeProviderConfigRuntime {
  return new NodeProviderConfigRuntime(options);
}
