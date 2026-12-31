import Foundation

struct SeenRing {
  let id: String
  let title: String
  let subtitle: String
  let url: String
  let over: String?

  init?(_ answer: Data) {
    guard
      let ring = try? JSONSerialization.jsonObject(with: answer) as? [String: Any],
      let id = ring["id"] as? String,
      let title = ring["title"] as? String,
      let url = ring["url"] as? String
    else {
      return nil
    }
    self.id = id
    self.title = title
    self.url = url
    subtitle = ring["subtitle"] as? String ?? ""
    over = ring["over"] as? String
  }
}

enum RingRoad {
  enum Look {
    case ring(SeenRing), over, unreachable
  }

  enum Answer {
    case line([String: Any]), taken, unreachable
  }

  private static let tries = 3
  private static let againAfter: UInt64 = 700_000_000

  static func look(_ ticket: String) async -> Look {
    guard let seen = try? await send("ring", "GET", ticket) else {
      return .unreachable
    }
    switch seen.status {
    case 200: return SeenRing(seen.answer).map(Look.ring) ?? .unreachable
    case 401, 404: return .over
    default: return .unreachable
    }
  }

  static func answer(_ ticket: String) async -> Answer {
    for attempt in 0..<tries {
      if attempt > 0 {
        try? await Task.sleep(nanoseconds: againAfter)
      }
      guard let told = try? await send("answer", "POST", ticket) else {
        continue
      }
      if told.status == 409 || told.status == 401 {
        return .taken
      }
      if
        told.status == 200,
        let body = try? JSONSerialization.jsonObject(with: told.answer) as? [String: Any],
        let line = body["line"] as? [String: Any]
      {
        return .line(line)
      }
    }
    return .unreachable
  }

  private static func send(
    _ path: String,
    _ method: String,
    _ ticket: String
  ) async throws -> (status: Int, answer: Data) {
    try await HiveHttp.send(
      "\(AppSettings.notices)/calls/v1/\(path)",
      method: method,
      headers: ["authorization": "Bearer \(ticket)"]
    )
  }
}
