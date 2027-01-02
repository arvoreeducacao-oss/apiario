import SwiftUI

struct KeyboardView: View {
  @ObservedObject var dictation: Dictation
  @ObservedObject var typist: Typist
  let showsGlobe: Bool
  let onGlobe: (UIView, UIEvent) -> Void

  var body: some View {
    Group {
      switch dictation.step {
      case .opening, .listening, .writing:
        ListeningView(dictation: dictation)
      case .idle, .stuck:
        if typist.isPickingEmoji {
          VStack(spacing: 0) {
            if KeyStyle.isNewest { EmojiSearch(typist: typist) }
            if typist.query == nil {
              EmojiPad(typist: typist).id(typist.dark)
            } else {
              KeyPad(typist: typist, showsGlobe: showsGlobe, onGlobe: onGlobe)
            }
          }
        } else {
          VStack(spacing: 0) {
            bar
            KeyPad(typist: typist, showsGlobe: showsGlobe, onGlobe: onGlobe)
          }
        }
      }
    }
    .foregroundStyle(typist.dark ? Color.white : .black)
    .environment(\.colorScheme, typist.dark ? .dark : .light)
  }

  private var bar: some View {
    HStack(spacing: 0) {
      if case .stuck(let reason, let again) = dictation.step {
        problem(reason, again: again)
        line
      } else if !typist.written.isEmpty {
        slot("Desfazer", action: typist.undo)
        Color.clear
        Color.clear
      } else {
        ForEach(0..<3, id: \.self) { place in
          if place > 0 { line.opacity(isParted(place) ? 1 : 0) }
          if let suggestion = typist.suggestions.dropFirst(place).first {
            slot(suggestion)
          } else {
            Color.clear
          }
        }
        line.opacity(typist.suggestions.count > 2 ? 1 : 0)
      }
      Button {
        typist.forget()
        dictation.leave()
        dictation.start()
      } label: {
        DictationMark()
          .opacity(typist.dark ? 0.64 : 0.76)
          .frame(width: 18, height: 18)
          .frame(width: 54)
          .frame(maxHeight: .infinity)
          .padding(.bottom, KeyStyle.barLift)
          .contentShape(Rectangle())
      }
      .accessibilityLabel("Ditar")
    }
    .buttonStyle(.plain)
    .frame(height: KeyStyle.bar)
  }

  private var line: some View {
    Rectangle()
      .fill(typist.dark ? Color.white.opacity(0.12) : Color.black.opacity(0.08))
      .frame(width: 1, height: 24)
      .padding(.bottom, KeyStyle.barLift)
  }

  private func isParted(_ place: Int) -> Bool {
    let sides = typist.suggestions.dropFirst(place - 1).prefix(2)
    return sides.count == 2 && !sides.contains(where: \.isFix)
  }

  private func slot(_ suggestion: Suggestion) -> some View {
    slot(
      suggestion.isTyped ? "“\(suggestion.text)”" : suggestion.text,
      opacity: suggestion.isFix ? typist.dark ? 1 : 0.81 : suggestion.isTyped && typist.dark ? 0.79 : nil
    ) {
      typist.accept(suggestion)
    }
    .background {
      if suggestion.isFix {
        Capsule(style: .continuous)
          .fill(Color.white.opacity(typist.dark ? 0.26 : 0.31))
          .frame(height: KeyStyle.current.isGlass ? 28 : 38)
          .padding(.bottom, KeyStyle.barLift)
      }
    }
  }

  private func slot(_ text: String, opacity: Double? = nil, action: @escaping () -> Void) -> some View {
    Button(action: action) {
      Text(text)
        .font(.system(size: 17))
        .lineLimit(1)
        .minimumScaleFactor(0.7)
        .opacity(opacity ?? (typist.dark ? 0.64 : 0.76))
        .padding(.horizontal, 6)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .padding(.bottom, KeyStyle.barLift)
        .contentShape(Rectangle())
    }
  }

