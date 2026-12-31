import Foundation

struct HiveBoard: Codable {
  enum State: String, Codable, CaseIterable {
    case waits, done, works, rests
  }

  struct Chat: Codable, Identifiable {
    let seat: String
    let title: String
    let state: State
    let at: Date?
    var line: String?
    var plan: HivePlan?
    var place: Int?

    var id: String { seat }
  }

  static let doneLife: TimeInterval = 3 * 60 * 60

  let chats: [Chat]
  let computerSeen: Date?

  func chats(_ state: State) -> [Chat] {
    chats.filter { $0.state == state }
  }
}

struct HiveRow {
  enum Place: Equatable {
    case untold
    case off
    case on(Int)

    init(_ told: String?) {
      self = told.map { Int($0).map(Place.on) ?? .off } ?? .untold
    }
  }

  let seat: String
  let title: String
  let parent: String
  let place: Place
  let online: Bool
  let status: HiveStatus?

  var works: Bool { online && status?.s == "working" }

  var question: HiveQuestion? { online && status?.s == "needs" ? status?.q : nil }

  var spot: Int? {
    if case .on(let spot) = place { spot } else { nil }
  }
}

extension HiveBoard {
  init(_ rows: [HiveRow], computerSeen: Date?, now: Date = .now) {
    let open = Dictionary(rows.map { ($0.seat, $0) }) { $1 }
    var families: [String: [HiveRow]] = [:]
    for row in rows {
      if let root = Self.root(of: row, in: open) ?? (row.question == nil ? nil : row.seat) {
        families[root, default: []].append(row)
      }
    }
    let chats = families.compactMap { root, family in
      open[root].flatMap { Self.chat($0, family, now) }
    }
    self.chats = Self.ordered(chats)
    self.computerSeen = computerSeen
  }

  private static func ordered(_ chats: [Chat]) -> [Chat] {
    func at(_ chat: Chat) -> Date { chat.at ?? .distantPast }
    let waiting = chats.filter { $0.state == .waits }.sorted { at($0) < at($1) }
    let rest = chats.filter { $0.state != .waits }
    let onScreen = rest.filter { $0.place != nil }.sorted { ($0.place ?? 0) < ($1.place ?? 0) }
    let others = State.allCases.flatMap { state in
      rest.filter { $0.place == nil && $0.state == state }.sorted { at($0) > at($1) }
    }
    return waiting + onScreen + others
  }

  private static func chat(_ root: HiveRow, _ family: [HiveRow], _ now: Date) -> Chat? {
    func at(_ row: HiveRow) -> Date { row.status?.at ?? now }
    let place = family.compactMap(\.spot).min()
    if let asking = family.filter({ $0.question != nil }).min(by: { at($0) < at($1) }) {
      return Chat(
        seat: asking.seat,
        title: root.title,
        state: .waits,
        at: at(asking),
        line: asking.question?.text,
        place: place
      )
    }
    if place == nil, root.place == .off {
      return nil
    }
    if let busy = root.works ? root : family.filter(\.works).min(by: { at($0) < at($1) }) {
      return Chat(
        seat: root.seat,
        title: root.title,
        state: .works,
        at: at(busy),
        line: busy.status?.line,
        plan: busy.status?.plan,
        place: place
      )
    }
    let status = root.status
    let news = status.map { $0.s == "done" && !$0.seen && now.timeIntervalSince($0.at) < doneLife } ?? false
    guard news || place != nil else {
      return nil
    }
    return Chat(
      seat: root.seat,
      title: root.title,
      state: news ? .done : .rests,
      at: status?.at,
      line: status?.line,
      place: place
    )
  }

  private static func root(of row: HiveRow, in open: [String: HiveRow]) -> String? {
    var at = row
    var seen: Set<String> = [row.seat]
    while !at.parent.isEmpty {
      guard let above = open[at.parent], seen.insert(above.seat).inserted else {
        return nil
      }
      at = above
    }
    return at.seat
  }
}
