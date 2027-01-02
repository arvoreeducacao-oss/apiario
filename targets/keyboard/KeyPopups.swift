import UIKit

final class KeyBalloon: UIView {
  private static let spread: CGFloat = 12
  private static let rise: CGFloat = 66.5

  init(_ letter: String, over key: CGRect, width: CGFloat, ceiling: CGFloat, dark: Bool) {
    let style = KeyStyle.current
    let colors = KeyColors(dark: dark)
    let wide = key.width + 2 * Self.spread
    let left = min(max(key.minX - Self.spread, style.side), width - style.side - wide)
    let top = max(key.minY - Self.rise, ceiling)
    super.init(frame: CGRect(x: left, y: top, width: wide, height: key.maxY + 1 - top))
    isUserInteractionEnabled = false

    let stem = key.offsetBy(dx: -left, dy: -top)
    let path = Self.shape(body: wide, stem: stem, height: bounds.height, corner: style.corner)
    let fill = CAGradientLayer()
    fill.frame = bounds
    fill.colors = colors.balloon.map(\.cgColor)
    let mask = CAShapeLayer()
    mask.path = path.cgPath
    fill.mask = mask
    layer.addSublayer(fill)
    layer.shadowPath = path.cgPath
    layer.shadowOpacity = 0.12
    layer.shadowRadius = 3
    layer.shadowOffset = .zero

    let glyph = KeyGlyph(letter)
    let font = glyph.face.font(times: 1.54)
    let label = UILabel()
    label.text = glyph.text
    label.font = font
    label.textColor = colors.ink
    label.textAlignment = .center
    let middle = (stem.minY - 17) / 2
    label.frame = CGRect(x: 0, y: middle + 22 - font.ascender, width: wide, height: font.lineHeight)
    addSubview(label)
  }

  required init?(coder: NSCoder) { nil }

  private static func shape(body: CGFloat, stem: CGRect, height: CGFloat, corner: CGFloat) -> UIBezierPath {
    let round: CGFloat = 13
    let turn = max(stem.minY - 15, round)
    let neck = stem.minY + 6
    let bend = (neck - turn) * 0.55
    let path = UIBezierPath()
    path.move(to: CGPoint(x: round, y: 0))
    path.addLine(to: CGPoint(x: body - round, y: 0))
    path.addArc(withCenter: CGPoint(x: body - round, y: round), radius: round, startAngle: -.pi / 2, endAngle: 0, clockwise: true)
    path.addLine(to: CGPoint(x: body, y: turn))
    path.addCurve(
      to: CGPoint(x: stem.maxX, y: neck),
      controlPoint1: CGPoint(x: body, y: turn + bend), controlPoint2: CGPoint(x: stem.maxX, y: neck - bend)
    )
    path.addLine(to: CGPoint(x: stem.maxX, y: height - corner))
    path.addArc(
      withCenter: CGPoint(x: stem.maxX - corner, y: height - corner), radius: corner,
      startAngle: 0, endAngle: .pi / 2, clockwise: true
    )
    path.addLine(to: CGPoint(x: stem.minX + corner, y: height))
    path.addArc(
      withCenter: CGPoint(x: stem.minX + corner, y: height - corner), radius: corner,
      startAngle: .pi / 2, endAngle: .pi, clockwise: true
    )
    path.addLine(to: CGPoint(x: stem.minX, y: neck))
    path.addCurve(
      to: CGPoint(x: 0, y: turn),
      controlPoint1: CGPoint(x: stem.minX, y: neck - bend), controlPoint2: CGPoint(x: 0, y: turn + bend)
    )
    path.addLine(to: CGPoint(x: 0, y: round))
    path.addArc(withCenter: CGPoint(x: round, y: round), radius: round, startAngle: .pi, endAngle: 3 * .pi / 2, clockwise: true)
    path.close()
    return path
  }
}

final class AlternatesView: UIView {
  private static let inset: CGFloat = 10
  private static let tall: CGFloat = 68
  private static let least: CGFloat = 44
  private static let lift: CGFloat = 5
  private static let cover: CGFloat = 14

  private let each: CGFloat
  private let slots: AlternateSlots
  private let labels: [UILabel]
  private let colors: KeyColors
  private(set) var chosen = 0

  init(
    _ options: [String], over key: CGRect, width: CGFloat, ceiling: CGFloat, dark: Bool, size: CGFloat = 21.75
  ) {
    colors = KeyColors(dark: dark)
    each = key.width + 4
    slots = AlternateSlots(
      count: options.count, each: each, inset: Self.inset, over: key, width: width, margin: 4
    )
    let bottom = max(key.minY - Self.lift, ceiling + Self.least)
    let isAbove = bottom <= key.minY + Self.cover
    let top = isAbove ? max(bottom - Self.tall, ceiling) : key.maxY + Self.lift
    let height = isAbove ? bottom - top : Self.tall
    let pad = height < Self.tall ? 4 : Self.inset
    labels = options.map { _ in UILabel() }
    super.init(frame: CGRect(
      x: slots.left, y: top, width: CGFloat(options.count) * each + 2 * Self.inset, height: height
    ))
    isUserInteractionEnabled = false
    backgroundColor = colors.balloon[0]
    layer.cornerRadius = 10
    layer.cornerCurve = .continuous
    layer.shadowOpacity = 0.12
    layer.shadowRadius = 4
    layer.shadowOffset = .zero
    for (slot, option) in slots.order.enumerated() {
      let label = labels[option]
      label.text = KeyGlyph.shown(options[option])
      label.font = KeyFace(size: size).font()
      label.textAlignment = .center
      label.frame = CGRect(x: Self.inset + CGFloat(slot) * each, y: pad, width: each, height: height - 2 * pad)
      label.layer.cornerRadius = 8.5
      label.layer.cornerCurve = .continuous
      label.layer.masksToBounds = true
      addSubview(label)
    }
    mark()
  }

  required init?(coder: NSCoder) { nil }

  func choose(at x: CGFloat) {
    let slot = Int((x - frame.minX - Self.inset) / each)
    chosen = slots.order[min(max(slot, 0), slots.order.count - 1)]
    mark()
  }

  private func mark() {
    for (option, label) in labels.enumerated() {
      label.backgroundColor = option == chosen ? colors.accent : .clear
      label.textColor = option == chosen ? .white : colors.ink
    }
  }
}
