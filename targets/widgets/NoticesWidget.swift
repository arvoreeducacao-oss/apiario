import SwiftUI
import WidgetKit

struct NoticesWidget: Widget {
  var body: some WidgetConfiguration {
    AppIntentConfiguration(kind: "notices", intent: NoticesLook.self, provider: Moments<NoticesLook>()) { moment in
      NoticesView(look: moment.look, phone: moment.phone, now: moment.date)
        .containerBackground(for: .widget) { SurfaceView(surface: moment.look.backdrop.surface) }
    }
    .configurationDisplayName("Precisa de você")
    .description("Mostra os avisos mais novos, com um toque para abrir.")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    .contentMarginsDisabled()
  }
}

struct NoticesView: View {
  let look: NoticesLook
  let phone: Phone
  let now: Date

  @Environment(\.widgetFamily) private var family

  var body: some View {
    let notices = phone.notices(of: look.shown)
    Group {
      if let newest = notices.first {
        if family == .systemSmall {
          NewestNotice(notice: newest, more: notices.count - 1, now: now)
        } else {
          NoticeList(notices: notices, now: now)
        }
      } else {
        NoNotices(on: phone.noticesOn)
      }
    }
    .dynamicTypeSize(...DynamicTypeSize.xLarge)
  }
}

private struct NoticeList: View {
  private static let header: CGFloat = 44
  private static let row: CGFloat = 44
  private static let roomyRow: CGFloat = 62
  private static let tallestRow: CGFloat = 74

  let notices: [KeptNotice]
  let now: Date

  var body: some View {
    GeometryReader { space in
      let room = space.size.height - Self.header - 8
      let rows = min(max(Int(room / Self.row), 1), notices.count)
      let height = min(room / CGFloat(rows), Self.tallestRow)
      VStack(spacing: 0) {
        HStack(alignment: .firstTextBaseline) {
          Text("Precisa de você")
            .font(.figtree(.extrabold, 16))
            .foregroundStyle(Color.paper)
          Spacer(minLength: 8)
          if notices.count > rows {
            Text("mais \(notices.count - rows)")
              .font(.figtree(.semibold, 13))
              .foregroundStyle(Color.paperMuted)
          }
        }
        .lineLimit(1)
        .frame(height: Self.header)
        ForEach(Array(notices.prefix(rows).enumerated()), id: \.element.id) { index, notice in
          Link(destination: Shared.door("notice/\(notice.id)")) {
            NoticeRow(notice: notice, roomy: height >= Self.roomyRow, now: now)
              .frame(height: height)
              .overlay(alignment: .top) {
                Rectangle().fill(Color.hairline).frame(height: index > 0 ? 1 : 0)
              }
              .contentShape(Rectangle())
          }
          .accessibilityLabel("Abrir \(notice.tool.label): \(notice.title), \(moment(notice.at, now))")
        }
        Spacer(minLength: 0)
      }
      .padding(.horizontal, 16)
    }
    .widgetURL(Shared.door("home"))
  }
}

private struct NoticeRow: View {
  let notice: KeptNotice
  let roomy: Bool
  let now: Date

  @Environment(\.widgetRenderingMode) private var mode

  var body: some View {
    HStack(spacing: 10) {
      ToolTile(tool: notice.tool, size: 34)
      VStack(alignment: .leading, spacing: 1) {
        Text(notice.title)
          .font(.figtree(.semibold, 15))
          .foregroundStyle(Color.paper)
          .minimumScaleFactor(0.86)
        if roomy, !notice.body.isEmpty {
          Text(notice.body)
            .font(.figtree(.medium, 13.5))
            .foregroundStyle(Color.paper.opacity(0.88))
        }
        Text("\(notice.tool.label), \(moment(notice.at, now))")
          .font(.figtree(.medium, 12.5))
          .foregroundStyle(Color.paperMuted)
      }
      .lineLimit(1)
      .frame(maxWidth: .infinity, alignment: .leading)
      Text("Ver")
        .font(.figtree(.semibold, 14.5))
        .foregroundStyle(mode == .fullColor ? Color.ink : Color.white)
        .fixedSize()
        .frame(width: 48, height: 32)
        .background(mode == .fullColor ? Color.white : Color.white.opacity(0.28), in: Capsule())
        .widgetAccentable()
    }
  }
}

private struct NewestNotice: View {
  let notice: KeptNotice
  let more: Int
  let now: Date

  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      HStack {
        ToolTile(tool: notice.tool, size: 34)
        Spacer(minLength: 8)
        if more > 0 {
          Text("mais \(more)")
            .font(.figtree(.semibold, 13))
            .foregroundStyle(Color.paperMuted)
        }
      }
      Spacer(minLength: 6)
      Text(notice.title)
        .font(.figtree(.semibold, 16))
        .foregroundStyle(Color.paper)
        .lineLimit(3)
        .minimumScaleFactor(0.85)
      Text("\(notice.tool.label), \(moment(notice.at, now))")
        .font(.figtree(.medium, 12.5))
        .foregroundStyle(Color.paperMuted)
        .lineLimit(1)
    }
    .padding(16)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .accessibilityElement()
    .accessibilityLabel("Abrir \(notice.tool.label): \(notice.title), \(moment(notice.at, now))")
    .widgetURL(Shared.door("notice/\(notice.id)"))
  }
}

private struct NoNotices: View {
  let on: Bool

  @Environment(\.widgetRenderingMode) private var mode

  var body: some View {
    VStack(spacing: 10) {
      Glyph(name: on ? "check" : "bell", size: 24)
        .foregroundStyle(mode == .fullColor ? Color.ink : Color.white)
        .frame(width: 47, height: 52)
        .background(
          mode == .fullColor ? AnyShapeStyle(LinearGradient.honey) : AnyShapeStyle(Color.white.opacity(0.28)),
          in: Hexagon()
        )
        .widgetAccentable()
      Text(on ? "Nada esperando você" : "Ligue os avisos no Apiário")
        .font(.figtree(.semibold, 16))
        .foregroundStyle(Color.paper)
        .multilineTextAlignment(.center)
        .minimumScaleFactor(0.8)
    }
    .padding(16)
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .widgetURL(Shared.door(on ? "home" : "notices/on"))
  }
}

func moment(_ at: Date, _ now: Date) -> String {
  let calendar = Calendar.current
  let parts = calendar.dateComponents([.day, .month, .hour, .minute], from: at)
  if calendar.isDate(at, inSameDayAs: now) {
    return String(format: "%d:%02d", parts.hour ?? 0, parts.minute ?? 0)
  }
  if let yesterday = calendar.date(byAdding: .day, value: -1, to: now), calendar.isDate(at, inSameDayAs: yesterday) {
    return "ontem"
  }
  return String(format: "%02d/%02d", parts.day ?? 0, parts.month ?? 0)
}
