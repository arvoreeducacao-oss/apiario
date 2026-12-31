import SwiftUI
import WidgetKit

struct AppsWidget: Widget {
  var body: some WidgetConfiguration {
    AppIntentConfiguration(kind: "apps", intent: AppsLook.self, provider: Moments<AppsLook>()) { moment in
      AppsView(look: moment.look, phone: moment.phone)
        .containerBackground(for: .widget) { SurfaceView(surface: moment.look.backdrop.surface) }
    }
    .configurationDisplayName("Colmeia de apps")
    .description("Abre cada app e mostra quantos avisos esperam por você.")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    .contentMarginsDisabled()
  }
}

struct AppsView: View {
  let look: AppsLook
  let phone: Phone

  @Environment(\.widgetRenderingMode) private var mode

  var body: some View {
    let tools = look.shown(on: phone)
    GeometryReader { space in
      let inset = 10 + min(space.size.width, space.size.height) * 0.02
      let comb = Comb.arrange(
        tools.count,
        in: CGSize(width: space.size.width - inset * 2, height: space.size.height - inset * 2)
      )
      let middle = CGPoint(x: space.size.width / 2, y: space.size.height / 2)
      let cells = zip(tools, comb.centers).map { tool, center in
        AppCell(
          tool: tool,
          center: CGPoint(x: middle.x + center.x, y: middle.y + center.y),
          size: CGSize(width: Comb.cell.width * comb.unit, height: Comb.cell.height * comb.unit),
          waiting: look.counts ? phone.waiting(in: tool) : 0
        )
      }
      ZStack {
        if mode == .fullColor {
          ForEach(cells.filter { $0.waiting > 0 }) { CellGlow(cell: $0, cells: look.cells) }
        }
        ForEach(cells) { cell in
          Link(destination: Shared.door("tool/\(cell.tool.rawValue)")) {
            CellView(cell: cell, look: look)
          }
          .accessibilityLabel(cell.spoken)
          .position(cell.center)
        }
      }
    }
    .widgetURL(Shared.door(tools.count == 1 ? "tool/\(tools[0].rawValue)" : "home"))
  }
}

private struct AppCell: Identifiable {
  let tool: Tool
  let center: CGPoint
  let size: CGSize
  let waiting: Int

  var id: String { tool.id }

  var spoken: String {
    waiting > 0 ? "Abrir \(tool.label), \(waiting) esperando você" : "Abrir \(tool.label)"
  }
}

private struct CellGlow: View {
  let cell: AppCell
  let cells: CellChoice

  var body: some View {
    let side = cell.size.height * 1.34
    let seenThrough = cells == .glass
    RadialGradient(
      stops: [
        .init(color: cell.tool.glow.opacity(seenThrough ? 0 : 0.7), location: 0.5),
        .init(color: cell.tool.glow.opacity(0.35), location: 0.78),
        .init(color: cell.tool.glow.opacity(0), location: 1),
      ],
      center: .center,
      startRadius: 0,
      endRadius: side / 2
    )
    .frame(width: side, height: side)
    .position(cell.center)
    .accessibilityHidden(true)
  }
}

private struct CellView: View {
  let cell: AppCell
  let look: AppsLook

  @Environment(\.widgetRenderingMode) private var mode

  private var named: Bool { look.names && cell.size.width >= 58 }
  private var logoSize: CGFloat { cell.size.width * (named ? 0.35 : 0.46) }

  var body: some View {
    ZStack {
      Hexagon()
        .fill(fill)
        .overlay(Hexagon().strokeBorder(Color.white.opacity(look.cells == .glass ? 0.3 : 0.16), lineWidth: 1))
      Group {
        if look.cells == .color {
          Logo(tool: cell.tool, size: logoSize)
        } else {
          ToolTile(tool: cell.tool, size: logoSize * 1.05)
        }
      }
      .offset(y: named ? -cell.size.height * 0.1 : 0)
      if named {
        Text(cell.tool.label)
          .font(.figtree(.semibold, fixed: cell.size.width * 0.139))
          .foregroundStyle(ink)
          .lineLimit(1)
          .minimumScaleFactor(0.7)
          .frame(width: cell.size.width * 0.86)
          .offset(y: cell.size.height * 0.21)
      }
    }
    .frame(width: cell.size.width, height: cell.size.height)
    .overlay(alignment: .topTrailing) { badge }
    .contentShape(Hexagon())
  }

  private var fill: AnyShapeStyle {
    if mode != .fullColor {
      return AnyShapeStyle(Color.white.opacity(0.16))
    }
    switch look.cells {
    case .color: return AnyShapeStyle(LinearGradient.shade(cell.tool.top, cell.tool.bottom))
    case .light: return AnyShapeStyle(Color.white)
    case .glass: return AnyShapeStyle(Color.white.opacity(0.18))
    }
  }

  private var ink: Color {
    if mode != .fullColor {
      return .white
    }
    switch look.cells {
    case .color: return cell.tool.ink
    case .light: return .ink
    case .glass: return .paper
    }
  }

  @ViewBuilder private var badge: some View {
    if cell.waiting > 0 {
      Badge(waiting: cell.waiting, cell: cell.size)
        .offset(y: cell.size.height * 0.03)
    }
  }
}

private struct Badge: View {
  let waiting: Int
  let cell: CGSize

  @Environment(\.widgetRenderingMode) private var mode

  var body: some View {
    let height = min(max(cell.width * 0.27, 14), 28)
    if cell.width < 38 {
      Circle()
        .fill(tone)
        .frame(width: cell.width * 0.3, height: cell.width * 0.3)
        .widgetAccentable()
    } else {
      Text(waiting > 99 ? "99+" : "\(waiting)")
        .font(.figtree(.extrabold, fixed: height * 0.62))
        .foregroundStyle(mode == .fullColor ? Color.ink : Color.white)
        .padding(.horizontal, height * 0.3)
        .frame(minWidth: height, minHeight: height, maxHeight: height)
        .background(tone, in: Capsule())
        .widgetAccentable()
    }
  }

  private var tone: AnyShapeStyle {
    mode == .fullColor ? AnyShapeStyle(LinearGradient.honey) : AnyShapeStyle(Color.white.opacity(0.36))
  }
}
