import SwiftUI

private enum Look {
  static let card = Color(red: 26 / 255, green: 18 / 255, blue: 14 / 255)
  static let raise = Color(red: 36 / 255, green: 26 / 255, blue: 21 / 255)
  static let tile = Color(red: 31 / 255, green: 29 / 255, blue: 24 / 255)
  static let ink = Color(red: 255 / 255, green: 249 / 255, blue: 244 / 255)
  static let quiet = ink.opacity(0.72)
  static let line = Color.white.opacity(0.14)
}

struct ShareSheet: View {
  @ObservedObject var model: ShareModel

  var body: some View {
    ZStack(alignment: .bottom) {
      Color.black.opacity(0.001)
        .ignoresSafeArea()
        .onTapGesture(perform: model.cancel)
        .accessibilityHidden(true)
      ViewThatFits(in: .vertical) {
        card
        ScrollView { card }
      }
      .background(alignment: .bottom) {
        UnevenRoundedRectangle(topLeadingRadius: 28, topTrailingRadius: 28, style: .continuous)
          .fill(Look.card)
          .shadow(color: .black.opacity(0.3), radius: 20, y: -6)
          .ignoresSafeArea(edges: .bottom)
      }
    }
    .foregroundStyle(Look.ink)
    .accessibilityAction(.escape, model.cancel)
  }

  private var card: some View {
    VStack(alignment: .leading, spacing: 0) {
      header
      if case .stuck(let reason) = model.step {
        note(reason)
      } else if let warning = model.warning {
        note(warning)
      }
      if showsDestinations {
        ForEach(model.destinations) { destination in
          Rectangle().fill(Look.line).frame(height: 1)
          DestinationRow(destination: destination, leaving: model.step == .leaving(destination)) {
            Task { await model.send(to: destination) }
          }
        }
      }
    }
    .padding(.horizontal, 16)
    .padding(.top, 20)
    .padding(.bottom, 8)
    .frame(maxWidth: .infinity, alignment: .leading)
  }

  private var showsDestinations: Bool {
    switch model.step {
    case .choosing, .leaving: true
    case .reading, .stuck: false
    }
  }

  private var header: some View {
    HStack(spacing: 12) {
      Preview(draft: model.draft, reading: model.step == .reading)
      VStack(alignment: .leading, spacing: 2) {
        Text(title).font(.headline)
        if let detail {
          Text(detail).font(.subheadline).foregroundStyle(Look.quiet).lineLimit(1)
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      .accessibilityElement(children: .combine)
      .accessibilityAddTraits(.isHeader)
      Button(action: model.cancel) {
        Image(decorative: "icon-x")
          .renderingMode(.template)
          .resizable()
          .frame(width: 18, height: 18)
          .frame(width: 44, height: 44)
          .background(.white.opacity(0.1), in: Circle())
      }
      .accessibilityLabel("Fechar")
    }
    .padding(.bottom, 16)
  }

  private func note(_ text: String) -> some View {
    Text(text)
      .font(.subheadline)
      .foregroundStyle(Look.quiet)
      .fixedSize(horizontal: false, vertical: true)
      .padding(.bottom, 16)
  }

  private var title: String {
    guard let draft = model.draft else {
      return "Lendo o que você compartilhou…"
    }
    let count = draft.files.count
    switch SharedKind(draft.files) {
    case .sound: return count == 1 ? "Áudio" : "\(count) áudios"
    case .photo: return count == 1 ? "Foto" : "\(count) fotos"
    case .video: return count == 1 ? "Vídeo" : "\(count) vídeos"
    case .file: return count == 1 ? "Arquivo" : "\(count) arquivos"
    case .text:
      guard !draft.isEmpty else {
        return "Compartilhar"
      }
      return draft.isLink ? "Link" : "Texto"
    }
  }

  private var detail: String? {
    guard let draft = model.draft, !draft.isEmpty else {
      return nil
    }
    return draft.files.isEmpty ? draft.text : draft.files.map(\.name).joined(separator: ", ")
  }
}

private struct DestinationRow: View {
  let destination: Destination
  let leaving: Bool
  let choose: () -> Void

  var body: some View {
    Button(action: choose) {
      HStack(spacing: 14) {
        Image(decorative: "logo-\(destination.rawValue)")
          .resizable()
          .scaledToFit()
          .frame(width: 34, height: 34)
          .frame(width: 52, height: 52)
          .background(Look.tile, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
        VStack(alignment: .leading, spacing: 2) {
          Text(destination.name).font(.headline)
          Text(destination.becomes).font(.subheadline).foregroundStyle(Look.quiet)
        }
        .multilineTextAlignment(.leading)
        .frame(maxWidth: .infinity, alignment: .leading)
        if leaving {
          ProgressView().tint(Look.ink)
        } else {
          Image(decorative: "icon-caret-right")
            .renderingMode(.template)
            .resizable()
            .frame(width: 18, height: 18)
            .foregroundStyle(Look.quiet)
        }
      }
      .padding(12)
      .contentShape(Rectangle())
    }
    .buttonStyle(.plain)
    .accessibilityElement(children: .combine)
    .accessibilityAddTraits(.isButton)
  }
}

private struct Preview: View {
  let draft: Draft?
  let reading: Bool

  @State private var picture: CGImage?

  var body: some View {
    content
      .frame(width: 48, height: 48)
      .background(Look.raise)
      .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
      .accessibilityHidden(true)
      .task(id: photo) {
        guard let photo else {
          return
        }
        picture = await Task.detached { Pictures.thumbnail(of: photo, side: 144) }.value
      }
  }

  @ViewBuilder private var content: some View {
    if reading {
      ProgressView().tint(Look.ink)
    } else if let picture {
      Image(decorative: picture, scale: 3).resizable().scaledToFill()
    } else {
      Image(decorative: icon).renderingMode(.template).resizable().frame(width: 24, height: 24)
    }
  }

  private var photo: URL? {
    guard let draft, draft.files.first.map({ SharedKind(mime: $0.mime) }) == .photo else {
      return nil
    }
    return SharedInbox.file(in: draft.folder, at: 0)
  }

  private var icon: String {
    guard let draft else {
      return "icon-file"
    }
    switch SharedKind(draft.files) {
    case .sound: return "icon-mic"
    case .text: return draft.isLink ? "icon-link" : "icon-text"
    case .photo, .video, .file: return "icon-file"
    }
  }
}

private extension Draft {
  var isLink: Bool {
    !text.contains(where: \.isWhitespace) && ["http", "https"].contains(URL(string: text)?.scheme ?? "")
  }
}
