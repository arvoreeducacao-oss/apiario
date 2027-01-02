import Foundation

enum Doubt {
  static let stranger: Float = 3.5
  static let unseen: Float = 1.39
  static let unknown: Float = 1.5
  static let known: Float = 6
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

  private let lexicons: [Lexicon]
  private let pairs: Pairs

  init(_ lexicons: [Lexicon], pairs: Pairs) {
    self.lexicons = lexicons
    self.pairs = pairs
  }

  func next(after word: String?, limit: Int) -> [String] {
    (pairs.after(word ?? Pairs.start) ?? []).prefix(limit).map { String($0.word) }
  }

  func knows(_ word: String) -> Bool {
    let key = Lexicon.key(word)
    return lexicons.contains { lexicon in
      lexicon.entries(key[...]).contains { Self.isSame(lexicon.word($0), word) }
    }
  }

  func read(_ word: String, taps: [Tap] = [], after before: String? = nil, limit: Int = 3) -> Reading {
    guard word.count <= Self.longest else {
      return Reading()
    }
    let typed = TypedWord(word, taps: taps)
    guard typed.count > 0 else {
      return Reading()
    }
    let next = pairs.after(before ?? Pairs.start)
    let cap = min(Doubt.reach, 3 + 2.2 * Float(typed.count))
    let hasAccent = word.utf8.contains(0xC3)
    var guesses: [Guess] = []
    var literal: Float?
    var hasAccentGuess = false
    for (place, lexicon) in lexicons.enumerated() {
      let chances = Chances(next, in: lexicon)
      var best = Float.infinity
      lexicon.search(typed, limit: cap) { entry, whole, opening in
        let heard = chances.cost(entry)
        let isAccent = whole <= cap && lexicon.isKey(typed.key, entry)
        if isAccent, Self.isSame(lexicon.word(entry), word) {
          literal = min(literal ?? .infinity, heard)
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
    let fix = fix(
      typed, guesses: guesses, literal: literal, hasAccentGuess: hasAccentGuess, isOpen: next == nil,
      isName: before != nil && word.first?.isUppercase == true
    )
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

  private func fix(
    _ typed: TypedWord, guesses: [Guess], literal: Float?, hasAccentGuess: Bool, isOpen: Bool, isName: Bool
  ) -> String? {
    guard typed.count > 1, !typed.isLaugh else {
      return nil
    }
    guard literal != nil || !typed.isAcronym else {
      return nil
    }
    let strange = Doubt.stranger + (lexicons.first?.strangeness(typed.key) ?? 0)
      + (isOpen ? 0 : Doubt.unseen)
    let own = literal ?? strange
    let doubt: (Guess) -> Float = { guess in
      if guess.isAccent { return literal == nil ? 0 : Doubt.accent }
      return (literal == nil ? Doubt.unknown + (isName ? Doubt.name : 0) : Doubt.known)
        + (hasAccentGuess ? Doubt.respell : 0)
    }
    let best = guesses.lazy.filter(\.isWhole).prefix(8)
      .map { (guess: $0, cost: $0.cost + doubt($0)) }
      .min { $0.cost < $1.cost }
      .flatMap { $0.cost < own ? $0 : nil }
    if literal == nil, !isName, let split = split(typed), split.cost + Doubt.unknown < min(own, best?.cost ?? own) {
      return Self.cased(split.text, like: typed.text)
    }
    return best.map { Self.cased(lexicons[$0.guess.lexicon].word($0.guess.entry), like: typed.text) }
  }

  private func split(_ typed: TypedWord) -> (text: String, cost: Float)? {
    guard typed.count > 3, let lexicon = lexicons.first else {
      return nil
    }
    var best: (text: String, cost: Float)?
    for at in 1..<(typed.count - 1) {
      for drops in [false, true] where !drops || typed.spaces[at] {
        let (left, right) = (typed.key[..<at], typed.key[(at + (drops ? 1 : 0))...])
        guard
          left.count > 1 || Self.stands(left), right.count > 1,
          let one = common(lexicon, left), let other = common(lexicon, right),
          lexicon.cost(one) < Doubt.common, lexicon.cost(other) < Doubt.common
        else {
          continue
        }
        let first = lexicon.word(one)
        let cost = (drops ? Doubt.spaceKey : Doubt.split) + lexicon.cost(one)
          + Chances(pairs.after(first), in: lexicon).cost(other)
        if cost < best?.cost ?? .infinity { best = ("\(first) \(lexicon.word(other))", cost) }
      }
    }
    return best
  }

  private func common(_ lexicon: Lexicon, _ key: ArraySlice<UInt8>) -> Int? {
    lexicon.entries(key).filter { !lexicon.isQuiet($0) }.min { lexicon.cost($0) < lexicon.cost($1) }
  }

  private static func stands(_ key: ArraySlice<UInt8>) -> Bool {
    key.first.map { [0, 4, 14].contains($0) } ?? false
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

  init(_ pairs: [(word: Substring, cost: Float)]?, in lexicon: Lexicon) {
    self.lexicon = lexicon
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
      return alone
    }
    guard let together = next[entry] else {
      return alone + Doubt.unseen
    }
    return -log(0.75 * exp(-together) + 0.25 * exp(-alone))
  }
}
