/** `config/index.ts` 的 store 接口里我们用到的最小面（供拆分出的小模块复用，避免循环依赖）。 */
export interface ConfigStoreLike {
  get<T = unknown>(key: string): T | undefined;
  set(key: string, value: unknown, scope: string): void;
}
