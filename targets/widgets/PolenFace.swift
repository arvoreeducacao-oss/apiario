import SwiftUI
import WidgetKit

struct PolenAge {
  let text: String?
  let offline: Bool

  init(_ view: PolenView, online: Bool, now: Date) {
    offline = !online
    let old = now.timeIntervalSince(view.readAt) >= PolenScene.freshFor
    text = old || offline ? PolenWhen(view.readAt, now: now).from : nil
  }
}

struct PolenHead: View {
  let title: String
  var note: String?
  var offline = false

  @Environment(\.polenInk) private var ink

  var body: some View {
    HStack(spacing: 8) {
      Text(title)
        .lineLimit(1)
      Spacer(minLength: 0)
      if offline || note != nil {
        HStack(spacing: 6) {
          if offline {
            Glyph(name: "wifi-slash", size: 16)
          }
          if let note {
            Text(note).monospacedDigit()
          }
        }
        .fixedSize()
      }
    }
    .font(.figtree(.semibold, 13))
    .foregroundStyle(ink.muted)
    .frame(minHeight: 18)
    .accessibilityElement(children: .combine)
    .accessibilityHint(offline ? "Sem conexão" : "")
  }
}

struct PolenFace: View {
  let view: PolenView
  let age: PolenAge

  @Environment(\.widgetFamily) private var family

  private var small: Bool { family == .systemSmall }

  private var pieces: [PolenPiece] {
    switch family {
    case .systemSmall: view.faces.small
    case .systemMedium: view.faces.medium
    default: view.faces.large
    }
  }

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      if small {
        PolenHead(title: age.text ?? view.title, offline: age.offline)
          .accessibilityLabel([view.title, age.text].compactMap { $0 }.joined(separator: ", "))
      } else {
        PolenHead(title: view.title, note: age.text ?? view.note, offline: age.offline)
      }
      ForEach(Array(pieces.enumerated()), id: \.offset) { index, piece in
        if sinks(index) {
          Spacer(minLength: 6)
        }
        PolenPieceView(piece: piece, small: small)
          .padding(.top, gap(index))
          .layoutPriority(rank(piece))
      }
    }
    .padding(.horizontal, 16)
    .padding(.vertical, 14)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .clipped()
    .privacySensitive()
    .modifier(PolenWhole(small: small))
    .widgetURL(address)
  }

  private var address: URL {
    let buttons = pieces.compactMap(\.button).map(\.link)
    let rows = pieces.flatMap(\.rows).compactMap(\.link)
    let wanted = small ? buttons + [view.link].compactMap { $0 } + rows : [view.link].compactMap { $0 } + rows
    return wanted.lazy.compactMap(Shared.page).first ?? Shared.door("tool/polen")
  }

  private func sinks(_ index: Int) -> Bool {
    switch pieces[index] {
    case .bars, .button:
      true
    case .split:
      index + 1 == pieces.count && family != .systemLarge
    case .number:
      index + 1 < pieces.count && pieces[index + 1].isProgress
    default:
      false
    }
  }

  private func rank(_ piece: PolenPiece) -> Double {
    switch piece {
    case .ring: 2
    case .bars, .list, .split: 1
    default: 0
    }
  }

  private func gap(_ index: Int) -> CGFloat {
    switch pieces[index] {
    case .text: index > 0 && pieces[index - 1].isRing ? 10 : 4
    case .number: sinks(index) ? 0 : 6
    case .progress: 12
    case .ring: 8
    case .split: family == .systemLarge ? 10 : 2
    case .next: small ? 8 : 6
    case .list: index == 0 || pieces[index - 1].isNext ? 6 : 0
    case .bars, .button, .unknown: 0
    }
  }
}

private struct PolenWhole: ViewModifier {
  let small: Bool

  func body(content: Content) -> some View {
    if small {
      content.accessibilityElement(children: .combine).accessibilityAddTraits(.isButton)
    } else {
      content
    }
  }
}

private struct PolenPieceView: View {
  let piece: PolenPiece
  let small: Bool

  @Environment(\.polenInk) private var ink

