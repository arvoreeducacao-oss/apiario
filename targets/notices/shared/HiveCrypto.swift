import CryptoKit
import Foundation

struct Sealed: Codable {
  let nonce: String
  let ct: String
}

struct SealedKey: Codable, Hashable {
  let epk: String
  let nonce: String
  let ct: String
}

enum HiveCrypto {
  static let sealInfo = Data("hive-seal-v1".utf8)

  static func random(_ size: Int) -> Data {
    SymmetricKey(size: SymmetricKeySize(bitCount: size * 8)).withUnsafeBytes { Data($0) }
  }

  static func encode(_ data: Data) -> String {
    data.base64EncodedString()
      .replacingOccurrences(of: "+", with: "-")
      .replacingOccurrences(of: "/", with: "_")
      .replacingOccurrences(of: "=", with: "")
  }

  static func decode(_ text: String) throws -> Data {
    let standard = text
      .replacingOccurrences(of: "-", with: "+")
      .replacingOccurrences(of: "_", with: "/")
    let padding = String(repeating: "=", count: (4 - standard.count % 4) % 4)
    guard let data = Data(base64Encoded: standard + padding) else {
      throw HiveRefusal(status: 400)
    }
    return data
  }

  static func hex(_ bytes: some Sequence<UInt8>) -> String {
    bytes.map { String(format: "%02x", $0) }.joined()
  }

  static func framed(_ fields: [Data]) -> Data {
    fields.reduce(into: Data()) { all, field in
      withUnsafeBytes(of: UInt32(field.count).bigEndian) { all.append(contentsOf: $0) }
      all.append(field)
    }
  }

  static func framed(_ fields: [String]) -> Data {
    framed(fields.map { Data($0.utf8) })
  }

  static func fingerprint(_ signer: Data) -> String {
    let digest = Data(SHA256.hash(data: framed([Data("ssh-ed25519".utf8), signer])))
    return "SHA256:" + digest.base64EncodedString().replacingOccurrences(of: "=", with: "")
  }

  static func encrypt(_ plain: Data, key: SymmetricKey, aad: String) throws -> Sealed {
    let box = try AES.GCM.seal(plain, using: key, authenticating: Data(aad.utf8))
    return Sealed(nonce: encode(Data(box.nonce)), ct: encode(box.ciphertext + box.tag))
  }

  static func decrypt(_ box: Sealed, key: SymmetricKey, aad: Data) throws -> Data {
    let sealed = try AES.GCM.SealedBox(combined: decode(box.nonce) + decode(box.ct))
    return try AES.GCM.open(sealed, using: key, authenticating: aad)
  }

  static func open(_ box: SealedKey, agreer: Curve25519.KeyAgreement.PrivateKey) throws -> SymmetricKey {
    try SymmetricKey(data: unseal(box, agreer: agreer))
  }

  static func unseal(
    _ box: SealedKey,
    agreer: Curve25519.KeyAgreement.PrivateKey,
    info: Data = sealInfo,
    bound: Data = Data()
  ) throws -> Data {
    let ephemeral = try decode(box.epk)
    let shared = try agreer.sharedSecretFromKeyAgreement(
      with: Curve25519.KeyAgreement.PublicKey(rawRepresentation: ephemeral)
    )
    let key = shared.hkdfDerivedSymmetricKey(
      using: SHA256.self,
      salt: ephemeral + agreer.publicKey.rawRepresentation,
      sharedInfo: info,
      outputByteCount: 32
    )
    return try decrypt(Sealed(nonce: box.nonce, ct: box.ct), key: key, aad: ephemeral + bound)
  }
}
