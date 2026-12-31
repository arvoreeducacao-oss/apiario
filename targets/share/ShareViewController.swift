import UIKit

@objc(ShareViewController)
final class ShareViewController: UIViewController {
  private let spinner = UIActivityIndicatorView(style: .large)
  private let message = UILabel()
  private let button = UIButton(type: .system)
  private var opensApp = false
  private var started = false

  override func viewDidLoad() {
    super.viewDidLoad()
    overrideUserInterfaceStyle = .dark
    view.backgroundColor = UIColor(red: 11 / 255, green: 7 / 255, blue: 5 / 255, alpha: 1)

    message.text = "Levando para o Pólen…"
    message.font = .preferredFont(forTextStyle: .headline)
    message.adjustsFontForContentSizeCategory = true
    message.textAlignment = .center
    message.numberOfLines = 0

    var look = UIButton.Configuration.filled()
    look.baseBackgroundColor = UIColor(red: 242 / 255, green: 181 / 255, blue: 51 / 255, alpha: 1)
    look.baseForegroundColor = .black
    look.cornerStyle = .capsule
    look.contentInsets = NSDirectionalEdgeInsets(top: 14, leading: 28, bottom: 14, trailing: 28)
    button.configuration = look
    button.isHidden = true
    button.addTarget(self, action: #selector(leave), for: .touchUpInside)

    let column = UIStackView(arrangedSubviews: [spinner, message, button])
    column.axis = .vertical
    column.alignment = .center
    column.spacing = 24
    column.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(column)
    NSLayoutConstraint.activate([
      column.centerYAnchor.constraint(equalTo: view.centerYAnchor),
      column.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 32),
      column.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -32),
    ])
    spinner.startAnimating()
  }

  override func viewDidAppear(_ animated: Bool) {
    super.viewDidAppear(animated)
    guard !started else {
      return
    }
    started = true
    let incoming = Incoming(extensionContext?.inputItems ?? [])
    Task {
      var outcome: Outcome?
      if let inbox = SharedInbox.ofApp {
        outcome = try? await incoming.keep(in: inbox)
      }
      finish(outcome)
    }
  }

  private func finish(_ outcome: Outcome?) {
    guard let outcome, outcome.kept || !outcome.tooLarge.isEmpty else {
      show("Não deu para ler o que você compartilhou. Tente de novo.", action: "Fechar")
      return
    }
    opensApp = outcome.kept
    if !outcome.tooLarge.isEmpty {
      show(
        "Passa de 30 MB e ficou de fora: \(outcome.tooLarge.joined(separator: ", ")).",
        action: outcome.kept ? "Continuar" : "Fechar"
      )
    } else if outcome.tooMany {
      show("O Pólen recebe até 10 arquivos por vez. Os outros ficaram de fora.", action: "Continuar")
    } else {
      leave()
    }
  }

  private func show(_ text: String, action: String) {
    spinner.stopAnimating()
    message.text = text
    button.configuration?.title = action
    button.isHidden = false
    UIAccessibility.post(notification: .screenChanged, argument: message)
  }

  @objc private func leave() {
    guard opensApp else {
      close()
      return
    }
    opensApp = false
    guard let app = application(), let door = URL(string: "\(AppSettings.scheme)://share") else {
      show("Abra o Apiário para continuar no Pólen.", action: "Fechar")
      return
    }
    app.open(door, options: [:]) { [weak self] opened in
      if opened {
        self?.close()
      } else {
        self?.show("Abra o Apiário para continuar no Pólen.", action: "Fechar")
      }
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

  private func close() {
    extensionContext?.completeRequest(returningItems: nil)
  }
}
