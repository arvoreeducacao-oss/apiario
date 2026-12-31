import ActivityKit
import Foundation

struct RoomLiveAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var title: String
    var people: String
    var since: Date
    var muted: Bool
    var connected: Bool
  }

  let id: String
}
