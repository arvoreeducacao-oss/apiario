import AVFoundation
import CallKit
import Foundation

@MainActor
final class ToolCall {
  enum State: String {
    case arriving, connecting, ringing, answered, returning, ended
  }

  enum Ended: String {
    case hungUp, declined, noAnswer, taken, gone, microphone, failed

    var reason: CXCallEndedReason {
      switch self {
      case .hungUp, .gone: return .remoteEnded
      case .declined, .noAnswer: return .unanswered
      case .taken: return .answeredElsewhere
      case .microphone, .failed: return .failed
      }
    }
  }

  private static let ringsFor: TimeInterval = 90
  private static let looksEvery: UInt64 = 2_000_000_000

  let id = UUID()
  let tool: String
  private let ticket: String?
  private var given: [String: Any]?
  private var key: String
  private var title: String
  private var subtitle: String
  private var url: String?
  private(set) var state: State
  private var ended: Ended?
  private var endedAt: Date?
  private var code: Int?
  private var sid: String?
  private var startedAt: Date?
  private var muted = false
  private var weak = false
  private var shown: [String: Any]?
  private var line: (any ToolLine)?
  private var hasSound = false
  private var watching: Task<Void, Never>?
  private var ringing: Timer?

  init(tool: String, ticket: String) {
    self.tool = tool
    self.ticket = ticket
    key = ""
    title = "Ligação"
    subtitle = ""
    state = .arriving
  }

  init(tool: String, key: String, title: String, subtitle: String, line: [String: Any]) {
    self.tool = tool
    self.key = key
    self.title = title
    self.subtitle = subtitle
    ticket = nil
    given = line
    state = .connecting
  }

  var status: [String: Any] {
    var status: [String: Any] = [
      "id": key,
      "tool": tool,
      "title": title,
      "subtitle": subtitle,
      "arrived": ticket != nil,
      "state": state.rawValue,
      "muted": muted,
      "speaker": state != .ended && CallDesk.onSpeaker,
      "weak": weak,
    ]
    status["url"] = url
    status["callSid"] = sid
    status["startedAt"] = startedAt.map { $0.timeIntervalSince1970 * 1000 }
    status["endedAt"] = endedAt.map { $0.timeIntervalSince1970 * 1000 }
    status["ended"] = ended?.rawValue
    status["code"] = code
    status["shown"] = shown
    return status
  }

  private func watch(_ ticket: String) {
    watching = Task { [weak self] in
      while !Task.isCancelled {
        let look = await RingRoad.look(ticket)
        guard let self, !Task.isCancelled, self.learn(look) else {
          return
        }
        try? await Task.sleep(nanoseconds: Self.looksEvery)
      }
    }
  }

  private func learn(_ look: RingRoad.Look) -> Bool {
    switch look {
    case .unreachable:
      return state != .ended
    case .over:
      if state == .arriving {
        end(.gone)
      }
      return false
    case .ring(let ring):
      if key.isEmpty {
        key = ring.id
        title = ring.title
        subtitle = ring.subtitle
        url = ring.url
        CallDesk.shared.rename(self)
        changed()
      }
      if state == .arriving, let over = ring.over {
        end(over == "answered" ? .taken : .gone)
      }
      return state == .arriving
    }
  }

  private func open() async {
    guard await Self.hears() else {
      end(.microphone)
      return
    }
    if let given {
      connect(given)
      return
    }
    guard let ticket else {
      return
    }
    switch await RingRoad.answer(ticket) {
    case .line(let line): connect(line)
    case .taken: end(.taken)
    case .unreachable: end(.failed)
    }
  }

  private func connect(_ given: [String: Any]) {
    self.given = nil
    guard state != .ended else {
      return
    }
    line = ToolLines.open(given, id: id, muted: muted) { [weak self] in self?.hear($0) }
    guard let line else {
      end(.failed)
      return
    }
    line.sound(hasSound)
  }

  private func hear(_ news: LineNews) {
    guard state != .ended else {
      return
    }
    switch news {
    case .ringing(let sid):
      self.sid = sid
      if ticket == nil {
        state = .ringing
      }
    case .connected(let sid):
      self.sid = sid
      startedAt = .now
      state = .answered
      if ticket == nil {
        CallDesk.shared.connected(self)
      }
    case .returning:
      state = .returning
    case .back:
      state = .answered
    case .weak(let isWeak):
      weak = isWeak
    case .shown(let shown):
      self.shown = shown
    case .closed(let end, let code):
      self.code = code
      switch end {
      case .hungUp: self.end(.hungUp)
      case .unanswered: self.end(ticket == nil ? .noAnswer : .taken)
      case .failed: self.end(.failed)
      }
      return
    }
    changed()
  }

  private func end(_ ended: Ended, byPerson: Bool = false) {
    guard state != .ended else {
      return
    }
    state = .ended
    self.ended = ended
    endedAt = .now
    given = nil
    watching?.cancel()
    ringing?.invalidate()
    line?.hangUp()
    line = nil
    changed()
    CallDesk.shared.finish(self, reason: byPerson ? nil : ended.reason)
  }

  func send(_ message: Any) {
    line?.send(message)
  }

  private func changed() {
    ToolCalls.shared.changed(self)
  }

  static func hears() async -> Bool {
    if #available(iOS 17.0, *) {
      return await AVAudioApplication.requestRecordPermission()
    }
    return await withCheckedContinuation { answer in
      AVAudioSession.sharedInstance().requestRecordPermission { answer.resume(returning: $0) }
    }
  }
}

extension ToolCall: DeskCall {
  var name: String {
    [title, subtitle].filter { !$0.isEmpty }.joined(separator: ", ")
  }

  var isRinging: Bool { state == .arriving }
  var takesKeys: Bool { true }

  func rang(_ rang: Bool) {
    guard rang else {
      end(.noAnswer)
      return
    }
    guard let ticket, state == .arriving else {
      return
    }
    watch(ticket)
    ringing = Timer.scheduledTimer(withTimeInterval: Self.ringsFor, repeats: false) { [weak self] _ in
      MainActor.assumeIsolated {
        if self?.state == .arriving {
          self?.end(.noAnswer)
        }
      }
    }
    changed()
  }

  func answered() {
    ringing?.invalidate()
    state = .connecting
    changed()
    Task { await open() }
  }

  func audioStarted() {
    hasSound = true
    line?.sound(true)
  }

  func audioStopped() {
    hasSound = false
    line?.sound(false)
  }

  func mute(_ muted: Bool) {
    self.muted = muted
    line?.mute(muted)
    changed()
  }

  func press(_ digits: String) {
    line?.press(digits)
  }

  func closed(byPerson: Bool) {
    end(state == .arriving ? .declined : .hungUp, byPerson: byPerson)
  }

  func routeChanged() {
    changed()
  }
}
