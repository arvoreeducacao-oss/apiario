import AppIntents
import WidgetKit

enum BackdropChoice: String, AppEnum {
  case aurora
  case dark

  static var typeDisplayRepresentation: TypeDisplayRepresentation { "Fundo" }
  static var caseDisplayRepresentations: [BackdropChoice: DisplayRepresentation] {
    [.aurora: "Degradê", .dark: "Escuro"]
  }

  var surface: Surface { self == .aurora ? .aurora : .dark }
}

enum ToolBackdropChoice: String, AppEnum {
  case tool
  case aurora
  case dark

  static var typeDisplayRepresentation: TypeDisplayRepresentation { "Fundo" }
  static var caseDisplayRepresentations: [ToolBackdropChoice: DisplayRepresentation] {
    [.tool: "Cor do app", .aurora: "Degradê", .dark: "Escuro"]
  }

  func surface(of tool: Tool) -> Surface {
    switch self {
    case .tool: .tool(tool)
    case .aurora: .aurora
    case .dark: .dark
    }
  }
}

enum CellChoice: String, AppEnum {
  case color
  case light
  case glass

  static var typeDisplayRepresentation: TypeDisplayRepresentation { "Hexágonos" }
  static var caseDisplayRepresentations: [CellChoice: DisplayRepresentation] {
    [.color: "Coloridos", .light: "Claros", .glass: "Vidro"]
  }
}

enum AskChoice: String, AppEnum {
  case type
  case dictate

  static var typeDisplayRepresentation: TypeDisplayRepresentation { "Toque" }
  static var caseDisplayRepresentations: [AskChoice: DisplayRepresentation] {
    [.type: "Escrever", .dictate: "Ditar"]
  }
}

struct ToolChoice: AppEntity {
  static var typeDisplayRepresentation: TypeDisplayRepresentation { "App" }
  static var defaultQuery: ToolChoices { ToolChoices() }

  let id: String

  var displayRepresentation: DisplayRepresentation {
    DisplayRepresentation(title: "\(Tool(rawValue: id)?.label ?? id)")
  }
}

struct ToolChoices: EntityQuery {
  func entities(for identifiers: [String]) async throws -> [ToolChoice] {
    identifiers.filter { Tool(rawValue: $0) != nil }.map(ToolChoice.init)
  }

  func suggestedEntities() async throws -> [ToolChoice] {
    Tool.listed.map { ToolChoice(id: $0.rawValue) }
  }
}

extension [ToolChoice] {
  var tools: [Tool] {
    reduce(into: []) { chosen, choice in
      if let tool = Tool(rawValue: choice.id), !chosen.contains(tool) {
        chosen.append(tool)
      }
    }
  }
}

struct AppsLook: WidgetConfigurationIntent {
  static var title: LocalizedStringResource { "Colmeia de apps" }
  static var description: IntentDescription { "Escolha os apps e o visual da colmeia." }

  @Parameter(title: "Fundo", default: .aurora)
  var backdrop: BackdropChoice

  @Parameter(title: "Hexágonos", default: .color)
  var cells: CellChoice

  @Parameter(title: "Os mesmos da tela inicial", default: true)
  var sameAsHome: Bool

  @Parameter(title: "Apps")
  var tools: [ToolChoice]?

  @Parameter(title: "Nome dos apps", default: true)
  var names: Bool

  @Parameter(title: "Quantidade de avisos", default: true)
  var counts: Bool

  static var parameterSummary: some ParameterSummary {
    When(\.$sameAsHome, .equalTo, true) {
      Summary {
        \.$backdrop
        \.$cells
        \.$names
        \.$counts
        \.$sameAsHome
      }
    } otherwise: {
      Summary {
        \.$backdrop
        \.$cells
        \.$names
        \.$counts
        \.$sameAsHome
        \.$tools
      }
    }
  }

  func shown(on phone: Phone) -> [Tool] {
    let chosen = sameAsHome ? [] : (tools ?? []).tools
    let shown = chosen.isEmpty ? phone.home : chosen
    return shown.isEmpty ? [.hive] : shown
  }
}

struct AskLook: WidgetConfigurationIntent {
  static var title: LocalizedStringResource { "Pergunte ao Pólen" }
  static var description: IntentDescription { "Escolha o visual e o que o toque faz." }

  @Parameter(title: "Fundo", default: .tool)
  var backdrop: ToolBackdropChoice

  @Parameter(title: "Toque no tamanho pequeno", default: .type)
  var touch: AskChoice
}

struct RecordLook: WidgetConfigurationIntent {
  static var title: LocalizedStringResource { "Gravar reunião" }
  static var description: IntentDescription { "Escolha o visual do botão de gravar." }

  @Parameter(title: "Fundo", default: .tool)
  var backdrop: ToolBackdropChoice
}

struct HiveLook: WidgetConfigurationIntent {
  static var title: LocalizedStringResource { "Hive agora" }
  static var description: IntentDescription { "Escolha o visual do widget do Hive." }

  @Parameter(title: "Fundo", default: .tool)
  var backdrop: ToolBackdropChoice
}

struct NewChatLook: WidgetConfigurationIntent {
  static var title: LocalizedStringResource { "Novo chat no Hive" }
  static var description: IntentDescription { "Escolha o visual e o que o toque faz." }

  @Parameter(title: "Fundo", default: .tool)
  var backdrop: ToolBackdropChoice

  @Parameter(title: "Toque", default: .dictate)
  var touch: AskChoice
}

struct NoticesLook: WidgetConfigurationIntent {
  static var title: LocalizedStringResource { "Precisa de você" }
  static var description: IntentDescription { "Escolha de quais apps os avisos aparecem." }

  @Parameter(title: "Fundo", default: .aurora)
  var backdrop: BackdropChoice

  @Parameter(title: "Avisos de todos os apps", default: true)
  var everyTool: Bool

  @Parameter(title: "Apps")
  var tools: [ToolChoice]?

  static var parameterSummary: some ParameterSummary {
    When(\.$everyTool, .equalTo, true) {
      Summary {
        \.$backdrop
        \.$everyTool
      }
    } otherwise: {
      Summary {
        \.$backdrop
        \.$everyTool
        \.$tools
      }
    }
  }

  var shown: [Tool]? {
    let chosen = everyTool ? [] : (tools ?? []).tools
    return chosen.isEmpty ? nil : chosen
  }
}
