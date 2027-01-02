import Combine
import SwiftUI
import UIKit
import os

final class ClickingInputView: UIInputView, UIInputViewAudioFeedback {
  var enableInputClicksWhenVisible: Bool { true }
}

final class KeyboardViewController: UIInputViewController {
  private static let touchable = UIColor(white: 0.5, alpha: 0.01)

  private lazy var typist = Typist { [unowned self] in textDocumentProxy }
  private lazy var dictation = Dictation(
    hasOpenAccess: { [unowned self] in hasFullAccess },
    write: { [unowned self] in typist.write($0) }
  )
  private var height: NSLayoutConstraint?
  private var emojiWatch: AnyCancellable?
  private var extra: CGFloat = 0
  private var host: UIHostingController<KeyboardView>?

  override func loadView() {
    let keys = ClickingInputView(frame: .zero, inputViewStyle: .keyboard)
    keys.allowsSelfSizing = Bundle.main.object(forInfoDictionaryKey: "LabFixed") == nil
    inputView = keys
  }

  override func viewDidLoad() {
    super.viewDidLoad()
    hasDictationKey = Bundle.main.object(forInfoDictionaryKey: "LabMute") == nil
    let host = UIHostingController(rootView: content(showsGlobe: false))
    host.view.backgroundColor = Self.touchable
    host.safeAreaRegions = []
    host.view.translatesAutoresizingMaskIntoConstraints = false
    addChild(host)
    view.addSubview(host.view)
    let height = view.heightAnchor.constraint(equalToConstant: KeyStyle.bar + KeyStyle.height(width: 402, isShort: false))
    height.priority = .init(999)
    NSLayoutConstraint.activate([
      host.view.topAnchor.constraint(equalTo: view.topAnchor),
      host.view.bottomAnchor.constraint(equalTo: view.bottomAnchor),
      host.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
      host.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
      height,
    ])
    host.didMove(toParent: self)
    requestSupplementaryLexicon { [weak self] lexicon in
      DispatchQueue.main.async { self?.typist.learn(lexicon) }
    }
    self.host = host
    self.height = height
    emojiWatch = typist.$isPickingEmoji.removeDuplicates().sink { [weak self] picks in
      self?.extra = picks ? KeyStyle.emojiExtra : 0
      self?.fit()
    }
  }

  override func viewWillAppear(_ animated: Bool) {
    super.viewWillAppear(animated)
    room("will")
    DictationStore.hasOpenAccess = hasFullAccess
    host?.rootView = content(showsGlobe: needsInputModeSwitchKey)
    typist.refresh(style: traitCollection.userInterfaceStyle)
  }

  override func viewDidAppear(_ animated: Bool) {
    super.viewDidAppear(animated)
    room("did")
    for after in [0.3, 1.5] { DispatchQueue.main.asyncAfter(deadline: .now() + after) { [weak self] in self?.room("after \(after)") } }
    dictation.settle(in: view)
  }

  override func viewWillLayoutSubviews() {
    super.viewWillLayoutSubviews()
    room("layout")
    fit()
  }

  private func room(_ when: String) {
    var chain: [String] = []
    var at: UIView? = view
    while let now = at {
      chain.append(String(format: "%@ %.1f+%.1f", String(describing: type(of: now)), now.frame.minY, now.bounds.height))
      at = now.superview
    }
    let text = "ROOM \(when) const=\(height?.constant ?? 0) safe=\(view.safeAreaInsets.top)/\(view.safeAreaInsets.bottom) screen=\(view.window?.screen.bounds.height ?? 0) modes=\(UITextInputMode.activeInputModes.count) primary=\(primaryLanguage ?? "-") auto=\(textDocumentProxy.autocorrectionType?.rawValue ?? -1) type=\(textDocumentProxy.keyboardType?.rawValue ?? -1) | " + chain.joined(separator: " < ")
    Logger(subsystem: "northwind.lab", category: "room").notice("\(text, privacy: .public)")
  }

  private func fit() {
    let isShort = traitCollection.verticalSizeClass == .compact
    let next = KeyStyle.bar + KeyStyle.height(width: view.bounds.width, isShort: isShort) + extra
    if height?.constant != next { height?.constant = next }
  }

  override func viewWillDisappear(_ animated: Bool) {
    super.viewWillDisappear(animated)
    typist.leaveSearch()
    dictation.leave()
  }

  override func textDidChange(_ textInput: (any UITextInput)?) {
    super.textDidChange(textInput)
    typist.refresh(style: traitCollection.userInterfaceStyle)
  }

  override func traitCollectionDidChange(_ previous: UITraitCollection?) {
    super.traitCollectionDidChange(previous)
    typist.refresh(style: traitCollection.userInterfaceStyle)
  }

  private func content(showsGlobe: Bool) -> KeyboardView {
    KeyboardView(dictation: dictation, typist: typist, showsGlobe: showsGlobe) { [weak self] view, event in
      self?.handleInputModeList(from: view, with: event)
    }
  }
}
