import Foundation

enum HiveKept {
  struct Board: Codable {
    let board: HiveBoard
    let at: Date
  }

  private static let boardKey = "hive-board"
  private static let openedKey = "hive-opened"
  private static let boardLife: TimeInterval = 30 * 60

  private static let store = UserDefaults(suiteName: AppSettings.group)

  static func keep(_ board: HiveBoard) -> Board {
    let kept = Board(board: board, at: .now)
    store?.set(try? JSONEncoder().encode(kept), forKey: boardKey)
    return kept
  }

  static func board(now: Date = .now) -> Board? {
    guard
      let data = store?.data(forKey: boardKey),
      let kept = try? JSONDecoder().decode(Board.self, from: data),
      now.timeIntervalSince(kept.at) < boardLife
    else {
      return nil
    }
    return kept
  }

  static func title(of seat: String) -> String? {
    guard let data = store?.data(forKey: boardKey), let kept = try? JSONDecoder().decode(Board.self, from: data) else {
      return nil
    }
    return kept.board.chats.first { $0.seat == seat }?.title
  }

  static func opened(_ seat: String) -> Date? {
    (store?.dictionary(forKey: openedKey)?[seat] as? Double).map(Date.init(timeIntervalSince1970:))
  }

  static func clear() {
    [boardKey, openedKey].forEach { store?.removeObject(forKey: $0) }
  }
}
