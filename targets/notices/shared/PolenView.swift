import CryptoKit
import Foundation

struct PolenContent: Decodable {
  enum State: String, Decodable {
    case active
    case stopped
  }

  let id: String
  let title: String
  let state: State
  let view: PolenView?

  static func open(_ box: SealedKey, of id: String, with key: Curve25519.KeyAgreement.PrivateKey) throws -> PolenContent {
    let plain = try HiveCrypto.unseal(box, agreer: key, info: Data("phone-widget-v1".utf8), bound: Data(id.utf8))
    return try reader.decode(PolenContent.self, from: plain)
  }

  static func all(_ plain: Data) throws -> [PolenContent] { try reader.decode([PolenContent].self, from: plain) }

  private static let reader: JSONDecoder = {
    let reader = JSONDecoder()
    reader.dateDecodingStrategy = .custom { decoder in
      let text = try decoder.singleValueContainer().decode(String.self)
      let exact = ISO8601DateFormatter()
      exact.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
      guard let date = exact.date(from: text) ?? ISO8601DateFormatter().date(from: text) else {
        throw HiveRefusal(status: 422)
      }
      return date
    }
    return reader
  }()
}

struct PolenView: Decodable {
  struct Faces: Decodable {
    let small: [PolenPiece]
    let medium: [PolenPiece]
    let large: [PolenPiece]
  }

  let title: String
  let note: String?
  let link: String?
  let readAt: Date
  let faces: Faces
}

enum PolenPiece: Decodable {
  enum Tone: String, Decodable {
    case strong
    case plain
    case muted
  }

  struct Bar: Decodable {
    let label: String
    let value: String
    let share: Double
    let marked: Bool
  }

  struct Ring: Decodable {
    let share: Double
    let center: String
    let label: String?
  }

  struct Slice: Decodable {
    let label: String
    let value: String
    let share: Double
  }

  struct Button: Decodable {
    let label: String
    let link: String
  }

  struct Next: Decodable {
    let lead: String?
    let title: String
    let detail: String?
    let button: Button?
  }

  struct Row: Decodable {
    let lead: String?
    let title: String
    let detail: String?
    let link: String?
  }

  case text(String, Tone)
  case number(String, label: String?)
  case progress(Double)
  case ring(Ring)
  case split([Slice])
  case bars([Bar])
  case next(Next)
  case list([Row])
  case button(Button)
  case unknown

  private enum Field: String, CodingKey {
    case type
    case text
    case tone
    case value
    case label
    case share
    case slices
    case bars
    case rows
  }

  init(from decoder: Decoder) throws {
    let fields = try decoder.container(keyedBy: Field.self)
    switch try fields.decode(String.self, forKey: .type) {
    case "text":
      self = .text(try fields.decode(String.self, forKey: .text), try fields.decode(Tone.self, forKey: .tone))
    case "number":
      self = .number(
        try fields.decode(String.self, forKey: .value),
        label: try fields.decodeIfPresent(String.self, forKey: .label)
      )
    case "progress":
      self = .progress(try fields.decode(Double.self, forKey: .share))
    case "ring":
      self = .ring(try Ring(from: decoder))
    case "split":
      self = .split(try fields.decode([Slice].self, forKey: .slices))
    case "bars":
      self = .bars(try fields.decode([Bar].self, forKey: .bars))
    case "next":
      self = .next(try Next(from: decoder))
    case "list":
      self = .list(try fields.decode([Row].self, forKey: .rows))
    case "button":
      self = .button(try Button(from: decoder))
    default:
      self = .unknown
    }
  }
}
