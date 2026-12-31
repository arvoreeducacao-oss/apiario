import UIKit

enum BarInk {
  static let chosen = pair(dark: 0xFFFFFF, light: 0x111113)
  static let rest = pair(dark: 0xC9C9CE, light: 0x4A4944)
  static let badge = pair(dark: 0xFFFFFF, light: 0x111113)
  static let count = pair(dark: 0x111113, light: 0xFFFFFF)

  static var appearance: UITabBarAppearance {
    let item = UITabBarItemAppearance(style: .stacked)
    dress(item.normal, in: rest)
    dress(item.selected, in: chosen)
    dress(item.focused, in: chosen)
    let appearance = UITabBarAppearance()
    appearance.stackedLayoutAppearance = item
    appearance.inlineLayoutAppearance = item
    appearance.compactInlineLayoutAppearance = item
    return appearance
  }

  private static func dress(_ state: UITabBarItemStateAppearance, in ink: UIColor) {
    state.iconColor = ink
    state.titleTextAttributes = [.foregroundColor: ink]
    state.badgeBackgroundColor = badge
    state.badgeTextAttributes = [.foregroundColor: count]
  }

  private static func pair(dark: Int, light: Int) -> UIColor {
    UIColor { $0.userInterfaceStyle == .light ? color(light) : color(dark) }
  }

  private static func color(_ hex: Int) -> UIColor {
    UIColor(
      red: CGFloat(hex >> 16 & 0xFF) / 255,
      green: CGFloat(hex >> 8 & 0xFF) / 255,
      blue: CGFloat(hex & 0xFF) / 255,
      alpha: 1
    )
  }
}
