import SwiftUI

struct EmojiSearch: View {
  static let height: CGFloat = 54

  private static let results = KeyStyle.bar + KeyStyle.emojiExtra - height
  private static let blink = 0.5

  @ObservedObject var typist: Typist

  var body: some View {
    VStack(spacing: 0) {
      field
        .padding(.horizontal, 9)
        .padding(.top, 10)
        .frame(height: Self.height, alignment: .top)
      if typist.query != nil { results }
    }
  }

  private var ink: Color { typist.dark ? .white : .black }

  private var field: some View {
    HStack(spacing: 0) {
      Button(action: typist.search) {
        HStack(spacing: 5.3) {
          Image(systemName: "magnifyingglass")
            .font(.system(size: 16.5))
            .opacity(0.53)
          words
          Spacer(minLength: 0)
        }
        .padding(.leading, 11.2)
        .frame(maxHeight: .infinity)
        .contentShape(Rectangle())
      }
      .accessibilityLabel("Buscar emoji")
      .accessibilityValue(typist.query ?? "")
      if let query = typist.query {
        Button(action: typist.clearSearch) {
          Image(systemName: "xmark.circle.fill")
            .font(.system(size: 17))
            .opacity(0.53)
            .frame(width: 44, height: 44)
            .contentShape(Rectangle())
        }
        .accessibilityLabel(query.isEmpty ? "Fechar a busca" : "Limpar a busca")
      }
    }
    .buttonStyle(.plain)
    .frame(height: 40)
    .background(ink.opacity(typist.dark ? 0.114 : 0.07), in: Capsule())
  }

  @ViewBuilder
  private var words: some View {
    if let query = typist.query {
      if query.isEmpty {
        placeholder.overlay(alignment: .leading) { caret.offset(x: -2) }
      } else {
        Text(query)
          .font(.system(size: 17))
          .lineLimit(1)
          .truncationMode(.head)
          .overlay(alignment: .trailing) { caret.offset(x: 3) }
      }
    } else {
      placeholder
    }
  }

  private var caret: some View {
    TimelineView(.periodic(from: .now, by: Self.blink)) { time in
      Capsule()
        .fill(Color(uiColor: .systemBlue))
        .frame(width: 2, height: 21)
        .opacity(Int(time.date.timeIntervalSinceReferenceDate / Self.blink) % 2 == 0 ? 1 : 0)
    }
  }

  private var placeholder: some View {
    Text("Buscar Emoji").font(.system(size: 17)).opacity(0.53)
  }

  private var results: some View {
    let found = typist.found
    return Group {
      if found.isEmpty {
        Text(typist.query?.isEmpty == false ? "Nenhum emoji encontrado" : "")
          .font(.system(size: 15))
          .opacity(0.53)
      } else {
        ScrollView(.horizontal, showsIndicators: false) {
          LazyHStack(spacing: 0) {
            ForEach(found, id: \.text) { emoji in
              let shown = typist.emojis.shown(emoji)
              Button {
                UIDevice.current.playInputClick()
                typist.write(emoji: shown)
              } label: {
                Text(shown).font(.system(size: 34)).fixedSize().frame(width: 50, height: 50)
              }
              .buttonStyle(.plain)
            }
          }
          .padding(.horizontal, 7)
        }
        .id(typist.query)
      }
    }
    .frame(maxWidth: .infinity)
    .frame(height: Self.results)
  }
}
