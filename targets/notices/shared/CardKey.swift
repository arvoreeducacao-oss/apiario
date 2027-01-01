import CryptoKit
import Foundation

struct CardKey {
  static let hive = CardKey(name: "hive-card-key")
  static let tools = CardKey(name: "tool-card-key")

  private let file: URL?

  private init(name: String) {
    file = FileManager.default
      .containerURL(forSecurityApplicationGroupIdentifier: AppSettings.group)?
      .appendingPathComponent(name)
  }

  func read() -> Curve25519.KeyAgreement.PrivateKey? {
    guard let file, let raw = try? Data(contentsOf: file) else {
      return nil
    }
    return try? Curve25519.KeyAgreement.PrivateKey(rawRepresentation: raw)
  }

  func ready() -> Curve25519.KeyAgreement.PrivateKey? {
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

  func clear() {
    if let file {
      try? FileManager.default.removeItem(at: file)
    }
  }
}
