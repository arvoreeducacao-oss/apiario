import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

struct RoomLive: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: RoomLiveAttributes.self) { context in
      RoomLiveCard(story: RoomStory(context))
        .activityBackgroundTint(Color(hex: 0x131215, opacity: 0.5))
        .activitySystemActionForegroundColor(.paper)
        .widgetURL(RoomStory.door)
    } dynamicIsland: { context in
      let story = RoomStory(context)
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          ToolTile(tool: .revoada, size: 40).padding(.leading, 6)
        }
        DynamicIslandExpandedRegion(.trailing) {
          RoomClock(story: story)
            .font(.figtree(.semibold, fixed: 24))
            .frame(height: 40)
            .padding(.trailing, 6)
        }
        DynamicIslandExpandedRegion(.bottom) {
          RoomIsland(story: story)
        }
      } compactLeading: {
        RoomMark(story: story).padding(.leading, 2)
      } compactTrailing: {
        RoomClock(story: story)
          .font(.figtree(.semibold, fixed: 14.5))
          .padding(.trailing, 2)
      } minimal: {
        RoomMark(story: story)
      }
      .widgetURL(RoomStory.door)
      .keylineTint(story.silent ? nil : Tool.revoada.glow)
    }
  }
}

struct RoomStory {
  typealias State = RoomLiveAttributes.ContentState

  let id: String
  let state: State
  let silent: Bool

  init(_ context: ActivityViewContext<RoomLiveAttributes>) {
    self.init(id: context.attributes.id, state: context.state, silent: context.isStale)
  }

  init(id: String, state: State, silent: Bool) {
    self.id = id
    self.state = state
    self.silent = silent
  }

  static var door: URL { Shared.door("tool/revoada") }

  var title: String { silent ? "Sem sinal" : state.title }

  var line: String {
    if silent {
      return "Abra o Apiário"
    }
    return state.connected ? state.people : "Reconectando…"
  }
}

struct RoomLiveCard: View {
  let story: RoomStory

  var body: some View {
    HStack(spacing: 8) {
      HStack(spacing: 12) {
        ToolTile(tool: .revoada, size: 48)
        VStack(alignment: .leading, spacing: 1) {
          HStack(alignment: .firstTextBaseline, spacing: 8) {
            Text(story.title)
              .font(.figtree(.semibold, 17))
              .lineLimit(1)
              .minimumScaleFactor(0.85)
            RoomClock(story: story, leads: true).font(.figtree(.semibold, 15))
          }
          RoomLine(story: story)
        }
      }
      .foregroundStyle(Color.white)
      .accessibilityElement(children: .combine)
      Spacer(minLength: 0)
      RoomButtons(story: story)
    }
    .padding(.leading, 15)
    .padding(.trailing, 13)
    .padding(.vertical, 15)
    .dynamicTypeSize(...DynamicTypeSize.large)
  }
}

private struct RoomIsland: View {
  let story: RoomStory

  var body: some View {
    HStack(spacing: 12) {
      VStack(alignment: .leading, spacing: 1) {
        Text(story.title)
          .font(.figtree(.semibold, 17))
          .foregroundStyle(Color.white)
          .lineLimit(1)
          .minimumScaleFactor(0.85)
        RoomLine(story: story)
      }
      .accessibilityElement(children: .combine)
      Spacer(minLength: 0)
      RoomButtons(story: story)
    }
    .padding(.horizontal, 6)
    .padding(.top, 8)
    .padding(.bottom, 6)
    .dynamicTypeSize(...DynamicTypeSize.large)
  }
}

private struct RoomLine: View {
  let story: RoomStory

  var body: some View {
    Text(story.line)
      .font(.figtree(.medium, 15))
      .foregroundStyle(Color.white.opacity(0.86))
      .lineLimit(1)
      .minimumScaleFactor(0.8)
  }
}

private struct RoomClock: View {
  let story: RoomStory
  var leads = false

  var body: some View {
    if story.silent {
      EmptyView()
    } else {
      HiveSince(at: story.state.since, runs: true, now: .now, ahead: 60, leads: leads)
        .foregroundStyle(Tool.revoada.glow)
        .lineLimit(1)
    }
  }
}

private struct RoomMark: View {
  let story: RoomStory

  var body: some View {
    if story.state.muted, !story.silent {
      Glyph(name: "mic-slash", size: 17)
        .foregroundStyle(Color.white)
        .accessibilityHidden(false)
        .accessibilityLabel("Na sala da Revoada, com o microfone desligado")
    } else {
      Logo(tool: .revoada, size: 22)
        .accessibilityHidden(false)
        .accessibilityLabel("Na sala da Revoada")
    }
  }
}

private struct RoomButtons: View {
  let story: RoomStory

  var body: some View {
    HStack(spacing: 8) {
      if story.silent {
        Link(destination: RoomStory.door) {
          Text("Abrir")
            .font(.figtree(.semibold, 16))
            .foregroundStyle(Tool.revoada.bottom)
            .padding(.horizontal, 18)
            .frame(height: 48)
            .background(.white, in: Capsule())
            .contentShape(Capsule())
        }
        .accessibilityLabel("Abrir a Revoada no Apiário")
      } else {
        Button(intent: SwitchRoomMicrophone(story.id)) { microphone }
          .buttonStyle(.plain)
          .accessibilityLabel(story.state.muted ? "Ligar o microfone" : "Desligar o microfone")
        Button(intent: LeaveRoom(story.id)) {
          face("phone-disconnect", ink: .white, on: Color(hex: 0xC2372B))
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Sair da sala")
      }
    }
    .fixedSize()
  }

  @ViewBuilder private var microphone: some View {
    if story.state.muted {
      face("mic-slash", ink: .white, on: .white.opacity(0.2))
    } else {
      face("mic", ink: Tool.revoada.bottom, on: .white)
    }
  }

  private func face(_ glyph: String, ink: Color, on background: Color) -> some View {
    Glyph(name: glyph, size: 22)
      .foregroundStyle(ink)
      .frame(width: 48, height: 48)
      .background(background, in: Circle())
      .contentShape(Circle())
  }
}
