import SwiftUI
import WidgetKit

struct AskWidget: Widget {
  var body: some WidgetConfiguration {
    AppIntentConfiguration(kind: "ask", intent: AskLook.self, provider: Moments<AskLook>()) { moment in
      AskView(look: moment.look)
        .containerBackground(for: .widget) { SurfaceView(surface: moment.look.backdrop.surface(of: .polen)) }
    }
    .configurationDisplayName("Pergunte ao Pólen")
    .description("Começa uma conversa com o Pólen, escrevendo ou ditando.")
    .supportedFamilies([.systemSmall, .systemMedium])
    .contentMarginsDisabled()
  }
}

struct AskView: View {
  let look: AskLook

  @Environment(\.widgetFamily) private var family

  var body: some View {
    Group {
      if family == .systemSmall {
        SmallAsk(touch: look.touch)
      } else {
        WideAsk()
      }
    }
    .dynamicTypeSize(...DynamicTypeSize.xLarge)
  }
}

private struct SmallAsk: View {
  let touch: AskChoice

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      HStack(alignment: .top) {
        Logo(tool: .polen, size: 38)
        Spacer(minLength: 8)
        Glyph(name: touch == .dictate ? "mic" : "pencil", size: 20)
          .honeyButton(width: 40, height: 40)
      }
      Spacer(minLength: 8)
      Text("Pergunte\nao Pólen")
        .font(.figtree(.extrabold, 19))
        .foregroundStyle(Color.paper)
        .lineLimit(2)
        .minimumScaleFactor(0.7)
    }
    .padding(16)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .accessibilityElement()
    .accessibilityLabel(touch == .dictate ? "Ditar uma pergunta para o Pólen" : "Pergunte ao Pólen")
    .widgetURL(Shared.door("ask/\(touch.rawValue)"))
  }
}

private struct WideAsk: View {
  var body: some View {
    VStack(alignment: .leading, spacing: 12) {
      HStack(spacing: 14) {
        Logo(tool: .polen, size: 40)
        Text("Pergunte ao Pólen")
          .font(.figtree(.extrabold, 22))
          .foregroundStyle(Color.paper)
          .lineLimit(1)
          .minimumScaleFactor(0.7)
      }
      .padding(.leading, 4)
      .frame(maxHeight: .infinity)
      ZStack(alignment: .trailing) {
        Link(destination: Shared.door("ask/type")) {
          Text("Escreva aqui")
            .font(.figtree(.medium, 16))
            .foregroundStyle(Color.paperMuted)
            .padding(.leading, 20)
            .frame(maxWidth: .infinity, minHeight: 56, alignment: .leading)
            .background(Color.white.opacity(0.12), in: Capsule())
            .overlay(Capsule().strokeBorder(Color.hairline, lineWidth: 1))
            .contentShape(Capsule())
        }
        .accessibilityLabel("Escrever uma pergunta para o Pólen")
        Link(destination: Shared.door("ask/dictate")) {
          HStack(spacing: 5) {
            Glyph(name: "mic", size: 20)
            Text("Ditar")
              .font(.figtree(.semibold, 16))
              .lineLimit(1)
              .fixedSize()
          }
          .honeyButton(width: 96, height: 44)
        }
        .accessibilityLabel("Ditar uma pergunta para o Pólen")
        .padding(.trailing, 6)
      }
    }
    .padding(16)
    .widgetURL(Shared.door("ask/type"))
  }
}

private struct HoneyButton: ViewModifier {
  let width: CGFloat
  let height: CGFloat

  @Environment(\.widgetRenderingMode) private var mode

  func body(content: Content) -> some View {
    content
      .foregroundStyle(mode == .fullColor ? Color.ink : Color.white)
      .frame(minWidth: width, minHeight: height, maxHeight: height)
      .background(
        mode == .fullColor ? AnyShapeStyle(LinearGradient.honey) : AnyShapeStyle(Color.white.opacity(0.3)),
        in: Capsule()
      )
      .contentShape(Capsule())
      .widgetAccentable()
  }
}

extension View {
  func honeyButton(width: CGFloat, height: CGFloat) -> some View {
    modifier(HoneyButton(width: width, height: height))
  }
}
