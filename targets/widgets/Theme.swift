import SwiftUI

extension Color {
  init(hex: UInt32, opacity: Double = 1) {
    self.init(
      .sRGB,
      red: Double((hex >> 16) & 0xFF) / 255,
      green: Double((hex >> 8) & 0xFF) / 255,
      blue: Double(hex & 0xFF) / 255,
      opacity: opacity
    )
  }

  static let ink = Color(hex: 0x1B120C)
  static let paper = Color(hex: 0xFFF9F4)
  static let paperMuted = Color(hex: 0xFFF9F4, opacity: 0.72)
  static let hairline = Color.white.opacity(0.14)
  static let recordRed = Color(hex: 0xF0382E)
}

extension LinearGradient {
  static func shade(_ top: Color, _ bottom: Color) -> LinearGradient {
    LinearGradient(
      colors: [top, bottom],
      startPoint: UnitPoint(x: 0.2, y: 0),
      endPoint: UnitPoint(x: 0.6, y: 1)
    )
  }

  static let honey = shade(Color(hex: 0xFFA867), Color(hex: 0xEE7A30))
}

enum Figtree: String {
  case regular = "Figtree-Regular"
  case medium = "Figtree-Medium"
  case semibold = "Figtree-SemiBold"
  case bold = "Figtree-Bold"
  case extrabold = "Figtree-ExtraBold"
}

extension Font {
  static func figtree(_ face: Figtree, _ size: CGFloat) -> Font {
    .custom(face.rawValue, size: size, relativeTo: .body)
  }

  static func figtree(_ face: Figtree, fixed size: CGFloat) -> Font {
    .custom(face.rawValue, fixedSize: size)
  }
}

enum Surface {
  case aurora
  case dark
  case tool(Tool)
}

struct SurfaceView: View {
  let surface: Surface

  var body: some View {
    switch surface {
    case .aurora:
      Aurora()
    case .dark:
      Color(hex: 0x120C09)
    case .tool(let tool):
      LinearGradient(colors: [tool.top, tool.bottom], startPoint: .top, endPoint: .bottom)
    }
  }
}

private struct Aurora: View {
  var body: some View {
    GeometryReader { space in
      let side = min(space.size.width, space.size.height)
      ZStack {
        Color(hex: 0x120C09)
        light(0x8A4A1E, 0.85, at: UnitPoint(x: 0.95, y: 0.05), reach: side * 0.7)
        light(0x4E3272, 0.88, at: UnitPoint(x: 0.02, y: 0.45), reach: side * 0.62)
        light(0x0C5860, 0.88, at: UnitPoint(x: 0.85, y: 1), reach: side * 0.66)
      }
    }
  }

  private func light(_ hex: UInt32, _ strength: Double, at center: UnitPoint, reach: CGFloat) -> RadialGradient {
    RadialGradient(
      colors: [Color(hex: hex, opacity: strength), Color(hex: hex, opacity: 0)],
      center: center,
      startRadius: 0,
      endRadius: reach
    )
  }
}
