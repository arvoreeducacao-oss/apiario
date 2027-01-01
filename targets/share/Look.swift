import SwiftUI

enum Look {
  static let card = Color(red: 26 / 255, green: 18 / 255, blue: 14 / 255)
  static let dock = Color(red: 48 / 255, green: 36 / 255, blue: 29 / 255)
  static let ink = Color(red: 255 / 255, green: 249 / 255, blue: 244 / 255)
  static let quiet = ink.opacity(0.72)
  static let faint = ink.opacity(0.6)
  static let honey = Color(red: 255 / 255, green: 194 / 255, blue: 26 / 255)
  static let works = Color(red: 124 / 255, green: 199 / 255, blue: 164 / 255)
  static let edge = Color.white.opacity(0.08)
  static let tile = Color.white.opacity(0.07)
  static let button = Color.white.opacity(0.1)
  static let inset: CGFloat = 8
}

extension Font {
  enum Weigh: String {
    case regular = "Figtree-Regular"
    case semibold = "Figtree-SemiBold"
    case bold = "Figtree-Bold"
  }

  static func figtree(_ weigh: Weigh, _ size: CGFloat) -> Font {
    .custom(weigh.rawValue, size: size, relativeTo: .body)
  }
}

struct ToolMark: View {
  let tool: String
  var ground = Look.tile

  var body: some View {
    Image(decorative: "logo-\(tool)")
      .resizable()
      .scaledToFit()
      .frame(width: 29, height: 29)
      .frame(width: 46, height: 46)
      .background(ground, in: RoundedRectangle(cornerRadius: 15, style: .continuous))
  }
}

struct Glyph: View {
  let name: String
  let side: CGFloat

  var body: some View {
    Image(decorative: name)
      .renderingMode(.template)
      .resizable()
      .frame(width: side, height: side)
  }
}

struct Pressed: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View {
    configuration.label
      .contentShape(Rectangle())
      .background(.white.opacity(configuration.isPressed ? 0.07 : 0))
  }
}
