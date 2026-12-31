import CryptoKit
import Foundation

struct HiveSeat {
  let id: String
  let title: String
  let keyId: String
  let keys: [String: SymmetricKey]
  let lastSeq: Int
}

final class HiveDevice {
  private static let client = 1
  private static let eventsRead = 80

  private let identity: HiveIdentity
  private let base: String
  private let signer: Curve25519.Signing.PrivateKey
  private let agreer: Curve25519.KeyAgreement.PrivateKey
  private let fingerprint: String
  private var clockOffset = 0

  init(_ identity: HiveIdentity, base: String? = nil) throws {
    self.identity = identity
    self.base = base ?? Self.base(identity.host)
    signer = try Curve25519.Signing.PrivateKey(rawRepresentation: identity.signer)
    agreer = try Curve25519.KeyAgreement.PrivateKey(rawRepresentation: identity.agreer)
    fingerprint = HiveCrypto.fingerprint(signer.publicKey.rawRepresentation)
  }

  static func pair(host: String, code: String, name: String, base: String? = nil) async throws -> HiveIdentity {
    let signer = Curve25519.Signing.PrivateKey()
    let agreer = Curve25519.KeyAgreement.PrivateKey()
    let asked = PairRequest(
      code: code,
      name: name,
      signer: HiveCrypto.encode(signer.publicKey.rawRepresentation),
      agreer: HiveCrypto.encode(agreer.publicKey.rawRepresentation),
      client: client
    )
    let (status, answer) = try await HiveHttp.send(
      (base ?? Self.base(host)) + "/pair",
      method: "POST",
      body: JSONEncoder().encode(asked)
    )
    guard status == 200, let pairing = try? read(PairAnswer.self, answer), pairing.paired else {
      throw HiveRefusal(status: status)
    }
    return HiveIdentity(
      host: host,
      audience: pairing.fingerprint,
      signer: signer.rawRepresentation,
      agreer: agreer.rawRepresentation
    )
  }

  func seat(_ id: String) async throws -> HiveSeat {
    guard id.range(of: "^[A-Za-z0-9._-]{1,120}$", options: .regularExpression) != nil else {
      throw HiveRefusal(status: 400)
    }
    let answer = try await call("GET", "/seats/\(id)")
    let seat = try Self.read(SeatAnswer.self, answer)
    let keys = (seat.wraps ?? [:]).compactMapValues { try? HiveCrypto.open($0, agreer: agreer) }
    return HiveSeat(
      id: id,
      title: open(try? Self.read(TitleAnswer.self, answer).title, id, "title", keys) ?? id,
      keyId: seat.keyId,
      keys: keys,
      lastSeq: seat.lastSeq ?? 0
    )
  }

  func board() async throws -> HiveBoard {
    let answer = try Self.read(BoardAnswer.self, try await call("GET", "/board"))
    let rows = answer.seats.map { seat in
      let keys = seat.wraps.compactMapValues { try? HiveCrypto.open($0, agreer: agreer) }
      let status = open(seat.status, seat.id, "status", keys)
      return HiveRow(
        seat: seat.id,
        title: open(seat.title, seat.id, "title", keys) ?? seat.id,
        parent: open(seat.parent, seat.id, "parent", keys) ?? "",
        place: HiveRow.Place(seat.place.map { open($0, seat.id, "place", keys) ?? "" }),
        online: seat.online,
        status: status.flatMap { try? Self.read(HiveStatus.self, Data($0.utf8)) }
      )
    }
    let computers = answer.hosts.filter { $0.kind == "mac" }
    let gone = !computers.isEmpty && !computers.contains(where: \.online)
    let seen = computers.map(\.lastSeen).max() ?? 0
    return HiveBoard(rows, computerSeen: gone ? Date(timeIntervalSince1970: seen / 1000) : nil)
  }

  func openQuestion(_ seat: HiveSeat) async throws -> HiveQuestion? {
    var open: HiveEvent?
    for event in try await events(seat, from: max(0, seat.lastSeq - Self.eventsRead)) {
      if event.type == "question" {
        open = event
      } else if event.type == "question-closed", event.id == open?.id {
        open = nil
      }
    }
    return open?.question
  }

  func lastBuzz(_ seat: HiveSeat, notice: String) async throws -> HiveQuestion? {
    try await events(seat, from: max(0, seat.lastSeq - Self.eventsRead)).last { $0.type == "buzz" }?.buzz(notice)
  }

  func line(_ seat: HiveSeat, call id: String) async throws -> HiveCallLine {
    guard id.range(of: "^[a-z0-9-]{6,40}$", options: .regularExpression) != nil else {
      throw HiveRefusal(status: 400)
    }
    let held = try Self.read(CallAnswer.self, try await call("GET", "/seats/\(seat.id)/calls/\(id)"))
    guard
      let key = seat.keys[held.event.keyId] ?? held.wrap.flatMap({ try? HiveCrypto.open($0, agreer: agreer) }),
      let line = Self.event(held.event, in: seat.id, key: key)?.line
    else {
      throw HiveRefusal(status: 403)
    }
    return line
  }

  func news(_ seat: HiveSeat, after seq: Int) async throws -> (last: Int, events: [HiveEvent]) {
    let entries = try await entries(seat, from: seq)
    return (entries.last?.seq ?? seq, open(entries, seat))
  }

