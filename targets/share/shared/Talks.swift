import Foundation

struct Talk: Codable, Equatable {
  enum State: String, Codable {
    case works, waits
  }

  let tool: String
  let id: String
  let title: String
  let note: String?
  let at: Date?
  let state: State?

  var key: String { Self.key(tool, id) }

  static func key(_ tool: String, _ id: String) -> String { "\(tool):\(id)" }

  static func parts(of key: String) -> (tool: String, id: String)? {
    let parts = key.split(separator: ":", maxSplits: 1).map(String.init)
    return parts.count == 2 ? (parts[0], parts[1]) : nil
  }
}

enum TalksKept {
  private struct Told: Codable {
    let talks: [Talk]
    let at: Date
  }

  private static let toldKey = "share-talks"
  private static let pickedKey = "share-picked"
  private static let stateLife: TimeInterval = 5 * 60
  private static let life: TimeInterval = 30 * 24 * 60 * 60

  private static let store = UserDefaults(suiteName: AppSettings.group)

  static func keep(_ talks: [Talk], of tool: String, now: Date = Date()) {
    var kept = told()
    kept[tool] = talks.isEmpty ? nil : Told(talks: talks, at: now)
    write(kept)
  }

  static func all(now: Date = Date()) -> [Talk] {
    told().values.filter { now.timeIntervalSince($0.at) < life }.flatMap { told in
      let fresh = now.timeIntervalSince(told.at) < stateLife
      return fresh ? told.talks : told.talks.map { $0.now(nil) }
    }
  }

  static func talks(of tool: String) -> [Talk] { told()[tool]?.talks ?? [] }

  static var picked: [String: Date] {
    (store?.dictionary(forKey: pickedKey) as? [String: Double] ?? [:]).mapValues(Date.init(timeIntervalSince1970:))
  }

  static func pick(_ key: String, now: Date = Date()) {
    let recent = picked.filter { now.timeIntervalSince($0.value) < life }.mapValues(\.timeIntervalSince1970)
    store?.set(recent.merging([key: now.timeIntervalSince1970]) { $1 }, forKey: pickedKey)
  }

  static func clear() {
    [toldKey, pickedKey].forEach { store?.removeObject(forKey: $0) }
  }

  private static func told() -> [String: Told] {
    store?.data(forKey: toldKey).flatMap { try? JSONDecoder().decode([String: Told].self, from: $0) } ?? [:]
  }

  private static func write(_ told: [String: Told]) {
    store?.set(try? JSONEncoder().encode(told), forKey: toldKey)
  }
}

extension Talk {
  func now(_ state: State?, title: String? = nil, at moment: Date? = nil) -> Talk {
    Talk(
      tool: tool,
      id: id,
      title: title ?? self.title,
      note: note,
      at: [at, moment].compactMap { $0 }.max(),
      state: state
    )
  }
}
