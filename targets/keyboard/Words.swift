import UIKit

final class Words {
  static let openers = ["Eu", "Não", "O"]
  static let followers = ["de", "é", "e"]

  private static let keptKey = "kept-words"
  private static let mostKept = 500
  private static let nameCost = 132
  private static let keptCost = 108

  private let queue = DispatchQueue(label: "keyboard.words", qos: .userInitiated)
  private var speller: Speller?
  private var base: (words: Lexicon, pairs: Pairs)?
  private var shortcuts: [String: String] = [:]
  private var names: [String] = []
  private var kept = UserDefaults.standard.stringArray(forKey: Words.keptKey) ?? []

  func open(then ready: @escaping () -> Void) {
    queue.async { [weak self] in
      guard let words = Self.read("words"), let pairs = Self.read("pairs") else {
        return
      }
      let base = (words: Lexicon(words), pairs: Pairs(pairs))
      DispatchQueue.main.async {
        self?.base = base
        self?.gather()
        ready()
      }
    }
  }

  func learn(_ lexicon: UILexicon) {
    let entries = lexicon.entries.map { (typed: $0.userInput.lowercased(), whole: $0.documentText) }
    shortcuts = Dictionary(
      entries.filter { $0.typed != $0.whole.lowercased() }.map { ($0.typed, $0.whole) },
      uniquingKeysWith: { first, _ in first }
    )
    names = entries.map(\.whole).filter { $0.count > 1 && $0.allSatisfy(\.isLetter) }
    gather()
  }

  func keep(_ word: String) {
    let word = word.lowercased()
    guard word.count > 1, !kept.contains(word) else {
      return
    }
    kept = Array((kept + [word]).suffix(Self.mostKept))
    UserDefaults.standard.set(kept, forKey: Self.keptKey)
    gather()
  }

  func read(_ word: String, taps: [Tap], after before: String?) -> Speller.Reading {
    var reading = speller?.read(word, taps: taps, after: before) ?? Speller.Reading()
    if let whole = shortcuts[word.lowercased()] {
      reading.fix = whole
    } else if kept.contains(word.lowercased()) {
      reading.fix = nil
    }
    return reading
  }

  func next(after word: String?) -> [String] {
    let next = speller?.next(after: word, limit: 3) ?? []
    return next.count == 3 ? next : word == nil ? Self.openers : Self.followers
  }

  private func gather() {
    guard let base else {
      return
    }
    let own = names.map { ($0, Self.nameCost) } + kept.map { ($0, Self.keptCost) }
    speller = Speller(own.isEmpty ? [base.words] : [base.words, Lexicon(own)], pairs: base.pairs)
  }

  private static func read(_ name: String) -> Data? {
    let bundle = Bundle(for: Words.self)
    return bundle.url(forResource: name, withExtension: "txt").flatMap { try? Data(contentsOf: $0) }
  }
}
