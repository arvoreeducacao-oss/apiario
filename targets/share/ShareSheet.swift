import SwiftUI

struct ShareSheet: View {
  @ObservedObject var model: ShareModel

  @State private var asked = ""
  @FocusState private var searching: Bool
  @Environment(\.accessibilityReduceMotion) private var still

  var body: some View {
    VStack(spacing: 0) {
      top
      if showsTalks {
        if model.suggested == nil {
          TalkSearch(asked: $asked, searching: $searching)
            .padding(.horizontal, 14)
            .padding(.bottom, 8)
            .disabled(model.step != .choosing)
        }
        list
      } else if !isStuck {
        starts
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    .background(Look.card.ignoresSafeArea())
    .foregroundStyle(Look.ink)
    .tint(Look.honey)
    .animation(motion, value: searching)
    .animation(motion, value: model.step)
    .opacity(model.shows ? 1 : 0)
    .animation(still ? nil : .easeOut(duration: 0.2), value: model.shows)
    .accessibilityHidden(!model.shows)
    .accessibilityAction(.escape, model.cancel)
  }

  private var motion: Animation? { still ? nil : .spring(response: 0.36, dampingFraction: 0.9) }

  private var top: some View {
    VStack(spacing: 0) {
      Capsule().fill(.white.opacity(0.28)).frame(width: 36, height: 5).padding(.top, 8)
      ShareHeader(model: model)
      if let note {
        Text(note)
          .font(.figtree(.regular, 15))
          .foregroundStyle(Look.quiet)
          .fixedSize(horizontal: false, vertical: true)
          .frame(maxWidth: .infinity, alignment: .leading)
          .padding(.horizontal, 20)
          .padding(.bottom, 16)
      }
    }
  }

  private var list: some View {
    let talks = model.suggested.map { [$0] } ?? model.talks(searching || !asked.isEmpty ? asked : "")
    return ScrollView {
      VStack(spacing: 0) {
        ForEach(talks, id: \.key) { talk in
          TalkRow(talk: talk, asked: asked, leaving: model.step == .leaving(.talk(talk))) {
            model.send(to: .talk(talk))
          }
          .opacity(dims(.talk(talk)) ? 0.35 : 1)
        }
        if talks.isEmpty {
          Text("Nada com esse nome.")
            .font(.figtree(.regular, 15))
            .foregroundStyle(Look.quiet)
            .frame(maxWidth: .infinity, minHeight: 66)
        }
      }
      .padding(.bottom, 16)
    }
    .scrollDismissesKeyboard(.interactively)
    .safeAreaInset(edge: .bottom, spacing: 0) {
      if showsDock {
        Dock(destinations: model.destinations, step: model.step) { model.send(to: .new($0)) }
          .padding(.horizontal, Look.inset)
          .background { fade }
          .transition(.opacity)
      }
    }
  }

  private var starts: some View {
    ScrollView {
      VStack(spacing: 0) {
        ForEach(model.destinations) { destination in
          StartRow(destination: destination, leaving: model.step == .leaving(.new(destination))) {
            model.send(to: .new(destination))
          }
          .opacity(dims(.new(destination)) ? 0.35 : 1)
        }
      }
    }
  }

  private var fade: some View {
    LinearGradient(
      stops: [.init(color: Look.card.opacity(0), location: 0), .init(color: Look.card, location: 0.36)],
      startPoint: .top,
      endPoint: .bottom
    )
    .padding(.top, -34)
    .ignoresSafeArea()
    .allowsHitTesting(false)
  }

  private var showsTalks: Bool {
    !isStuck && (model.suggested != nil || model.hasTalks)
  }

  private var showsDock: Bool {
    !isStuck && !searching && model.suggested == nil && !model.destinations.isEmpty
  }

  private var isStuck: Bool {
    if case .stuck = model.step { true } else { false }
  }

  private var note: String? {
    if case .stuck(let reason) = model.step { reason } else { model.warning }
  }

  private func dims(_ target: Target) -> Bool {
    if case .leaving(let chosen) = model.step { chosen != target } else { false }
  }
}

private struct TalkSearch: View {
  @Binding var asked: String
  var searching: FocusState<Bool>.Binding

  var body: some View {
    HStack(spacing: 10) {
      Glyph(name: "icon-search", side: 19)
      TextField("", text: $asked, prompt: Text("Buscar conversa ou pedido").foregroundColor(Look.quiet))
        .font(.figtree(.regular, 16))
        .foregroundStyle(Look.ink)
        .focused(searching)
        .autocorrectionDisabled()
        .submitLabel(.search)
        .accessibilityLabel("Buscar conversa ou pedido")
      if !asked.isEmpty {
        Button {
          asked = ""
        } label: {
          Glyph(name: "icon-x", side: 14).frame(width: 44, height: 44)
        }
        .accessibilityLabel("Limpar a busca")
        .padding(.trailing, -14)
      }
    }
    .foregroundStyle(searching.wrappedValue ? Look.ink : Look.quiet)
    .padding(.horizontal, 16)
    .frame(minHeight: 44)
    .background(.white.opacity(0.09), in: Capsule())
    .overlay(Capsule().strokeBorder(Look.ink.opacity(searching.wrappedValue ? 0.5 : 0), lineWidth: 1.5))
    .contentShape(Capsule())
    .onTapGesture { searching.wrappedValue = true }
  }
}

private struct TalkRow: View {
  let talk: Talk
  let asked: String
  let leaving: Bool
  let choose: () -> Void

  var body: some View {
    Button(action: choose) {
      HStack(alignment: .center, spacing: 14) {
        ToolMark(tool: talk.tool)
        VStack(alignment: .leading, spacing: 1) {
          HStack(alignment: .firstTextBaseline, spacing: 10) {
            Text(title)
              .font(.figtree(.semibold, 16))
              .lineLimit(1)
              .frame(maxWidth: .infinity, alignment: .leading)
            if let at = talk.at, !leaving {
              Text(Moment.text(at)).font(.figtree(.regular, 13)).foregroundStyle(Look.faint)
            }
          }
          line
        }
        if leaving {
          ProgressView().tint(Look.ink)
        }
      }
      .padding(.leading, 16)
      .padding(.trailing, 20)
      .padding(.vertical, 10)
      .frame(minHeight: 66)
    }
    .buttonStyle(Pressed())
    .accessibilityElement(children: .combine)
    .accessibilityAddTraits(.isButton)
  }

  private var line: some View {
    HStack(spacing: 5) {
      if let state = talk.state {
        Circle().fill(state == .waits ? Look.honey : Look.works).frame(width: 7, height: 7)
      }
      Text(said).lineLimit(1)
    }
    .font(.figtree(.regular, 14))
    .foregroundStyle(Look.quiet)
  }

  private var said: String {
    let tool = Destination(rawValue: talk.tool)
    return [tool?.name, talk.state.flatMap { tool?.says($0) } ?? talk.note].compactMap { $0 }.joined(separator: " · ")
  }

  private var title: AttributedString {
    var title = AttributedString(talk.title)
    for word in TalkShelf.words(asked) {
      if let found = TalkShelf.range(of: word, in: talk.title), let range = Range(found, in: title) {
        title[range].foregroundColor = Look.honey
      }
    }
    return title
  }
}

private struct StartRow: View {
  let destination: Destination
  let leaving: Bool
  let choose: () -> Void

  var body: some View {
    Button(action: choose) {
      HStack(spacing: 14) {
        ToolMark(tool: destination.rawValue)
        VStack(alignment: .leading, spacing: 1) {
          Text(destination.name).font(.figtree(.semibold, 16))
          Text(destination.begins).font(.figtree(.regular, 14)).foregroundStyle(Look.quiet)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        if leaving {
          ProgressView().tint(Look.ink)
        }
      }
      .padding(.leading, 16)
      .padding(.trailing, 20)
      .padding(.vertical, 10)
      .frame(minHeight: 66)
    }
    .buttonStyle(Pressed())
    .accessibilityElement(children: .combine)
    .accessibilityAddTraits(.isButton)
  }
}

private struct Dock: View {
  let destinations: [Destination]
  let step: ShareModel.Step
  let choose: (Destination) -> Void

  private let shape = UnevenRoundedRectangle(
    topLeadingRadius: 30,
    bottomLeadingRadius: 38,
    bottomTrailingRadius: 38,
    topTrailingRadius: 30,
    style: .continuous
  )

  var body: some View {
    HStack(alignment: .top, spacing: 0) {
      ForEach(destinations) { destination in
        Button {
          choose(destination)
        } label: {
          item(destination)
        }
        .buttonStyle(Pressed())
        .opacity(dims(destination) ? 0.35 : 1)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isButton)
      }
    }
    .padding(.horizontal, 4)
    .background(Look.dock)
    .clipShape(shape)
    .overlay(shape.strokeBorder(Look.edge, lineWidth: 1).allowsHitTesting(false))
  }

  private func item(_ destination: Destination) -> some View {
    VStack(spacing: 0) {
      ZStack {
        ToolMark(tool: destination.rawValue, ground: .white.opacity(0.09))
          .opacity(step == .leaving(.new(destination)) ? 0.25 : 1)
        if step == .leaving(.new(destination)) {
          ProgressView().tint(Look.ink)
        }
      }
      Text(destination.name).font(.figtree(.semibold, 13)).padding(.top, 7)
      Text(destination.begins).font(.figtree(.regular, 12)).foregroundStyle(Look.quiet)
    }
    .lineLimit(1)
    .minimumScaleFactor(0.7)
    .padding(.top, 14)
    .padding(.bottom, 13)
    .padding(.horizontal, 2)
    .frame(maxWidth: .infinity)
  }

  private func dims(_ destination: Destination) -> Bool {
    if case .leaving(let chosen) = step { chosen != .new(destination) } else { false }
  }
}
