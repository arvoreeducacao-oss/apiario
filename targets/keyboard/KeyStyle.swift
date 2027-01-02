import CoreText
import UIKit

struct KeyStyle {
  let side: CGFloat
  let corner: CGFloat
  let isGlass: Bool

  static let gap: CGFloat = 6
  static let strip: CGFloat = current.isGlass ? 17 : 0
  static let bar: CGFloat = 52 - strip
  static let barLift: CGFloat = current.isGlass ? 5 : 2
  static let foot: CGFloat = 3

  static let current: KeyStyle = {
    if #available(iOS 26, *) {
      return KeyStyle(side: 6.5, corner: 8.5, isGlass: true)
    }
    return KeyStyle(side: 3, corner: 5, isGlass: false)
  }()

  static let isNewest: Bool = {
    if #available(iOS 27, *) { return true }
    return false
  }()

  static let emojiExtra: CGFloat = strip + (isNewest ? 52.5 : 0)

  static func height(width: CGFloat, isShort: Bool) -> CGFloat {
    let pitch: CGFloat = isShort ? 40 : width >= 414 ? 56 : 54
    return 4 * pitch - between(isShort: isShort) + foot
  }

  static func between(isShort: Bool) -> CGFloat { isShort ? 7 : 11 }
}

struct KeyColors {
  let letter: UIColor
  let action: UIColor
  let pressed: UIColor
  let ink: UIColor
  let balloon: [UIColor]
  let accent: UIColor

  init(dark: Bool, style: KeyStyle = .current) {
    let gray = UIColor(red: 0.67, green: 0.69, blue: 0.73, alpha: 1)
    ink = dark ? .white : .black
    accent = .systemBlue
    balloon = dark ? [UIColor(white: 0.21, alpha: 1), UIColor(white: 0.36, alpha: 1)] : [.white, .white]
    if style.isGlass {
      letter = dark ? UIColor(white: 1, alpha: 0.165) : .white
      action = letter
      pressed = dark ? UIColor(white: 1, alpha: 0.44) : UIColor(red: 0.773, green: 0.773, blue: 0.788, alpha: 1)
    } else {
      letter = dark ? UIColor(white: 1, alpha: 0.3) : .white
      action = dark ? UIColor(white: 1, alpha: 0.12) : gray
      pressed = dark ? UIColor(white: 1, alpha: 0.3) : .white
    }
  }
}

struct KeyFace {
  var size: CGFloat
  var baseline: CGFloat = 28
  var width: CGFloat = 91
  var weight: CGFloat = 440

  private static let weightAxis = 0x7767_6874
  private static let widthAxis = 0x7764_7468
  private static let opticalAxis = 0x6F70_737A

  func font(times scale: CGFloat = 1) -> UIFont {
    let plain = UIFont.systemFont(ofSize: size * scale)
    guard KeyStyle.current.isGlass else {
      return plain
    }
    let axes = [Self.weightAxis: weight, Self.widthAxis: width, Self.opticalAxis: 17]
    let variation = UIFontDescriptor.AttributeName(rawValue: kCTFontVariationAttribute as String)
    return UIFont(descriptor: plain.fontDescriptor.addingAttributes([variation: axes]), size: size * scale)
  }
}

struct KeyGlyph {
  let text: String
  let face: KeyFace

  private static let bracket = KeyFace(size: 22, baseline: 26.5)
  private static let slash = KeyFace(size: 19, baseline: 25.33, width: 115)
  private static let angle = KeyFace(size: 22, baseline: 26, width: 85, weight: 380)
  private static let marks: [Character: KeyFace] = [
    "(": bracket, ")": bracket, "[": bracket, "]": bracket, "{": bracket, "}": bracket,
    "/": slash, "\\": slash, "<": angle, ">": angle,
    ".": KeyFace(size: 22.5, baseline: 31),
    ",": KeyFace(size: 22.5, baseline: 30.5),
    ":": KeyFace(size: 24.5, baseline: 29),
    ";": KeyFace(size: 21),
    "-": KeyFace(size: 21, baseline: 26),
    "+": KeyFace(size: 21, baseline: 26),
    "=": KeyFace(size: 17, baseline: 24.67, width: 115),
    "|": KeyFace(size: 19.5, baseline: 25.5),
    "#": KeyFace(size: 25, baseline: 28.67, width: 105, weight: 380),
    "%": KeyFace(size: 21.5, baseline: 27.5),
    "^": KeyFace(size: 17.5, baseline: 26),
    "*": KeyFace(size: 29, baseline: 35.33, width: 115, weight: 340),
    "_": KeyFace(size: 18, baseline: 31.33, width: 115),
    "~": KeyFace(size: 22, baseline: 26.5),
    "•": KeyFace(size: 36, baseline: 30.5),
    "€": KeyFace(size: 23, width: 85, weight: 380),
    "£": KeyFace(size: 23, width: 85, weight: 380),
    "¥": KeyFace(size: 21.5, baseline: 27.5),
    "$": KeyFace(size: 23),
    "@": KeyFace(size: 21, baseline: 26.67, width: 97),
    "\"": KeyFace(size: 23, baseline: 28.5),
    "'": KeyFace(size: 20.5, baseline: 27),
  ]

  init(_ letter: String) {
    text = Self.shown(letter)
    let first = letter.first ?? " "
    face = Self.marks[first] ?? KeyFace(size: first.isLowercase ? 24.25 : 21.75)
  }

  init(word: String, size: CGFloat = 18) {
    text = word
    face = size < 15
      ? KeyFace(size: size, baseline: 24.5, width: 103)
      : KeyFace(size: size, baseline: 27, width: 97)
  }

  func place(_ label: UILabel, in frame: CGRect) {
    let font = face.font()
    label.text = text
    label.font = font
    let middle = frame.minY + frame.height / 2
    label.frame = CGRect(
      x: frame.minX, y: middle + face.baseline - 21.8 - font.ascender, width: frame.width, height: font.lineHeight
    )
  }

  static func shown(_ letter: String) -> String {
    switch letter {
    case "\"": "”"
    case "'": "’"
    default: letter
    }
  }
}
