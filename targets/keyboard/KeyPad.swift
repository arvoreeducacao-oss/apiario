import SwiftUI
import UIKit

final class KeyPadView: UIView {
  private struct Hold {
    let key: Key
    let frame: CGRect
    let at: CGPoint
    var start: CGFloat
    var alternates: [String] = []
    var popup: UIView?
    var timer: Timer?
  }

  private static let accentDelay = 0.35
  private static let repeatDelay = 0.4
  private static let repeatEvery = 0.08
  private static let cursorDelay = 0.5
  private static let cursorStep: CGFloat = 9

  var onKey: (Key, Tap?) -> Void = { _, _ in }
  var onGlobe: (UIView, UIEvent) -> Void = { _, _ in }
  var onCursor: (Int) -> Void = { _ in }

  private let globe = UIButton(type: .system)
  private var plane = KeyPlane.letters
  private var showsGlobe = false
  private var showsEmoji = false
  private var look = KeyLook()
  private var layout = KeyLayout(plane: .letters, showsGlobe: false, showsEmoji: false, size: .zero, scale: 1)
  private var caps: [KeyCap] = []
  private var drawn = CGSize.zero
  private var holds: [UITouch: Hold] = [:]
  private var cursor: UITouch?

  override init(frame: CGRect) {
    super.init(frame: frame)
    isMultipleTouchEnabled = true
    clipsToBounds = false
    globe.setImage(UIImage(systemName: "globe"), for: .normal)
    globe.accessibilityLabel = "Próximo teclado"
    globe.layer.cornerRadius = KeyStyle.current.corner
    globe.layer.cornerCurve = .continuous
    globe.addTarget(self, action: #selector(turnGlobe(_:with:)), for: .allTouchEvents)
    addSubview(globe)
  }

  required init?(coder: NSCoder) { nil }

  func show(plane: KeyPlane, showsGlobe: Bool, showsEmoji: Bool, look: KeyLook) {
    guard
      plane != self.plane || showsGlobe != self.showsGlobe || showsEmoji != self.showsEmoji
        || look != self.look || caps.isEmpty
    else {
      return
    }
    self.plane = plane
    self.showsGlobe = showsGlobe
    self.showsEmoji = showsEmoji
    self.look = look
    draw()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    if bounds.size != drawn { draw() }
  }

  private func draw() {
    guard bounds.width > 0, bounds.height > 0 else {
      return
    }
    drawn = bounds.size
    layout = KeyLayout(
      plane: plane, showsGlobe: showsGlobe, showsEmoji: showsEmoji, size: bounds.size,
      scale: max(traitCollection.displayScale, 1)
    )
    caps.forEach { $0.removeFromSuperview() }
    caps = layout.keys.map { KeyCap($0, look: look) { [weak self] key in self?.onKey(key, nil) } }
    caps.forEach { insertSubview($0, at: 0) }
    let colors = KeyColors(dark: look.dark)
    globe.isHidden = layout.globe == nil
    globe.frame = layout.globe ?? .zero
    globe.backgroundColor = colors.action
    globe.tintColor = colors.ink
    holds.values.forEach { cap(of: $0.key)?.highlight(true) }
  }

  @objc private func turnGlobe(_ sender: UIButton, with event: UIEvent) {
    onGlobe(sender, event)
  }

  override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
    guard cursor == nil else {
      return
    }
    for touch in touches {
      holds.filter { $0.value.key.isLetter }.keys.forEach(finish)
      guard let index = layout.key(at: touch.location(in: self)) else {
        continue
      }
      begin(touch, at: index)
    }
  }

