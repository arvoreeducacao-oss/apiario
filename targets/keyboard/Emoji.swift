import Foundation

struct Emoji: Hashable {
  private static let handshake: Unicode.Scalar = "\u{1F91D}"
  private static let colorful: Unicode.Scalar = "\u{FE0F}"

  let text: String
  let hasTones: Bool

  init(_ mark: Substring) {
    hasTones = mark.hasSuffix("~")
    text = String(hasTones ? mark.dropLast() : mark)
  }

  var options: [String] {
    guard hasTones else {
      return [text]
    }
    return [text] + (0x1F3FB...0x1F3FF).compactMap(Unicode.Scalar.init).map(toned)
  }

  private func toned(_ tone: Unicode.Scalar) -> String {
    let isAlone = text.unicodeScalars.count == 1
    var whole = String.UnicodeScalarView()
    for scalar in text.unicodeScalars where scalar != Self.colorful || whole.last != tone {
      whole.append(scalar)
      if scalar.properties.isEmojiModifierBase, isAlone || scalar != Self.handshake { whole.append(tone) }
    }
    return String(whole)
  }
}

struct EmojiGroup {
  let name: String
  let symbol: String
  let emojis: [Emoji]

  static let all: [EmojiGroup] = [
    EmojiGroup("Emoticons e pessoas", "face.smiling", EmojiList.people),
    EmojiGroup("Animais e natureza", "teddybear", EmojiList.nature),
    EmojiGroup("Comida e bebida", "takeoutbag.and.cup.and.straw", EmojiList.food),
    EmojiGroup("Atividade", "soccerball", EmojiList.activity),
    EmojiGroup("Viagem e lugares", "car", EmojiList.travel),
    EmojiGroup("Objetos", "lightbulb", EmojiList.objects),
    EmojiGroup("Símbolos", "music.note", EmojiList.symbols),
    EmojiGroup("Bandeiras", "flag", EmojiList.flags),
  ]

  static func recent(_ emojis: [String]) -> EmojiGroup {
    EmojiGroup(name: "Recentes", symbol: "clock", emojis: emojis.map { Emoji(Substring($0)) })
  }

  private static let missing: Set<String> = {
    if #available(iOS 18.4, *) { return [] }
    let newest = split(EmojiList.since18_4)
    if #available(iOS 17.4, *) { return Set(newest) }
    return Set(newest + split(EmojiList.since17_4))
  }()

  private init(name: String, symbol: String, emojis: [Emoji]) {
    self.name = name
    self.symbol = symbol
    self.emojis = emojis
  }

  private init(_ name: String, _ symbol: String, _ list: String) {
    self.init(
      name: name, symbol: symbol,
      emojis: list.split(separator: " ").map(Emoji.init).filter { !Self.missing.contains($0.text) }
    )
  }

  private static func split(_ list: String) -> [String] { list.split(separator: " ").map(String.init) }
}

final class EmojiMemory {
  private static let limit = 30

  private let defaults: UserDefaults

  init(defaults: UserDefaults = .standard) {
    self.defaults = defaults
  }

  var recent: [String] { defaults.stringArray(forKey: "emoji-recent") ?? [] }

  func keep(_ emoji: String) {
    defaults.set(Array(([emoji] + recent.filter { $0 != emoji }).prefix(Self.limit)), forKey: "emoji-recent")
  }

  func shown(_ emoji: Emoji) -> String {
    emoji.hasTones ? tones[emoji.text] ?? emoji.text : emoji.text
  }

  func prefer(_ toned: String, for emoji: Emoji) {
    tones[emoji.text] = toned == emoji.text ? nil : toned
  }

  private var tones: [String: String] {
    get { defaults.dictionary(forKey: "emoji-tones") as? [String: String] ?? [:] }
    set { defaults.set(newValue, forKey: "emoji-tones") }
  }
}
