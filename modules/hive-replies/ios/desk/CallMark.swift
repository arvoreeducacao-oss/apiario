import UIKit

enum CallMark {
  private static let side: CGFloat = 40
  private static let stroke: CGFloat = 4
  private static let radius: CGFloat = 16
  private static let dot = CGPoint(x: 33.5, y: 28)

  static var image: Data? {
    let look = UIGraphicsImageRendererFormat()
    look.scale = 3
    return UIGraphicsImageRenderer(size: CGSize(width: side, height: side), format: look).pngData { _ in
      let cell = UIBezierPath()
      for corner in 0..<6 {
        let turn = CGFloat(corner) * .pi / 3 + .pi / 6
        let point = CGPoint(x: side / 2 + radius * cos(turn), y: side / 2 + radius * sin(turn))
        corner == 0 ? cell.move(to: point) : cell.addLine(to: point)
      }
      cell.lineWidth = stroke
      cell.lineCapStyle = .round
      cell.lineJoinStyle = .round
      UIColor.white.setStroke()
      cell.stroke()
      UIColor.white.setFill()
      UIBezierPath(arcCenter: dot, radius: stroke, startAngle: 0, endAngle: .pi * 2, clockwise: true).fill()
    }
  }
}
