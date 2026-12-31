import SwiftUI
import WidgetKit

struct HiveCell: Shape {
  let open: Bool

  func path(in rect: CGRect) -> Path {
    let side = min(rect.width, rect.height)
    func at(_ x: CGFloat, _ y: CGFloat) -> CGPoint {
      CGPoint(x: rect.midX + (x - 50) / 100 * side, y: rect.midY + (y - 50) / 100 * side)
    }
    var path = Path()
    path.move(to: at(83.8, open ? 45 : 59.5))
    path.addLine(to: at(83.8, 40.5))
    path.addQuadCurve(to: at(75.1, 25.5), control: at(83.8, 30.5))
    path.addLine(to: at(58.7, 16))
    path.addQuadCurve(to: at(41.3, 16), control: at(50, 11))
    path.addLine(to: at(24.9, 25.5))
    path.addQuadCurve(to: at(16.2, 40.5), control: at(16.2, 30.5))
    path.addLine(to: at(16.2, 59.5))
    path.addQuadCurve(to: at(24.9, 74.5), control: at(16.2, 69.5))
    path.addLine(to: at(41.3, 84))
    if open {
      path.addQuadCurve(to: at(58.2, 84.3), control: at(50, 89))
      path.addLine(to: at(62, 82))
    } else {
      path.addQuadCurve(to: at(58.7, 84), control: at(50, 89))
      path.addLine(to: at(75.1, 74.5))
      path.addQuadCurve(to: at(83.8, 59.5), control: at(83.8, 69.5))
      path.closeSubpath()
    }
    return path
  }
}

struct HiveMark: View {
  let state: HiveBoard.State
  var size: CGFloat = 18

  @Environment(\.hiveInk) private var ink

  var body: some View {
    HiveCell(open: state == .waits)
      .stroke(line, style: StrokeStyle(lineWidth: size * 0.11, lineCap: .round, lineJoin: .round))
      .overlay {
        Circle()
          .fill(dot)
          .frame(width: size * 0.31, height: size * 0.31)
          .offset(x: size * place.x, y: size * place.y)
      }
      .frame(width: size, height: size)
      .widgetAccentable()
      .accessibilityHidden(true)
  }

  private var line: Color {
    switch state {
    case .waits: ink.text
    case .done: ink.done
    case .works: ink.text.opacity(0.5)
    case .rests: ink.soft.opacity(0.7)
    }
  }

  private var dot: Color {
    switch state {
    case .waits: ink.dot
    case .done: ink.done
    case .works: ink.text
    case .rests: .clear
    }
  }

  private var place: CGPoint {
    switch state {
    case .waits: CGPoint(x: 0.32, y: 0.18)
    case .done, .rests: .zero
    case .works: CGPoint(x: 0.25, y: -0.245)
    }
  }
}
