import AppIntents
import WidgetKit

enum PolenScene {
  case closed
  case away
  case empty
  case gone
  case reading(String)
  case stopped(String, since: Date?)
  case shown(PolenView, online: Bool)

  static let freshFor: TimeInterval = 45 * 60

  init(_ reading: PolenReading, chosen: PolenChoice?) {
    guard case .cards(let cards, let online, let met) = reading else {
      self = .closed
      return
    }
    let found: PolenCard? = if let chosen { cards.first { $0.id == chosen.id } } else { cards.last }
    guard let card = found else {
      self = Self.missing(chosen, online: online, met: met)
      return
    }
    if card.content.state == .stopped {
      self = .stopped(card.content.title, since: card.seen)
    } else if let view = card.content.view {
      self = .shown(view, online: online)
    } else {
      self = .reading(card.content.title)
    }
  }

  private static func missing(_ chosen: PolenChoice?, online: Bool, met: Set<String>) -> PolenScene {
    guard online else { return .away }
    guard let chosen else { return .empty }
    return met.contains(chosen.id) ? .gone : .reading(chosen.title)
  }

  func changes(after now: Date) -> [Date] {
    guard case .shown(let view, online: true) = self else { return [now] }
    return [now, view.readAt.addingTimeInterval(Self.freshFor)].filter { $0 >= now }
  }
}

struct PolenMoment: TimelineEntry {
  let date: Date
  let scene: PolenScene
}

struct PolenMoments: AppIntentTimelineProvider {
  private static let refresh: TimeInterval = 15 * 60
  private static let firstReading: TimeInterval = 2 * 60

  func placeholder(in context: Context) -> PolenMoment { PolenMoment(date: .now, scene: .sample) }

  func snapshot(for look: PolenLook, in context: Context) async -> PolenMoment {
    guard context.isPreview else {
      return PolenMoment(date: .now, scene: await scene(look))
    }
    let kept = PolenScene(PolenShelf.kept(), chosen: look.widget)
    guard case .shown(let view, _) = kept else {
      return PolenMoment(date: .now, scene: .sample)
    }
    return PolenMoment(date: view.readAt, scene: .shown(view, online: true))
  }

  func timeline(for look: PolenLook, in context: Context) async -> Timeline<PolenMoment> {
    let scene = await scene(look)
    let now = Date.now
    let wait = if case .reading = scene { Self.firstReading } else { Self.refresh }
    return Timeline(
      entries: scene.changes(after: now).map { PolenMoment(date: $0, scene: scene) },
      policy: .after(now.addingTimeInterval(wait))
    )
  }

  private func scene(_ look: PolenLook) async -> PolenScene {
    PolenScene(await PolenShelf.read(), chosen: look.widget)
  }
}

extension PolenScene {
  static var sample: PolenScene {
    func meeting(_ time: String, _ title: String, _ who: String? = nil) -> PolenPiece.Row {
      PolenPiece.Row(lead: time, title: title, detail: who, link: nil)
    }
    let button = PolenPiece.Button(label: "Entrar", link: "https://meet.google.com")
    let next = PolenPiece.Next(lead: "14:00", title: "Pauta de janeiro", detail: "Bruna, Davi e mais 2", button: button)
    let later = [meeting("15:30", "Revisão do catálogo"), meeting("17:00", "Conversa com a Lívia")]
    let day = [
      meeting("15:30", "Revisão do catálogo", "Caio e Marina"),
      meeting("17:00", "Conversa com a Lívia", "Só vocês"),
      meeting("17:45", "Fechamento da semana", "Time inteiro"),
      meeting("18:30", "Ensaio da apresentação", "Bruna"),
    ]
    return .shown(
      PolenView(
        title: "Reuniões de hoje",
        note: "faltam 5",
        link: nil,
        readAt: .now,
        faces: PolenView.Faces(small: [.next(next)], medium: [.next(next), .list(later)], large: [.next(next), .list(day)])
      ),
      online: true
    )
  }
}
