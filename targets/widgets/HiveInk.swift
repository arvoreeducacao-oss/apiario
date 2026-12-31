import SwiftUI
import WidgetKit

struct HiveInk {
  let text: Color
  let soft: Color
  let line: Color
  let dot: Color
  let done: Color
  let button: Color
  let buttonText: Color

  static let night = HiveInk(
    text: Color(hex: 0xEDEBE7),
    soft: Color(hex: 0xB4B0A7),
    line: Color(hex: 0xEDEBE7, opacity: 0.12),
    dot: Color(hex: 0xF05A35),
    done: Color(hex: 0x5DBB80),
    button: Color(hex: 0xEDEBE7),
    buttonText: Color(hex: 0x131313)
  )

  static let day = HiveInk(
    text: Color(hex: 0x22201C),
    soft: Color(hex: 0x5F5A51),
    line: Color(hex: 0x22201C, opacity: 0.12),
    dot: Color(hex: 0xD8431F),
    done: Color(hex: 0x2C8A55),
    button: Color(hex: 0x22201C),
    buttonText: Color(hex: 0xFAF8F4)
  )

  static let tinted = HiveInk(
    text: .white,
    soft: .white.opacity(0.72),
    line: .white.opacity(0.18),
    dot: .white,
    done: .white,
    button: .white.opacity(0.28),
    buttonText: .white
  )
}

private struct HiveInkKey: EnvironmentKey {
  static let defaultValue = HiveInk.night
}

extension EnvironmentValues {
  var hiveInk: HiveInk {
    get { self[HiveInkKey.self] }
    set { self[HiveInkKey.self] = newValue }
  }
}

struct HiveInked: ViewModifier {
  let backdrop: ToolBackdropChoice

  @Environment(\.colorScheme) private var scheme
  @Environment(\.widgetRenderingMode) private var mode

  func body(content: Content) -> some View {
    content.environment(\.hiveInk, mode != .fullColor ? .tinted : backdrop == .tool && scheme == .light ? .day : .night)
  }
}

struct HiveBackdrop: View {
  let backdrop: ToolBackdropChoice

  @Environment(\.colorScheme) private var scheme

  var body: some View {
    if backdrop == .tool {
      LinearGradient(
        colors: scheme == .light ? [Color(hex: 0xE4EAEA), Color(hex: 0xFBF9F5)] : [Color(hex: 0x232B30), Color(hex: 0x151413)],
        startPoint: .top,
        endPoint: .bottom
      )
    } else {
      SurfaceView(surface: backdrop.surface(of: .hive))
    }
  }
}
