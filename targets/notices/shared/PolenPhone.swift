import CryptoKit
import Foundation

struct PolenPhone: Codable {
  private static let secret = PhoneSecret<PolenPhone>(service: "polen", flag: "polen-phone")

  let agreer: Data
  var service: String?
  var token: String?

  var key: Curve25519.KeyAgreement.PrivateKey? {
    try? Curve25519.KeyAgreement.PrivateKey(rawRepresentation: agreer)
  }

  static func read() -> PolenPhone? { secret.read() }

  static func ready() throws -> PolenPhone {
    if let phone = read(), phone.key != nil {
      return phone
    }
    let fresh = PolenPhone(agreer: Curve25519.KeyAgreement.PrivateKey().rawRepresentation)
    try secret.save(fresh)
    return fresh
  }

  static func link(_ token: String, to service: String) throws {
    var phone = try ready()
    phone.service = service
    phone.token = token
    try secret.save(phone)
  }

  static func drop(_ token: String) {
    guard var phone = read(), phone.token == token else {
      return
    }
    phone.token = nil
    try? secret.save(phone)
  }

  static func clear() {
    secret.clear()
    PolenShelf.clear()
  }
}