  override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) {
    for touch in touches {
      guard let hold = holds[touch] else {
        continue
      }
      let point = touch.location(in: self)
      if touch == cursor {
        moveCursor(touch, from: hold.start, to: point.x)
        continue
      }
      if let popup = hold.popup as? AlternatesView {
        popup.choose(at: point.x)
        continue
      }
      guard
        hold.key.isLetter,
        let index = layout.key(at: point),
        layout.keys[index].key.isLetter,
        layout.keys[index].key != hold.key
      else {
        continue
      }
      drop(touch)
      begin(touch, at: index)
    }
  }

  override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) {
    touches.forEach(finish)
  }

  override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) {
    touches.forEach { drop($0) }
  }

  private func begin(_ touch: UITouch, at index: Int) {
    let key = layout.keys[index].key
    let frame = layout.keys[index].frame
    let at = touch.location(in: self)
    holds[touch] = Hold(key: key, frame: frame, at: at, start: at.x)
    caps[index].highlight(true)
    UIDevice.current.playInputClick()
    switch key {
    case .letter(let letter):
      let balloon = KeyBalloon(
        shown(letter), over: frame, width: bounds.width, ceiling: ceiling, dark: look.dark
      )
      addSubview(balloon)
      holds[touch]?.popup = balloon
      let alternates = Alternates.of(letter)
      if !alternates.isEmpty {
        holds[touch]?.timer = after(Self.accentDelay) { [weak self] in self?.offer(alternates, to: touch) }
      }
    case .delete:
      onKey(.delete, nil)
      holds[touch]?.timer = after(Self.repeatDelay) { [weak self] in self?.keepDeleting(touch) }
    case .shift, .plane:
      onKey(key, nil)
    case .space:
      holds[touch]?.timer = after(Self.cursorDelay) { [weak self] in self?.holdCursor(touch) }
    case .enter, .emoji:
      break
    }
  }

  private func finish(_ touch: UITouch) {
    let wasCursor = touch == cursor
    guard let hold = drop(touch), !wasCursor else {
      return
    }
    switch hold.key {
    case .letter(let letter):
      let chosen = (hold.popup as? AlternatesView)?.chosen ?? 0
      onKey(.letter(hold.alternates.isEmpty ? letter : hold.alternates[chosen]), chosen == 0 ? tap(letter, hold) : nil)
    case .space: onKey(.space, nil)
    case .enter: onKey(.enter, nil)
    case .emoji: onKey(.emoji, nil)
    case .shift, .delete, .plane: break
    }
  }

  private func tap(_ letter: String, _ hold: Hold) -> Tap? {
    letter.first.map {
      Tap(
        letter: $0,
        across: Float((hold.at.x - hold.frame.midX) / (hold.frame.width + KeyStyle.gap)),
        down: Float((hold.at.y - hold.frame.midY) / layout.pitch)
      )
    }
  }

  @discardableResult
  private func drop(_ touch: UITouch) -> Hold? {
    guard let hold = holds.removeValue(forKey: touch) else {
      return nil
    }
    hold.timer?.invalidate()
    hold.popup?.removeFromSuperview()
    cap(of: hold.key)?.highlight(false)
    if touch == cursor {
      cursor = nil
      UIView.animate(withDuration: 0.2) { self.caps.forEach { $0.fade(false) } }
    }
    return hold
  }

  private func offer(_ alternates: [String], to touch: UITouch) {
    guard let hold = holds[touch] else {
      return
    }
    hold.popup?.removeFromSuperview()
    let view = AlternatesView(
      alternates.map(shown), over: hold.frame, width: bounds.width, ceiling: ceiling,
      dark: look.dark
    )
    addSubview(view)
    holds[touch]?.alternates = alternates
    holds[touch]?.popup = view
  }

  private func holdCursor(_ touch: UITouch) {
    guard let hold = holds[touch] else {
      return
    }
    cursor = touch
    holds[touch]?.start = touch.location(in: self).x
    cap(of: hold.key)?.highlight(false)
    UIImpactFeedbackGenerator(style: .light).impactOccurred()
    UIView.animate(withDuration: 0.2) { self.caps.forEach { $0.fade(true) } }
  }

  private func moveCursor(_ touch: UITouch, from start: CGFloat, to x: CGFloat) {
    let steps = Int((x - start) / Self.cursorStep)
    guard steps != 0 else {
      return
    }
    holds[touch]?.start = start + CGFloat(steps) * Self.cursorStep
    onCursor(steps)
  }

  private func keepDeleting(_ touch: UITouch) {
    guard holds[touch] != nil else {
      return
    }
    onKey(.delete, nil)
    holds[touch]?.timer = after(Self.repeatEvery) { [weak self] in self?.keepDeleting(touch) }
  }

  private func cap(of key: Key) -> KeyCap? {
    layout.keys.firstIndex { $0.key == key }.map { caps[$0] }
  }

  private var ceiling: CGFloat { 1 - KeyStyle.bar }

  private func shown(_ letter: String) -> String {
    look.shift == .off ? letter : letter.uppercased()
  }

  private func after(_ seconds: TimeInterval, _ work: @escaping () -> Void) -> Timer {
    Timer.scheduledTimer(withTimeInterval: seconds, repeats: false) { _ in work() }
  }
}

struct KeyPad: UIViewRepresentable {
  @ObservedObject var typist: Typist
  let showsGlobe: Bool
  let onGlobe: (UIView, UIEvent) -> Void

  func makeUIView(context: Context) -> KeyPadView {
    KeyPadView(frame: .zero)
  }

  func updateUIView(_ pad: KeyPadView, context: Context) {
    pad.onKey = typist.press
    pad.onGlobe = onGlobe
    pad.onCursor = typist.moveCursor
    pad.show(
      plane: typist.plane,
      showsGlobe: showsGlobe,
      showsEmoji: typist.takesEmojis,
      look: KeyLook(shift: typist.shift, enter: typist.query == nil ? typist.enter : .line, dark: typist.dark)
    )
  }
}
