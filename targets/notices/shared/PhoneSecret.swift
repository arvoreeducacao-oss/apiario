import Foundation
import Security

struct PhoneSecret<Value: Codable> {
  let service: String
  let flag: String

  private var store: UserDefaults? { UserDefaults(suiteName: AppSettings.group) }

  private var place: [CFString: Any] {
    [
      kSecClass: kSecClassGenericPassword,
      kSecAttrService: service,
      kSecAttrAccount: "identity",
      kSecAttrAccessGroup: AppSettings.group,
    ]
  }

  func read() -> Value? {
    guard store?.bool(forKey: flag) == true else {
      return nil
    }
    var found: CFTypeRef?
    let query = place.merging([kSecReturnData: true]) { $1 }
    guard
      SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess,
      let data = found as? Data
    else {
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
    store?.set(true, forKey: flag)
  }

  func clear() {
    SecItemDelete(place as CFDictionary)
    store?.removeObject(forKey: flag)
  }
}