  var body: some View {
    switch piece {
    case .text(let text, let tone):
      Text(text)
        .font(tone == .strong ? .figtree(.bold, 15) : .figtree(.regular, 14))
        .foregroundStyle(tone == .muted ? ink.muted : ink.text)
        .lineLimit(small ? 2 : 1)
        .fixedSize(horizontal: false, vertical: true)
    case .number(let value, let label):
      VStack(alignment: .leading, spacing: 4) {
        PolenBig(text: value)
        if let label {
          Text(label)
            .font(.figtree(.regular, 14))
            .foregroundStyle(ink.muted)
            .lineLimit(1)
        }
      }
      .fixedSize(horizontal: false, vertical: true)
      .accessibilityElement(children: .combine)
    case .progress(let share):
      PolenProgress(share: share)
    case .ring(let ring):
      PolenRing(ring: ring)
    case .split(let slices):
      PolenSplit(slices: slices)
    case .bars(let bars):
      PolenBars(bars: bars)
    case .next(let next):
      if small {
        PolenNextSmall(next: next)
      } else {
        PolenNext(next: next)
      }
    case .list(let rows):
      if !rows.isEmpty {
        PolenList(rows: rows, linked: !small)
      }
    case .button(let button):
      PolenGo(button: button, wide: true, linked: !small)
    case .unknown:
      EmptyView()
    }
  }
}

private struct PolenBig: View {
  let text: String

  @Environment(\.polenInk) private var ink

  var body: some View {
    Text(text)
      .font(.figtree(.extrabold, 32))
      .monospacedDigit()
      .tracking(-0.6)
      .foregroundStyle(ink.text)
      .lineLimit(1)
      .minimumScaleFactor(0.6)
  }
}

struct PolenGoLabel: View {
  let label: String
  var wide = false

  @Environment(\.polenInk) private var ink

  var body: some View {
    Text(label)
      .font(.figtree(.bold, 14))
      .foregroundStyle(ink.buttonText)
      .lineLimit(1)
      .minimumScaleFactor(0.8)
      .padding(.horizontal, 16)
      .frame(maxWidth: wide ? .infinity : nil, minHeight: 44)
      .background(ink.button, in: Capsule())
      .contentShape(Capsule())
      .widgetAccentable()
  }
}

private struct PolenGo: View {
  let button: PolenPiece.Button
  let wide: Bool
  let linked: Bool

  var body: some View {
    if linked, let door = Shared.page(button.link) {
      Link(destination: door) { PolenGoLabel(label: button.label, wide: wide) }
    } else {
      PolenGoLabel(label: button.label, wide: wide)
    }
  }
}

private struct PolenNextSmall: View {
  let next: PolenPiece.Next

  @Environment(\.polenInk) private var ink

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      if let lead = next.lead {
        PolenBig(text: lead)
      }
      Text(next.title)
        .font(next.lead == nil ? .figtree(.bold, 16) : .figtree(.semibold, 14))
        .foregroundStyle(ink.text)
        .lineLimit(next.lead == nil ? 2 : 1)
        .padding(.top, next.lead == nil ? 0 : 4)
      if let detail = next.detail, next.button == nil {
        Text(detail)
          .font(.figtree(.regular, 13))
          .foregroundStyle(ink.muted)
          .lineLimit(1)
      }
      Spacer(minLength: 6)
      if let button = next.button {
        PolenGo(button: button, wide: true, linked: false)
      }
    }
  }
}

private struct PolenNext: View {
  let next: PolenPiece.Next

  @Environment(\.polenInk) private var ink

  var body: some View {
    HStack(spacing: 12) {
      HStack(spacing: 12) {
        if let lead = next.lead {
          Text(lead)
            .font(.figtree(.bold, 20))
            .monospacedDigit()
            .tracking(-0.2)
            .foregroundStyle(ink.text)
            .frame(minWidth: 56, alignment: .leading)
            .fixedSize()
        }
        VStack(alignment: .leading, spacing: 0) {
          Text(next.title)
            .font(.figtree(.bold, 15))
            .foregroundStyle(ink.text)
          if let detail = next.detail {
            Text(detail)
              .font(.figtree(.regular, 13))
              .foregroundStyle(ink.muted)
          }
        }
        .lineLimit(1)
      }
      .accessibilityElement(children: .combine)
      Spacer(minLength: 0)
      if let button = next.button {
        PolenGo(button: button, wide: false, linked: true)
          .fixedSize()
          .layoutPriority(1)
      }
    }
    .frame(minHeight: 44)
    .fixedSize(horizontal: false, vertical: true)
  }
}

private struct PolenList: View {
  let rows: [PolenPiece.Row]
  let linked: Bool

  private var tall: Bool { rows.contains { $0.detail != nil } }

