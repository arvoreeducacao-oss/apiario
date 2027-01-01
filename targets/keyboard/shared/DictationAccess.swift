import Foundation

struct DictationAccess: Codable {
  let site: URL
  let token: String
}

enum DictationStore {
  static let access = PhoneSecret<DictationAccess>(service: "dictation", flag: "dictation-ready")

  private static let openAccess = "dictation-open-access"
  private static var store: UserDefaults? { UserDefaults(suiteName: AppSettings.group) }

  static var hasOpenAccess: Bool {
    get { store?.bool(forKey: openAccess) ?? false }
    set { store?.set(newValue, forKey: openAccess) }
  }
}
