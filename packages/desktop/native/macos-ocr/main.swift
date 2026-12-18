// macOS 本地离线 OCR helper：Vision VNRecognizeTextRequest。
// 协议：quin-ocr <pngPath> [--language <bcp47-tag>]
// stdout 输出一行 JSON：{"ok":true,"text":"..."} 或 {"ok":false,"error":"..."}。
import AppKit
import Foundation
import Vision

func writeJson(_ payload: [String: Any]) {
    if let data = try? JSONSerialization.data(withJSONObject: payload, options: []),
       let line = String(data: data, encoding: .utf8) {
        FileHandle.standardOutput.write(Data((line + "\n").utf8))
    }
}

func fail(_ message: String) -> Never {
    writeJson(["ok": false, "error": message])
    exit(1)
}

let arguments = CommandLine.arguments
guard arguments.count >= 2 else {
    fail("usage: quin-ocr <pngPath> [--language <tag>]")
}
let imagePath = arguments[1]
var languageTag: String?
if arguments.count >= 4 && arguments[2] == "--language" {
    languageTag = arguments[3]
}
guard let image = NSImage(contentsOfFile: imagePath),
      let cgImage = image.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    fail("unable to read image: \(imagePath)")
}

let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.usesLanguageCorrection = true
if let languageTag, !languageTag.isEmpty {
    request.recognitionLanguages = [languageTag]
}
let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
do {
    try handler.perform([request])
    var lines: [String] = []
    for observation in request.results ?? [] {
        if let candidate = observation.topCandidates(1).first {
            lines.append(candidate.string)
        }
    }
    writeJson(["ok": true, "text": lines.joined(separator: "\n")])
    exit(0)
} catch {
    fail(error.localizedDescription)
}
