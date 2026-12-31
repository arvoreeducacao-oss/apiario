import SwiftUI
import WidgetKit

struct PolenInk {
  let text: Color
  let muted: Color
  let line: Color
  let track: Color
  let mark: Color
  let button: Color
  let buttonText: Color
  let slices: [Color]

  static let day = PolenInk(
    text: Color(hex: 0x1F1D18),
    muted: Color(hex: 0x66635B),
    line: Color(hex: 0xECEBE6),
    track: Color(hex: 0xEFEEEA),
    mark: Color(hex: 0xFFC21A),
    button: Color(hex: 0xFFC21A),
    buttonText: Color(hex: 0x1F1D18),
    slices: [0xFFC21A, 0x1F1D18, 0x83827F, 0xA9A9A5, 0xCDCDCA].map { Color(hex: $0) }
  )

  static let night = PolenInk(
    text: Color(hex: 0xF2F0E9),
    muted: Color(hex: 0xA8A49A),
    line: Color(hex: 0x2A2823),
    track: Color(hex: 0x3A3832),
    mark: Color(hex: 0xFFC21A),
    button: Color(hex: 0xFFC21A),
    buttonText: Color(hex: 0x1F1D18),
    slices: [0xFFC21A, 0xF2F0E9, 0x92908B, 0x6D6C67, 0x4B4A46].map { Color(hex: $0) }
  )

  static let tinted = PolenInk(
    text: .white,
    muted: .white.opacity(0.72),
    line: .white.opacity(0.18),
    track: .white.opacity(0.18),
    mark: .white,
    button: .white.opacity(0.28),
    buttonText: .white,
    slices: [1, 0.72, 0.5, 0.34, 0.2].map { Color.white.opacity($0) }
  )
}

private struct PolenInkKey: EnvironmentKey {
  static let defaultValue = PolenInk.day
}

extension EnvironmentValues {
  var polenInk: PolenInk {
    get { self[PolenInkKey.self] }
    set { self[PolenInkKey.self] = newValue }
  }
}

struct PolenInked: ViewModifier {
  @Environment(\.colorScheme) private var scheme
  @Environment(\.widgetRenderingMode) private var mode

  func body(content: Content) -> some View {
    content.environment(\.polenInk, mode != .fullColor ? .tinted : scheme == .dark ? .night : .day)
  }
}

struct PolenSurface: View {
  @Environment(\.colorScheme) private var scheme

  var body: some View {
    scheme == .dark ? Color(hex: 0x1C1B18) : Color(hex: 0xFEFEFC)
  }
}
