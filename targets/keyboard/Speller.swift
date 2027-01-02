import Foundation

enum Doubt {
  static let stranger: Float = 3.5
  static let unseen: Float = 1.39
  static let unknown: Float = 1.5
  static let known: Float = 6
  static let foreign: Float = 4
  static let turn: Float = 0.15
  static let respell: Float = 3
  static let name: Float = 5
  static let common: Float = 10
  static let field: Float = 4
  static let offered: Float = 6
  static let accent: Float = 2.2
  static let typedAccent: Float = 3
  static let split: Float = 4.5
  static let spaceKey: Float = 3
  static let letterAhead: Float = 0.9
  static let reach: Float = 11
}

final class Speller {
  struct Reading: Equatable {
    var fix: String?
    var others: [String] = []
  }

  private struct Guess {
    let lexicon: Int
    let entry: Int
    let slip: Float
    let cost: Float
    let isWhole: Bool
    let isAccent: Bool
  }

  private static let longest = Lexicon.longest + 4

  private let tongues: [Tongue]
  private let lexicons: [Lexicon]

  init(_ tongues: [Tongue], own: Lexicon? = nil) {
    self.tongues = tongues
    lexicons = tongues.map(\.words) + (own.map { [$0] } ?? [])
  }

  func next(after text: String, limit: Int) -> [String] {
    let before = Before(text)
    return tongues[Self.likely(leans(after: before.words))].next(after: before.last, limit: limit)
  }

  func read(_ word: String, taps: [Tap] = [], after text: String = "", limit: Int = 3) -> Reading {
    guard word.count <= Self.longest else {
      return Reading()
    }
    let word = word.replacingOccurrences(of: "’", with: "'")
    let typed = TypedWord(word, taps: taps)
    guard typed.count > 0 else {
      return Reading()
    }
    let before = Before(text)
    let leans = leans(after: before.words)
    let heard = tongues.map { $0.pairs.after(before.last ?? Pairs.start) }
    let isOpen = heard.allSatisfy { $0 == nil }
    let nexts = heard.map { isOpen ? nil : $0 ?? [] }
    let likely = Self.likely(leans)
    let cap = min(Doubt.reach, 3 + 2.2 * Float(typed.count))
    let hasAccent = word.utf8.contains(0xC3)
    var guesses: [Guess] = []
    var literals = [Float?](repeating: nil, count: lexicons.count)
    var hasAccentGuess = false
    for (place, lexicon) in lexicons.enumerated() {
      let isOwn = place >= tongues.count
      if hasAccent, !isOwn, !tongues[place].hasAccents { continue }
      let chances = Chances(nexts[isOwn ? likely : place], in: lexicon, lean: isOwn ? 0 : leans[place])
      var best = Float.infinity
      lexicon.search(typed, limit: cap) { entry, whole, opening in
        let heard = chances.cost(entry)
        let isAccent = whole <= cap && lexicon.isKey(typed.key, entry)
        if isAccent, Self.isSame(lexicon.word(entry), word) {
          literals[place] = min(literals[place] ?? .infinity, heard)
          return
        }
        if lexicon.isQuiet(entry) { return }
        let ahead = Float(min(max(lexicon.length(entry) - typed.count, 0), 4)) * Doubt.letterAhead + 0.5
        guard isAccent || min(whole, opening + ahead) + heard < best + Doubt.field else {
          return
        }
        let slip = hasAccent && isAccent ? whole + Self.accentDoubt(lexicon.word(entry), typed: word) : whole
        let isWhole = whole <= cap && (typed.count > 2 || lexicon.length(entry) > 1)
        if isAccent { hasAccentGuess = true }
        if isWhole {
          guesses.append(
            Guess(
              lexicon: place, entry: entry, slip: slip, cost: slip + heard, isWhole: true, isAccent: isAccent
            )
          )
        }
        if opening + ahead < whole {
          guesses.append(
            Guess(
              lexicon: place, entry: entry, slip: opening, cost: opening + ahead + heard, isWhole: false,
              isAccent: false
            )
          )
        }
        best = min(best, min(slip, opening + ahead) + heard)
      }
    }
    guesses.sort { $0.cost < $1.cost }
    let strange = tongues.indices.map { place in
      leans[place] + tongues[place].words.strangeness(typed.key)
    }.min() ?? 0
    let fix = typed.count == 1 ? tongues[likely].single(word) : fix(
      typed, guesses: guesses, literals: literals, leans: leans,
      strange: Doubt.stranger + strange + (isOpen ? 0 : Doubt.unseen),
      hasAccentGuess: hasAccentGuess, isName: before.last != nil && word.first?.isUppercase == true
    ) { self.split(typed, leans: leans) }
    var seen: Set<String> = [word.lowercased()]
    if let fix { seen.insert(fix.lowercased()) }
    var others: [String] = []
    for guess in guesses where guess.slip <= Doubt.offered {
      guard others.count < limit else {
        break
      }
      let text = lexicons[guess.lexicon].word(guess.entry)
      if seen.insert(text.lowercased()).inserted { others.append(Self.cased(text, like: word)) }
    }
    return Reading(fix: fix, others: others)
  }

