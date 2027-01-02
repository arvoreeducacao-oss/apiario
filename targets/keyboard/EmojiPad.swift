import SwiftUI
import UIKit

final class EmojiPadView: UIView {
  private static let holdDelay = 0.35
  private static let repeatDelay = 0.4
  private static let repeatEvery = 0.08
  private static let reach: CGFloat = KeyStyle.isNewest ? 80.8 : 68
  private static let ceiling: CGFloat = KeyStyle.isNewest ? 6 - EmojiSearch.height : 1

  var onEmoji: (String) -> Void = { _ in }
  var onLetters: () -> Void = {}
  var onDelete: () -> Void = {}

  private let memory: EmojiMemory
  private let groups: [EmojiGroup]
  private let colors: KeyColors
  private let dark: Bool
  private let shelf = EmojiShelf()
  private lazy var list = UICollectionView(frame: .zero, collectionViewLayout: shelf)
  private let letters = UIButton(type: .system)
  private let erase = UIButton(type: .system)
  private let spot = UIView()
  private var tabs: [UIButton] = []
  private var tones: (emoji: Emoji, view: AlternatesView)?
  private var timer: Timer?

  init(memory: EmojiMemory, dark: Bool) {
    self.memory = memory
    self.dark = dark
    colors = KeyColors(dark: dark)
    let recent = memory.recent
    groups = (recent.isEmpty ? [] : [.recent(recent)]) + EmojiGroup.all
    super.init(frame: .zero)
    fillList()
    fillFoot()
  }

  required init?(coder: NSCoder) { nil }

  override func layoutSubviews() {
    super.layoutSubviews()
    let foot = bounds.height - EmojiShelf.foot
    let middle = bounds.height - (KeyStyle.isNewest ? 21.9 : 21.3)
    list.frame = CGRect(x: 0, y: 0, width: bounds.width, height: foot)
    letters.frame = CGRect(x: KeyStyle.isNewest ? 5.6 : 2.2, y: KeyStyle.isNewest ? foot - 2 : foot, width: 51, height: EmojiShelf.foot)
    erase.frame = CGRect(x: bounds.width - (KeyStyle.isNewest ? 53.6 : 51), y: foot, width: 51, height: EmojiShelf.foot)
    let step = (bounds.width - 2 * Self.reach) / CGFloat(max(tabs.count - 1, 1))
    for (index, tab) in tabs.enumerated() {
      tab.bounds = CGRect(x: 0, y: 0, width: step, height: EmojiShelf.foot)
      tab.center = CGPoint(x: Self.reach + CGFloat(index) * step, y: middle)
    }
    markTab()
  }

  private func fillList() {
    list.backgroundColor = .clear
    list.showsHorizontalScrollIndicator = false
    list.contentInsetAdjustmentBehavior = .never
    if #available(iOS 26, *) {
      for edge in [list.topEdgeEffect, list.leftEdgeEffect, list.bottomEdgeEffect, list.rightEdgeEffect] { edge.isHidden = true }
    }
    list.dataSource = self
    list.delegate = self
    list.register(EmojiCell.self, forCellWithReuseIdentifier: EmojiCell.id)
    list.register(
      EmojiTitle.self, forSupplementaryViewOfKind: UICollectionView.elementKindSectionHeader,
      withReuseIdentifier: EmojiTitle.id
    )
    let hold = UILongPressGestureRecognizer(target: self, action: #selector(holdEmoji))
    hold.minimumPressDuration = Self.holdDelay
    list.addGestureRecognizer(hold)
    addSubview(list)
  }

  private func fillFoot() {
    spot.bounds = CGRect(x: 0, y: 0, width: 30, height: 30)
    spot.layer.cornerRadius = 15
    spot.backgroundColor = dark ? UIColor(white: 1, alpha: KeyStyle.isNewest ? 0.127 : 0.22) : UIColor(red: 0.725, green: 0.749, blue: 0.784, alpha: 1)
    addSubview(spot)
    letters.setTitle("ABC", for: .normal)
    letters.titleLabel?.font = .systemFont(ofSize: KeyStyle.isNewest ? 14.5 : 15)
    letters.tintColor = colors.ink.withAlphaComponent(KeyStyle.isNewest ? 0.85 : 1)
    letters.accessibilityLabel = "Letras"
    letters.addAction(UIAction { [weak self] _ in self?.onLetters() }, for: .touchUpInside)
    addSubview(letters)
    erase.setImage(UIImage(systemName: "delete.left", withConfiguration: UIImage.SymbolConfiguration(pointSize: KeyStyle.isNewest ? 15.9 : 16.5)), for: .normal)
    erase.tintColor = colors.ink.withAlphaComponent(KeyStyle.isNewest ? 0.72 : 1)
    erase.accessibilityLabel = "Apagar"
    erase.addAction(UIAction { [weak self] _ in self?.startErasing() }, for: .touchDown)
    erase.addAction(UIAction { [weak self] _ in self?.timer?.invalidate() }, for: [.touchUpInside, .touchUpOutside, .touchCancel])
    addSubview(erase)
    tabs = groups.enumerated().map { index, group in
      let tab = UIButton(type: .system)
      tab.setImage(group.image(dark: dark), for: .normal)
      tab.overrideUserInterfaceStyle = .light
      tab.accessibilityLabel = group.name
      tab.addAction(UIAction { [weak self] _ in self?.open(index) }, for: .touchUpInside)
      addSubview(tab)
      return tab
    }
  }

  private func open(_ section: Int) {
    UIDevice.current.playInputClick()
    list.setContentOffset(CGPoint(x: shelf.start(of: section), y: 0), animated: false)
    markTab(section)
  }

