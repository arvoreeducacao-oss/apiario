import UIKit

final class Words {
  static let openers = ["Eu", "Não", "O"]
  static let followers = ["de", "é", "e"]

  private let checker = UITextChecker()
  private let language: String
  private var shortcuts: [String: String] = [:]

  init(language: String = "pt_BR") {
    let known = UITextChecker.availableLanguages
    self.language = known.contains(language) ? language : known.first { $0.hasPrefix("pt") } ?? language
  }

  func learn(_ lexicon: UILexicon) {
    shortcuts = Dictionary(
      lexicon.entries.map { ($0.userInput.lowercased(), $0.documentText) }, uniquingKeysWith: { first, _ in first }
    )
  }

  func fix(_ word: String) -> String? {
    if let whole = shortcuts[word.lowercased()], whole.lowercased() != word.lowercased() {
      return whole
    }
    guard word.count > 1, isUnknown(word) else {
      return nil
    }
    return guesses(word).first { Self.plain($0) == Self.plain(word) }
  }

  func near(_ word: String, limit: Int) -> [String] {
    let fixes = word.count > 1 && isUnknown(word) ? guesses(word) : []
    let range = NSRange(location: 0, length: (word as NSString).length)
    let longer = checker.completions(forPartialWordRange: range, in: word, language: language) ?? []
    var seen: Set<String> = [word.lowercased()]
    return (fixes + longer.map { Self.cased($0, like: word) })
      .filter { seen.insert($0.lowercased()).inserted }
      .prefix(limit)
      .map { $0 }
  }

  private func isUnknown(_ word: String) -> Bool {
    let range = NSRange(location: 0, length: (word as NSString).length)
    return checker.rangeOfMisspelledWord(in: word, range: range, startingAt: 0, wrap: false, language: language)
      .location != NSNotFound
  }

  private func guesses(_ word: String) -> [String] {
    let range = NSRange(location: 0, length: (word as NSString).length)
    return (checker.guesses(forWordRange: range, in: word, language: language) ?? [])
      .map { Self.cased($0, like: word) }
  }

  static func cased(_ guess: String, like word: String) -> String {
    guard word.first?.isUppercase == true else {
      return guess
    }
    return word.count > 1 && word == word.uppercased()
      ? guess.uppercased() : guess.prefix(1).uppercased() + guess.dropFirst()
  }

  private static func plain(_ word: String) -> String {
    word.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "pt_BR"))
  }
}
