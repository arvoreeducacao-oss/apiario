import Foundation

enum AppSettings {
  static let group = "group.\(app.bundleIdentifier ?? "")"
  static let scheme = value("scheme")
  static let notices = value("notices")
  static let keyboardKeychain = value("keyboardKeychain")
  static let tools = value("tools").split(separator: " ").map(String.init)

  private static let app: Bundle = {
    let own = Bundle.main.bundleURL
    guard own.pathExtension == "appex" else {
      return .main
    }
    return Bundle(url: own.deletingLastPathComponent().deletingLastPathComponent()) ?? .main
  }()

  private static func value(_ name: String) -> String {
    let settings = app.object(forInfoDictionaryKey: "Apiario") as? [String: String]
    return settings?[name] ?? ""
  }
}
