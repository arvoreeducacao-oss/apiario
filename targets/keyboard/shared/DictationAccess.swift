import Foundation
import Security

struct DictationAccess: Codable {
  let site: URL
  let token: String
}

enum DictationStore {
  static let access = SharedSecret<DictationAccess>(name: "access")
  private static let openAccess = SharedSecret<Bool>(name: "open-access")

  static var hasOpenAccess: Bool {
    get { openAccess.read() ?? false }
    set { try? openAccess.save(newValue) }
  }

  static func forget() {
    access.clear()
    openAccess.clear()
  }
}

struct SharedSecret<Value: Codable> {
  let name: String

  private var place: [CFString: Any] {
    [
      kSecClass: kSecClassGenericPassword,
      kSecAttrService: "dictation",
      kSecAttrAccount: name,
      kSecAttrAccessGroup: AppSettings.keyboardKeychain,
    ]
  }

  func read() -> Value? {
    var found: CFTypeRef?
    let query = place.merging([kSecReturnData: true]) { $1 }
    guard SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess, let data = found as? Data else {
      return nil
    }
    return try? JSONDecoder().decode(Value.self, from: data)
  }

  func save(_ value: Value) throws {
    clear()
    let item = place.merging([
      kSecValueData: try JSONEncoder().encode(value),
      kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
    ]) { $1 }
    let status = SecItemAdd(item as CFDictionary, nil)
    guard status == errSecSuccess else {
      throw NSError(domain: NSOSStatusErrorDomain, code: Int(status))
    }
  }

  func clear() {
    SecItemDelete(place as CFDictionary)
  }
}
