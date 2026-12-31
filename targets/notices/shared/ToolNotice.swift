import Foundation

struct ToolNotice: Codable {
  struct Action: Codable {
    enum Does: String, Codable {
      case reply, tap, open
    }

    let id: String
    let label: String
    let does: Does
    let icon: String?
    let placeholder: String?
    let url: String?
  }

  enum Answered {
    case done, refused, unsure
  }

  private struct Words: Decodable {
    let title: String
    let subtitle: String
    let body: String
    let person: Bool?
    let url: String
    let actions: [Action]
  }

  private static let key = "notice"
  private static let service = "\(AppSettings.notices)/notices/v1"
  private static let tries = 2
  private static let neverLeft: Set<URLError.Code> = [
    .cannotConnectToHost,
    .cannotFindHost,
    .dataNotAllowed,
    .dnsLookupFailed,
    .internationalRoamingOff,
    .notConnectedToInternet,
    .secureConnectionFailed,
  ]

  let id: String
  let tool: String
  let url: String
  let ticket: String
  let title: String
  let subtitle: String
  let body: String
  let person: Bool?
  let actions: [Action]

  var kept: [AnyHashable: Any] {
    let notice = (try? JSONEncoder().encode(self)).map { String(decoding: $0, as: UTF8.self) }
    let opens = actions.reduce(into: [String: String]()) { $0[$1.id] = $1.does == .open ? $1.url : nil }
    let target: [String: Any] = ["id": id, "tool": tool, "url": url, "opens": opens]
    return target.merging([Self.key: notice ?? "", "body": target]) { $1 }
  }

  static func read(_ userInfo: [AnyHashable: Any]) -> ToolNotice? {
    guard let notice = userInfo[key] as? String else {
      return nil
    }
    return try? JSONDecoder().decode(ToolNotice.self, from: Data(notice.utf8))
  }

  static func find(_ userInfo: [AnyHashable: Any]) async -> ToolNotice? {
    guard
      let target = NoticeTarget(userInfo),
      let ticket = target.ticket,
      let words = await words(ticket)
    else {
      return nil
    }
    return ToolNotice(
      id: target.id,
      tool: target.tool,
      url: words.url,
      ticket: ticket,
      title: words.title,
      subtitle: words.subtitle,
      body: words.body,
      person: words.person,
      actions: words.actions
    )
  }

  func answer(_ action: Action, _ text: String?) async -> Answered {
    var given = ["action": action.id]
    given["text"] = text
    guard let body = try? JSONEncoder().encode(given) else {
      return .refused
    }
    do {
      let told = try await HiveHttp.send(
        "\(Self.service)/answer",
        method: "POST",
        headers: Self.bearer(ticket),
        body: body,
        patiently: true
      )
      switch told.status {
      case 200, 409: return .done
      case 500...: return .unsure
      default: return .refused
      }
    } catch let problem as URLError where Self.neverLeft.contains(problem.code) {
      return .refused
    } catch {
      return .unsure
    }
  }

  private static func words(_ ticket: String) async -> Words? {
    for _ in 0..<tries {
      guard let seen = try? await HiveHttp.send("\(service)/notice", method: "GET", headers: bearer(ticket)) else {
        continue
      }
      return seen.status == 200 ? try? JSONDecoder().decode(Words.self, from: seen.answer) : nil
    }
    return nil
  }

  private static func bearer(_ ticket: String) -> [String: String] {
    ["authorization": "Bearer \(ticket)"]
  }
}
