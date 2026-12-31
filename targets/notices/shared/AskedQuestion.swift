import Foundation

struct AskedQuestion: Codable {
  private static let key = "asked"

  let id: String
  let url: String
  let host: String
  let seat: String
  let chat: String
  let question: HiveQuestion

  var kept: [AnyHashable: Any] {
    let asked = (try? JSONEncoder().encode(self)).map { String(decoding: $0, as: UTF8.self) }
    return ["id": id, "tool": "hive", "url": url, Self.key: asked ?? ""]
  }

  static func read(_ userInfo: [AnyHashable: Any]) -> AskedQuestion? {
    guard let asked = userInfo[key] as? String else {
      return nil
    }
    return try? JSONDecoder().decode(AskedQuestion.self, from: Data(asked.utf8))
  }

  static func find(_ userInfo: [AnyHashable: Any]) async -> AskedQuestion? {
    guard
      let target = NoticeTarget(userInfo),
      target.tool == "hive",
      let page = URLComponents(string: target.url),
      let host = page.host,
      let seat = page.queryItems?.first(where: { $0.name == "open" })?.value,
      let identity = HiveKeychain.read(),
      identity.host == host,
      let device = try? HiveDevice(identity),
      let chat = try? await device.seat(seat),
      let question = try? await Self.question(target.id, in: chat, of: device)
    else {
      return nil
    }
    return AskedQuestion(
      id: target.id,
      url: target.url,
      host: host,
      seat: seat,
      chat: chat.title,
      question: question
    )
  }

  private static func question(_ id: String, in chat: HiveSeat, of device: HiveDevice) async throws -> HiveQuestion? {
    if let call = HiveQuestion.call(id) {
      return try await device.line(chat, call: call).question(id)
    }
    return try await HiveQuestion.isAlert(id)
      ? device.lastBuzz(chat, notice: id)
      : device.openQuestion(chat)
  }
}
