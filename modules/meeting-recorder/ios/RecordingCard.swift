import ActivityKit
import Foundation
import UIKit

@available(iOS 17.0, *)
@MainActor
final class RecordingCard {
  private typealias Card = Activity<RecordingLiveAttributes>
  private typealias State = RecordingLiveAttributes.ContentState

  static let shared = RecordingCard()

  private static let samples = 11
  private static let sampleSeconds = 0.45
  private nonisolated static let silenceSeconds: TimeInterval = 120
  private nonisolated static let farewellSeconds: TimeInterval = 300

  private var states: [String: State] = [:]
  private var last: Task<Void, Never>?
  private weak var listened: MeetingRecording?
  private var ear: Timer?
  private var heard: [Int] = []

  func show(_ recording: MeetingRecording) {
    let id = recording.id
    var state = recording.shown
    if state.phase == .recording {
      state.bars = states[id]?.bars ?? []
      listen(to: recording)
    } else {
      stopListening()
    }
    states[id] = state
    if Self.card(id) != nil {
      push(id)
    } else if state.phase.isOpen {
      _ = try? Card.request(attributes: .init(id: id), content: Self.content(state))
    }
  }

  func sending(_ id: String, share: Double) {
    guard var state = states[id] ?? Self.card(id)?.content.state, !state.phase.isOpen else { return }
    state.phase = .sending
    state.sent = share < 1 ? Int(share * 100) : nil
    states[id] = state
    push(id)
  }

  func finish(_ id: String, sent: Bool) {
    guard var state = states[id] ?? Self.card(id)?.content.state else { return }
    state.phase = sent ? .sent : .held
    state.sent = nil
    states[id] = sent ? nil : state
    let content = Self.content(state)
    lastWord {
      guard let card = Self.card(id) else { return }
      if sent {
        await card.end(content, dismissalPolicy: .after(Date(timeIntervalSinceNow: Self.farewellSeconds)))
      } else {
        await card.update(content)
      }
    }
  }

  func drop(_ id: String) {
    states[id] = nil
    lastWord { await Self.card(id)?.end(nil, dismissalPolicy: .immediate) }
  }

  func holdOrphans() {
    let known = Set(states.keys)
    afterLast { await Self.hold(except: known, endedAt: nil) }
  }

  nonisolated static func letGo() {
    let done = DispatchSemaphore(value: 0)
    Task.detached {
      await hold(except: [], endedAt: Date())
      done.signal()
    }
    _ = done.wait(timeout: .now() + 1)
  }

  private nonisolated static func hold(except known: Set<String>, endedAt end: Date?) async {
    for card in Card.activities where !known.contains(card.attributes.id) && card.content.state.phase.isOpen {
      var state = card.content.state
      if let since = state.runningSince {
        state.recorded = end.map { state.recorded + $0.timeIntervalSince(since) } ?? 0
      }
      state.runningSince = nil
      state.phase = .held
      state.bars = []
      await card.update(content(state))
    }
  }

  private nonisolated static func card(_ id: String) -> Card? {
    Card.activities.first {
      $0.attributes.id == id && ($0.activityState == .active || $0.activityState == .stale)
    }
  }

  private nonisolated static func content(_ state: State) -> ActivityContent<State> {
    let goesSilent = state.phase == .recording || state.phase == .sending
    return ActivityContent(
      state: state,
      staleDate: goesSilent ? Date(timeIntervalSinceNow: silenceSeconds) : nil,
      relevanceScore: state.phase.isOpen ? 100 : state.phase == .sending ? 50 : 0
    )
  }

  private func push(_ id: String) {
    guard let state = states[id] else { return }
    let content = Self.content(state)
    afterLast { await Self.card(id)?.update(content) }
  }

  private func afterLast(_ work: @escaping @Sendable () async -> Void) {
    last = Task { [last] in
      await last?.value
      await work()
    }
  }

  private func lastWord(_ work: @escaping @Sendable () async -> Void) {
    let time = CardTime()
    afterLast {
      await work()
      await time.end()
    }
  }

  private func listen(to recording: MeetingRecording) {
    listened = recording
    guard ear == nil else { return }
    heard = []
    ear = Timer.scheduledTimer(withTimeInterval: Self.sampleSeconds, repeats: true) { _ in
      MainActor.assumeIsolated { RecordingCard.shared.hear() }
    }
  }

  private func stopListening() {
    ear?.invalidate()
    ear = nil
  }

  private func hear() {
    guard let recording = listened else { return stopListening() }
    heard.append(Int(min(recording.level.squareRoot() * 1.3, 1) * 100))
    guard heard.count == Self.samples else { return }
    states[recording.id]?.bars = heard
    heard = []
    push(recording.id)
  }
}

@MainActor
private final class CardTime {
  private var task = UIBackgroundTaskIdentifier.invalid

  init() {
    task = UIApplication.shared.beginBackgroundTask(withName: "recording-card") { [weak self] in
      MainActor.assumeIsolated { self?.end() }
    }
  }

  func end() {
    guard task != .invalid else { return }
    UIApplication.shared.endBackgroundTask(task)
    task = .invalid
  }
}
