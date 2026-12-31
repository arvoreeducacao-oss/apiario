import UIKit
import WebKit

final class Cover {
  static let shared = Cover()

  var onAway: (() -> Void)?
  var onBack: (() -> Void)?

  private var watching = false
  private var away = false
  private var holding = false
  private var window: UIWindow?
  private weak var curtain: UIView?
  private var putAway: [UIView] = []

  func watch() {
    guard !watching else {
      return
    }
    watching = true
    let center = NotificationCenter.default
    center.addObserver(self, selector: #selector(leaving), name: UIApplication.willResignActiveNotification, object: nil)
    center.addObserver(self, selector: #selector(left), name: UIApplication.didEnterBackgroundNotification, object: nil)
    center.addObserver(self, selector: #selector(back), name: UIApplication.didBecomeActiveNotification, object: nil)
    center.addObserver(self, selector: #selector(windowShown), name: UIWindow.didBecomeVisibleNotification, object: nil)
  }

  func curtainShown(_ view: UIView) {
    curtain = view
    holding = true
    putAwayDialogs()
    if !away {
      lift()
    }
  }

  func curtainGone(_ view: UIView) {
    if curtain === view {
      curtain = nil
    }
  }

  func lift() {
    window?.isHidden = true
    window = nil
  }

  func bringBack() {
    holding = false
    putAway.forEach { $0.isHidden = false }
    putAway = []
  }

  @objc private func leaving() {
    if curtain == nil {
      raise()
    }
  }

  @objc private func left() {
    away = true
    holding = true
    raise()
    closeFullScreenMedia()
    putAwayDialogs()
    onAway?()
  }

  @objc private func back() {
    guard away else {
      lift()
      return
    }
    away = false
    onBack?()
    if curtain != nil {
      lift()
    }
  }

  @objc private func windowShown() {
    DispatchQueue.main.async { [weak self] in
      if let self, self.holding {
        self.putAwayDialogs()
      }
    }
  }

  private var scenes: [UIWindowScene] {
    UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
  }

  private func raise() {
    guard window == nil, let scene = scenes.first else {
      return
    }
    let sheet = UIWindow(windowScene: scene)
    sheet.windowLevel = .alert + 1
    sheet.rootViewController = CoverController()
    sheet.isHidden = false
    window = sheet
  }

  private func putAwayDialogs() {
    for candidate in scenes.flatMap(\.windows) where candidate !== window {
      guard let dialog = candidate.rootViewController?.presentedViewController else {
        continue
      }
      if candidate.windowLevel > .normal {
        putAway(candidate)
        continue
      }
      candidate.endEditing(true)
      for shown in sequence(first: dialog, next: \.presentedViewController) {
        shown.presentationController?.containerView.map(putAway)
      }
    }
  }

  private func putAway(_ view: UIView) {
    if !view.isHidden {
      view.isHidden = true
      putAway.append(view)
    }
  }

  private func closeFullScreenMedia() {
    scenes.flatMap(\.windows).forEach(closeFullScreenMedia(in:))
  }

  private func closeFullScreenMedia(in view: UIView) {
    if let page = view as? WKWebView {
      page.closeAllMediaPresentations(completionHandler: nil)
      return
    }
    view.subviews.forEach(closeFullScreenMedia(in:))
  }
}

private final class CoverController: UIViewController {
  override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = UIColor(red: 11 / 255, green: 7 / 255, blue: 5 / 255, alpha: 1)
  }
}
