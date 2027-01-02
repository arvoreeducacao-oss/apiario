import Combine
import SwiftUI

enum Target: Equatable {
  case talk(Talk)
  case new(Destination)

  var tool: String {
    switch self {
    case .talk(let talk): talk.tool
    case .new(let destination): destination.rawValue
    }
  }

  var talk: Talk? {
    if case .talk(let talk) = self { talk } else { nil }
  }
}

@MainActor
final class ShareModel: ObservableObject {
  enum Step: Equatable {
    case choosing
    case leaving(Target)
    case stuck(String)
  }

  private static let settles: TimeInterval = 0.8
  private static let patience: Duration = .milliseconds(900)

  @Published private(set) var step = Step.choosing {
    didSet {
      if case .leaving = step {} else { shows = true }
    }
  }
  @Published private(set) var draft: Draft?
  @Published private(set) var kind: SharedKind
  @Published private(set) var count: Int
  @Published private(set) var destinations: [Destination]
  @Published private(set) var suggested: Talk?
  @Published private(set) var shows = true
  @Published private var shelf: TalkShelf

  private let incoming: Incoming
  private let inbox = SharedInbox.ofApp
  private let openApp: () async -> Bool
  private let close: () -> Void
  private let opened = Date()
  private var left = false

  init(
    _ incoming: Incoming,
    suggested: Talk?,
    openApp: @escaping () async -> Bool,
    close: @escaping () -> Void
  ) {
    let guess = incoming.guess
    self.incoming = incoming
    self.openApp = openApp
    self.close = close
    kind = guess.kind
    count = guess.count
    destinations = Destination.offered(for: guess.kind)
    shelf = TalkShelf(HiveTalks.kept(over: TalksKept.all()), picked: TalksKept.picked)
    if let suggested, destinations.contains(where: { $0.rawValue == suggested.tool }) {
      self.suggested = suggested
      step = .leaving(.talk(suggested))
      shows = false
    }
  }

  func start() async {
    async let news: Void = refresh()
    await read()
    await news
  }

  func showIfSlow() async {
    guard !shows else {
      return
    }
    try? await Task.sleep(for: Self.patience)
    shows = true
  }

  func talks(_ asked: String) -> [Talk] {
    let tools = Set(destinations.map(\.rawValue))
    return shelf.found(asked).filter { tools.contains($0.tool) }
  }

  var hasTalks: Bool { !talks("").isEmpty }

  func send(to target: Target) {
    guard step == .choosing else {
      return
    }
    step = .leaving(target)
    if draft != nil {
      Task { await leave(to: target) }
    }
  }

  func cancel() {
    guard !left else {
      return
    }
    switch step {
    case .leaving where draft != nil:
      return
    case .choosing, .leaving:
      forget()
    case .stuck:
      break
    }
    left = true
    close()
  }

  var warning: String? {
    guard let draft else {
      return nil
    }
    if !draft.tooLarge.isEmpty {
      return Self.tooLarge(draft.tooLarge)
    }
    return draft.tooMany ? "Vão até 10 arquivos por vez. Os outros ficaram de fora." : nil
  }

  private func refresh() async {
    guard AppSettings.tools.contains(HiveTalks.tool), let news = await HiveTalks.read(over: shelf.talks) else {
      return
    }
    if Date().timeIntervalSince(opened) < Self.settles {
      shelf = TalkShelf(news, picked: TalksKept.picked)
    } else {
      shelf.refresh(news)
    }
  }

  private func read() async {
    guard let inbox, let folder = try? inbox.newFolder() else {
      step = .stuck(Self.unread)
      return
    }
    let draft = await incoming.take(into: folder)
    self.draft = draft
    guard !left else {
      forget()
      return
    }
    guard !draft.isEmpty else {
      forget()
      step = .stuck(draft.tooLarge.isEmpty ? Self.unread : Self.tooLarge(draft.tooLarge))
      return
    }
    kind = SharedKind(draft.files)
    count = draft.files.count
    destinations = Destination.offered(for: kind)
    guard !destinations.isEmpty else {
      forget()
      step = .stuck("Nenhuma ferramenta do Apiário recebe isso ainda.")
      return
    }
    if case .leaving(let target) = step {
      if warning == nil, destinations.contains(where: { $0.rawValue == target.tool }) {
        await leave(to: target)
      } else {
        suggested = nil
        step = .choosing
      }
    } else if destinations.count == 1, !hasTalks, warning == nil {
      send(to: .new(destinations[0]))
    }
  }

  private func leave(to target: Target) async {
    guard let inbox, let draft else {
      return
    }
    let batch = SharedBatch(tool: target.tool, talk: target.talk?.id, text: draft.text, files: draft.files)
    do {
      try inbox.keep(batch, in: draft.folder)
    } catch {
      forget()
      step = .stuck(Self.unread)
      return
    }
    if let talk = target.talk {
      TalksKept.pick(talk.key)
    }
    if await openApp() {
      close()
    } else {
      step = .stuck("Abra o Apiário para continuar.")
    }
  }

  private func forget() {
    if let folder = draft?.folder {
      try? FileManager.default.removeItem(at: folder)
    }
  }

  private static let unread = "Não deu para ler o que você compartilhou. Tente de novo."

  private static func tooLarge(_ names: [String]) -> String {
    "É grande demais e ficou de fora: \(names.joined(separator: ", "))."
  }
}
