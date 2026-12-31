import ExpoModulesCore

public class WidgetDoor: ExpoAppDelegateSubscriber {
  static var waiting: String?
  static var onAsk: (() -> Void)?

  private static let asked = Notification.Name("apiario.widget.asked")
  private static let chat = "hive/open/"

  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    NotificationCenter.default.addObserver(forName: Self.asked, object: nil, queue: .main) { _ in Self.onAsk?() }
    return true
  }

  public func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    guard let asked = Self.read(url) else {
      return false
    }
    Self.keepOpened(asked)
    Self.waiting = asked
    Self.onAsk?()
    return true
  }

  static func take() -> String? {
    defer { waiting = nil }
    return waiting ?? SharedStore.takeAsked()
  }

  private static func keepOpened(_ asked: String) {
    if asked.hasPrefix(chat) {
      SharedStore.openedChat(String(asked.dropFirst(chat.count)))
    }
  }

  private static func read(_ url: URL) -> String? {
    guard
      let address = URLComponents(url: url, resolvingAgainstBaseURL: false),
      address.scheme == AppSettings.scheme,
      address.host == "widget",
      let key = address.queryItems?.first(where: { $0.name == "key" })?.value,
      key == SharedStore.doorKey()
    else {
      return nil
    }
    return String(address.path.dropFirst())
  }
}
