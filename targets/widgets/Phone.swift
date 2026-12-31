import Foundation

struct KeptNotice: Identifiable, Hashable {
  let id: String
  let tool: Tool
  let title: String
  let body: String
  let at: Date
}

struct Recording: Hashable {
  let recorded: TimeInterval
  let runningSince: Date?

  var started: Date? { runningSince?.addingTimeInterval(-recorded) }

  var elapsed: TimeInterval { recorded + (runningSince.map { Date.now.timeIntervalSince($0) } ?? 0) }
}

struct Phone {
  let notices: [KeptNotice]
  let home: [Tool]
  let noticesOn: Bool
  let recording: Recording?

  func notices(of tools: [Tool]?) -> [KeptNotice] {
    guard let tools else { return notices }
    return notices.filter { tools.contains($0.tool) }
  }

  func waiting(in tool: Tool) -> Int {
    notices.count { $0.tool == tool }
  }
}

enum Shared {
  private static let noticePrefix = "notice."
  private static let noticeLife: TimeInterval = 3 * 24 * 60 * 60
  private static let longestRecording: TimeInterval = 12 * 60 * 60

  private static var store: UserDefaults { UserDefaults(suiteName: AppSettings.group) ?? .standard }

  static func phone(now: Date = .now) -> Phone {
    let store = store
    return Phone(
      notices: notices(in: store, now: now),
      home: store.stringArray(forKey: "home").map { $0.compactMap(Tool.init) } ?? Tool.firstHome,
      noticesOn: store.bool(forKey: "notices-on"),
      recording: recording(in: store, now: now)
    )
  }

  static func door(_ asked: String) -> URL {
    var address = URLComponents()
    address.scheme = AppSettings.scheme
    address.host = "widget"
    address.path = "/\(asked)"
    address.queryItems = [URLQueryItem(name: "key", value: key)]
    return address.url ?? URL(string: "\(AppSettings.scheme)://widget/home")!
  }

  private static var key: String {
    let store = store
    if let key = store.string(forKey: "door-key") {
      return key
    }
    let fresh = UUID().uuidString
    store.set(fresh, forKey: "door-key")
    return fresh
  }

  private static func notices(in store: UserDefaults, now: Date) -> [KeptNotice] {
    store.dictionaryRepresentation()
      .filter { $0.key.hasPrefix(noticePrefix) }
      .compactMap { read($0.value) }
      .filter { now.timeIntervalSince($0.at) < noticeLife }
      .sorted { $0.at > $1.at }
  }

  private static func read(_ value: Any) -> KeptNotice? {
    guard
      let kept = value as? [String: Any],
      let id = kept["id"] as? String,
      let tool = (kept["tool"] as? String).flatMap(Tool.init),
      let title = kept["title"] as? String,
      let at = kept["at"] as? Double
    else {
      return nil
    }
    return KeptNotice(
      id: id,
      tool: tool,
      title: title,
      body: kept["body"] as? String ?? "",
      at: Date(timeIntervalSince1970: at / 1000)
    )
  }

  private static func recording(in store: UserDefaults, now: Date) -> Recording? {
    guard
      let kept = store.dictionary(forKey: "recording"),
      let recorded = kept["recordedMs"] as? Double
    else {
      return nil
    }
    let since = (kept["runningSince"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) }
    if let since, now.timeIntervalSince(since) > longestRecording {
      return nil
    }
    return Recording(recorded: recorded / 1000, runningSince: since)
  }
}

extension Phone {
  static var sample: Phone {
    let now = Date.now
    func notice(_ tool: Tool, _ title: String, _ body: String, minutes: Double) -> KeptNotice {
      KeptNotice(id: title, tool: tool, title: title, body: body, at: now.addingTimeInterval(-minutes * 60))
    }
    return Phone(
      notices: [
        notice(.zumzum, "O resumo da reunião está pronto", "Reunião de produto, 42 minutos.", minutes: 2),
        notice(.polen, "O Pólen precisa do seu ok", "Ele quer salvar o resumo da semana.", minutes: 6),
        notice(.favo, "Uma escola respondeu", "Escola Aurora mandou uma mensagem.", minutes: 14),
        notice(.favo, "Novo e-mail de uma escola", "Escola Horizonte respondeu à proposta.", minutes: 28),
        notice(.propolis, "Seu pedido mudou de etapa", "O acesso ao Metabase está pronto.", minutes: 52),
      ],
      home: Tool.firstHome,
      noticesOn: true,
      recording: nil
    )
  }
}
