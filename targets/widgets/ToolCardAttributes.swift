import ActivityKit
import Foundation

struct ToolCardAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    let box: SealedKey
  }

  let id: String
  let tool: String
}
