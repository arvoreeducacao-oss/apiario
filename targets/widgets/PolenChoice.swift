import AppIntents

struct PolenLook: WidgetConfigurationIntent {
  static var title: LocalizedStringResource { "Pólen" }
  static var description: IntentDescription { "Escolha qual widget seu aparece aqui." }

  @Parameter(title: "Widget")
  var widget: PolenChoice?
}

struct PolenChoice: AppEntity {
  static var typeDisplayRepresentation: TypeDisplayRepresentation { "Widget do Pólen" }
  static var defaultQuery: PolenChoices { PolenChoices() }

  let id: String
  let title: String

  var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(title)") }
}

struct PolenChoices: EntityQuery {
  func entities(for identifiers: [String]) async throws -> [PolenChoice] {
    guard case .cards(let cards, _, let met) = PolenShelf.kept() else {
      return identifiers.map { PolenChoice(id: $0, title: "Pólen") }
    }
    return identifiers.map { id in
      let title = cards.first { $0.id == id }?.content.title
      return PolenChoice(id: id, title: title ?? (met.contains(id) ? "Widget excluído" : "Pólen"))
    }
  }

  func suggestedEntities() async throws -> [PolenChoice] {
    await PolenShelf.read().cards.reversed().map(PolenChoice.init)
  }

  func defaultResult() async -> PolenChoice? {
    await PolenShelf.read().cards.last.map(PolenChoice.init)
  }
}

private extension PolenChoice {
  init(_ card: PolenCard) {
    self.init(id: card.id, title: card.content.title)
  }
}
