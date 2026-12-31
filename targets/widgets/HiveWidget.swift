import SwiftUI
import WidgetKit

struct HiveWidget: Widget {
  var body: some WidgetConfiguration {
    AppIntentConfiguration(kind: "hive", intent: HiveLook.self, provider: HiveMoments()) { moment in
      HiveView(moment: moment)
        .containerBackground(for: .widget) { HiveBackdrop(backdrop: moment.look.backdrop) }
    }
    .configurationDisplayName("Hive agora")
    .description("Mostra quem espera você, o que terminou e o que está trabalhando.")
    .supportedFamilies([
      .systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryCircular, .accessoryInline,
    ])
    .contentMarginsDisabled()
  }
}

struct HiveView: View {
  let moment: HiveMoment

  @Environment(\.widgetFamily) private var family

  var body: some View {
    Group {
      switch family {
      case .accessoryRectangular, .accessoryCircular, .accessoryInline:
        HiveLockView(counts: counts)
      case .systemSmall:
        HiveSmall(moment: moment, counts: counts)
      default:
        HiveWide(moment: moment)
      }
    }
    .modifier(HiveInked(backdrop: moment.look.backdrop))
    .dynamicTypeSize(...DynamicTypeSize.xLarge)
  }

  private var counts: HiveCounts? {
    guard case .board(let board, _) = moment.scene else { return nil }
    return HiveCounts(waiting: board.chats(.waits), working: board.chats(.works).count)
  }
}

struct HiveCounts {
  let waiting: [HiveBoard.Chat]
  let working: Int

  var waits: String { waiting.count == 1 ? "1 espera você" : "\(waiting.count) esperam você" }

  var works: String { working == 0 ? "Nenhum trabalhando" : "\(working) trabalhando" }

  var door: URL {
    if waiting.count == 1, let only = waiting.first {
      return Shared.door("hive/open/\(only.seat)")
    }
    return Shared.door("hive/home")
  }
}

private struct HiveSmall: View {
  let moment: HiveMoment
  let counts: HiveCounts?

  @Environment(\.hiveInk) private var ink

  var body: some View {
    Group {
      if case .board(let board, _) = moment.scene, let counts, let first = board.lead {
        VStack(alignment: .leading, spacing: 0) {
          HStack(spacing: 8) {
            HiveMark(state: first.state, size: 30)
            Text("\(board.chats(first.state).count)")
              .font(.figtree(.extrabold, 34))
              .foregroundStyle(ink.text)
          }
          Text(first.state == .waits ? (counts.waiting.count == 1 ? "espera você" : "esperam você") : first.state == .works ? "trabalhando" : "terminou")
            .font(.figtree(.semibold, 15))
            .foregroundStyle(ink.text)
          if first.state != .works {
            Text(board.computerSeen == nil ? counts.works : "Computador fora do ar")
              .font(.figtree(.medium, 13.5))
              .foregroundStyle(ink.soft)
          }
          Spacer(minLength: 6)
          Text(first.title)
            .font(.figtree(.medium, 13.5))
            .foregroundStyle(ink.soft)
            .lineLimit(2)
            .privacySensitive()
        }
      } else {
        VStack(alignment: .leading, spacing: 0) {
          HiveMark(state: .waits, size: 30)
          Spacer(minLength: 6)
          HiveSentence(quiet)
        }
      }
    }
    .minimumScaleFactor(0.8)
    .padding(16)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .accessibilityElement(children: .combine)
    .widgetURL(counts?.door ?? Shared.door("hive/home"))
  }

  private var quiet: String {
    guard case .board(let board, _) = moment.scene else { return moment.scene.trouble.title }
    return board.quiet
  }
}

private struct HiveWide: View {
  let moment: HiveMoment

  var body: some View {
    Group {
      if case .board(let board, let read) = moment.scene {
        if board.chats.isEmpty {
          HiveQuiet(board: board, now: moment.date)
        } else {
          HiveChats(chats: board.chats, note: note(board, read), now: moment.date)
        }
      } else {
        HiveTrouble(scene: moment.scene)
      }
    }
    .widgetURL(Shared.door("hive/home"))
  }

  private func note(_ board: HiveBoard, _ read: Date) -> String? {
    if let seen = board.computerSeen {
      return "Computador fora do ar desde \(sinceWhen(seen, moment.date))"
    }
    return moment.date.timeIntervalSince(read) >= HiveScene.freshFor ? "Visto \(whenSeen(read, moment.date))" : nil
  }
}

struct HiveSentence: View {
  let text: String

  @Environment(\.hiveInk) private var ink

  init(_ text: String) {
    self.text = text
  }

  var body: some View {
    Text(text)
      .font(.figtree(.semibold, 17))
      .foregroundStyle(ink.text)
      .lineLimit(4)
      .minimumScaleFactor(0.75)
      .multilineTextAlignment(.leading)
  }
}

private struct HiveButtonLabel: View {
  let text: String

  @Environment(\.hiveInk) private var ink

  var body: some View {
    Text(text)
      .font(.figtree(.semibold, 15.5))
      .lineLimit(1)
      .foregroundStyle(ink.buttonText)
      .frame(maxWidth: .infinity, minHeight: 44)
      .background(ink.button, in: Capsule())
      .contentShape(Capsule())
      .widgetAccentable()
  }
}

private struct HiveQuiet: View {
  let board: HiveBoard
  let now: Date

  @Environment(\.hiveInk) private var ink

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      HiveMark(state: .waits, size: 24)
        .padding(.bottom, 4)
      HiveSentence(board.quiet)
      if let seen = board.computerSeen {
        Text("Visto \(whenSeen(seen, now)).")
          .font(.figtree(.medium, 14.5))
          .foregroundStyle(ink.soft)
      }
      Spacer(minLength: 0)
      if board.computerSeen == nil {
        Link(destination: Shared.door("hive/new")) { HiveButtonLabel(text: "Novo chat") }
      }
    }
    .padding(16)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }
}

private struct HiveTrouble: View {
  let scene: HiveScene

  var body: some View {
    let trouble = scene.trouble
    VStack(alignment: .leading, spacing: 4) {
      HiveMark(state: .waits, size: 24)
        .padding(.bottom, 4)
      HiveSentence(trouble.title)
      Spacer(minLength: 0)
      if case .away = scene {
        Button(intent: LookAgain()) { HiveButtonLabel(text: trouble.button) }
          .buttonStyle(.plain)
      } else {
        Link(destination: Shared.door("hive/home")) { HiveButtonLabel(text: trouble.button) }
      }
    }
    .padding(16)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }
}

extension HiveScene {
  var trouble: (title: String, button: String) {
    switch self {
    case .old: ("Atualize o seu Hive para usar este widget", "Abrir o Hive")
    case .away: ("Sem conexão com o Hive", "Tentar de novo")
    case .closed, .board: ("Abra o Hive uma vez para ligar este widget", "Abrir o Hive")
    }
  }
}

extension HiveBoard {
  var lead: Chat? {
    State.allCases.lazy.filter { $0 != .rests }.compactMap { chats($0).first }.first
  }

  var quiet: String {
    computerSeen == nil ? "Nenhum chat trabalhando agora" : "Seu computador está fora do ar"
  }
}

extension Color {
  static let hiveClay = Color(hex: 0xCD694A)
}
