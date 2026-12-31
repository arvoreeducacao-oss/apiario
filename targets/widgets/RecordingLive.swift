import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

struct RecordingLive: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: RecordingLiveAttributes.self) { context in
      RecordingLiveCard(story: RecordingStory(context))
        .activityBackgroundTint(Color(hex: 0x101622, opacity: 0.5))
        .activitySystemActionForegroundColor(.paper)
        .widgetURL(RecordingStory.door)
    } dynamicIsland: { context in
      let story = RecordingStory(context)
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          ToolTile(tool: .zumzum, size: 40).padding(.leading, 6)
        }
        DynamicIslandExpandedRegion(.trailing) {
          RecordingFigure(story: story).padding(.trailing, 6)
        }
        DynamicIslandExpandedRegion(.bottom) {
          RecordingIsland(story: story)
        }
      } compactLeading: {
        RecordingMark(story: story).padding(.leading, 2)
      } compactTrailing: {
        RecordingIslandWord(story: story).padding(.trailing, 2)
      } minimal: {
        RecordingMark(story: story)
      }
      .widgetURL(RecordingStory.door)
      .keylineTint(story.isRecording ? Tool.zumzum.glow : nil)
    }
  }
}

struct RecordingStory {
  typealias State = RecordingLiveAttributes.ContentState

  let id: String
  let state: State
  let silent: Bool

  init(_ context: ActivityViewContext<RecordingLiveAttributes>) {
    self.init(id: context.attributes.id, state: context.state, silent: context.isStale)
  }

  init(id: String, state: State, silent: Bool) {
    self.id = id
    self.state = state
    self.silent = silent
  }

  static var door: URL { Shared.door("record/open") }

  var isOpen: Bool { !silent && state.phase.isOpen }

  var isRecording: Bool { isOpen && state.phase == .recording }

  var canPause: Bool { isRecording }

  var canResume: Bool { isOpen && (state.phase == .paused || state.phase == .waiting) }

  var showsClock: Bool { canPause || canResume }

  var started: Date? {
    isRecording ? state.runningSince?.addingTimeInterval(-state.recorded) : nil
  }

  var sent: Int? { isSending ? state.sent : nil }

  private var isSending: Bool { !silent && state.phase == .sending }

  var title: String {
    if silent {
      return state.phase.isOpen ? "Sem sinal" : "Falta enviar"
    }
    switch state.phase {
    case .recording: return "Gravando"
    case .paused, .onCall: return "Pausada"
    case .waiting: return "Sem microfone"
    case .sending, .sent: return "Terminada"
    case .held: return "Falta enviar"
    }
  }

  var line: String {
    if silent {
      return "Abra o Apiário"
    }
    switch state.phase {
    case .recording, .paused, .waiting: return clock(state.recorded)
    case .onCall: return "Volta depois da ligação"
    case .sending: return said("Enviando")
    case .sent: return said("No ZumZum")
    case .held: return "Abra o Apiário"
    }
  }

  private func said(_ step: String) -> String {
    let minutes = Int((state.recorded / 60).rounded())
    guard state.recorded > 0 else { return step }
    guard minutes > 0 else { return "\(Int(state.recorded)) s · \(step)" }
    let long = minutes < 60 ? "\(minutes) min" : minutes % 60 == 0 ? "\(minutes / 60) h" : "\(minutes / 60) h \(minutes % 60) min"
    return "\(long) · \(step)"
  }
}

struct RecordingLiveCard: View {
  let story: RecordingStory

  var body: some View {
    HStack(spacing: 8) {
      HStack(spacing: 12) {
        ToolTile(tool: .zumzum, size: 48)
        VStack(alignment: .leading, spacing: 1) {
          Text(story.title)
            .font(.figtree(.semibold, 17))
            .lineLimit(1)
            .minimumScaleFactor(0.85)
          HStack(spacing: 8) {
            RecordingLine(story: story)
            if story.isRecording {
              RecordingWave(bars: Array(story.state.bars.suffix(6)), count: 6, tallest: 16)
            }
          }
        }
      }
      .foregroundStyle(Color.white)
      .accessibilityElement(children: .combine)
      Spacer(minLength: 0)
      RecordingButtons(story: story)
    }
    .padding(.leading, 15)
    .padding(.trailing, 13)
    .padding(.vertical, 15)
    .dynamicTypeSize(...DynamicTypeSize.large)
  }
}

private struct RecordingLine: View {
  let story: RecordingStory

  var body: some View {
    Group {
      if let started = story.started {
        HiveSince(at: started, runs: true, now: .now, ahead: 60, leads: true)
      } else {
        Text(story.line)
          .monospacedDigit()
          .lineLimit(1)
          .minimumScaleFactor(0.8)
      }
    }
    .font(.figtree(.medium, 15))
    .foregroundStyle(Color.white.opacity(0.86))
  }
}

private struct RecordingWave: View {
  let bars: [Int]
  let count: Int
  let tallest: CGFloat

  var body: some View {
    HStack(spacing: 3) {
      ForEach(0..<count, id: \.self) { index in
        Capsule().frame(width: 3, height: height(index))
      }
    }
    .frame(height: tallest)
    .foregroundStyle(Tool.zumzum.glow)
    .accessibilityHidden(true)
  }

  private func height(_ index: Int) -> CGFloat {
    let at = index - (count - bars.count)
    return at < 0 ? 4 : max(4, tallest * CGFloat(min(bars[at], 100)) / 100)
  }
}