  private func leans(after words: [String]) -> [Float] {
    let home = tongues.map(\.share)
    var shares = home
    for word in words {
      let heard = zip(tongues, shares).map { $1 * exp(-$0.cost(of: word)) }
      let all = heard.reduce(0, +)
      shares = zip(heard, home).map { (1 - Doubt.turn) * $0 / all + Doubt.turn * $1 }
    }
    return shares.map { -log($0) }
  }

  private static func likely(_ leans: [Float]) -> Int {
    leans.indices.min { leans[$0] < leans[$1] } ?? 0
  }

  private func fix(
    _ typed: TypedWord, guesses: [Guess], literals: [Float?], leans: [Float], strange: Float,
    hasAccentGuess: Bool, isName: Bool, split: () -> (text: String, cost: Float)?
  ) -> String? {
    guard !typed.isLaugh else {
      return nil
    }
    let literal = literals.compactMap { $0 }.min()
    let isOwn = literals.count > tongues.count && literals.last.flatMap { $0 } != nil
    let home = tongues.indices.filter { literals[$0] != nil }.map { leans[$0] }.min()
    guard literal != nil || !typed.isAcronym else {
      return nil
    }
    let own = literal ?? strange
    let doubt: (Guess) -> Float = { guess in
      let isFarther = guess.lexicon < leans.count && home.map { leans[guess.lexicon] > $0 } ?? false
      let isKnown = isOwn || isFarther || literals[guess.lexicon] != nil
      if guess.isAccent { return isFarther ? Doubt.known : isKnown ? Doubt.accent : 0 }
      return (isKnown ? Doubt.known : literal != nil ? Doubt.foreign : Doubt.unknown + (isName ? Doubt.name : 0))
        + (hasAccentGuess ? Doubt.respell : 0)
    }
    let best = guesses.lazy.filter(\.isWhole).prefix(12)
      .map { (guess: $0, cost: $0.cost + doubt($0)) }
      .min { $0.cost < $1.cost }
      .flatMap { $0.cost < own ? $0 : nil }
    if literal == nil, !isName, let split = split(), split.cost + Doubt.unknown < min(own, best?.cost ?? own) {
      return Self.cased(split.text, like: typed.text)
    }
    return best.map { Self.cased(lexicons[$0.guess.lexicon].word($0.guess.entry), like: typed.text) }
  }

  private func split(_ typed: TypedWord, leans: [Float]) -> (text: String, cost: Float)? {
    guard typed.count > 3 else {
      return nil
    }
    var best: (text: String, cost: Float)?
    for (place, tongue) in tongues.enumerated() {
      let lexicon = tongue.words
      for at in 1..<(typed.count - 1) {
        for drops in [false, true] where !drops || typed.spaces[at] {
          let (left, right) = (typed.key[..<at], typed.key[(at + (drops ? 1 : 0))...])
          guard
            left.count > 1 || tongue.stands(left), right.count > 1,
            let one = common(lexicon, left), let other = common(lexicon, right),
            lexicon.cost(one) < Doubt.common, lexicon.cost(other) < Doubt.common
          else {
            continue
          }
          let first = lexicon.word(one)
          let cost = (drops ? Doubt.spaceKey : Doubt.split) + leans[place] + lexicon.cost(one)
            + Chances(tongue.pairs.after(first), in: lexicon).cost(other)
          if cost < best?.cost ?? .infinity { best = ("\(first) \(lexicon.word(other))", cost) }
        }
      }
    }
    return best
  }

  private func common(_ lexicon: Lexicon, _ key: ArraySlice<UInt8>) -> Int? {
    lexicon.entries(key).filter { !lexicon.isQuiet($0) }.min { lexicon.cost($0) < lexicon.cost($1) }
  }

  static func cased(_ guess: String, like word: String) -> String {
    guard word.first?.isUppercase == true else {
      return guess
    }
    return word.count > 1 && word == word.uppercased()
      ? guess.uppercased() : guess.prefix(1).uppercased() + guess.dropFirst()
  }

  private static func isSame(_ word: String, _ typed: String) -> Bool {
    word == typed || (typed.first?.isUppercase == true && word.lowercased() == typed.lowercased())
  }

  private static func accentDoubt(_ text: String, typed: String) -> Float {
    guard typed.utf8.contains(0xC3) else {
      return 0
    }
    let marks = Set(typed.lowercased().filter { !$0.isASCII })
    return marks.isSubset(of: Set(text.lowercased())) ? 0 : Doubt.typedAccent
  }
}

private struct Chances {
  private let lexicon: Lexicon
  private let next: [Int: Float]
  private let isOpen: Bool
  private let lean: Float

  init(_ pairs: [(word: Substring, cost: Float)]?, in lexicon: Lexicon, lean: Float = 0) {
    self.lexicon = lexicon
    self.lean = lean
    isOpen = pairs == nil
    next = Dictionary(
      (pairs ?? []).compactMap { word, cost in
        let word = String(word)
        return lexicon.entries(Lexicon.key(word)[...]).first { lexicon.word($0) == word }.map { ($0, cost) }
      },
      uniquingKeysWith: min
    )
  }

  func cost(_ entry: Int) -> Float {
    let alone = lexicon.cost(entry)
    guard !isOpen else {
      return lean + alone
    }
    guard let together = next[entry] else {
      return lean + alone + Doubt.unseen
    }
    return lean - log(0.75 * exp(-together) + 0.25 * exp(-alone))
  }
}
