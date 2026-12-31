import Foundation

struct PolenCard: Identifiable {
  let content: PolenContent
  let seen: Date?

  var id: String { content.id }
}

enum PolenReading {
  case closed
  case cards([PolenCard], online: Bool, met: Set<String>)

  var cards: [PolenCard] {
    guard case .cards(let cards, _, _) = self else { return [] }
    return cards
  }
}

enum PolenShelf {
  private struct Box: Codable {
    let id: String
    let box: SealedKey
  }

  private struct Answer: Decodable {
    let boxes: [Box]
  }

  private static let boxesKey = "polen-boxes"
  private static let seenKey = "polen-seen"
  private static let sampleKey = "polen-sample"
  private static let store = UserDefaults(suiteName: AppSettings.group)

  static var sample: PolenReading? {
    guard let kept = store?.data(forKey: sampleKey), let contents = try? PolenContent.all(kept) else { return nil }
    let cards = contents.map { PolenCard(content: $0, seen: $0.view?.readAt) }
    return .cards(cards, online: true, met: Set(contents.map(\.id)))
  }

  static func show(sample: String?) -> Bool {
    let next = sample.map { Data($0.utf8) }
    guard store?.data(forKey: sampleKey) != next else { return false }
    store?.set(next, forKey: sampleKey)
    return true
  }

  static func read() async -> PolenReading {
    if let sample { return sample }
    guard let phone = PolenPhone.read(), let token = phone.token else {
      return .closed
    }
    do {
      let boxes = try await fetch(phone, token)
      store?.set(try? JSONEncoder().encode(boxes), forKey: boxesKey)
      let cards = open(boxes, phone)
      return .cards(cards, online: true, met: remember(cards))
    } catch let refusal as HiveRefusal where refusal.status == 401 {
      PolenPhone.drop(token)
      return PolenPhone.read()?.token == nil ? .closed : kept()
    } catch {
      return kept()
    }
  }

  static func kept() -> PolenReading {
    if let sample { return sample }
    guard let phone = PolenPhone.read(), phone.token != nil else {
      return .closed
    }
    let boxes = store?.data(forKey: boxesKey).flatMap { try? JSONDecoder().decode([Box].self, from: $0) }
    return .cards(open(boxes ?? [], phone), online: false, met: Set(seen.keys))
  }

  static func clear() {
    [boxesKey, seenKey, sampleKey].forEach { store?.removeObject(forKey: $0) }
  }

  static func leave() async {
    let phone = PolenPhone.read()
    PolenPhone.clear()
    if let service = phone?.service, let token = phone?.token {
      _ = try? await HiveHttp.send("\(service)/widgets/v1/phone", method: "DELETE", headers: bearer(token))
    }
  }

  private static func fetch(_ phone: PolenPhone, _ token: String) async throws -> [Box] {
    let (status, answer) = try await HiveHttp.send(
      "\(phone.service ?? "")/widgets/v1/boxes",
      method: "GET",
      headers: bearer(token)
    )
    guard status == 200 else {
      throw HiveRefusal(status: status)
    }
    return try JSONDecoder().decode(Answer.self, from: answer).boxes
  }

  private static func bearer(_ token: String) -> [String: String] { ["authorization": "Bearer \(token)"] }

  private static func open(_ boxes: [Box], _ phone: PolenPhone) -> [PolenCard] {
    guard let key = phone.key else { return [] }
    let dates = seen
    return boxes.compactMap { box in
      guard let content = try? PolenContent.open(box.box, of: box.id, with: key), content.id == box.id else {
        return nil
      }
      return PolenCard(
        content: content,
        seen: content.view?.readAt ?? dates[box.id].flatMap { $0 > 0 ? Date(timeIntervalSince1970: $0) : nil }
      )
    }
  }

  private static var seen: [String: Double] { store?.dictionary(forKey: seenKey) as? [String: Double] ?? [:] }

  private static func remember(_ cards: [PolenCard]) -> Set<String> {
    var next = seen
    for card in cards {
      next[card.id] = card.seen?.timeIntervalSince1970 ?? 0
    }
    store?.set(next, forKey: seenKey)
    return Set(next.keys)
  }
}
