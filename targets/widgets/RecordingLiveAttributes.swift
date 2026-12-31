import ActivityKit
import Foundation

struct RecordingLiveAttributes: ActivityAttributes {
  enum Phase: String, Codable {
    case recording, paused, waiting, onCall, sending, sent, held

    var isOpen: Bool {
      switch self {
      case .recording, .paused, .waiting, .onCall: true
      case .sending, .sent, .held: false
      }
    }
  }

  struct ContentState: Codable, Hashable {
    var phase: Phase
    var recorded: TimeInterval
    var runningSince: Date?
    var bars: [Int] = []
    var sent: Int?
  }

  let id: String
}
