import Foundation

struct Tongue {
  private static let strangerCost: Float = 12

  let words: Lexicon
  let pairs: Pairs
  let share: Float
  let hasAccents: Bool
  let singles: String
  let openers: [String]
  let followers: [String]

  func next(after word: String?, limit: Int) -> [String] {
    let next = (pairs.after(word ?? Pairs.start) ?? []).prefix(limit).map { String($0.word) }
    return next.count == limit ? next : Array((word == nil ? openers : followers).prefix(limit))
  }

  func cost(of word: String) -> Float {
    guard hasAccents || word.utf8.allSatisfy({ $0 != 0xC3 }) else {
      return Self.strangerCost
    }
    return words.entries(Lexicon.key(word)[...]).reduce(Self.strangerCost) { min($0, words.cost($1)) }
  }

  func single(_ word: String) -> String? {
    singles.first { String($0) != word && $0.lowercased() == word }.map(String.init)
  }

  func stands(_ key: ArraySlice<UInt8>) -> Bool {
    singles.contains { Lexicon.key(String($0))[...] == key }
  }
}

extension Tongue {
  static func portuguese(_ words: Lexicon, _ pairs: Pairs) -> Tongue {
    Tongue(
      words: words, pairs: pairs, share: 0.95, hasAccents: true, singles: "aeo",
      openers: ["eu", "não", "o"], followers: ["de", "é", "e"]
    )
  }

  static func english(_ words: Lexicon, _ pairs: Pairs) -> Tongue {
    Tongue(
      words: words, pairs: pairs, share: 0.05, hasAccents: false, singles: "aI",
      openers: ["I", "the", "you"], followers: ["the", "to", "and"]
    )
  }
}
