import Foundation

struct Before {
  static let enders = ".!?…"
  private static let marks = "'’"
  private static let mostWords = 10
  private static let mostText = 160

  let last: String?
  let words: [String]

  init(_ text: String) {
    let end = text.reversed().drop { $0 == " " }
    if let letter = end.first, !letter.isNewline, !Self.enders.contains(letter) {
      last = letter.isLetter ? Self.word(endOf: String(end.prefix(Lexicon.longest * 2).reversed())) : String(letter)
    } else {
      last = nil
    }
    words = text.suffix(Self.mostText).split { !Self.isInside($0) }.suffix(Self.mostWords).map(String.init)
  }

  static func word(endOf text: String) -> String {
    guard text.last.map({ !marks.contains($0) }) ?? false else {
      return ""
    }
    let word = text.reversed().prefix(while: isInside).reversed()
    return String(word.drop { marks.contains($0) })
  }

  private static func isInside(_ letter: Character) -> Bool {
    letter.isLetter || letter == "-" || marks.contains(letter)
  }
}
