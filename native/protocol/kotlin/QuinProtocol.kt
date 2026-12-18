// 由 scripts/build-native-protocol.mts 生成，勿手改（改协议请改 packages/shared 的 zod schema）。
// 未知字段：这里给出的 Json 实例**忽略**未知键，与另外两端一致（见 native/README.md）。
package com.quinwork.protocol

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement

val QuinProtocolJson = Json { ignoreUnknownKeys = true }

@Serializable
data class ConversationRowTarget(
    @SerialName("rowId")
    val rowId: Int,
    @SerialName("entityId")
    val entityId: String,
)

@Serializable
enum class StreamablePath {
    @SerialName("text") TEXT,
    @SerialName("inputText") INPUT_TEXT,
    @SerialName("output.text") OUTPUT_TEXT,
    @SerialName("summaryText") SUMMARY_TEXT,
}

@Serializable
enum class HostCapabilitiesCompression {
    @SerialName("none") NONE,
    @SerialName("permessage-deflate") PERMESSAGE_DEFLATE,
}

@Serializable
data class HostCapabilities(
    @SerialName("nativeDialogs")
    val nativeDialogs: Boolean,
    @SerialName("localTerminal")
    val localTerminal: Boolean,
    @SerialName("binaryFrames")
    val binaryFrames: Boolean,
    @SerialName("compression")
    val compression: HostCapabilitiesCompression,
    @SerialName("workspaceHookReview")
    val workspaceHookReview: Boolean? = null,
    @SerialName("independentPlanState")
    val independentPlanState: Boolean? = null,
    @SerialName("genUiContext")
    val genUiContext: Boolean? = null,
    @SerialName("workflowRunDeltas")
    val workflowRunDeltas: Boolean? = null,
    @SerialName("pluginDiscovery")
    val pluginDiscovery: Boolean? = null,
    @SerialName("historyFirst")
    val historyFirst: Boolean? = null,
    @SerialName("inputPrediction")
    val inputPrediction: Boolean? = null,
    @SerialName("residentRowsRange")
    val residentRowsRange: Boolean? = null,
)

@Serializable
enum class AttachmentRefSourceKind {
    @SerialName("clipboard-text") CLIPBOARD_TEXT,
    @SerialName("topic-history") TOPIC_HISTORY,
}

@Serializable
data class AttachmentRef(
    @SerialName("ref")
    val ref: String,
    @SerialName("fileName")
    val fileName: String,
    @SerialName("mime")
    val mime: String,
    @SerialName("bytes")
    val bytes: Double,
    @SerialName("sourceKind")
    val sourceKind: AttachmentRefSourceKind? = null,
    @SerialName("messageCount")
    val messageCount: Int? = null,
    @SerialName("previewRef")
    val previewRef: String? = null,
)
