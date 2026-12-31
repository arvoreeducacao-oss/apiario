import SwiftUI

struct Comb {
  static let cell = CGSize(width: 104, height: 116)
  private static let step = CGSize(width: 112, height: 97)
  private static let columnGap: CGFloat = 8
  private static let largestUnit: CGFloat = 1.2
  private static let evenRows: CGFloat = 0.92

  let unit: CGFloat
  let centers: [CGPoint]

  static func arrange(_ count: Int, in space: CGSize) -> Comb {
    guard count > 0 else { return Comb(unit: 0, centers: []) }
    var best = spread(column(count), in: space)
    var bestScore = best.unit * evenRows
    for rows in rowPlans(count) {
      let steps = zip(rows, rows.dropFirst()).map { abs($0 - $1) }
      if steps.contains(where: { $0 > 1 }) {
        continue
      }
      let comb = spread(lattice(rows), in: space)
      let score = comb.unit * (steps.contains(0) ? evenRows : 1)
      if score > bestScore {
        best = comb
        bestScore = score
      }
    }
    return best
  }

  private static func rowPlans(_ count: Int) -> [[Int]] {
    guard count > 0 else { return [[]] }
    return (1...count).flatMap { first in rowPlans(count - first).map { [first] + $0 } }
  }

  private static func lattice(_ rows: [Int]) -> [CGPoint] {
    var start: CGFloat = 0
    var shift: CGFloat = 0.5
    var points: [CGPoint] = []
    for (row, cells) in rows.enumerated() {
      if row > 0 {
        switch cells - rows[row - 1] {
        case 1:
          start -= 0.5
        case -1:
          start += 0.5
        default:
          start += shift
          shift = -shift
        }
      }
      for cell in 0..<cells {
        points.append(CGPoint(x: (start + CGFloat(cell)) * step.width, y: CGFloat(row) * step.height))
      }
    }
    return points
  }

  private static func column(_ count: Int) -> [CGPoint] {
    (0..<count).map { CGPoint(x: 0, y: CGFloat($0) * (cell.height + columnGap)) }
  }

  private static func spread(_ points: [CGPoint], in space: CGSize) -> Comb {
    let left = points.map(\.x).min() ?? 0
    let right = points.map(\.x).max() ?? 0
    let bottom = points.map(\.y).max() ?? 0
    let unit = min(
      space.width / (right - left + cell.width),
      space.height / (bottom + cell.height),
      largestUnit
    )
    return Comb(
      unit: unit,
      centers: points.map {
        CGPoint(x: ($0.x - (left + right) / 2) * unit, y: ($0.y - bottom / 2) * unit)
      }
    )
  }
}

struct Hexagon: InsettableShape {
  private static let corner: CGFloat = 14 / 104
  var inset: CGFloat = 0

  func inset(by amount: CGFloat) -> Hexagon {
    Hexagon(inset: inset + amount)
  }

  func path(in rect: CGRect) -> Path {
    let frame = rect.insetBy(dx: inset, dy: inset)
    let quarter = frame.height / 4
    let points = [
      CGPoint(x: frame.midX, y: frame.minY),
      CGPoint(x: frame.maxX, y: frame.minY + quarter),
      CGPoint(x: frame.maxX, y: frame.maxY - quarter),
      CGPoint(x: frame.midX, y: frame.maxY),
      CGPoint(x: frame.minX, y: frame.maxY - quarter),
      CGPoint(x: frame.minX, y: frame.minY + quarter),
    ]
    let corner = frame.width * Self.corner
    var path = Path()
    for (index, vertex) in points.enumerated() {
      let start = towards(vertex, points[(index + 5) % 6], corner)
      let end = towards(vertex, points[(index + 1) % 6], corner)
      if index == 0 {
        path.move(to: start)
      } else {
        path.addLine(to: start)
      }
      path.addQuadCurve(to: end, control: vertex)
    }
    path.closeSubpath()
    return path
  }

  private func towards(_ from: CGPoint, _ to: CGPoint, _ distance: CGFloat) -> CGPoint {
    let length = hypot(to.x - from.x, to.y - from.y)
    let ratio = length > 0 ? min(distance / length, 0.5) : 0
    return CGPoint(x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio)
  }
}
