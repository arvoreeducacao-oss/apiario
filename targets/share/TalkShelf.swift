import Foundation

struct TalkShelf: Equatable {
  private static let mostOfEach = 8

  private(set) var talks: [Talk]

  init(_ talks: [Talk], picked: [String: Date]) {
    let moments = talks.map { Self.moment($0, picked) }
    let order = talks.indices.sorted { one, other in
      moments[one] == moments[other] ? one < other : moments[one] > moments[other]
    }
    self.talks = order.map { talks[$0] }
  }

  var recent: [Talk] {
    var seen: [String: Int] = [:]
    return talks.filter { talk in
      seen[talk.tool, default: 0] += 1
      return seen[talk.tool, default: 0] <= Self.mostOfEach
    }
  }

  func found(_ asked: String) -> [Talk] {
    let words = Self.words(asked)
    guard !words.isEmpty else {
      return recent
    }
    return talks.filter { talk in
      let said = [talk.title, talk.note, Destination(rawValue: talk.tool)?.name].compactMap { $0 }.joined(separator: " ")
      return words.allSatisfy { Self.range(of: $0, in: said) != nil }
    }
  }

  mutating func refresh(_ news: [Talk]) {
    let fresh = Dictionary(news.map { ($0.key, $0) }) { first, _ in first }
    let known = Set(talks.map(\.key))
    let arrived = TalkShelf(news.filter { !known.contains($0.key) }, picked: [:])
    talks = talks.map { fresh[$0.key] ?? $0 } + arrived.talks
  }

  static func words(_ asked: String) -> [String] {
    asked.split(whereSeparator: \.isWhitespace).map(String.init)
  }

  static func range(of word: String, in text: String) -> Range<String.Index>? {
    text.range(of: word, options: [.caseInsensitive, .diacriticInsensitive])
  }

  private static func moment(_ talk: Talk, _ picked: [String: Date]) -> Date {
    [talk.at, picked[talk.key]].compactMap { $0 }.max() ?? .distantPast
  }
}
