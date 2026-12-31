import SwiftUI
import WidgetKit

enum Tool: String, CaseIterable, Identifiable {
  case hive
  case polen
  case zumzum
  case favo
  case colmeia
  case propolis
  case revoada

  static let listed = AppSettings.tools.compactMap(Tool.init)
  static let firstHome = Array(listed.prefix(6))

  var id: String { rawValue }

  var label: String {
    switch self {
    case .hive: "Hive"
    case .polen: "Pólen"
    case .zumzum: "ZumZum"
    case .favo: "Favo"
    case .colmeia: "Colmeia"
    case .propolis: "Própolis"
    case .revoada: "Revoada"
    }
  }

  var top: Color { Color(hex: 0x33302A) }

  var bottom: Color { Color(hex: 0x1F1D18) }

  var ink: Color { .white }

  var glow: Color {
    switch self {
    case .hive: Color(hex: 0xF05A35)
    case .polen, .revoada: Color(hex: 0xF2B533)
    case .zumzum: Color(hex: 0xFFC21A)
    case .favo: Color(hex: 0x3FC3CF)
    case .colmeia: Color(hex: 0x4A5CC0)
    case .propolis: Color(hex: 0xA0643F)
    }
  }

  var tile: Color? { bottom }
}

struct Logo: View {
  let tool: Tool
  let size: CGFloat

  @Environment(\.widgetRenderingMode) private var mode

  var body: some View {
    picture
      .scaledToFit()
      .frame(width: size, height: size)
      .accessibilityHidden(true)
  }

  @ViewBuilder private var picture: some View {
    if mode == .fullColor {
      Image(decorative: "logo-\(tool.rawValue)").resizable()
    } else {
      Image(decorative: "mark-\(tool.rawValue)").renderingMode(.template).resizable().foregroundStyle(.white)
    }
  }
}

struct ToolTile: View {
  let tool: Tool
  let size: CGFloat

  @Environment(\.widgetRenderingMode) private var mode

  var body: some View {
    if let tile = tool.tile {
      Logo(tool: tool, size: size * 0.66)
        .frame(width: size, height: size)
        .background(
          mode == .fullColor ? tile : Color.white.opacity(0.16),
          in: RoundedRectangle(cornerRadius: size * 0.26, style: .continuous)
        )
        .overlay(
          RoundedRectangle(cornerRadius: size * 0.26, style: .continuous)
            .strokeBorder(Color.hairline, lineWidth: 1)
        )
    } else {
      Logo(tool: tool, size: size)
    }
  }
}

struct Glyph: View {
  let name: String
  let size: CGFloat

  var body: some View {
    Image(decorative: "icon-\(name)")
      .renderingMode(.template)
      .resizable()
      .scaledToFit()
      .frame(width: size, height: size)
      .accessibilityHidden(true)
  }
}
