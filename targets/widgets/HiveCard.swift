import Foundation

struct HiveCard: Decodable {
  struct Chat: Decodable {
    private enum Field: CodingKey {
      case seat, title, s, at, plan, line, q, wall, asks
    }

    let seat: String
    let title: String
    let state: HiveBoard.State
    let at: Date
    let plan: HivePlan?
    let line: String?
    let ask: Ask?
    let wall: Wall?
    let owes: Bool

    init(from decoder: Decoder) throws {
      let fields = try decoder.container(keyedBy: Field.self)
      seat = try fields.decode(String.self, forKey: .seat)
      title = try fields.decode(String.self, forKey: .title)
      state = try fields.decode(HiveBoard.State.self, forKey: .s)
      at = Date(timeIntervalSince1970: try fields.decode(Double.self, forKey: .at) / 1000)
      plan = try? fields.decode(HivePlan.self, forKey: .plan)
      line = try? fields.decode(String.self, forKey: .line)
      ask = try? fields.decode(Ask.self, forKey: .q)
      wall = try? fields.decode(Wall.self, forKey: .wall)
      owes = (try? fields.decode(Bool.self, forKey: .asks)) ?? false
    }
  }

  struct Ask: Decodable {
    let id: String
    let text: String
    let options: [String]
    let more: Int
  }

  struct Wall: Decodable {
    let done: Int
    let hot: Int
    let run: Int
    let queue: Int
  }

  let waits: Int
  let works: Int
  let chat: Chat?

  static func read(_ content: HiveLiveAttributes.ContentState) -> HiveCard? {
    guard
      let key = CardKey.hive.read(),
      let plain = try? HiveCrypto.unseal(content.box, agreer: key)
    else {
      return nil
    }
    return try? JSONDecoder().decode(HiveCard.self, from: plain)
  }

  var others: Int { max((waits > 0 ? waits : works) - 1, 0) }
}