  private func markTab(_ section: Int? = nil) {
    let current = section ?? shelf.section(at: list.contentOffset.x)
    for (index, tab) in tabs.enumerated() {
      let isCurrent = index == current
      tab.tintColor = colors.ink.withAlphaComponent(isCurrent || KeyStyle.isNewest ? 1 : 0.55)
      tab.accessibilityTraits = isCurrent ? [.button, .selected] : .button
      if isCurrent { spot.center = tab.center }
    }
  }

  private func startErasing() {
    UIDevice.current.playInputClick()
    onDelete()
    timer?.invalidate()
    timer = .scheduledTimer(withTimeInterval: Self.repeatDelay, repeats: false) { [weak self] _ in self?.keepErasing() }
  }

  private func keepErasing() {
    timer = .scheduledTimer(withTimeInterval: Self.repeatEvery, repeats: true) { [weak self] timer in
      if let self { onDelete() } else { timer.invalidate() }
    }
  }

  private func write(_ emoji: String) {
    memory.keep(emoji)
    onEmoji(emoji)
  }

  @objc private func holdEmoji(_ hold: UILongPressGestureRecognizer) {
    switch hold.state {
    case .began: offerTones(at: hold.location(in: list))
    case .changed: tones?.view.choose(at: hold.location(in: self).x)
    case .ended: takeTone()
    default: dropTones()
    }
  }

  private func offerTones(at point: CGPoint) {
    guard let path = list.indexPathForItem(at: point), let cell = list.cellForItem(at: path) else {
      return
    }
    let emoji = groups[path.section].emojis[path.item]
    guard emoji.hasTones else {
      return
    }
    let view = AlternatesView(
      emoji.options, over: convert(cell.frame, from: list), width: bounds.width, ceiling: Self.ceiling, dark: dark, size: 30
    )
    addSubview(view)
    tones = (emoji, view)
  }

  private func takeTone() {
    guard let (emoji, view) = tones else {
      return
    }
    let toned = emoji.options[view.chosen]
    memory.prefer(toned, for: emoji)
    dropTones()
    list.reloadItems(at: list.indexPathsForVisibleItems)
    write(toned)
  }

  private func dropTones() {
    tones?.view.removeFromSuperview()
    tones = nil
  }
}

extension EmojiPadView: UICollectionViewDataSource, UICollectionViewDelegate {
  func numberOfSections(in list: UICollectionView) -> Int { groups.count }

  func collectionView(_ list: UICollectionView, numberOfItemsInSection section: Int) -> Int {
    groups[section].emojis.count
  }

  func collectionView(_ list: UICollectionView, cellForItemAt path: IndexPath) -> UICollectionViewCell {
    let cell = list.dequeueReusableCell(withReuseIdentifier: EmojiCell.id, for: path)
    (cell as? EmojiCell)?.show(memory.shown(groups[path.section].emojis[path.item]), pressed: colors.pressed)
    return cell
  }

  func collectionView(
    _ list: UICollectionView, viewForSupplementaryElementOfKind kind: String, at path: IndexPath
  ) -> UICollectionReusableView {
    let title = list.dequeueReusableSupplementaryView(ofKind: kind, withReuseIdentifier: EmojiTitle.id, for: path)
    (title as? EmojiTitle)?.show(groups[path.section].name, ink: colors.ink)
    return title
  }

  func collectionView(_ list: UICollectionView, didSelectItemAt path: IndexPath) {
    list.deselectItem(at: path, animated: true)
    UIDevice.current.playInputClick()
    write(memory.shown(groups[path.section].emojis[path.item]))
  }

  func scrollViewDidScroll(_ scroll: UIScrollView) {
    if scroll.isTracking || scroll.isDecelerating { markTab() }
  }
}

private final class EmojiCell: UICollectionViewCell {
  static let id = "emoji"

  private let label = UILabel()

  override init(frame: CGRect) {
    super.init(frame: frame)
    label.font = .systemFont(ofSize: KeyStyle.isNewest ? 38 : 32)
    label.textAlignment = .center
    label.adjustsFontSizeToFitWidth = true
    label.frame = contentView.bounds
    label.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    contentView.addSubview(label)
    let pressed = UIView()
    pressed.layer.cornerRadius = 8.5
    pressed.layer.cornerCurve = .continuous
    selectedBackgroundView = pressed
    isAccessibilityElement = true
    accessibilityTraits = .keyboardKey
  }

  required init?(coder: NSCoder) { nil }

  func show(_ emoji: String, pressed: UIColor) {
    label.text = emoji
    accessibilityLabel = emoji
    selectedBackgroundView?.backgroundColor = pressed
  }
}

private final class EmojiTitle: UICollectionReusableView {
  static let id = "title"

  private let label = UILabel()

  override init(frame: CGRect) {
    super.init(frame: frame)
    label.font = .systemFont(ofSize: 12, weight: .semibold)
    addSubview(label)
  }

  required init?(coder: NSCoder) { nil }

  override func layoutSubviews() {
    super.layoutSubviews()
    label.frame = CGRect(x: 0, y: 7, width: bounds.width, height: 15)
  }

  func show(_ name: String, ink: UIColor) {
    label.text = name.uppercased()
    label.accessibilityLabel = name
    label.accessibilityTraits = .header
    label.textColor = ink.withAlphaComponent(0.3)
  }
}

struct EmojiPad: UIViewRepresentable {
  @ObservedObject var typist: Typist

  func makeUIView(context: Context) -> EmojiPadView {
    let pad = EmojiPadView(memory: typist.emojis, dark: typist.dark)
    pad.onEmoji = typist.write(emoji:)
    pad.onLetters = { [weak typist] in typist?.press(.plane(.letters)) }
    pad.onDelete = { [weak typist] in typist?.press(.delete) }
    return pad
  }

  func updateUIView(_ pad: EmojiPadView, context: Context) {}
}
