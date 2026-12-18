// 由 scripts/build-native-protocol.mts 生成，勿手改（改协议请改 packages/shared 的 zod schema）。
// 未知字段：Swift 的 JSONDecoder 默认忽略，这份生成物**不改**这个行为（与另外两端一致；见 native/README.md）。
import Foundation

public struct ConversationRowTarget: Codable {
    public let rowId: Int
    public let entityId: String
}

public enum StreamablePath: String, Codable {
    case `text` = "text"
    case `inputText` = "inputText"
    case `output_text` = "output.text"
    case `summaryText` = "summaryText"
}

public enum HostCapabilitiesCompression: String, Codable {
    case `none` = "none"
    case `permessage_deflate` = "permessage-deflate"
}

public struct HostCapabilities: Codable {
    public let nativeDialogs: Bool
    public let localTerminal: Bool
    public let binaryFrames: Bool
    public let compression: HostCapabilitiesCompression
    public let workspaceHookReview: Bool?
    public let independentPlanState: Bool?
    public let genUiContext: Bool?
    public let workflowRunDeltas: Bool?
    public let pluginDiscovery: Bool?
    public let historyFirst: Bool?
    public let inputPrediction: Bool?
    public let residentRowsRange: Bool?
}

public enum AttachmentRefSourceKind: String, Codable {
    case `clipboard_text` = "clipboard-text"
    case `topic_history` = "topic-history"
}

public struct AttachmentRef: Codable {
    public let ref: String
    public let fileName: String
    public let mime: String
    public let bytes: Double
    public let sourceKind: AttachmentRefSourceKind?
    public let messageCount: Int?
    public let previewRef: String?
}
