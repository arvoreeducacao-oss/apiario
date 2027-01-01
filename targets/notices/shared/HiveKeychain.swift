import Foundation

enum HiveKeychain {
  private static let store = UserDefaults(suiteName: AppSettings.group)
  private static let lastSeq = "hive-last-seq"
  private static let secret = PhoneSecret<HiveIdentity>(service: "hive", flag: "hive-paired")

  static func read() -> HiveIdentity? { secret.read() }

  static func save(_ identity: HiveIdentity) throws {
    clear()
    try secret.save(identity)
  }

  static func clear() {
    secret.clear()
    HiveKept.clear()
    CardKey.hive.clear()
  }

  @MainActor
  static func nextSeq() -> Int {
    let next = max(Int(Date().timeIntervalSince1970 * 1000), (store?.integer(forKey: lastSeq) ?? 0) + 1)
    store?.set(next, forKey: lastSeq)
    return next
  }
}
