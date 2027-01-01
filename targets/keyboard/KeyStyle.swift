import UIKit

struct KeyStyle {
  let side: CGFloat
  let corner: CGFloat
  let isGlass: Bool

  static let gap: CGFloat = 6
  static let bar: CGFloat = 51
  static let foot: CGFloat = 3

  static let current: KeyStyle = {
    if #available(iOS 26, *) {
      return KeyStyle(side: 6.5, corner: 8.5, isGlass: true)
    }
    return KeyStyle(side: 3, corner: 5, isGlass: false)
  }()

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

struct KeyGlyph {
  let text: String
  let size: CGFloat
  let baseline: CGFloat

  private static let marks: [Character: (CGFloat, CGFloat)] = [
    ".": (25, 31), ",": (25, 31), ":": (25, 29), "-": (22, 26), "+": (23, 27), "=": (22, 27),
    "(": (22, 26.5), ")": (22, 26.5), "[": (22, 26.5), "]": (22, 26.5), "{": (22, 26.5), "}": (22, 26.5),
    "/": (20, 25.5), "\\": (20, 25.5), "|": (20, 25.5), "#": (25, 29), "*": (33, 38), "<": (26, 27.5),
    ">": (26, 27.5), "_": (22, 31), "~": (23, 27), "•": (36, 31), "€": (23, 28.5), "@": (22, 27),
  ]

  init(_ letter: String) {
    text = Self.shown(letter)
    let first = letter.first ?? " "
    if let (size, baseline) = Self.marks[first] {
      self.size = size
      self.baseline = baseline
    } else {
      size = first.isLowercase ? 25 : 22
      baseline = 28
    }
  }

  init(word: String, size: CGFloat = 18) {
    text = word
    self.size = size
    baseline = size < 18 ? 26.5 : 27
  }

  func place(_ label: UILabel, in frame: CGRect) {
    let font = UIFont.systemFont(ofSize: size)
    label.text = text
    label.font = font
    let middle = frame.minY + frame.height / 2
    label.frame = CGRect(
      x: frame.minX, y: middle + (baseline - 21.5) - font.ascender, width: frame.width, height: font.lineHeight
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
