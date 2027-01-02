import UIKit

enum Grin {
  static func image(size: CGFloat, dark: Bool) -> UIImage {
    UIGraphicsImageRenderer(size: CGSize(width: size, height: size)).image { drawing in
      let canvas = drawing.cgContext
      canvas.scaleBy(x: size / 100, y: size / 100)
      if dark {
        canvas.fillEllipse(in: CGRect(x: 0, y: 0, width: 100, height: 100))
        canvas.setBlendMode(.clear)
      } else {
        canvas.setLineWidth(7)
        canvas.strokeEllipse(in: CGRect(x: 3.5, y: 3.5, width: 93, height: 93))
      }
      for x in [35.1, 64.9] { canvas.fillEllipse(in: CGRect(x: x - 6, y: 31.6, width: 12, height: 13.6)) }
      mouth.fill(with: dark ? .clear : .normal, alpha: 1)
      teeth.fill(with: dark ? .normal : .clear, alpha: 1)
    }.withRenderingMode(.alwaysTemplate)
  }

  private static let mouth: UIBezierPath = {
    let path = UIBezierPath()
    path.move(to: CGPoint(x: 19.2, y: 52.3))
    path.addQuadCurve(to: CGPoint(x: 80.8, y: 52.3), controlPoint: CGPoint(x: 50, y: 61.8))
    path.addQuadCurve(to: CGPoint(x: 83.4, y: 55.5), controlPoint: CGPoint(x: 83.6, y: 51.6))
    path.addCurve(to: CGPoint(x: 50, y: 83.8), controlPoint1: CGPoint(x: 82, y: 71), controlPoint2: CGPoint(x: 67, y: 83.8))
    path.addCurve(to: CGPoint(x: 16.6, y: 55.5), controlPoint1: CGPoint(x: 33, y: 83.8), controlPoint2: CGPoint(x: 18, y: 71))
    path.addQuadCurve(to: CGPoint(x: 19.2, y: 52.3), controlPoint: CGPoint(x: 16.4, y: 51.6))
    path.close()
    return path
  }()

  private static let teeth: UIBezierPath = {
    let path = UIBezierPath()
    path.move(to: CGPoint(x: 22.4, y: 58.2))
    path.addQuadCurve(to: CGPoint(x: 77.6, y: 58.2), controlPoint: CGPoint(x: 50, y: 65.4))
    path.addQuadCurve(to: CGPoint(x: 73.5, y: 66), controlPoint: CGPoint(x: 77, y: 65))
    path.addQuadCurve(to: CGPoint(x: 26.5, y: 66), controlPoint: CGPoint(x: 50, y: 72))
    path.addQuadCurve(to: CGPoint(x: 22.4, y: 58.2), controlPoint: CGPoint(x: 23, y: 65))
    path.close()
    return path
  }()
}
