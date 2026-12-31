import ActivityKit
import Foundation

@available(iOS 17.0, *)
@MainActor
final class LiveRoom {
  typealias State = RoomLiveAttributes.ContentState
  private typealias Card = Activity<RoomLiveAttributes>

  static let shared = LiveRoom()

  private static let beatSeconds: TimeInterval = 60
  private nonisolated static let silenceSeconds: TimeInterval = 150

  private var room: (id: String, state: State)?
  private var asked = false
  private var beat: Timer?
  private var last: Task<Void, Never>?

  func show(_ id: String, _ state: State) {
    if let room, room.id != id {
      end(room.id)
    }
    let changed = room?.state != state
    room = (id, state)
    if !asked {
      asked = (try? Card.request(attributes: .init(id: id), content: Self.content(state))) != nil
    } else if changed {
      push()
    }
    keepBeating()
  }

  func end(_ id: String) {
    guard room?.id == id else { return }
    room = nil
    asked = false
    beat?.invalidate()
    beat = nil
    afterLast { await Self.endCards { $0 == id } }
  }

  func endOrphans() {
    let known = room?.id
    afterLast { await Self.endCards { $0 != known } }
  }

  nonisolated static func letGo() {
    let done = DispatchSemaphore(value: 0)
    Task.detached {
      await endCards { _ in true }
      done.signal()
    }
    _ = done.wait(timeout: .now() + 1)
  }

  private func push() {
    guard let room else { return }
    let content = Self.content(room.state)
    afterLast {
      await Card.activities.first { $0.attributes.id == room.id }?.update(content)
    }
  }

  private func keepBeating() {
    guard beat == nil else { return }
    beat = Timer.scheduledTimer(withTimeInterval: Self.beatSeconds, repeats: true) { _ in
      MainActor.assumeIsolated { LiveRoom.shared.push() }
    }
  }

  private func afterLast(_ work: @escaping @Sendable () async -> Void) {
    last = Task { [last] in
      await last?.value
      await work()
    }
  }

  private nonisolated static func endCards(_ isOver: @Sendable (String) -> Bool) async {
    for card in Card.activities where isOver(card.attributes.id) {
      await card.end(nil, dismissalPolicy: .immediate)
    }
  }

  private nonisolated static func content(_ state: State) -> ActivityContent<State> {
    ActivityContent(
      state: state,
      staleDate: Date(timeIntervalSinceNow: silenceSeconds),
      relevanceScore: 90
    )
  }
}
