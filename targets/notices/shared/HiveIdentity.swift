import CryptoKit
import Foundation

struct HiveIdentity: Codable {
  let host: String
  let audience: String
  let signer: Data
  let agreer: Data
}

struct HiveRefusal: Error {
  let status: Int
}
