import CryptoKit
import Foundation

enum HiveCardKey {
  private static let file = FileManager.default
    .containerURL(forSecurityApplicationGroupIdentifier: AppSettings.group)?
    .appendingPathComponent("hive-card-key")

  static func read() -> Curve25519.KeyAgreement.PrivateKey? {
    guard let file, let raw = try? Data(contentsOf: file) else {
      return nil
    }
    return try? Curve25519.KeyAgreement.PrivateKey(rawRepresentation: raw)
  }

  static func ready() -> Curve25519.KeyAgreement.PrivateKey? {
    if let key = read() {
      return key
    }
    guard var file else {
      return nil
    }
    let key = Curve25519.KeyAgreement.PrivateKey()
    do {
      try key.rawRepresentation.write(
        to: file,
        options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]
      )
      var here = URLResourceValues()
      here.isExcludedFromBackup = true
      try file.setResourceValues(here)
      return key
    } catch {
      return nil
    }
  }

  static func clear() {
    if let file {
      try? FileManager.default.removeItem(at: file)
    }
  }
}
