import SwiftUI
import WidgetKit

struct RecordWidget: Widget {
  var body: some WidgetConfiguration {
    AppIntentConfiguration(kind: "record", intent: RecordLook.self, provider: Moments<RecordLook>()) { moment in
      RecordView(look: moment.look, recording: moment.phone.recording)
        .containerBackground(for: .widget) { SurfaceView(surface: moment.look.backdrop.surface(of: .zumzum)) }
    }
    .configurationDisplayName("Gravar reunião")
    .description("Começa a gravar a reunião no ZumZum com um toque.")
    .supportedFamilies([.systemSmall, .systemMedium])
    .contentMarginsDisabled()
  }
}

struct RecordView: View {
  let look: RecordLook
  let recording: Recording?

  @Environment(\.widgetFamily) private var family
  @Environment(\.widgetRenderingMode) private var mode

  private var title: String {
    guard let recording else { return "Gravar reunião" }
    return recording.runningSince == nil ? "Pausada" : "Gravando"
  }

  private var ink: Color {
    mode == .fullColor && look.backdrop == .tool ? Tool.zumzum.ink : .paper
  }

  var body: some View {
    Group {
      if family == .systemSmall {
        VStack(alignment: .leading, spacing: 0) {
          HStack(alignment: .top) {
            RecordButton(recording: recording, size: recording == nil ? 72 : 58)
            Spacer(minLength: 6)
            brand
          }
          Spacer(minLength: 6)
          words
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
      } else {
        HStack(spacing: 18) {
          RecordButton(recording: recording, size: 92)
          words
          Spacer(minLength: 0)
        }
        .frame(maxHeight: .infinity)
        .overlay(alignment: .topTrailing) { brand }
      }
    }
    .padding(16)
    .dynamicTypeSize(...DynamicTypeSize.xLarge)
    .accessibilityElement()
    .accessibilityLabel(recording == nil ? title : "Abrir a gravação. \(title)")
    .widgetURL(Shared.door(recording == nil ? "record/start" : "record/open"))
  }

  @ViewBuilder private var brand: some View {
    if look.backdrop == .tool {
      Logo(tool: .zumzum, size: 26)
    } else {
      ToolTile(tool: .zumzum, size: 26)
    }
  }

  private var words: some View {
    VStack(alignment: .leading, spacing: 1) {
      Text(title)
        .font(.figtree(.extrabold, family == .systemSmall ? 17 : 21))
        .lineLimit(1)
        .minimumScaleFactor(0.7)
      if let recording {
        Group {
          if let started = recording.started {
            Text(started, style: .timer)
          } else {
            Text(clock(recording.recorded))
          }
        }
        .font(.figtree(.extrabold, 19))
        .monospacedDigit()
        .lineLimit(1)
      }
    }
    .foregroundStyle(ink)
  }
}

private struct RecordButton: View {
  let recording: Recording?
  let size: CGFloat

  @Environment(\.widgetRenderingMode) private var mode

  var body: some View {
    ZStack {
      Circle().fill(mode == .fullColor ? Color.recordRed.opacity(0.28) : Color.white.opacity(0.14))
      Circle().fill(mode == .fullColor ? Color.recordRed : Color.white.opacity(0.28)).padding(size * 0.09)
      mark
    }
    .frame(width: size, height: size)
    .widgetAccentable()
  }

  @ViewBuilder private var mark: some View {
    let radius = size / 2
    if let recording {
      let paused = recording.runningSince == nil
      let bars: [CGFloat] = paused ? [0.6, 0.6] : [0.26, 0.56, 0.38, 0.66, 0.3]
      HStack(spacing: radius * (paused ? 0.23 : 0.1)) {
        ForEach(bars.indices, id: \.self) { index in
          Capsule()
            .fill(.white)
            .frame(width: radius * (paused ? 0.17 : 0.1), height: radius * bars[index])
        }
      }
    } else {
      Circle().fill(.white).frame(width: radius * 0.52, height: radius * 0.52)
    }
  }
}

func clock(_ time: TimeInterval) -> String {
  let seconds = max(Int(time), 0)
  let minutes = seconds / 60 % 60
  return seconds >= 3600
    ? String(format: "%d:%02d:%02d", seconds / 3600, minutes, seconds % 60)
    : String(format: "%d:%02d", minutes, seconds % 60)
}