  @ViewBuilder
  private func problem(_ reason: String, again: Bool) -> some View {
    Text(reason)
      .font(.system(size: 14))
      .lineLimit(2)
      .minimumScaleFactor(0.8)
      .padding(.leading, 16)
      .accessibilityAddTraits(.updatesFrequently)
    Spacer(minLength: 8)
    if again {
      Button("Tentar de novo", action: dictation.send)
        .font(.system(size: 15, weight: .semibold))
        .frame(maxHeight: .infinity)
    }
    Button(action: dictation.leave) {
      Image(systemName: "xmark").font(.system(size: 15, weight: .semibold)).frame(width: 44)
        .frame(maxHeight: .infinity)
        .contentShape(Rectangle())
    }
    .accessibilityLabel("Fechar o aviso")
  }
}

private struct DictationMark: Shape {
  private static let bars: [(x: CGFloat, top: CGFloat, bottom: CGFloat)] = [
    (5, 37, 51), (22.5, 22, 66), (40, 7, 81), (57.5, 26, 62),
  ]

  func path(in rect: CGRect) -> Path {
    let unit = rect.width / 88
    var bars = Path()
    for bar in Self.bars {
      bars.move(to: CGPoint(x: bar.x * unit, y: bar.top * unit))
      bars.addLine(to: CGPoint(x: bar.x * unit, y: bar.bottom * unit))
    }
    var mark = bars.strokedPath(StrokeStyle(lineWidth: 9 * unit, lineCap: .round))
    mark.addEllipse(in: CGRect(x: 67 * unit, y: 34 * unit, width: 20 * unit, height: 20 * unit))
    return mark.offsetBy(dx: rect.minX, dy: rect.minY)
  }
}

private struct ListeningView: View {
  @ObservedObject var dictation: Dictation
  @Environment(\.colorScheme) private var scheme

  var body: some View {
    VStack(spacing: 0) {
      HStack {
        round("xmark", saying: "Cancelar", filled: false, action: dictation.leave)
        Spacer()
        Text(isWriting ? "Escrevendo…" : clock)
          .font(.system(size: 17, weight: .semibold))
          .monospacedDigit()
          .accessibilityLabel(isWriting ? "Escrevendo" : isOpening ? "Abrindo o microfone" : "Ouvindo")
        Spacer()
        round("checkmark", saying: "Pronto", filled: true, action: dictation.confirm)
          .opacity(isWriting ? 0 : isOpening ? 0.4 : 1)
          .disabled(isWriting || isOpening)
          .accessibilityHidden(isWriting)
      }
      .padding(16)
      Spacer()
      if isWriting {
        ProgressView().controlSize(.large)
      } else {
        wave
        if dictation.isDemo {
          Text("Demonstração: o microfone está desligado, e o texto é um exemplo.")
            .font(.system(size: 15))
            .multilineTextAlignment(.center)
            .opacity(0.7)
            .padding(.horizontal, 16)
            .padding(.top, 12)
        }
      }
      Spacer()
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
  }

  private var isOpening: Bool { dictation.step == .opening }

  private var isWriting: Bool { dictation.step == .writing }

  private var clock: String {
    let whole = Int(dictation.seconds)
    return String(format: "%d:%02d", whole / 60, whole % 60)
  }

  private var wave: some View {
    HStack(spacing: 5) {
      ForEach(Array(dictation.levels.enumerated()), id: \.offset) { _, level in
        Capsule().frame(width: 5, height: 10 + 62 * level)
      }
    }
    .frame(height: 72)
    .animation(.linear(duration: 0.08), value: dictation.levels)
    .accessibilityHidden(true)
  }

  private func round(_ symbol: String, saying: String, filled: Bool, action: @escaping () -> Void) -> some View {
    let isDark = scheme == .dark
    let fill: Color = filled == isDark ? .white : isDark ? Color(white: 0.3) : Color(white: 0.1)
    let ink: Color = filled == isDark ? Color(white: 0.1) : .white
    return Button(action: action) {
      Image(systemName: symbol)
        .font(.system(size: 17, weight: .semibold))
        .foregroundStyle(ink)
        .frame(width: 44, height: 44)
        .background(fill, in: Circle())
    }
    .buttonStyle(.plain)
    .accessibilityLabel(saying)
  }
}
