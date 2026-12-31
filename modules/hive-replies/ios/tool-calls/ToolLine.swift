import Foundation

@MainActor
protocol ToolLine: AnyObject {
  func sound(_ on: Bool)
  func mute(_ muted: Bool)
  func press(_ digits: String)
  func send(_ message: Any)
  func hangUp()
}

extension ToolLine {
  func press(_ digits: String) {}
  func send(_ message: Any) {}
}

enum LineNews {
  enum End {
    case hungUp, unanswered, failed
  }

  case ringing(String)
  case connected(String?)
  case returning
  case back
  case weak(Bool)
  case shown([String: Any])
  case closed(End, code: Int?)
}

@MainActor
enum ToolLines {
  static func open(
    _ line: [String: Any],
    id: UUID,
    muted: Bool,
    onNews: @escaping (LineNews) -> Void
  ) -> (any ToolLine)? {
    switch line["kind"] as? String {
    #if canImport(TwilioVoice)
    case "twilio": TwilioLine(line, id: id, muted: muted, onNews: onNews)
    #endif
    case "socket": SocketLine(line, muted: muted, onNews: onNews)
    default: nil
    }
  }
}
