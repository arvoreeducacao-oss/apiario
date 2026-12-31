import AppIntents
import SwiftUI
import WidgetKit

struct PolenWidget: Widget {
  var body: some WidgetConfiguration {
    AppIntentConfiguration(kind: "polen", intent: PolenLook.self, provider: PolenMoments()) { moment in
      PolenBody(moment: moment)
        .containerBackground(for: .widget) { PolenSurface() }
    }
    .configurationDisplayName("Pólen")
    .description("Mostra um widget que você pediu ao Pólen.")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    .contentMarginsDisabled()
  }
}

private struct PolenBody: View {
  let moment: PolenMoment

  @Environment(\.redactionReasons) private var hidden

  var body: some View {
    Group {
      switch moment.scene {
      case .shown(let view, let online):
        if hidden.contains(.privacy) {
          PolenLocked(title: view.title)
        } else {
          PolenFace(view: view, age: PolenAge(view, online: online, now: moment.date))
        }
      case .reading(let title):
        PolenReadingFirst(title: title)
      case .stopped(let title, let since):
        let when = since.map { PolenWhen($0, now: moment.date) }
        PolenWarning(
          title: title,
          note: when?.since,
          warning: "O widget parou de atualizar",
          button: "Consertar com o Pólen",
          short: (when?.stopped ?? "Parou de atualizar", "Consertar"),
          act: .open("ask/type")
        )
      case .gone:
        PolenWarning(
          warning: "Este widget foi excluído",
          button: "Escolher outro",
          short: ("Este widget foi excluído", "Trocar"),
          act: .open("widgets/change")
        )
      case .empty:
        PolenWarning(
          warning: "Peça um widget ao Pólen",
          button: "Pedir",
          short: ("Peça um widget ao Pólen", "Pedir"),
          act: .open("ask/type")
        )
      case .away:
        PolenWarning(
          warning: "Sem conexão com o Pólen",
          button: "Tentar de novo",
          short: ("Sem conexão", "Tentar"),
          act: .look
        )
      case .closed:
        PolenWarning(
          warning: "Entre no Pólen para ver o seu widget",
          button: "Entrar",
          short: ("Entre no Pólen", "Entrar"),
          act: .open("tool/polen")
        )
      }
    }
    .modifier(PolenInked())
    .dynamicTypeSize(...DynamicTypeSize.xLarge)
  }
}

private struct PolenWarning: View {
  enum Act {
    case open(String)
    case look
  }

  var title = "Pólen"
  var note: String?
  let warning: String
  let button: String
  let short: (warning: String, button: String)
  let act: Act

  @Environment(\.widgetFamily) private var family
  @Environment(\.polenInk) private var ink

  private var small: Bool { family == .systemSmall }

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      PolenHead(title: title, note: small ? nil : note)
      Spacer(minLength: 6)
      Text(small ? short.warning : warning)
        .font(.figtree(.bold, small ? 15 : 16))
        .foregroundStyle(ink.text)
        .lineLimit(small ? 3 : 2)
        .minimumScaleFactor(0.8)
      if small {
        Spacer(minLength: 6)
      }
      go.padding(.top, small ? 0 : 14)
    }
    .padding(.horizontal, 16)
    .padding(.vertical, 14)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .widgetURL(address)
  }

  @ViewBuilder private var go: some View {
    let label = PolenGoLabel(label: small ? short.button : button, wide: true)
    switch act {
    case .look:
      Button(intent: LookAgain()) { label }.buttonStyle(.plain)
    case .open(let asked):
      if small {
        label
      } else {
        Link(destination: Shared.door(asked)) { label }
      }
    }
  }

  private var address: URL {
    if case .open(let asked) = act { Shared.door(asked) } else { Shared.door("tool/polen") }
  }
}

private struct PolenLocked: View {
  let title: String

  @Environment(\.widgetFamily) private var family
  @Environment(\.polenInk) private var ink

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      PolenHead(title: title)
      Spacer(minLength: 0)
      if family == .systemSmall {
        VStack(alignment: .leading, spacing: 6) {
          Glyph(name: "lock", size: 20).foregroundStyle(ink.muted)
          Text("Desbloqueie para ver").font(.figtree(.bold, 15))
        }
      } else {
        HStack(spacing: 12) {
          Glyph(name: "lock", size: 20).foregroundStyle(ink.muted)
          Text("Desbloqueie para ver").font(.figtree(.bold, 16))
        }
      }
      Spacer(minLength: 0)
    }
    .foregroundStyle(ink.text)
    .padding(.horizontal, 16)
    .padding(.vertical, 14)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }
}

private struct PolenReadingFirst: View {
  let title: String

  @Environment(\.widgetFamily) private var family
  @Environment(\.polenInk) private var ink

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      PolenHead(title: title)
      if family == .systemSmall {
        bone(72, 24).padding(.top, 14)
        bone(104, 14).padding(.top, 10)
        bone(80, 12).padding(.top, 8)
      } else {
        HStack(spacing: 12) {
          bone(52, 22)
          VStack(alignment: .leading, spacing: 6) {
            bone(140, 14)
            bone(96, 12)
          }
        }
        .frame(minHeight: 44)
        .padding(.top, 6)
        bone(180, 12).padding(.top, 12)
        bone(160, 12).padding(.top, 10)
      }
    }
    .padding(.horizontal, 16)
    .padding(.vertical, 14)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .accessibilityElement()
    .accessibilityLabel("\(title), lendo pela primeira vez")
    .widgetURL(Shared.door("tool/polen"))
  }

  private func bone(_ width: CGFloat, _ height: CGFloat) -> some View {
    RoundedRectangle(cornerRadius: 6).fill(ink.track).frame(width: width, height: height)
  }
}
