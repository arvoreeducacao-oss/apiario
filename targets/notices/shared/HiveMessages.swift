import Foundation

struct HiveQuestion: Codable {
  let id: String
  let text: String
  let options: [String]
  let answerable: Bool
}

extension HiveQuestion {
  private static let buzz = "buzz:"
  private static let call = "call:"

  var isAlert: Bool { Self.isAlert(id) }

  var call: String? { Self.call(id) }

  static func isAlert(_ id: String) -> Bool { id.hasPrefix(buzz) || id.hasPrefix(call) }

  static func call(_ id: String) -> String? {
    id.hasPrefix(call) ? id.split(separator: ":").last.map(String.init) : nil
  }
}

struct HiveCallLine {
  let text: String
  let answers: [String]
  let isSet: Bool

  func question(_ notice: String) -> HiveQuestion {
    HiveQuestion(id: notice, text: text, options: answers, answerable: true)
  }
}

extension HiveQuestion {
  private static let recommended = #"\s*\((recommended|recomendad[oa])\)"#

  static func option(_ option: String, recommendedAs word: String = "") -> String {
    option
      .replacingOccurrences(of: recommended, with: word, options: [.regularExpression, .caseInsensitive])
      .trimmingCharacters(in: .whitespacesAndNewlines)
  }
}

struct HivePlan: Codable {
  let at: Int
  let of: Int
}

struct SeatAnswer: Decodable {
  let keyId: String
  let lastSeq: Int?
  let wraps: [String: SealedKey]?
}

struct TitleAnswer: Decodable {
  let title: SealedText
}

struct SealedText: Decodable {
  let keyId: String
  let nonce: String
  let ct: String
}

struct BoardAnswer: Decodable {
  struct Host: Decodable {
    let kind: String
    let online: Bool
    let lastSeen: Double
  }

  struct Seat: Decodable {
    let id: String
    let title: SealedText?
    let parent: SealedText?
    let place: SealedText?
    let status: SealedText?
    let wraps: [String: SealedKey]
    let online: Bool
  }

  let hosts: [Host]
  let seats: [Seat]
}

struct HiveStatus: Decodable {
  private enum Field: CodingKey {
    case s, at, q, line, plan, seen
  }

  let s: String
  let at: Date
  let q: HiveQuestion?
  let line: String?
  let plan: HivePlan?
  let seen: Bool

  init(from decoder: Decoder) throws {
    let fields = try decoder.container(keyedBy: Field.self)
    s = try fields.decode(String.self, forKey: .s)
    at = Date(timeIntervalSince1970: try fields.decode(Double.self, forKey: .at) / 1000)
    q = try? fields.decode(HiveQuestion.self, forKey: .q)
    line = try? fields.decode(String.self, forKey: .line)
    plan = try? fields.decode(HivePlan.self, forKey: .plan)
    seen = (try? fields.decode(Bool.self, forKey: .seen)) ?? false
  }
}

struct EventsAnswer: Decodable {
  let events: [SealedEvent]
}

struct SealedEvent: Decodable {
  let seq: Int
  let keyId: String
  let nonce: String
  let ct: String
}

struct CallAnswer: Decodable {
  let event: SealedEvent
  let wrap: SealedKey?
}

struct IntentAnswer: Decodable {
  let n: Int
}

struct ClockAnswer: Decodable {
  let error: String
  let serverAt: Int
}

struct PairAnswer: Decodable {
  let paired: Bool
  let fingerprint: String
}

struct PairRequest: Encodable {
  let code: String
  let name: String
  let signer: String
  let agreer: String
  let client: Int
}

struct LiveTold: Encodable {
  let start: String?
  let card: String?
  let key: String?
  let app: String?
}

struct AnswerIntent: Encodable {
  let type = "answer"
  let id: String
  let answers: [String: String]
}

struct SayIntent: Encodable {
  let type = "say"
  let text: String
  let call: String?
}

struct CallIntent: Encodable {
  let type = "call"
  let id: String
  let ended: String
  let seconds: Int
  let set: Bool
  let line: String
}

struct IntentEntry: Encodable {
  let seat: String
  let lane = "intents"
  let seq: Int
  let keyId: String
  let nonce: String
  let ct: String
  let by: String
  let sig: String
}

struct HiveEvent: Decodable {
  struct Item: Decodable {
    struct Option: Decodable {
      let label: String
    }

    let question: String
    let multiSelect: Bool?
    let options: [Option]?
  }

  private enum Field: CodingKey {
    case type, subtype, id, n, ok, questions, text, answers, at, told
  }

  let type: String
  let subtype: String?
  let id: String?
  let n: Int?
  let ok: Bool
  let questions: [Item]
  let text: String
  let answers: [String]
  let at: Double?
  let told: String?

  init(from decoder: Decoder) throws {
    let fields = try decoder.container(keyedBy: Field.self)
    type = try fields.decode(String.self, forKey: .type)
    subtype = try? fields.decode(String.self, forKey: .subtype)
    id = try? fields.decode(String.self, forKey: .id)
    n = try? fields.decode(Int.self, forKey: .n)
    ok = (try? fields.decode(Bool.self, forKey: .ok)) ?? false
    questions = (try? fields.decode([Item].self, forKey: .questions)) ?? []
    text = (try? fields.decode(String.self, forKey: .text)) ?? ""
    answers = (try? fields.decode([String].self, forKey: .answers)) ?? []
    at = try? fields.decode(Double.self, forKey: .at)
    told = try? fields.decode(String.self, forKey: .told)
  }

  func buzz(_ notice: String) -> HiveQuestion? {
    text.isEmpty ? nil : HiveQuestion(id: notice, text: text, options: answers, answerable: true)
  }

  var hangsUp: Bool { type == "note" && subtype == "hung_up" }

  var line: HiveCallLine? {
    text.isEmpty ? nil : HiveCallLine(text: text, answers: answers, isSet: at != nil)
  }

  var question: HiveQuestion? {
    guard let id, let first = questions.first else {
      return nil
    }
    return HiveQuestion(
      id: id,
      text: first.question,
      options: (first.options ?? []).map(\.label).filter { !$0.isEmpty },
      answerable: questions.count == 1 && first.multiSelect != true
    )
  }
}