  var body: some View {
    ViewThatFits(in: .vertical) {
      ForEach(tall ? [72, 66, 60] : [31, 27], id: \.self) { line in
        stack(rows.count, line: line)
      }
      ForEach(Array(stride(from: rows.count, to: 0, by: -1)), id: \.self) { count in
        stack(count, line: tall ? 54 : 23)
      }
    }
  }

  private func stack(_ count: Int, line: CGFloat) -> some View {
    VStack(alignment: .leading, spacing: 0) {
      ForEach(Array(rows.prefix(count).enumerated()), id: \.offset) { index, row in
        if tall, linked, let door = Shared.page(row.link) {
          Link(destination: door) { PolenRow(row: row, tall: true, divided: index > 0, line: line) }
        } else {
          PolenRow(row: row, tall: tall, divided: tall && index > 0, line: line)
        }
      }
    }
  }
}

private struct PolenRow: View {
  let row: PolenPiece.Row
  let tall: Bool
  let divided: Bool
  let line: CGFloat

  @Environment(\.polenInk) private var ink

  var body: some View {
    HStack(spacing: 12) {
      if let lead = row.lead {
        Text(lead)
          .font(.figtree(.regular, 14))
          .monospacedDigit()
          .foregroundStyle(ink.muted)
          .frame(minWidth: 56, alignment: .leading)
          .fixedSize()
      }
      VStack(alignment: .leading, spacing: 0) {
        Text(row.title)
          .font(tall ? .figtree(.semibold, 15) : .figtree(.regular, 14))
          .foregroundStyle(ink.text)
        if let detail = row.detail {
          Text(detail)
            .font(.figtree(.regular, 13))
            .foregroundStyle(ink.muted)
        }
      }
      .lineLimit(1)
      Spacer(minLength: 0)
    }
    .frame(minHeight: line)
    .overlay(alignment: .top) {
      if divided {
        ink.line.frame(height: 1)
      }
    }
    .contentShape(Rectangle())
    .accessibilityElement(children: .combine)
  }
}

private struct PolenProgress: View {
  let share: Double

  @Environment(\.polenInk) private var ink

  var body: some View {
    GeometryReader { space in
      Capsule()
        .fill(ink.track)
        .overlay(alignment: .leading) {
          Capsule()
            .fill(ink.mark)
            .frame(width: space.size.width * min(max(share, 0), 1))
            .widgetAccentable()
        }
        .clipShape(Capsule())
    }
    .frame(height: 8)
    .accessibilityElement()
    .accessibilityLabel("\(Int((share * 100).rounded()))%")
  }
}

private struct Growing<Content: View>: View {
  let sizes: [CGFloat]
  @ViewBuilder let content: (CGFloat) -> Content

  var body: some View {
    ViewThatFits(in: .vertical) {
      ForEach(sizes, id: \.self) { size in
        content(size).fixedSize(horizontal: false, vertical: true)
      }
    }
  }
}

private struct PolenRing: View {
  let ring: PolenPiece.Ring

  @Environment(\.widgetFamily) private var family
  @Environment(\.polenInk) private var ink

  var body: some View {
    Growing(sizes: sizes) { wide in
      if family == .systemSmall {
        VStack(alignment: .leading, spacing: 4) {
          dial(wide)
          if let label = ring.label {
            Text(label)
              .font(.figtree(.regular, 14))
              .foregroundStyle(ink.muted)
              .lineLimit(1)
          }
        }
      } else {
        HStack(spacing: 16) {
          dial(wide)
          if let label = ring.label {
            Text(label)
              .font(.figtree(.bold, 16))
              .foregroundStyle(ink.text)
              .lineLimit(3)
          }
        }
      }
    }
    .accessibilityElement(children: .combine)
  }

  private var sizes: [CGFloat] {
    switch family {
    case .systemSmall: ring.label == nil ? [120, 112, 104, 96] : [96, 90, 84, 78, 72]
    case .systemLarge: [136, 124, 112]
    default: [120, 112, 104, 96]
    }
  }

  private func dial(_ wide: CGFloat) -> some View {
    let line = wide * 0.12
    return ZStack {
      Circle().stroke(ink.track, lineWidth: line)
      Circle()
        .trim(from: 0, to: min(max(ring.share, 0), 1))
        .stroke(ink.mark, style: StrokeStyle(lineWidth: line, lineCap: .round))
        .rotationEffect(.degrees(-90))
        .widgetAccentable()
      Text(ring.center)
        .font(.figtree(.extrabold, fixed: wide * 0.28))
        .monospacedDigit()
        .tracking(-0.4)
        .foregroundStyle(ink.text)
        .lineLimit(1)
        .minimumScaleFactor(0.4)
        .frame(width: wide * 0.68)
    }
    .padding(line / 2)
    .frame(width: wide, height: wide)
  }
}

