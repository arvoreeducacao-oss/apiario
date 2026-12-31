import SwiftUI
import WidgetKit

struct NewChatMoment: TimelineEntry {
  let date: Date
  let look: NewChatLook
}

struct NewChatMoments: AppIntentTimelineProvider {
  func placeholder(in context: Context) -> NewChatMoment { NewChatMoment(date: .now, look: NewChatLook()) }

  func snapshot(for look: NewChatLook, in context: Context) async -> NewChatMoment {
    NewChatMoment(date: .now, look: look)
  }

  func timeline(for look: NewChatLook, in context: Context) async -> Timeline<NewChatMoment> {
    Timeline(entries: [NewChatMoment(date: .now, look: look)], policy: .never)
  }
}

struct NewChatWidget: Widget {
  var body: some WidgetConfiguration {
    AppIntentConfiguration(kind: "hive-new", intent: NewChatLook.self, provider: NewChatMoments()) { moment in
      NewChatView(touch: moment.look.touch)
        .containerBackground(for: .widget) { SurfaceView(surface: moment.look.backdrop.surface(of: .hive)) }
    }
    .configurationDisplayName("Novo chat no Hive")
    .description("Abre um chat novo, falando ou escrevendo.")
    .supportedFamilies([.systemSmall, .accessoryCircular])
    .contentMarginsDisabled()
  }
}

struct NewChatView: View {
  let touch: AskChoice

  @Environment(\.widgetFamily) private var family
  @Environment(\.widgetRenderingMode) private var mode

  private var glyph: String { touch == .dictate ? "mic" : "pencil" }

  var body: some View {
    Group {
      if family == .accessoryCircular {
        ZStack {
          AccessoryWidgetBackground()
          Glyph(name: glyph, size: 30).widgetAccentable()
        }
      } else {
        VStack(alignment: .leading, spacing: 0) {
          HStack(alignment: .top) {
            Logo(tool: .hive, size: 30)
            Spacer(minLength: 8)
            Glyph(name: glyph, size: 26)
              .foregroundStyle(.white)
              .frame(width: 56, height: 56)
              .background(mode == .fullColor ? Color.hiveClay : Color.white.opacity(0.28), in: Circle())
              .widgetAccentable()
          }
          Spacer(minLength: 8)
          Text(touch == .dictate ? "Novo chat\npor voz" : "Novo chat\nno Hive")
            .font(.figtree(.extrabold, 19))
            .foregroundStyle(Color.paper)
            .lineLimit(2)
            .minimumScaleFactor(0.7)
        }
        .padding(16)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
      }
    }
    .dynamicTypeSize(...DynamicTypeSize.xLarge)
    .accessibilityElement()
    .accessibilityLabel(touch == .dictate ? "Novo chat por voz no Hive" : "Novo chat no Hive")
    .widgetURL(Shared.door(touch == .dictate ? "hive/voice" : "hive/new"))
  }
}

@available(iOS 18.0, *)
struct NewChatControl: ControlWidget {
  var body: some ControlWidgetConfiguration {
    StaticControlConfiguration(kind: "hive-new-control") {
      ControlWidgetButton(action: NewChatByVoice()) {
        Label("Novo chat no Hive", systemImage: "mic.fill")
      }
    }
    .displayName("Novo chat por voz")
    .description("Abre um chat novo no Hive, já ouvindo você.")
  }
}