private struct RecordingButtons: View {
  let story: RecordingStory
  var island = false

  var body: some View {
    HStack(spacing: 8) {
      if story.isOpen {
        if !island {
          RecordingToggle(story: story)
        }
        Button(intent: StopRecording(story.id)) {
          pill("Terminar", glyph: island ? "stop" : nil)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Terminar a gravação")
      } else {
        Link(destination: RecordingStory.door) {
          pill("Abrir")
        }
        .accessibilityLabel("Abrir no Apiário")
      }
    }
    .fixedSize()
  }

  private func pill(_ text: String, glyph: String? = nil) -> some View {
    HStack(spacing: 8) {
      if let glyph {
        Glyph(name: glyph, size: 17)
      }
      Text(text).font(.figtree(.semibold, 16))
    }
    .foregroundStyle(Tool.zumzum.bottom)
    .padding(.horizontal, 18)
    .frame(height: 48)
    .background(island ? Color(hex: 0xF2F0E9) : .white, in: Capsule())
    .contentShape(Capsule())
  }
}

private struct RecordingToggle: View {
  let story: RecordingStory

  var body: some View {
    if story.canPause {
      Button(intent: PauseRecording(story.id)) {
        face("pause", ink: .white, on: .white.opacity(0.2))
      }
      .buttonStyle(.plain)
      .accessibilityLabel("Pausar a gravação")
    } else if story.canResume {
      resume.accessibilityLabel("Continuar a gravação")
    }
  }

  @ViewBuilder private var resume: some View {
    let play = face("play", ink: Tool.zumzum.bottom, on: Tool.zumzum.glow)
    if #available(iOS 18.0, *) {
      Button(intent: ResumeRecording(story.id)) { play }.buttonStyle(.plain)
    } else {
      Link(destination: RecordingStory.door) { play }
    }
  }

  private func face(_ glyph: String, ink: Color, on background: Color) -> some View {
    Glyph(name: glyph, size: 20)
      .foregroundStyle(ink)
      .frame(width: 48, height: 48)
      .background(background, in: Circle())
      .contentShape(Circle())
  }
}

private struct RecordingFigure: View {
  let story: RecordingStory

  var body: some View {
    Group {
      if let started = story.started {
        HiveSince(at: started, runs: true, now: .now, ahead: 60)
          .foregroundStyle(Tool.zumzum.glow)
      } else if story.isOpen {
        Text(clock(story.state.recorded)).foregroundStyle(Color.white)
      } else if let sent = story.sent {
        Text("\(sent)%").foregroundStyle(Color.white).contentTransition(.numericText())
      }
    }
    .font(.figtree(.semibold, fixed: story.state.recorded < HiveSince.hour ? 28 : 22))
    .monospacedDigit()
    .lineLimit(1)
    .frame(height: 40)
  }
}

private struct RecordingIsland: View {
  let story: RecordingStory

  var body: some View {
    HStack(spacing: 14) {
      RecordingToggle(story: story)
      VStack(alignment: .leading, spacing: 5) {
        Text(story.title)
          .font(.figtree(.semibold, 17))
          .foregroundStyle(Color.white)
          .lineLimit(1)
          .minimumScaleFactor(0.85)
        if story.isRecording {
          RecordingWave(bars: story.state.bars, count: 11, tallest: 20)
        } else if !story.showsClock {
          Text(story.line)
            .font(.figtree(.medium, 14))
            .foregroundStyle(Color.white.opacity(0.68))
            .lineLimit(1)
            .minimumScaleFactor(0.8)
        }
        if let sent = story.sent {
          RecordingProgress(sent: sent)
        }
      }
      .accessibilityElement(children: .combine)
      Spacer(minLength: 0)
      RecordingButtons(story: story, island: true)
    }
    .padding(.horizontal, 6)
    .padding(.top, 8)
    .padding(.bottom, 6)
    .dynamicTypeSize(...DynamicTypeSize.large)
  }
}

private struct RecordingProgress: View {
  let sent: Int

  var body: some View {
    GeometryReader { space in
      Capsule()
        .fill(Color.white.opacity(0.2))
        .overlay(alignment: .leading) {
          Capsule().fill(Color.white).frame(width: space.size.width * CGFloat(sent) / 100)
        }
    }
    .frame(height: 6)
    .accessibilityLabel("\(sent)% enviado")
  }
}

private struct RecordingMark: View {
  let story: RecordingStory

  var body: some View {
    if story.isOpen, !story.isRecording {
      Glyph(name: "pause", size: 17)
        .foregroundStyle(Color.white)
        .accessibilityHidden(false)
        .accessibilityLabel("Gravação pausada")
    } else {
      Logo(tool: .zumzum, size: 22)
        .accessibilityHidden(false)
        .accessibilityLabel(story.isRecording ? "Gravando" : "ZumZum")
    }
  }
}

private struct RecordingIslandWord: View {
  let story: RecordingStory

  var body: some View {
    Group {
      if let started = story.started {
        HiveSince(at: started, runs: true, now: .now, ahead: 60).foregroundStyle(Tool.zumzum.glow)
      } else {
        Text(word).foregroundStyle(Color.white)
      }
    }
    .font(.figtree(.semibold, fixed: 14.5))
    .monospacedDigit()
    .lineLimit(1)
  }

  private var word: String {
    if story.isOpen {
      return clock(story.state.recorded)
    }
    if story.silent || story.state.phase == .held {
      return "Abrir"
    }
    return story.sent.map { "\($0)%" } ?? "Enviando"
  }
}
