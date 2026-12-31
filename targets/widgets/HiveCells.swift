import SwiftUI

extension Color {
  static let hiveCoral = Color(hex: 0xF05A35)
  static let hiveCoralText = Color(hex: 0xFF9A78)
  static let hiveGreen = Color(hex: 0x5DBB80)
  static let hiveGreenText = Color(hex: 0x7FD39D)
  static let hiveNight = Color(hex: 0x120501)
}

struct HiveCellView: View {
  enum Look: Equatable {
    case faint, queued, running, waiting, ready
    case filling(Double)
    case asking, finished
  }

  static let ratio: CGFloat = 116 / 104
  private static let outline: CGFloat = 0.05

  let look: Look
  let width: CGFloat
  var ground: Color = .clear

  var body: some View {
    ZStack {
      Hexagon().fill(ground)
      Hexagon().fill(fill)
      HiveWave()
        .fill(paint)
        .frame(width: width * HiveWave.lengths, height: height + 2 * HiveWave.swell * width)
        .offset(x: -width * sway, y: height - level * (height + 2 * HiveWave.swell * width))
        .frame(width: width, height: height, alignment: .topLeading)
        .clipShape(Hexagon())
      Hexagon().strokeBorder(line, lineWidth: max(width * Self.outline, 1))
      HiveTick()
        .stroke(tick, style: StrokeStyle(lineWidth: width * 0.095, lineCap: .round, lineJoin: .round))
        .scaleEffect(ticked ? 1 : 0.4)
        .opacity(ticked ? 1 : 0)
    }
    .frame(width: width, height: height)
    .accessibilityHidden(true)
  }

  private var height: CGFloat { width * Self.ratio }

  private var level: CGFloat {
    switch look {
    case .filling(let level): CGFloat(min(max(level, 0), 1))
    case .asking, .finished: 1
    default: 0
    }
  }

  private var sway: CGFloat { level * 1.6 }

  private var paint: Color {
    switch look {
    case .asking: .hiveCoral
    case .finished: .hiveGreen
    default: .paper
    }
  }

  private var fill: Color {
    switch look {
    case .faint: .paper.opacity(0.03)
    case .queued, .running: .paper.opacity(0.05)
    case .waiting: .hiveCoral.opacity(0.24)
    case .ready: .hiveGreen.opacity(0.24)
    case .filling, .asking, .finished: .paper.opacity(0.07)
    }
  }

  private var line: Color {
    switch look {
    case .faint: .paper.opacity(0.13)
    case .queued: .paper.opacity(0.42)
    case .running, .filling: .paper.opacity(0.8)
    case .waiting, .asking: .hiveCoral
    case .ready, .finished: .hiveGreen
    }
  }

  private var ticked: Bool { look == .ready || look == .finished }

  private var tick: Color { look == .ready ? .hiveGreen : .hiveNight }
}

struct HiveWave: Shape {
  static let lengths: CGFloat = 3
  static let swell: CGFloat = 0.055

  func path(in rect: CGRect) -> Path {
    let length = rect.width / Self.lengths
    let swell = length * Self.swell
    var path = Path()
    path.move(to: CGPoint(x: rect.minX, y: rect.minY + swell))
    for half in 0..<Int(Self.lengths * 2) {
      let start = rect.minX + CGFloat(half) * length / 2
      path.addQuadCurve(
        to: CGPoint(x: start + length / 2, y: rect.minY + swell),
        control: CGPoint(x: start + length / 4, y: rect.minY + swell + (half.isMultiple(of: 2) ? -2 : 2) * swell)
      )
    }
    path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
    path.addLine(to: CGPoint(x: rect.minX, y: rect.maxY))
    path.closeSubpath()
    return path
  }
}

private struct HiveTick: Shape {
  func path(in rect: CGRect) -> Path {
    func at(_ x: CGFloat, _ y: CGFloat) -> CGPoint {
      CGPoint(x: rect.minX + x * rect.width, y: rect.minY + y * rect.height)
    }
    var path = Path()
    path.move(to: at(0.303, 0.513))
    path.addLine(to: at(0.447, 0.638))
    path.addLine(to: at(0.712, 0.382))
    return path
  }
}

struct HiveWall: View {
  private struct Slot: Hashable {
    let row: Int
    let column: Int
  }

  static let size = CGSize(width: 198, height: 174)
  static let now = CGPoint(x: 124, y: 63.5)

  private static let cell: CGFloat = 46
  private static let step = CGSize(width: 50, height: 43.5)
  private static let grown: CGFloat = 1.34
  private static let center = Slot(row: 1, column: 2)
  private static let slots = (0..<4).flatMap { row in (0..<4).map { Slot(row: row, column: $0) } }
  private static let behind = [Slot(row: 2, column: 2), Slot(row: 1, column: 1), Slot(row: 1, column: 3)]
    + [Slot(row: 2, column: 1), Slot(row: 3, column: 1), Slot(row: 0, column: 1)]
  private static let ahead = [Slot(row: 2, column: 3), Slot(row: 0, column: 2), Slot(row: 0, column: 3)]
    + [Slot(row: 3, column: 2), Slot(row: 3, column: 3)]

  let now: HiveCellView.Look
  let wall: HiveCard.Wall

  var body: some View {
    let looks = looks
    ZStack(alignment: .topLeading) {
      ForEach(Self.slots, id: \.self) { slot in
        if slot != Self.center {
          HiveCellView(look: looks[slot] ?? .faint, width: Self.cell).position(place(slot))
        }
      }
      HiveCellView(look: now, width: Self.cell * Self.grown, ground: Color(hex: 0x2A2624)).position(place(Self.center))
    }
    .frame(width: Self.size.width, height: Self.size.height)
    .mask {
      LinearGradient(
        stops: [.init(color: .clear, location: 0.02), .init(color: .black, location: 0.46)],
        startPoint: .leading,
        endPoint: .trailing
      )
    }
    .accessibilityHidden(true)
  }

  private var looks: [Slot: HiveCellView.Look] {
    let front = Array(repeating: HiveCellView.Look.waiting, count: wall.hot)
      + Array(repeating: .running, count: wall.run)
      + Array(repeating: .queued, count: wall.queue)
    let back = Array(repeating: HiveCellView.Look.ready, count: wall.done)
    return Dictionary(uniqueKeysWithValues: Array(zip(Self.behind, back)) + Array(zip(Self.ahead, front)))
  }

  private func place(_ slot: Slot) -> CGPoint {
    CGPoint(
      x: Self.now.x + CGFloat(slot.column - Self.center.column) * Self.step.width + (slot.row.isMultiple(of: 2) ? -25 : 0),
      y: Self.now.y + CGFloat(slot.row - Self.center.row) * Self.step.height
    )
  }
}
