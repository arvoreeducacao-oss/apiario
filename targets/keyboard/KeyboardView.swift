import SwiftUI

struct KeyboardView: View {
  @ObservedObject var dictation: Dictation
  @ObservedObject var typist: Typist
  let showsGlobe: Bool
  let onGlobe: (UIView, UIEvent) -> Void

  var body: some View {
    Group {
      switch dictation.step {
      case .listening, .writing:
        ListeningView(dictation: dictation)
      case .idle, .stuck:
        VStack(spacing: 0) {
          bar
          KeyPad(typist: typist, showsGlobe: showsGlobe, onGlobe: onGlobe)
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
      } else if !typist.written.isEmpty {
        slot("Desfazer", action: typist.undo)
        line
        Color.clear
        line
        Color.clear
      } else {
        ForEach(0..<3, id: \.self) { place in
          if place > 0 { line }
          if let suggestion = typist.suggestions.dropFirst(place).first {
            slot(suggestion.isTyped ? "“\(suggestion.text)”" : suggestion.text) { typist.accept(suggestion) }
          } else {
            Color.clear
          }
        }
      }
      line
      Button {
        typist.forget()
        dictation.leave()
        dictation.start()
      } label: {
        Image(systemName: typist.dark ? "mic.fill" : "mic").font(.system(size: 22)).frame(width: 52, height: 48)
          .contentShape(Rectangle())
      }
      .accessibilityLabel("Ditar")
    }
    .buttonStyle(.plain)
    .frame(height: 48)
    .padding(.top, 1)
    .frame(height: KeyStyle.bar, alignment: .top)
  }

  private var line: some View {
    Rectangle()
      .fill(typist.dark ? Color.white.opacity(0.12) : Color.black.opacity(0.08))
      .frame(width: 1, height: 24)
  }

  private func slot(_ text: String, action: @escaping () -> Void) -> some View {
    Button(action: action) {
      Text(text)
        .font(.system(size: 17))
        .lineLimit(1)
        .minimumScaleFactor(0.7)
        .opacity(typist.dark ? 0.64 : 0.76)
        .padding(.horizontal, 6)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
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
        .frame(minHeight: 44)
    }
    Button(action: dictation.leave) {
      Image(systemName: "xmark").font(.system(size: 15, weight: .semibold)).frame(width: 44, height: 44)
        .contentShape(Rectangle())
    }
    .accessibilityLabel("Fechar o aviso")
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
          .accessibilityLabel(isWriting ? "Escrevendo" : "Ouvindo")
        Spacer()
        round("checkmark", saying: "Pronto", filled: true, action: dictation.confirm)
          .opacity(isWriting ? 0 : 1)
          .disabled(isWriting)
          .accessibilityHidden(isWriting)
      }
      .padding(16)
      Spacer()
      if isWriting {
        ProgressView().controlSize(.large)
      } else {
        wave
      }
      Spacer()
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
  }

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