  func say(_ seat: HiveSeat, _ text: String, during call: String, seq: Int) async throws {
    _ = try await intend(seat, SayIntent(text: text, call: call), seq: seq)
  }

  func end(_ seat: HiveSeat, _ call: CallIntent, seq: Int) async throws {
    _ = try await intend(seat, call, seq: seq)
  }

  func answer(_ seat: HiveSeat, _ question: HiveQuestion, _ value: String, seq: Int) async throws -> Int {
    if question.isAlert {
      return try await intend(seat, SayIntent(text: value, call: question.call), seq: seq)
    }
    return try await intend(seat, AnswerIntent(id: question.id, answers: [question.text: value]), seq: seq)
  }

  private func intend(_ seat: HiveSeat, _ intent: some Encodable, seq: Int) async throws -> Int {
    guard let key = seat.keys[seat.keyId] else {
      throw HiveRefusal(status: 403)
    }
    let box = try HiveCrypto.encrypt(
      JSONEncoder().encode(intent),
      key: key,
      aad: "\(seat.id)|intents|\(fingerprint):\(seq)|\(seat.keyId)"
    )
    let signature = try signer.signature(
      for: HiveCrypto.framed([
        "hive-entry-v1", seat.id, "intents", String(seq), seat.keyId, box.nonce, box.ct, fingerprint,
      ])
    )
    let entry = IntentEntry(
      seat: seat.id,
      seq: seq,
      keyId: seat.keyId,
      nonce: box.nonce,
      ct: box.ct,
      by: fingerprint,
      sig: HiveCrypto.encode(signature)
    )
    let answer = try await call("POST", "/seats/\(seat.id)/intents", body: JSONEncoder().encode(entry))
    return try Self.read(IntentAnswer.self, answer).n
  }

  func settled(_ seat: HiveSeat, intent: Int) async throws -> Bool? {
    try await events(seat, from: seat.lastSeq).first { $0.type == "intent-done" && $0.n == intent }?.ok
  }

  func tellLive(_ told: LiveTold) async throws {
    _ = try await call("POST", "/live/phone", body: JSONEncoder().encode(told))
  }

  func leave() async throws {
    _ = try await call("POST", "/roster/revoke", body: JSONEncoder().encode(["fingerprint": fingerprint]))
  }

  private func open(
    _ box: SealedText?,
    _ seat: String,
    _ lane: String,
    _ keys: [String: SymmetricKey]
  ) -> String? {
    guard
      let box,
      let key = keys[box.keyId],
      let plain = try? HiveCrypto.decrypt(
        Sealed(nonce: box.nonce, ct: box.ct),
        key: key,
        aad: Data("\(seat)|\(lane)|0|\(box.keyId)".utf8)
      )
    else {
      return nil
    }
    let text = String(decoding: plain, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
    return text.isEmpty ? nil : text
  }

  private func events(_ seat: HiveSeat, from: Int) async throws -> [HiveEvent] {
    open(try await entries(seat, from: from), seat)
  }

  private func entries(_ seat: HiveSeat, from: Int) async throws -> [SealedEvent] {
    let answer = try await call("GET", "/seats/\(seat.id)/events?from=\(from)")
    return try Self.read(EventsAnswer.self, answer).events
  }

  private func open(_ entries: [SealedEvent], _ seat: HiveSeat) -> [HiveEvent] {
    entries.compactMap { entry in
      seat.keys[entry.keyId].flatMap { Self.event(entry, in: seat.id, key: $0) }
    }
  }

  private static func event(_ entry: SealedEvent, in seat: String, key: SymmetricKey) -> HiveEvent? {
    guard
      let plain = try? HiveCrypto.decrypt(
        Sealed(nonce: entry.nonce, ct: entry.ct),
        key: key,
        aad: Data("\(seat)|events|\(entry.seq)|\(entry.keyId)".utf8)
      )
    else {
      return nil
    }
    return try? read(HiveEvent.self, plain)
  }

  private func call(_ method: String, _ path: String, body: Data = Data(), again: Bool = true) async throws -> Data {
    let at = String(Self.now + clockOffset)
    let nonce = HiveCrypto.hex(HiveCrypto.random(16))
    let digest = HiveCrypto.framed([
      "hive-request-v1", method, path, HiveCrypto.hex(SHA256.hash(data: body)), at, nonce, identity.audience,
    ])
    let headers = [
      "x-hive-key": fingerprint,
      "x-hive-at": at,
      "x-hive-nonce": nonce,
      "x-hive-signature": HiveCrypto.encode(try signer.signature(for: digest)),
      "x-hive-client": String(Self.client),
    ]
    let (status, answer) = try await HiveHttp.send(base + path, method: method, headers: headers, body: body)
    if status == 401, again, let clock = try? Self.read(ClockAnswer.self, answer), clock.error == "off the clock" {
      clockOffset = clock.serverAt - Self.now
      return try await call(method, path, body: body, again: false)
    }
    guard (200..<300).contains(status) else {
      throw HiveRefusal(status: status)
    }
    return answer
  }

  private static var now: Int { Int(Date().timeIntervalSince1970 * 1000) }

  private static func base(_ host: String) -> String { "https://\(host)/sync" }

  private static func read<Answer: Decodable>(_ type: Answer.Type, _ data: Data) throws -> Answer {
    try JSONDecoder().decode(type, from: data)
  }
}
