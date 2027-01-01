import ActivityKit
import Foundation
import UIKit

@available(iOS 17.2, *)
@MainActor
final class HiveLiveFollower {
  private typealias Card = Activity<HiveLiveAttributes>

  static let shared = HiveLiveFollower()

  private static let waits: [Duration] = [.zero, .seconds(2), .seconds(6)]

  private var following: Set<String> = []
  private var start: Data?
  private var news = false
  private var telling: Task<Void, Never>?

  func follow() {
    Task {
      for await token in Card.pushToStartTokenUpdates {
        start = token
        tell()
      }
    }
    Task {
      for await card in Card.activityUpdates {
        follow(card)
        tell()
      }
    }
    Card.activities.forEach(follow)
  }

  func tell() {
    news = true
    guard telling == nil else {
      return
    }
    let time = BackgroundTime("hive-live")
    telling = Task {
      while news {
        news = false
        await send()
      }
      telling = nil
      time.end()
    }
  }

  func close() async {
    for card in Card.activities {
      await card.end(nil, dismissalPolicy: .immediate)
    }
  }

  private func follow(_ card: Card) {
    guard following.insert(card.id).inserted else {
      return
    }
    Task {
      for await _ in card.pushTokenUpdates {
        tell()
      }
    }
    Task {
      for await state in card.activityStateUpdates where state == .dismissed || state == .ended {
        tell()
      }
      following.remove(card.id)
    }
  }

  private func send() async {
    guard let identity = HiveKeychain.read(), let device = try? HiveDevice(identity) else {
      return
    }
    for wait in Self.waits {
      try? await Task.sleep(for: wait)
      do {
        return try await device.tellLive(await now())
      } catch is HiveRefusal {
        return
      } catch {}
    }
  }

  private func now() async -> LiveTold {
    let cards = Card.activities
      .filter { $0.activityState == .active || $0.activityState == .stale }
      .sorted { $0.attributes.since > $1.attributes.since }
    for old in cards.dropFirst() {
      await old.end(nil, dismissalPolicy: .immediate)
    }
    let allowed = ActivityAuthorizationInfo().areActivitiesEnabled
    return LiveTold(
      start: allowed ? (start ?? Card.pushToStartToken).map { HiveCrypto.hex($0) } : "",
      card: cards.first.map { $0.pushToken.map { HiveCrypto.hex($0) } } ?? "",
      key: CardKey.hive.ready().map { HiveCrypto.encode($0.publicKey.rawRepresentation) },
      app: Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String
    )
  }
}
