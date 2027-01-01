import ActivityKit
import Foundation

@available(iOS 18.0, *)
@MainActor
final class ToolCardFollower {
  private typealias Card = Activity<ToolCardAttributes>

  static let shared = ToolCardFollower()

  var onToken: (() -> Void)?

  private var start: Data?

  var phone: [String: String]? {
    guard
      ActivityAuthorizationInfo().areActivitiesEnabled,
      let token = start ?? Card.pushToStartToken,
      let key = CardKey.tools.ready()
    else {
      return nil
    }
    return [
      "token": HiveCrypto.hex(token),
      "key": HiveCrypto.encode(key.publicKey.rawRepresentation),
    ]
  }

  func follow() {
    Task {
      for await token in Card.pushToStartTokenUpdates where token != start {
        start = token
        onToken?()
      }
    }
  }

  func end(_ tool: String) async {
    for card in Card.activities where card.attributes.tool == tool {
      await card.end(nil, dismissalPolicy: .immediate)
    }
  }

  func leave() async {
    for card in Card.activities {
      await card.end(nil, dismissalPolicy: .immediate)
    }
    CardKey.tools.clear()
  }
}
