import Foundation

struct Pairs {
  static let start = "^"

  private let lines: [Substring: Substring]

  init(_ data: Data) {
    let text = String(decoding: data, as: UTF8.self)
    lines = Dictionary(
      text.split(separator: "\n").compactMap { line in
        line.firstIndex(of: "\t").map { (line[..<$0], line[line.index(after: $0)...]) }
      },
      uniquingKeysWith: { first, _ in first }
    )
  }

  func after(_ word: String) -> [(word: Substring, cost: Float)]? {
    (lines[Substring(word)] ?? lines[Substring(word.lowercased())])?.split(separator: "\t").compactMap { pair in
      let parts = pair.split(separator: " ")
      return parts.count == 2 ? Float(parts[1]).map { (parts[0], $0 / Lexicon.steps) } : nil
    }
  }
}
