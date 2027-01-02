import UIKit

enum KeyPlane {
  case letters
  case numbers
  case symbols

  var rows: [[String]] {
    switch self {
    case .letters: [Self.split("qwertyuiop"), Self.split("asdfghjkl"), Self.split("zxcvbnm")]
    case .numbers: [Self.split("1234567890"), Self.split("-/:;()$&@\""), Self.split(".,?!'")]
    case .symbols: [Self.split("[]{}#%^*+="), Self.split("_\\|~<>€£¥•"), Self.split(".,?!'")]
    }
  }

  private static func split(_ keys: String) -> [String] { keys.map(String.init) }
}

enum Key: Equatable {
  case letter(String)
  case shift
  case delete
  case space
  case enter
  case emoji
  case plane(KeyPlane)

  var isLetter: Bool {
    if case .letter = self { true } else { false }
  }

  var writes: Bool {
    switch self {
    case .letter, .delete, .space, .enter: true
    case .shift, .emoji, .plane: false
    }
  }
}

struct PlacedKey {
  let key: Key
  let frame: CGRect
}

struct KeyLayout {
  let keys: [PlacedKey]
  let globe: CGRect?
  let pitch: CGFloat

  init(plane: KeyPlane, showsGlobe: Bool, showsEmoji: Bool, size: CGSize, scale: CGFloat, style: KeyStyle = .current) {
    let gap = KeyStyle.gap
    let side = style.side
    let between = KeyStyle.between(isShort: size.height < 180)
    let pitch = (size.height - KeyStyle.foot + between) / 4
    self.pitch = pitch
    let height = pitch - between
    let width = (size.width - 2 * side - 9 * gap) / 10
    let wide = 1.36 * width
    let middle = 7 * width + 6 * gap
    let edge = (size.width - middle) / 2
    var keys: [PlacedKey] = []

    func sharp(_ x: CGFloat, _ row: Int, _ width: CGFloat) -> CGRect {
      let left = (x * scale).rounded() / scale
      let right = ((x + width) * scale).rounded() / scale
      return CGRect(x: left, y: CGFloat(row) * pitch, width: right - left, height: height)
    }

    func place(_ key: Key, _ x: CGFloat, _ row: Int, _ width: CGFloat) {
      keys.append(PlacedKey(key: key, frame: sharp(x, row, width)))
    }

    for (row, letters) in plane.rows.enumerated() {
      let each = row == 2 ? (middle - CGFloat(letters.count - 1) * gap) / CGFloat(letters.count) : width
      let total = CGFloat(letters.count) * each + CGFloat(letters.count - 1) * gap
      let start = (size.width - total) / 2
      for (column, letter) in letters.enumerated() {
        place(.letter(letter), start + CGFloat(column) * (each + gap), row, each)
      }
    }

    let turn: Key = switch plane {
    case .letters: .shift
    case .numbers: .plane(.symbols)
    case .symbols: .plane(.numbers)
    }
    place(turn, side, 2, wide)
    place(.delete, size.width - side - wide, 2, wide)

    let foot = edge + width - side
    let change: Key = .plane(plane == .letters ? .numbers : .letters)
    let half = (foot - gap) / 2
    let beside = side + half + gap
    place(change, side, 3, showsGlobe || showsEmoji ? half : foot)
    if showsEmoji, !showsGlobe { place(.emoji, beside, 3, half) }
    globe = showsGlobe ? sharp(beside, 3, half) : nil
    place(.space, side + foot + gap, 3, size.width - 2 * (side + foot + gap))
    place(.enter, size.width - side - foot, 3, foot)
    self.keys = keys
  }

  func key(at point: CGPoint) -> Int? {
    keys.indices.min { away(from: point, keys[$0].frame) < away(from: point, keys[$1].frame) }
  }

  private func away(from point: CGPoint, _ frame: CGRect) -> CGFloat {
    let across = max(frame.minX - point.x, 0, point.x - frame.maxX)
    let down = max(frame.minY - point.y, 0, point.y - frame.maxY)
    return across * across + down * down
  }
}

enum Alternates {
  private static let all: [String: String] = [
    "a": "áãàâäåæª", "c": "ç", "e": "éêèęėēë", "i": "íîìïįī", "n": "ñ", "o": "óõôòöœøōº", "u": "úüùûū",
    "0": "°", "-": "–—•", "/": "\\", "$": "€£¥₩₽", "&": "§", "\"": "”“„»«", ".": "…", "?": "¿", "!": "¡",
    "'": "’‘`", "%": "‰", "=": "≠≈",
  ]

  static func of(_ letter: String) -> [String] {
    all[letter].map { [letter] + $0.map(String.init) } ?? []
  }
}

struct AlternateSlots: Equatable {
  let order: [Int]
  let left: CGFloat

  init(count: Int, each: CGFloat, inset: CGFloat, over key: CGRect, width: CGFloat, margin: CGFloat) {
    let total = CGFloat(count) * each + 2 * inset
    let first = key.midX - each / 2 - inset
    let last = key.midX + each / 2 + inset - total
    if first + total <= width - margin {
      left = max(first, margin)
      order = Array(0..<count)
    } else if last >= margin {
      left = min(last, width - margin - total)
      order = Array((0..<count).reversed())
    } else {
      left = max(margin, min(first, width - margin - total))
      let base = min(max(Int((key.midX - left - inset) / each), 0), count - 1)
      let after = count - 1 - base
      order = Array(((after + 1)..<count).reversed()) + [0] + Array(1..<(after + 1))
    }
  }
}
