import UIKit

final class Words {
  private static let keptKey = "kept-words"
  private static let mostKept = 500
  private static let nameCost = 132
  private static let keptCost = 108

  private let queue = DispatchQueue(label: "keyboard.words", qos: .userInitiated)
  private var speller: Speller?
  private var tongues: [Tongue] = []
  private var shortcuts: [String: String] = [:]
  private var names: [String] = []
  private var kept = UserDefaults.standard.stringArray(forKey: Words.keptKey) ?? []

  func open(then ready: @escaping () -> Void) {
    queue.async { [weak self] in
      for (name, tongue) in [("pt", Tongue.portuguese), ("en", Tongue.english)] {
        guard let words = Self.read("words-\(name)"), let pairs = Self.read("pairs-\(name)") else {
          continue
        }
        let tongue = tongue(Lexicon(words), Pairs(pairs))
        DispatchQueue.main.async {
          self?.tongues.append(tongue)
          self?.gather()
          ready()
        }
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

  func read(_ word: String, taps: [Tap], after text: String) -> Speller.Reading {
    var reading = speller?.read(word, taps: taps, after: text) ?? Speller.Reading()
    if let whole = shortcuts[word.lowercased()] {
      reading.fix = whole
    } else if kept.contains(word.lowercased()) {
      reading.fix = nil
    }
    return reading
  }

  func next(after text: String) -> [String] { speller?.next(after: text, limit: 3) ?? [] }

  private func gather() {
    guard !tongues.isEmpty else {
      return
    }
    let own = names.map { ($0, Self.nameCost) } + kept.map { ($0, Self.keptCost) }
    speller = Speller(tongues, own: own.isEmpty ? nil : Lexicon(own))
  }

  private static func read(_ name: String) -> Data? {
    let bundle = Bundle(for: Words.self)
    return bundle.url(forResource: name, withExtension: "txt").flatMap { try? Data(contentsOf: $0) }
  }
}
