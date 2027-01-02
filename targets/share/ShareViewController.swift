import Intents
import SwiftUI
import UIKit

@objc(ShareViewController)
final class ShareViewController: UIViewController {
  private lazy var model = ShareModel(
    Incoming(extensionContext?.inputItems ?? []),
    suggested: (extensionContext?.intent as? INSendMessageIntent).flatMap(TalkDoor.talk),
    openApp: { [weak self] in await self?.openApp() ?? false },
    close: { [weak self] in self?.extensionContext?.completeRequest(returningItems: nil) }
  )
  private var appeared = false
  private var waiting: [CheckedContinuation<Void, Never>] = []

  override func viewDidLoad() {
    super.viewDidLoad()
    overrideUserInterfaceStyle = .dark
    view.backgroundColor = .clear

    let sheet = UIHostingController(rootView: ShareSheet(model: model))
    sheet.view.backgroundColor = .clear
    sheet.view.translatesAutoresizingMaskIntoConstraints = false
    addChild(sheet)
    view.addSubview(sheet.view)
    NSLayoutConstraint.activate([
      sheet.view.topAnchor.constraint(equalTo: view.topAnchor),
      sheet.view.bottomAnchor.constraint(equalTo: view.bottomAnchor),
      sheet.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
      sheet.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
    ])
    sheet.didMove(toParent: self)
    Task { await model.start() }
    Task { await model.showIfSlow() }
  }

  override func viewDidAppear(_ animated: Bool) {
    super.viewDidAppear(animated)
    guard !appeared else {
      return
    }
    appeared = true
    if model.shows {
      UIAccessibility.post(notification: .screenChanged, argument: nil)
    }
    waiting.forEach { $0.resume() }
    waiting = []
  }

  override func viewDidDisappear(_ animated: Bool) {
    super.viewDidDisappear(animated)
    model.cancel()
  }

  private func onScreen() async {
    guard !appeared else {
      return
    }
    await withCheckedContinuation { waiting.append($0) }
  }

  private func openApp() async -> Bool {
    await onScreen()
    guard let app = application(), let door = URL(string: "\(AppSettings.scheme)://share") else {
      return false
    }
    return await withCheckedContinuation { done in
      app.open(door, options: [:]) { done.resume(returning: $0) }
    }
  }

  private func application() -> UIApplication? {
    var responder: UIResponder? = self
    while let current = responder {
      if let application = current as? UIApplication {
        return application
      }
      responder = current.next
    }
    return nil
  }
}
