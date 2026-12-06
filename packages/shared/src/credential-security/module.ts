/**
 * credential-security 的公开面。
 *
 * 调用方只从这里进入；桥协议细节（bridge.ts）与契约（contract.ts）不直接对外，
 * 避免把消息形状和加密器实现混成一团。
 */
export {
  CREDENTIAL_SECURE_STORAGE_UNAVAILABLE_ERROR_CODE,
  type CredentialCipher,
  type SystemCredentialCipher,
  type CredentialKeyStore,
  type SystemCredentialCipherOptions,
  type PrivateFileKeyFallbackOptions,
  type CredentialStoreResetEvent,
  type CredentialKeyFailureStage,
  type CredentialKeyFailureDiagnostic,
  type CredentialKeyFailureObserver,
} from "./contract.js";
export {
  createSystemCredentialCipher,
  createServerCredentialCipher,
  createLegacyServerCredentialCipher,
  createLegacyCredentialCipher,
  enablePrivateFileKeyFallback,
  migrateCredentialRecord,
  observeCredentialKeyFailures,
  prepareServerCredentialStorage,
  writeCredentialRecordLocked,
} from "./systemCredentialCipher.js";
export {
  QUIN_CREDENTIALS_FILE_ENV,
  prepareServerCredentialFile,
  readAssignedCredentialsFile,
  resolveServerCredentialFile,
} from "./credentialFile.js";
export {
  CREDENTIAL_CIPHER_BRIDGE_DEFAULT_TIMEOUT_MS,
  createCredentialCipherBridge,
  executeCredentialCipherRequest,
  type CredentialCipherBridge,
  type CredentialCipherBridgeOptions,
} from "./bridge.js";
export {
  credentialCipherReplySchema,
  credentialCipherRequestSchema,
  credentialCipherResultSchema,
  credentialCiphertextSchema,
  credentialPlaintextSchema,
  CREDENTIAL_CIPHERTEXT_MAX_CHARS,
  CREDENTIAL_PLAINTEXT_MAX_BYTES,
  type CredentialCipherReply,
  type CredentialCipherRequest,
} from "../validation.js";
