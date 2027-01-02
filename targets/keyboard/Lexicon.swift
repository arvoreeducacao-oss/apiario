import Foundation

final class Lexicon {
  static let steps: Float = 12
  static let letterCount = 26
  private static let longest = 24
  private static let quiet = UInt8(ascii: "!")

  let count: Int
  private let text: [UInt8]
  private let letters: [UInt8]
  private let starts: [Int32]
  private let lengths: [UInt8]
  private let shared: [UInt8]
  private let costs: [UInt8]
  private let quiets: [Bool]
  private let textStarts: [Int32]
  private let textLengths: [UInt8]
  private let chain: [Float]

  convenience init(_ words: [(word: String, cost: Int)]) {
    let lines = words
      .map { (key: Self.key($0.word), line: "\($0.word)\t\($0.cost)\n") }
      .sorted { $0.key.lexicographicallyPrecedes($1.key) }
    self.init(Data(lines.map(\.line).joined().utf8))
  }

  init(_ data: Data) {
    let text = [UInt8](data)
    var letters: [UInt8] = []
    var starts: [Int32] = []
    var lengths: [UInt8] = []
    var shared: [UInt8] = []
    var costs: [UInt8] = []
    var quiets: [Bool] = []
    var textStarts: [Int32] = []
    var textLengths: [UInt8] = []
    letters.reserveCapacity(text.count)
    var times = [Float](repeating: 0.5, count: 27 * 27)
    var at = 0
    var before = 0
    text.withUnsafeBufferPointer { bytes in
      while at < bytes.count {
        let textStart = at
        let start = letters.count
        var last = Self.letterCount
        while at < bytes.count, bytes[at] != 9, bytes[at] != 10 {
          let letter: UInt8?
          if bytes[at] == 0xC3, at + 1 < bytes.count {
            letter = Self.plain(bytes[at + 1])
            at += 2
          } else {
            letter = Self.plainLetter(bytes[at])
            at += 1
          }
          if let letter {
            letters.append(letter)
            times[last * 27 + Int(letter)] += 1
            last = Int(letter)
          }
        }
        let textEnd = at
        var cost = 0
        var isQuiet = false
        while at < bytes.count, bytes[at] != 10 {
          if bytes[at] >= 48, bytes[at] <= 57 { cost = cost * 10 + Int(bytes[at] - 48) }
          if bytes[at] == Self.quiet { isQuiet = true }
          at += 1
        }
        at += 1
        let length = letters.count - start
        guard length > 0, length <= Self.longest else {
          letters.removeLast(length)
          continue
        }
        times[last * 27 + Self.letterCount] += 1
        var same = 0
        if let previous = starts.last {
          let most = min(length, start - Int(previous), before)
          while same < most, letters[Int(previous) + same] == letters[start + same] { same += 1 }
        }
        before = length
        starts.append(Int32(start))
        lengths.append(UInt8(length))
        shared.append(UInt8(same))
        costs.append(UInt8(min(cost, 255)))
        quiets.append(isQuiet)
        textStarts.append(Int32(textStart))
        textLengths.append(UInt8(min(textEnd - textStart, 255)))
      }
    }
    for from in 0..<27 {
      let all = times[(from * 27)..<(from * 27 + 27)].reduce(0, +)
      for to in 0..<27 { times[from * 27 + to] = -log(times[from * 27 + to] / all) }
    }
    self.text = text
    self.letters = letters
    self.starts = starts
    self.lengths = lengths
    self.shared = shared
    self.costs = costs
    self.quiets = quiets
    self.textStarts = textStarts
    self.textLengths = textLengths
    chain = times
    count = starts.count
  }

  func word(_ entry: Int) -> String {
    let start = Int(textStarts[entry])
    return String(decoding: text[start..<(start + Int(textLengths[entry]))], as: UTF8.self)
  }

  func cost(_ entry: Int) -> Float { Float(costs[entry]) / Self.steps }

  func isQuiet(_ entry: Int) -> Bool { quiets[entry] }

  func length(_ entry: Int) -> Int { Int(lengths[entry]) }

  func isKey(_ key: [UInt8], _ entry: Int) -> Bool {
    Int(lengths[entry]) == key.count && isSame(entry, key[...])
  }

  func strangeness(_ key: [UInt8]) -> Float {
    var last = Self.letterCount
    var sum: Float = 0
    for letter in key {
      sum += chain[last * 27 + Int(letter)]
      last = Int(letter)
    }
    return sum + chain[last * 27 + Self.letterCount]
  }

