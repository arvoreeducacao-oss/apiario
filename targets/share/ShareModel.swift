import SwiftUI

@MainActor
final class ShareModel: ObservableObject {
  enum Step: Equatable {
    case reading
    case choosing
    case leaving(Destination)
    case stuck(String)
  }

  @Published private(set) var step = Step.reading
  @Published private(set) var draft: Draft?
  @Published private(set) var destinations: [Destination] = []

  private let inbox = SharedInbox.ofApp
  private let openApp: () async -> Bool
  private let close: () -> Void

  init(openApp: @escaping () async -> Bool, close: @escaping () -> Void) {
    self.openApp = openApp
    self.close = close
  }

  func read(_ incoming: Incoming) async {
    guard let inbox, let folder = try? inbox.newFolder() else {
      step = .stuck(Self.unread)
      return
    }
    let draft = await incoming.take(into: folder)
    self.draft = draft
    destinations = Destination.offered(for: SharedKind(draft.files))
    guard !draft.isEmpty else {
      forget()
      step = .stuck(draft.tooLarge.isEmpty ? Self.unread : Self.tooLarge(draft.tooLarge))
      return
    }
    guard !destinations.isEmpty else {
      forget()
      step = .stuck("Nenhuma ferramenta do Apiário recebe isso ainda.")
      return
    }
    step = .choosing
    if destinations.count == 1, warning == nil {
      await send(to: destinations[0])
    }
  }

  func send(to destination: Destination) async {
    guard step == .choosing, let inbox, let draft else {
      return
    }
    step = .leaving(destination)
    let batch = SharedBatch(tool: destination.rawValue, text: draft.text, files: draft.files)
    do {
      try inbox.keep(batch, in: draft.folder)
    } catch {
      forget()
      step = .stuck(Self.unread)
      return
    }
    if await openApp() {
      close()
    } else {
      step = .stuck("Abra o Apiário para continuar.")
    }
  }

  func cancel() {
    switch step {
    case .leaving:
      return
    case .reading, .choosing:
      forget()
    case .stuck:
      break
    }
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
