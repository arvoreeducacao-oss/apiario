import SwiftUI
import WidgetKit

struct HiveChats: View {
  private struct Group {
    let name: String
    var chats: [HiveBoard.Chat]
  }

  let chats: [HiveBoard.Chat]
  let note: String?
  let now: Date

  @Environment(\.widgetFamily) private var family
  @ScaledMetric(relativeTo: .body) private var bare: CGFloat = 30
  @ScaledMetric(relativeTo: .body) private var row: CGFloat = 46
  @ScaledMetric(relativeTo: .body) private var label: CGFloat = 22
  @ScaledMetric(relativeTo: .body) private var extra: CGFloat = 14

  private static let most = 7
  private static let mostBare = 4

  var body: some View {
    GeometryReader { space in
      if family == .systemLarge {
        large(space.size.height)
      } else {
        medium(space.size.height)
      }
    }
    .padding(.horizontal, 16)
    .padding(.vertical, 12)
  }

  private func medium(_ height: CGFloat) -> some View {
    let room = height - (note == nil ? 0 : label)
    let shown = fitting(chats.prefix(Self.mostBare)) { shown in shown.map(tall).reduce(0, +) <= room }
    return VStack(alignment: .leading, spacing: 0) {
      if let note {
        HiveLabel(text: note).frame(height: label)
      }
      rows(shown, more: spare(room, shown))
    }
    .frame(height: height, alignment: note == nil ? .center : .top)
  }

  private func large(_ height: CGFloat) -> some View {
    func taken(_ shown: [HiveBoard.Chat]) -> CGFloat {
      CGFloat(groups(shown).count) * label + shown.map(tall).reduce(0, +)
    }
    let shown = fitting(chats.prefix(Self.most)) { taken($0) <= height }
    let more = spare(height - CGFloat(groups(shown).count) * label, shown)
    return VStack(alignment: .leading, spacing: 0) {
      ForEach(Array(groups(shown).enumerated()), id: \.element.name) { index, group in
        HStack(spacing: 8) {
          HiveLabel(text: group.name)
          Spacer(minLength: 0)
          if index == 0, let note {
            HiveLabel(text: note)
          } else if let hidden = hidden(from: group) {
            HiveLabel(text: hidden)
          }
        }
        .frame(height: label)
        rows(group.chats, more: more)
      }
    }
    .frame(height: height, alignment: .top)
  }

  private func groups(_ chats: [HiveBoard.Chat]) -> [Group] {
    chats.reduce(into: []) { groups, chat in
      if groups.last?.name == chat.group {
        groups[groups.count - 1].chats.append(chat)
      } else {
        groups.append(Group(name: chat.group, chats: [chat]))
      }
    }
  }

  private func hidden(from group: Group) -> String? {
    let hidden = chats.filter { $0.group == group.name }.count - group.chats.count
    return hidden > 0 ? "mais \(hidden)" : nil
  }

  private func fitting(
    _ chats: some Sequence<HiveBoard.Chat>,
    _ fits: ([HiveBoard.Chat]) -> Bool
  ) -> [HiveBoard.Chat] {
    var shown: [HiveBoard.Chat] = []
    for chat in chats {
      if !shown.isEmpty, !fits(shown + [chat]) {
        break
      }
      shown.append(chat)
    }
    return shown
  }

  private func text(_ chat: HiveBoard.Chat) -> String? {
    family == .systemLarge || chat.state == .waits ? chat.line : nil
  }

  private func tall(_ chat: HiveBoard.Chat) -> CGFloat { text(chat) == nil ? bare : row }

  private func spare(_ room: CGFloat, _ shown: [HiveBoard.Chat]) -> CGFloat {
    min(max(room - shown.map(tall).reduce(0, +), 0) / CGFloat(max(shown.count, 1)), extra)
  }

  private func rows(_ shown: [HiveBoard.Chat], more: CGFloat) -> some View {
    let alone = shown.count == 1 && chats.count == 1
    return ForEach(Array(shown.enumerated()), id: \.element.id) { index, chat in
      Link(destination: Shared.door("hive/open/\(chat.seat)")) {
        HiveChatRow(
          chat: chat,
          text: text(chat),
          plan: family == .systemLarge ? chat.plan : nil,
          lines: alone ? 3 : more >= extra ? 2 : 1,
          now: now
        )
        .frame(height: alone && text(chat) != nil ? nil : tall(chat) + more)
        .contentShape(Rectangle())
      }
      .overlay(alignment: .top) {
        HiveRule().opacity(index > 0 ? 1 : 0)
      }
    }
  }
}

private struct HiveRule: View {
  @Environment(\.hiveInk) private var ink

  var body: some View {
    Rectangle().fill(ink.line).frame(height: 1).padding(.leading, 28)
  }
}

struct HiveLabel: View {
  let text: String

  @Environment(\.hiveInk) private var ink

  var body: some View {
    Text(text)
      .font(.figtree(.medium, 13))
      .foregroundStyle(ink.soft)
      .lineLimit(1)
      .minimumScaleFactor(0.8)
  }
}

struct HiveChatRow: View {
  let chat: HiveBoard.Chat
  let text: String?
  let plan: HivePlan?
  let lines: Int
  let now: Date

  @Environment(\.hiveInk) private var ink

  var body: some View {
    HStack(alignment: .firstTextBaseline, spacing: 10) {
      HiveMark(state: chat.state)
        .alignmentGuide(.firstTextBaseline) { $0[.bottom] - 4 }
      VStack(alignment: .leading, spacing: 1) {
        HStack(alignment: .firstTextBaseline, spacing: 8) {
          Text(chat.title)
            .font(.figtree(.semibold, 15))
            .foregroundStyle(ink.text)
            .lineLimit(1)
            .privacySensitive()
            .frame(maxWidth: .infinity, alignment: .leading)
          if let at = chat.at {
            HiveSince(at: at, runs: chat.state.runs, now: now)
              .font(.figtree(.medium, 13))
              .foregroundStyle(ink.soft)
          }
        }
        if text != nil || plan != nil {
          HStack(alignment: .firstTextBaseline, spacing: 8) {
            Text(text ?? "")
              .lineLimit(lines)
              .multilineTextAlignment(.leading)
              .privacySensitive()
              .frame(maxWidth: .infinity, alignment: .leading)
            if let plan {
              Text("\(plan.at) de \(plan.of)")
                .monospacedDigit()
                .fixedSize()
            }
          }
          .font(.figtree(.medium, 13.5))
          .foregroundStyle(ink.soft)
        }
      }
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(said)
    .accessibilityHint("Abre o chat")
  }

  private var said: String {
    let plan = chat.plan.map { "passo \($0.at) de \($0.of)" }
    let when = chat.at.map { chat.state.runs ? " desde \(sinceWhen($0, now))" : " \(whenSeen($0, now))" } ?? ""
    return [chat.title, chat.state.word + when, chat.line, plan].compactMap { $0 }.joined(separator: ", ")
  }
}

private extension HiveBoard.Chat {
  var group: String {
    if state != .waits, place != nil {
      return "Abertos no computador"
    }
    return state == .waits ? "Esperando você" : state.word
  }
}

extension HiveBoard.State {
  var word: String {
    switch self {
    case .waits: "Espera você"
    case .done, .rests: "Terminou"
    case .works: "Trabalhando"
    }
  }
}
