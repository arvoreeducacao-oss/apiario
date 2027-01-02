import Foundation

struct Tap: Equatable {
  let letter: Character
  let across: Float
  let down: Float
}

enum Slip {
  static let least: Float = 0.3
  static let spread: Float = 0.34
  static let sink: Float = 0.38
  static let beside: Float = 3.6
  static let away: Float = 6.5
  static let alike: Float = 3.8
  static let missing: Float = 4.2
  static let missingDouble: Float = 2.2
  static let missingFirst: Float = 6
  static let extra: Float = 4.6
  static let extraFirst: Float = 5.5
  static let extraDouble: Float = 2.6
  static let extraBeside: Float = 3.4
  static let swapped: Float = 3.2
}

struct TypedWord {
  private static let rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"]
  private static let shifts: [Float] = [0, 0.5, 1.5]
  private static let alike = ["sc", "sz", "xs", "gj", "ie", "uo", "lu", "mn"]

  private static let places: [(x: Float, y: Float)] = {
    var places = [(x: Float, y: Float)](repeating: (0, 0), count: Lexicon.letterCount)
    for (row, letters) in rows.enumerated() {
      for (column, letter) in letters.utf8.enumerated() {
        places[Int(letter - 97)] = (Float(column) + shifts[row], Float(row))
      }
    }
    return places
  }()

  private static let sounds: Set<Int> = Set(
    alike.flatMap { pair -> [Int] in
      let letters = pair.utf8.map { Int($0) - 97 }
      return [letters[0] * 26 + letters[1], letters[1] * 26 + letters[0]]
    }
  )

  let text: String
  let key: [UInt8]
  let reach: [Float]
  let extra: [Float]
  let spaces: [Bool]

  var count: Int { key.count }

  init(_ text: String, taps: [Tap]) {
    self.text = text
    let key = Lexicon.key(text)
    let isTouched = taps.count == key.count && zip(taps, key).allSatisfy { Lexicon.key(String($0.letter)) == [$1] }
    var reach = [Float](repeating: 0, count: key.count * Lexicon.letterCount)
    for (at, typed) in key.enumerated() {
      let home = Self.places[Int(typed)]
      let x = home.x + (isTouched ? taps[at].across : 0)
      let y = home.y + (isTouched ? taps[at].down : 0)
      let away: (Int) -> Float = { letter in
        let across = (x - Self.places[letter].x) / Slip.spread
        let down = (y - Self.places[letter].y) / Slip.sink
        return (across * across + down * down) / 2
      }
      let own = away(Int(typed))
      for letter in 0..<Lexicon.letterCount where letter != Int(typed) {
        var most = Self.areBeside(letter, Int(typed)) ? Slip.beside : Slip.away
        if Self.sounds.contains(Int(typed) * Lexicon.letterCount + letter) { most = min(most, Slip.alike) }
        reach[at * Lexicon.letterCount + letter] = min(max(away(letter) - own, Slip.least), most)
      }
    }
    self.key = key
    self.reach = reach
    extra = key.indices.map { at in
      if at > 0, key[at] == key[at - 1] { return Slip.extraDouble }
      if at == 0 { return Slip.extraFirst }
      let isBeside = [at - 1, at + 1].contains { other in
        key.indices.contains(other) && Self.areBeside(Int(key[at]), Int(key[other]))
      }
      return isBeside ? Slip.extraBeside : Slip.extra
    }
    spaces = key.indices.map { at in
      Self.places[Int(key[at])].y == 2 && (isTouched ? taps[at].down > 0.1 : true)
    }
  }

  var isAcronym: Bool { count < 6 && text == text.uppercased() }

  var isLaugh: Bool { count > 3 && Set(key).count < 3 && Set(key[..<2]) == Set(key[(count - 2)...]) }

  private static func areBeside(_ one: Int, _ other: Int) -> Bool {
    let (one, other) = (places[one], places[other])
    return abs(one.x - other.x) <= 1 && abs(one.y - other.y) <= 1
  }
}
