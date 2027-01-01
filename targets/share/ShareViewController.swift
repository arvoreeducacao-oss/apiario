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
  private var started = false

  override func viewDidLoad() {
    super.viewDidLoad()
    overrideUserInterfaceStyle = .dark
    view.backgroundColor = UIColor(Look.card)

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
  }

  override func viewDidAppear(_ animated: Bool) {
    super.viewDidAppear(animated)
    guard !started else {
      return
    }
    started = true
    UIAccessibility.post(notification: .screenChanged, argument: nil)
    Task { await model.start() }
  }

  override func viewDidDisappear(_ animated: Bool) {
    super.viewDidDisappear(animated)
    model.cancel()
  }

  private func openApp() async -> Bool {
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
