import Foundation

enum EmojiFinder {
  private static let limit = 60
  private static let partial = 8

  private static let known: [(emoji: Emoji, words: [Substring])] = {
    let drawable = Dictionary(
      EmojiGroup.all.flatMap(\.emojis).map { ($0.text, $0) }, uniquingKeysWith: { first, _ in first }
    )
    return EmojiWords.all.split(separator: "\n").compactMap { line in
      let parts = line.split(separator: " ")
      return parts.first.flatMap { drawable[String($0)] }.map { ($0, Array(parts.dropFirst())) }
    }
  }()

  static func find(_ query: String, recent: (Emoji) -> Int?) -> [Emoji] {
    let wanted = plain(query).split { !$0.isLetter && !$0.isNumber }
    guard !wanted.isEmpty else {
      return []
    }
    return known.enumerated()
      .compactMap { place, entry in
        distance(from: wanted, to: entry.words).map { (entry.emoji, $0, recent(entry.emoji) ?? .max, place) }
      }
      .sorted { ($0.1, $0.2, $0.3) < ($1.1, $1.2, $1.3) }
      .prefix(limit)
      .map(\.0)
  }

  private static func distance(from wanted: [Substring], to words: [Substring]) -> Int? {
    var total = 0
    for piece in wanted {
      if let whole = words.firstIndex(of: piece) {
        total += whole
      } else if let start = words.firstIndex(where: { $0.hasPrefix(piece) }) {
        total += start + partial
      } else {
        return nil
      }
    }
    return total
  }

  private static func plain(_ text: String) -> String {
    text.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "pt_BR"))
  }
}
