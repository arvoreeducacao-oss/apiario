import ActivityKit
import Foundation

struct HiveLiveAttributes: ActivityAttributes {
  struct Reply: Codable, Hashable {
    enum State: String, Codable {
      case sending, sent, closed, failed
    }

    let question: String
    let state: State
  }

  struct ContentState: Codable, Hashable {
    let box: SealedKey
    var reply: Reply?
  }

  let since: Int
}
