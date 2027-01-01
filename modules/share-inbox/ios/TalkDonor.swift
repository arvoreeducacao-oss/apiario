import Intents
import UIKit

enum TalkDonor {
  private static let faces = Bundle.main.url(forResource: "ApiarioShareFaces", withExtension: "bundle").flatMap(Bundle.init(url:))

  private static var last: [String: String] = [:]

  static func offerNewest(of tool: String, _ talks: [Talk]) {
    let newest = talks.filter { $0.at != nil }.max { ($0.at ?? .distantPast) < ($1.at ?? .distantPast) }
    guard let newest, last[tool] != newest.key else {
      return
    }
    last[tool] = newest.key
    offer(newest)
  }

  static func offer(_ talk: Talk) {
    let interaction = INInteraction(intent: TalkDoor.intent(talk, face: face(talk.tool)), response: nil)
    interaction.direction = .outgoing
    interaction.groupIdentifier = group(talk.tool)
    interaction.donate()
  }

  static func forget(_ tool: String?) {
    guard let tool else {
      last = [:]
      INInteraction.deleteAll()
      return
    }
    last[tool] = nil
    INInteraction.delete(with: group(tool))
  }

  private static func group(_ tool: String) -> String { "talks-\(tool)" }

  private static func face(_ tool: String) -> INImage? {
    faces?.url(forResource: tool, withExtension: "png")
      .flatMap { try? Data(contentsOf: $0) }
      .map(INImage.init(imageData:))
  }
}
