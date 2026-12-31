import Foundation

@MainActor
final class ToolCalls {
  enum Placed: String {
    case placed, busy, microphone
  }

  static let shared = ToolCalls()

  private static let freshFor: TimeInterval = 90

  var onChange: (() -> Void)?
  private let desk = CallDesk.shared
  private var call: ToolCall?

  var status: [String: Any]? { call?.status }

  func ring(_ payload: [AnyHashable: Any], reported: @escaping () -> Void) {
    guard let tool = payload["tool"] as? String, let ticket = payload["ticket"] as? String else {
      desk.refuse("Apiário", reported: reported)
      return
    }
    let at = (payload["at"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) } ?? .now
    let call = ToolCall(tool: tool, ticket: ticket)
    let takes = desk.isFree && Date.now.timeIntervalSince(at) < Self.freshFor
    if takes {
      self.call = call
    }
    desk.report(call, takes: takes, reported: reported)
  }

  func place(_ call: ToolCall) async -> Placed {
    guard desk.isFree else {
      return .busy
    }
    guard await ToolCall.hears() else {
      return .microphone
    }
    let before = self.call
    self.call = call
    if await desk.place(call) {
      return .placed
    }
    if self.call === call {
      self.call = before
    }
    return .busy
  }

  func changed(_ call: ToolCall) {
    if self.call === call {
      onChange?()
    }
  }

  func hangUp() {
    if isTalking {
      desk.hangUp()
    }
  }

  func mute(_ muted: Bool) {
    if isTalking {
      desk.mute(muted)
    }
  }

  func speaker(_ on: Bool) {
    if isTalking {
      desk.speaker(on)
    }
  }

  func press(_ digits: String) {
    if isTalking {
      call?.press(digits)
    }
  }

  func send(_ message: Any) {
    if isTalking {
      call?.send(message)
    }
  }

  private var isTalking: Bool { call != nil && desk.call === call }
}