  func entries(_ key: ArraySlice<UInt8>) -> Range<Int> {
    let first = firstEntry { self.isBefore($0, key) }
    var last = first
    while last < count, lengths[last] == key.count, isSame(last, key) { last += 1 }
    return first..<last
  }

  func search(_ typed: TypedWord, limit: Float, found: (_ entry: Int, _ whole: Float, _ opening: Float) -> Void) {
    let width = typed.count + 1
    let rows = UnsafeMutablePointer<Float>.allocate(capacity: (Self.longest + 1) * width)
    let openings = UnsafeMutablePointer<Float>.allocate(capacity: Self.longest + 1)
    defer {
      rows.deallocate()
      openings.deallocate()
    }
    rows[0] = 0
    for tap in 1..<width { rows[tap] = rows[tap - 1] + typed.extra[tap - 1] }
    openings[0] = .infinity
    let (missingFirst, missingDouble, missingOne, swapped) =
      (Slip.missingFirst, Slip.missingDouble, Slip.missing, Slip.swapped)
    var dead = Int.max
    letters.withUnsafeBufferPointer { letters in
      typed.reach.withUnsafeBufferPointer { reach in
        typed.extra.withUnsafeBufferPointer { extra in
          typed.key.withUnsafeBufferPointer { key in
            for entry in 0..<count {
              let same = Int(shared[entry])
              if same >= dead { continue }
              dead = .max
              let start = Int(starts[entry])
              let length = Int(lengths[entry])
              var depth = same + 1
              while depth <= length {
                let letter = Int(letters[start + depth - 1])
                let before = depth > 1 ? Int(letters[start + depth - 2]) : -1
                let missing = depth == 1 ? missingFirst : letter == before ? missingDouble : missingOne
                let row = rows + depth * width
                let above = row - width
                row[0] = above[0] + missing
                var least = row[0]
                for tap in 1..<width {
                  var cost = above[tap - 1] + reach[(tap - 1) * Self.letterCount + letter]
                  cost = min(cost, above[tap] + missing, row[tap - 1] + extra[tap - 1])
                  if depth > 1, tap > 1, Int(key[tap - 1]) == before, Int(key[tap - 2]) == letter, before != letter {
                    cost = min(cost, (above - width)[tap - 2] + swapped)
                  }
                  row[tap] = cost
                  least = min(least, cost)
                }
                openings[depth] = min(openings[depth - 1], row[width - 1])
                if least > limit, openings[depth] > limit {
                  dead = depth
                  break
                }
                depth += 1
              }
              if dead == .max { found(entry, rows[length * width + width - 1], openings[length]) }
            }
          }
        }
      }
    }
  }

  private func firstEntry(where isBefore: (Int) -> Bool) -> Int {
    var low = 0
    var high = count
    while low < high {
      let middle = (low + high) / 2
      if isBefore(middle) { low = middle + 1 } else { high = middle }
    }
    return low
  }

  private func isBefore(_ entry: Int, _ key: ArraySlice<UInt8>) -> Bool {
    let start = Int(starts[entry])
    return letters[start..<(start + Int(lengths[entry]))].lexicographicallyPrecedes(key)
  }

  private func isSame(_ entry: Int, _ key: ArraySlice<UInt8>) -> Bool {
    let start = Int(starts[entry])
    return letters[start..<(start + Int(lengths[entry]))].elementsEqual(key)
  }

  private static func plainLetter(_ byte: UInt8) -> UInt8? {
    switch byte {
    case 65...90: byte - 65
    case 97...122: byte - 97
    default: nil
    }
  }

  private static func plain(_ second: UInt8) -> UInt8? {
    let letter: Character? = switch second | 0x20 {
    case 0xA0...0xA5: "a"
    case 0xA7: "c"
    case 0xA8...0xAB: "e"
    case 0xAC...0xAF: "i"
    case 0xB1: "n"
    case 0xB2...0xB6: "o"
    case 0xB9...0xBC: "u"
    case 0xBD: "y"
    default: nil
    }
    return letter.flatMap(\.asciiValue).map { $0 - 97 }
  }

  static func key(_ word: String) -> [UInt8] {
    word.utf8.reduce(into: (key: [UInt8](), isSecond: false)) { state, byte in
      if state.isSecond {
        if let letter = plain(byte) { state.key.append(letter) }
        state.isSecond = false
      } else if byte == 0xC3 {
        state.isSecond = true
      } else if let letter = plainLetter(byte) {
        state.key.append(letter)
      }
    }.key
  }
}
