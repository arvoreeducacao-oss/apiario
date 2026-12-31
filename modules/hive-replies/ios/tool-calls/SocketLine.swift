import Foundation
import os

@MainActor
final class SocketLine {
  private static let opensIn: TimeInterval = 10
  private static let returnsFor: TimeInterval = 20
  private static let returnsAfter: UInt64 = 700_000_000
  private static let looksEvery: UInt64 = 5_000_000_000
  private static let longestShown = 32_000
  private static let refusals: Set<Int> = [401, 403, 404, 409, 410]
  private static let road = URLSession(configuration: .ephemeral)

  private let request: URLRequest
  private let onNews: (LineNews) -> Void
  private let mouth = Mouth()
  private let voice: CallSound
  private var socket: URLSessionWebSocketTask?
  private var work: Task<Void, Never>?
  private var isIn = false
  private var isAnswered = false
  private var isOver = false
  private var muted: Bool

  init?(_ line: [String: Any], muted: Bool, onNews: @escaping (LineNews) -> Void) {
    guard
      let address = line["url"] as? String,
      let url = URL(string: address),
      url.scheme == "wss" || Self.isRehearsal(url),
      let token = line["token"] as? String
    else {
      return nil
    }
    var request = URLRequest(url: url, timeoutInterval: Self.opensIn)
    request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    self.request = request
    self.muted = muted
    self.onNews = onNews
    voice = CallSound { [mouth] in mouth.say($0) }
    work = Task { [weak self] in await self?.talk() }
  }

  private static func isRehearsal(_ url: URL) -> Bool {
    #if targetEnvironment(simulator)
    url.scheme == "ws" && url.host == "localhost"
    #else
    false
    #endif
  }

  private func talk() async {
    var lostAt = Date.now
    while !isOver {
      let socket = Self.road.webSocketTask(with: request)
      self.socket = socket
      socket.resume()
      let watch = Task { [weak self] in await Self.watch(socket) { self?.socket === socket } }
      await listen(to: socket)
      watch.cancel()
      mouth.close()
      guard !isOver else {
        return
      }
      if isIn {
        lostAt = .now
        isIn = false
      }
      let status = (socket.response as? HTTPURLResponse)?.statusCode
      if socket.closeCode == .normalClosure {
        close(isAnswered ? .hungUp : .unanswered)
      } else if let status, Self.refusals.contains(status) {
        close(isAnswered ? .hungUp : .failed, code: status)
      } else if Date.now.timeIntervalSince(lostAt) > Self.returnsFor {
        close(.failed, code: status)
      } else {
        if isAnswered {
          onNews(.returning)
        }
        try? await Task.sleep(nanoseconds: Self.returnsAfter)
      }
    }
  }

  private func listen(to socket: URLSessionWebSocketTask) async {
    while !isOver, let message = try? await socket.receive() {
      guard !isOver else {
        return
      }
      if !isIn {
        isIn = true
        tell(["type": "muted", "on": muted])
      }
      switch message {
      case .data(let sound): voice.play(sound)
      case .string(let text): heed(text)
      @unknown default: break
      }
    }
  }

  private static func watch(_ socket: URLSessionWebSocketTask, isCurrent: @escaping @MainActor () -> Bool) async {
    let answered = OSAllocatedUnfairLock(initialState: true)
    while true {
      try? await Task.sleep(nanoseconds: looksEvery)
      guard !Task.isCancelled, isCurrent() else {
        return
      }
      guard answered.withLock({ $0 }) else {
        socket.cancel()
        return
      }
      answered.withLock { $0 = false }
      socket.sendPing { trouble in
        if trouble == nil {
          answered.withLock { $0 = true }
        }
      }
    }
  }

  private func heed(_ text: String) {
    guard
      let message = try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any],
      let type = message["type"] as? String
    else {
      return
    }
    switch type {
    case "answered":
      mouth.open(socket, muted: muted)
      onNews(isAnswered ? .back : .connected(nil))
      isAnswered = true
    case "show":
      if let shown = message["shown"] as? [String: Any], text.utf8.count <= Self.longestShown {
        onNews(.shown(shown))
      }
    case "quiet":
      voice.quiet()
    case "end":
      close(isAnswered ? .hungUp : .unanswered)
    default:
      break
    }
  }

  private func tell(_ message: [String: Any]) {
    guard
      isIn,
      JSONSerialization.isValidJSONObject(message),
      let text = try? JSONSerialization.data(withJSONObject: message)
    else {
      return
    }
    socket?.send(.string(String(decoding: text, as: UTF8.self))) { _ in }
  }

  private func close(_ end: LineNews.End, code: Int? = nil) {
    guard !isOver else {
      return
    }
    hangUp()
    onNews(.closed(end, code: code))
  }
}

extension SocketLine: ToolLine {
  func sound(_ on: Bool) {
    if on, !isOver {
      voice.start()
    } else {
      voice.stop()
    }
  }

  func mute(_ muted: Bool) {
    self.muted = muted
    mouth.mute(muted)
    tell(["type": "muted", "on": muted])
  }

  func send(_ message: Any) {
    tell(["type": "page", "message": message])
  }

  func hangUp() {
    isOver = true
    mouth.close()
    voice.stop()
    socket?.cancel(with: .normalClosure, reason: nil)
    socket = nil
    work?.cancel()
  }
}

private final class Mouth: Sendable {
  private struct State {
    var socket: URLSessionWebSocketTask?
    var muted = false
  }

  private let state = OSAllocatedUnfairLock(initialState: State())

  func open(_ socket: URLSessionWebSocketTask?, muted: Bool) {
    state.withLock { $0 = State(socket: socket, muted: muted) }
  }

  func mute(_ muted: Bool) {
    state.withLock { $0.muted = muted }
  }

  func close() {
    state.withLock { $0.socket = nil }
  }

  func say(_ sound: Data) {
    let socket = state.withLock { $0.muted ? nil : $0.socket }
    socket?.send(.data(sound)) { _ in }
  }
}
