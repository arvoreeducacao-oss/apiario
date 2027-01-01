import SwiftUI

struct ShareHeader: View {
  @ObservedObject var model: ShareModel

  var body: some View {
    HStack(spacing: 14) {
      Preview(draft: model.draft, kind: model.kind, count: model.count)
      VStack(alignment: .leading, spacing: 0) {
        Text(title).font(.figtree(.bold, 20)).lineLimit(2).minimumScaleFactor(0.8)
        if let detail {
          Text(detail)
            .font(.figtree(.regular, 14))
            .foregroundStyle(Look.quiet)
            .lineLimit(1)
            .truncationMode(.middle)
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      .accessibilityElement(children: .combine)
      .accessibilityAddTraits(.isHeader)
      Button(action: model.cancel) {
        Glyph(name: "icon-x", side: 18)
          .frame(width: 44, height: 44)
          .background(Look.button, in: Circle())
      }
      .accessibilityLabel("Fechar")
    }
    .padding(EdgeInsets(top: 12, leading: 16, bottom: 14, trailing: 14))
  }

  private var title: String {
    let count = model.count
    guard model.draft?.isEmpty != true else {
      return "Compartilhar"
    }
    switch model.kind {
    case .sound: return count > 1 ? "Mandar \(count) áudios" : "Mandar áudio"
    case .photo: return count > 1 ? "Mandar \(count) fotos" : "Mandar foto"
    case .video: return count > 1 ? "Mandar \(count) vídeos" : "Mandar vídeo"
    case .file: return count > 1 ? "Mandar \(count) arquivos" : "Mandar arquivo"
    case .text: return model.draft?.isLink == true ? "Mandar link" : "Mandar texto"
    }
  }

  private var detail: String? {
    guard let draft = model.draft, !draft.isEmpty, draft.files.count < 2 else {
      return nil
    }
    return draft.files.first?.name ?? draft.text.replacingOccurrences(of: "\n", with: " ")
  }
}

private struct Preview: View {
  let draft: Draft?
  let kind: SharedKind
  let count: Int

  @State private var pictures: [CGImage] = []

  var body: some View {
    content
      .accessibilityHidden(true)
      .task(id: draft?.folder) {
        let photos = photos
        pictures = await Task.detached {
          photos.compactMap { Pictures.thumbnail(of: $0, side: 160) }
        }.value
      }
  }

  @ViewBuilder private var content: some View {
    if kind == .photo, count > 1 {
      ZStack {
        if count > 2 {
          thumb(2).rotationEffect(.degrees(-11)).offset(x: -8, y: 1)
        }
        thumb(1).rotationEffect(.degrees(10)).offset(x: 8, y: 1)
        thumb(0)
      }
      .frame(width: 62, height: 52)
    } else {
      ZStack {
        Look.tile
        if let picture = pictures.first {
          Image(decorative: picture, scale: 3).resizable().scaledToFill()
        } else {
          Glyph(name: icon, side: 26)
        }
      }
      .frame(width: 52, height: 52)
      .clipShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
    }
  }

  private func thumb(_ index: Int) -> some View {
    let shape = RoundedRectangle(cornerRadius: 12, style: .continuous)
    return ZStack {
      Look.dock
      if pictures.indices.contains(index) {
        Image(decorative: pictures[index], scale: 3).resizable().scaledToFill()
      }
    }
    .frame(width: 44, height: 44)
    .clipShape(shape)
    .background(shape.inset(by: -2).fill(Look.card))
    .shadow(color: .black.opacity(0.5), radius: 7, y: 6)
  }

  private var photos: [URL] {
    guard let draft, kind == .photo else {
      return []
    }
    return draft.files.indices.prefix(3).map { SharedInbox.file(in: draft.folder, at: $0) }
  }

  private var icon: String {
    switch kind {
    case .sound: "icon-mic"
    case .text: draft?.isLink == true ? "icon-link" : "icon-text"
    case .photo, .video, .file: "icon-file"
    }
  }
}

private extension Draft {
  var isLink: Bool {
    !text.contains(where: \.isWhitespace) && ["http", "https"].contains(URL(string: text)?.scheme ?? "")
  }
}
