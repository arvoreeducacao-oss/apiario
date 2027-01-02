import UIKit

struct KeyLook: Equatable {
  var shift = Typist.Shift.off
  var enter = EnterKey.line
  var dark = false
}

enum EnterKey: Equatable {
  case line
  case next
  case go
  case search
  case send
  case done

  init(_ type: UIReturnKeyType) {
    switch type {
    case .go, .join, .route, .continue: self = .go
    case .google, .yahoo, .search: self = .search
    case .send: self = .send
    case .done: self = .done
    case .next: self = .next
    default: self = .line
    }
  }

  var symbol: String {
    switch self {
    case .line: "return.left"
    case .next: "chevron.right"
    case .go: "arrow.right"
    case .search: "magnifyingglass"
    case .send: "arrow.up"
    case .done: "checkmark"
    }
  }

  var title: String {
    switch self {
    case .line: "retorno"
    case .next: "próximo"
    case .go: "ir"
    case .search: "buscar"
    case .send: "enviar"
    case .done: "OK"
    }
  }

  var stands: Bool { self != .line && self != .next }
}

final class KeyCap: UIView {
  private let label = UILabel()
  private let image = UIImageView()
  private let key: Key
  private let style = KeyStyle.current
  private let press: (Key) -> Void
  private var rest = UIColor.clear
  private var down = UIColor.clear

  init(_ placed: PlacedKey, look: KeyLook, press: @escaping (Key) -> Void) {
    key = placed.key
    self.press = press
    super.init(frame: placed.frame)
    isUserInteractionEnabled = false
    layer.cornerRadius = style.corner
    layer.cornerCurve = .continuous
    if !style.isGlass {
      layer.shadowOpacity = 0.3
      layer.shadowRadius = 0
      layer.shadowOffset = CGSize(width: 0, height: 1)
    }
    label.textAlignment = .center
    image.frame = bounds
    image.contentMode = .center
    image.overrideUserInterfaceStyle = .light
    addSubview(label)
    addSubview(image)
    isAccessibilityElement = true
    accessibilityTraits = .keyboardKey
    show(look)
  }

  required init?(coder: NSCoder) { nil }

  func highlight(_ isDown: Bool) {
    backgroundColor = isDown ? down : rest
  }

  func fade(_ isFaded: Bool) {
    label.alpha = isFaded ? 0 : 1
    image.alpha = isFaded ? 0 : 1
    alpha = isFaded ? 0.52 : 1
  }

  override func accessibilityActivate() -> Bool {
    press(key)
    return true
  }

  private func show(_ look: KeyLook) {
    let colors = KeyColors(dark: look.dark)
    label.textColor = colors.ink
    image.tintColor = colors.ink
    rest = key.isLetter || key == .space ? colors.letter : colors.action
    down = key.isLetter ? colors.letter : colors.pressed
    switch key {
    case .letter(let letter):
      let shown = look.shift == .off ? letter : letter.uppercased()
      write(KeyGlyph(shown), saying: shown)
    case .shift:
      let symbol = switch look.shift {
      case .off: "shift"
      case .on: "shift.fill"
      case .locked: "capslock.fill"
      }
      draw(symbol, saying: look.shift == .locked ? "Maiúsculas ligadas" : "Maiúscula")
      if look.shift != .off { rest = colors.letter }
    case .delete: draw("delete.left", saying: "Apagar")
    case .emoji:
      if KeyStyle.isNewest {
        image.image = Grin.image(size: 19, dark: look.dark)
        accessibilityLabel = "Emojis"
      } else {
        draw("face.smiling", saying: "Emojis")
      }
    case .space:
      if !style.isGlass { write(KeyGlyph(word: "espaço", size: 16), saying: "Espaço") }
      accessibilityLabel = "Espaço"
    case .enter: showEnter(look.enter, colors: colors)
    case .plane(.letters): write(KeyGlyph(word: "ABC"), saying: "Letras")
    case .plane(.numbers):
      write(KeyGlyph(word: "123", size: bounds.width < 60 && style.isGlass && !KeyStyle.isNewest ? 15 : 18), saying: "Números")
    case .plane(.symbols): write(KeyGlyph(word: "#+=", size: 13), saying: "Símbolos")
    }
    highlight(false)
  }

  private func showEnter(_ enter: EnterKey, colors: KeyColors) {
    if style.isGlass {
      draw(enter.symbol, saying: enter.title)
    } else {
      write(KeyGlyph(word: enter.title, size: 16), saying: enter.title)
    }
    if enter.stands {
      rest = colors.accent
      label.textColor = .white
      image.tintColor = .white
    }
  }

  private func write(_ glyph: KeyGlyph, saying: String) {
    glyph.place(label, in: bounds)
    accessibilityLabel = saying
  }

  private func draw(_ symbol: String, saying: String) {
    let size = UIImage.SymbolConfiguration(pointSize: 19)
    image.image = UIImage(systemName: symbol, withConfiguration: size) ?? UIImage(systemName: "return", withConfiguration: size)
    accessibilityLabel = saying
  }
}
