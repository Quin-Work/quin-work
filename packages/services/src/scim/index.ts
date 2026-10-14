/**
 * SCIM 的对外入口（PRD-Luan-Work.md FR-9）。
 *
 * 单独子路径（`@luan/services/scim`）而不是根入口：这一层用 `node:crypto` 生成一次性口令，
 * 而根入口会被 UI 打进浏览器包（见前面"共享 barrel 会不会进浏览器图"那条教训）。
 */

export {
  SCIM_EXTERNAL_ID_UNSUPPORTED,
  SCIM_LIST_SCHEMA,
  SCIM_PATCH_SCHEMA,
  SCIM_USER_SCHEMA,
  fromScimCreateUser,
  interpretScimPatch,
  parseScimFilter,
  scimCreateUserSchema,
  scimPatchSchema,
  toScimUser,
} from "./scimUser.js";
export type {
  ScimAccountUser,
  ScimCreateUserInput,
  ScimFilter,
  ScimPatchInterpretation,
  ScimPatchOperation,
  ScimUserResource,
} from "./scimUser.js";
export { SCIM_MAX_RESULTS, SCIM_USER_SCHEMA_URN, createScimService } from "./scimService.js";
export type { ScimAccountsPort, ScimListResponse, ScimResult, ScimService } from "./scimService.js";