private struct PolenSplit: View {
  let slices: [PolenPiece.Slice]

  @Environment(\.widgetFamily) private var family
  @Environment(\.polenInk) private var ink

  private var across: Int { family == .systemMedium ? 2 : 1 }
  private var lines: [CGFloat] {
    switch family {
    case .systemLarge: [44, 40, 36, 32]
    case .systemMedium: [28, 25, 22]
    default: [24, 22, 20]
    }
  }
  private var points: CGFloat { family == .systemLarge ? 15 : 13 }

  var body: some View {
    Growing(sizes: lines) { line in
      VStack(alignment: .leading, spacing: 6) {
        bar
        Grid(horizontalSpacing: 16, verticalSpacing: 0) {
          ForEach(Array(stride(from: 0, to: slices.count, by: across)), id: \.self) { first in
            GridRow {
              ForEach(first..<(first + across), id: \.self) { index in
                if index < slices.count {
                  name(slices[index], color: color(index), line: line)
                } else {
                  Color.clear.frame(height: line)
                }
              }
            }
          }
        }
      }
    }
  }

  private var bar: some View {
    GeometryReader { space in
      let room = space.size.width - 2 * CGFloat(slices.count - 1)
      HStack(spacing: 2) {
        ForEach(Array(slices.enumerated()), id: \.offset) { index, slice in
          color(index)
            .frame(width: max(4, room * min(max(slice.share, 0), 1)))
            .widgetAccentable(index == 0)
        }
      }
      .frame(width: space.size.width, alignment: .leading)
      .clipShape(RoundedRectangle(cornerRadius: 5))
    }
    .frame(height: 14)
    .accessibilityHidden(true)
  }

  private func color(_ index: Int) -> Color { ink.slices[min(index, ink.slices.count - 1)] }

  private func name(_ slice: PolenPiece.Slice, color: Color, line: CGFloat) -> some View {
    HStack(spacing: 6) {
      RoundedRectangle(cornerRadius: 3).fill(color).frame(width: 8, height: 8)
      Text(slice.label)
        .font(.figtree(.regular, points))
      Spacer(minLength: 2)
      Text(slice.value)
        .font(.figtree(.bold, points))
        .monospacedDigit()
        .layoutPriority(1)
    }
    .foregroundStyle(ink.text)
    .lineLimit(1)
    .frame(maxWidth: .infinity, minHeight: line)
    .accessibilityElement(children: .combine)
  }
}

private struct PolenBars: View {
  let bars: [PolenPiece.Bar]

  @Environment(\.polenInk) private var ink

  var body: some View {
    Growing(sizes: [120, 108, 96, 84, 72, 60, 48]) { tallest in
      HStack(alignment: .bottom, spacing: 6) {
        ForEach(Array(bars.enumerated()), id: \.offset) { _, bar in
          VStack(spacing: 4) {
            UnevenRoundedRectangle(topLeadingRadius: 4, topTrailingRadius: 4)
              .fill(bar.marked ? ink.mark : ink.track)
              .frame(height: tallest * min(max(bar.share, 0.06), 1))
              .widgetAccentable(bar.marked)
            Text(bar.label)
              .font(.figtree(.regular, 12))
              .foregroundStyle(ink.muted)
              .lineLimit(1)
              .minimumScaleFactor(0.7)
          }
          .frame(maxWidth: .infinity)
        }
      }
    }
    .accessibilityElement()
    .accessibilityLabel(bars.map { "\($0.label): \($0.value)" }.joined(separator: ", "))
  }
}

private extension PolenPiece {
  var isProgress: Bool {
    if case .progress = self { true } else { false }
  }

  var isRing: Bool {
    if case .ring = self { true } else { false }
  }

  var isNext: Bool {
    if case .next = self { true } else { false }
  }

  var button: Button? {
    switch self {
    case .next(let next): next.button
    case .button(let button): button
    default: nil
    }
  }

  var rows: [Row] {
    if case .list(let rows) = self { rows } else { [] }
  }
}

extension Shared {
  static func page(_ link: String?) -> URL? {
    guard let link, link.hasPrefix("https://") else { return nil }
    return door("page/\(HiveCrypto.encode(Data(link.utf8)))")
  }
}
