import UIKit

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
  enum Icon {
    case face
    case drawn(UIImage)
    case symbol(String, CGFloat)
  }

  let name: String
  let symbol: String
  let icon: Icon
  let emojis: [Emoji]

  static let all: [EmojiGroup] = [
    EmojiGroup("Emoticons e pessoas", "face.smiling", .face, EmojiList.people),
    EmojiGroup("Animais e natureza", "teddybear", .drawn(TabIcon.dog), EmojiList.nature),
    EmojiGroup("Comida e bebida", "takeoutbag.and.cup.and.straw", .drawn(TabIcon.apple), EmojiList.food),
    EmojiGroup("Atividade", "soccerball", .symbol("soccerball.inverse", 12.3), EmojiList.activity),
    EmojiGroup("Viagem e lugares", "car", .drawn(TabIcon.car), EmojiList.travel),
    EmojiGroup("Objetos", "lightbulb", .drawn(TabIcon.bulb), EmojiList.objects),
    EmojiGroup("Símbolos", "music.note", .symbol("heart", 12.8), EmojiList.symbols),
    EmojiGroup("Bandeiras", "flag", .symbol("flag", 12.9), EmojiList.flags),
  ]

  static func recent(_ emojis: [String]) -> EmojiGroup {
    EmojiGroup(name: "Recentes", symbol: "clock", icon: .symbol("clock", 12.6), emojis: emojis.map { Emoji(Substring($0)) })
  }

  private static let missing: Set<String> = {
    if #available(iOS 18.4, *) { return [] }
    let newest = split(EmojiList.since18_4)
    if #available(iOS 17.4, *) { return Set(newest) }
    return Set(newest + split(EmojiList.since17_4))
  }()

  func image(dark: Bool) -> UIImage? {
    guard KeyStyle.isNewest else {
      return Self.system(symbol, 12.5)
    }
    return switch icon {
    case .face: Grin.image(size: 16.2, dark: dark)
    case .drawn(let image): image
    case .symbol(let name, let size): Self.system(name, size)
    }
  }

  private static func system(_ name: String, _ size: CGFloat) -> UIImage? {
    UIImage(systemName: name, withConfiguration: UIImage.SymbolConfiguration(pointSize: size))
  }

  private init(name: String, symbol: String, icon: Icon, emojis: [Emoji]) {
    self.name = name
    self.symbol = symbol
    self.icon = icon
    self.emojis = emojis
  }

  private init(_ name: String, _ symbol: String, _ icon: Icon, _ list: String) {
    self.init(
      name: name, symbol: symbol, icon: icon,
      emojis: list.split(separator: " ").map(Emoji.init).filter { !Self.missing.contains($0.text) }
    )
  }

  private static func split(_ list: String) -> [String] { list.split(separator: " ").map(String.init) }
}

final class EmojiMemory {
  private static let limit = 32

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
