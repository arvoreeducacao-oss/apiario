import ActivityKit
import SwiftUI
import WidgetKit

struct ToolCardLive: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: ToolCardAttributes.self) { context in
      let card = ToolCard(context)
      ToolCardView(card: card)
        .activityBackgroundTint(Color(hex: 0x101622, opacity: 0.5))
        .activitySystemActionForegroundColor(.paper)
        .widgetURL(card.page)
    } dynamicIsland: { context in
      let card = ToolCard(context)
      return DynamicIsland {
        DynamicIslandExpandedRegion(.bottom) {
          ToolCardView(card: card, island: true)
        }
      } compactLeading: {
        ToolCardMark(card: card).padding(.leading, 2)
      } compactTrailing: {
        Text(card.start ?? "Abrir")
          .font(.figtree(.semibold, fixed: 14.5))
          .monospacedDigit()
          .lineLimit(1)
          .foregroundStyle(card.tool.glow)
          .padding(.trailing, 2)
      } minimal: {
        ToolCardMark(card: card)
      }
      .widgetURL(card.page)
    }
  }
}

struct ToolCard {
  private struct Words: Decodable {
    let title: String
    let startsAt: TimeInterval
    let endsAt: TimeInterval
    let url: String
  }

  private struct Meeting: Encodable {
    let title: String
    let url: String
  }

  private static let info = Data("tool-card-v1".utf8)

  let tool: Tool
  private let words: Words?

  init(_ context: ActivityViewContext<ToolCardAttributes>) {
    tool = Tool(rawValue: context.attributes.tool) ?? .zumzum
    words = Self.open(context.state.box)
  }

  var title: String { words?.title ?? "Sua reunião vai começar" }

  var start: String? { words.map { Self.hour($0.startsAt) } }

  var line: String {
    words.map { "\(Self.hour($0.startsAt)) – \(Self.hour($0.endsAt))" } ?? "Toque para abrir"
  }

  var said: String {
    words.map { "\($0.title), das \(Self.hour($0.startsAt)) às \(Self.hour($0.endsAt))" } ?? title
  }

  var page: URL {
    guard let words else {
      return Shared.door("tool/\(tool.rawValue)")
    }
    return Shared.door("page/\(HiveCrypto.encode(Data(words.url.utf8)))")
  }

  var records: Bool { tool == .zumzum }

  var recorder: URL {
    guard
      let words,
      let meeting = try? JSONEncoder().encode(Meeting(title: words.title, url: words.url))
    else {
      return Shared.door("record/start")
    }
    return Shared.door("record/start/\(HiveCrypto.encode(meeting))")
  }

  private static func open(_ box: SealedKey) -> Words? {
    guard
      let key = CardKey.tools.read(),
      let plain = try? HiveCrypto.unseal(box, agreer: key, info: info)
    else {
      return nil
    }
    return try? JSONDecoder().decode(Words.self, from: plain)
  }

  private static func hour(_ at: TimeInterval) -> String {
    let parts = Calendar.current.dateComponents([.hour, .minute], from: Date(timeIntervalSince1970: at))
    return String(format: "%d:%02d", parts.hour ?? 0, parts.minute ?? 0)
  }
}

private struct ToolCardView: View {
  let card: ToolCard
  var island = false

  var body: some View {
    HStack(spacing: 10) {
      HStack(spacing: 12) {
        ToolTile(tool: card.tool, size: 48)
        VStack(alignment: .leading, spacing: 1) {
          Text(card.title)
            .font(.figtree(.semibold, 17))
            .lineLimit(2)
            .minimumScaleFactor(0.85)
          Text(card.line)
            .font(.figtree(.medium, 15))
            .monospacedDigit()
            .lineLimit(1)
            .minimumScaleFactor(0.8)
            .foregroundStyle(Color.white.opacity(0.86))
        }
      }
      .foregroundStyle(Color.white)
      .accessibilityElement(children: .ignore)
      .accessibilityLabel(card.said)
      Spacer(minLength: 0)
      if card.records {
        ToolCardButton(label: "Gravar", glyph: "mic", tool: card.tool, door: card.recorder)
      } else {
        ToolCardButton(label: "Abrir", glyph: nil, tool: card.tool, door: card.page)
      }
    }
    .padding(.leading, island ? 6 : 15)
    .padding(.trailing, island ? 6 : 13)
    .padding(.vertical, island ? 8 : 15)
    .dynamicTypeSize(...DynamicTypeSize.large)
  }
}

private struct ToolCardButton: View {
  let label: String
  let glyph: String?
  let tool: Tool
  let door: URL

  var body: some View {
    Link(destination: door) {
      HStack(spacing: 8) {
        if let glyph {
          Glyph(name: glyph, size: 20)
        }
        Text(label).font(.figtree(.semibold, 16))
      }
      .foregroundStyle(tool.bottom)
      .padding(.horizontal, 18)
      .frame(height: 48)
      .background(tool.glow, in: Capsule())
      .contentShape(Capsule())
    }
    .fixedSize()
    .accessibilityLabel(label == "Gravar" ? "Gravar a reunião" : label)
  }
}

private struct ToolCardMark: View {
  let card: ToolCard

  var body: some View {
    Logo(tool: card.tool, size: 22)
      .accessibilityHidden(false)
      .accessibilityLabel(card.said)
  }
}
