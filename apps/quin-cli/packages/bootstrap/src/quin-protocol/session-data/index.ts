// 会话数据执行面（v4/storage/sessionData/*）。
// 归档会话永久删除：预览 + 执行（D1）。项目数据 measure/purge（D2）落同一模块时在此追加。
export type { SessionDeletionHost } from "./contract.js";
export {
  executeSessionDeletion,
  executeSessionDeletionWith,
  previewSessionDeletion,
  previewSessionDeletionWith,
  previewSessionDeletions,
  previewSessionDeletionsWith,
} from "./permanent-deletion.js";
