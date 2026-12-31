import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

struct HiveLive: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: HiveLiveAttributes.self) { context in
      let story = HiveStory(context)
      HiveLiveCard(story: story, now: .now)
        .activityBackgroundTint(Color(hex: 0x1A1817))
        .activitySystemActionForegroundColor(.paper)
        .widgetURL(story.door)
    } dynamicIsland: { context in
      let story = HiveStory(context)
      return DynamicIsland {
        DynamicIslandExpandedRegion(.bottom) {
          HiveIsland(story: story, now: .now)
        }
      } compactLeading: {
        HiveCellView(look: story.look, width: 19).padding(.leading, 2)
      } compactTrailing: {
        HiveIslandWord(story: story, now: .now).padding(.trailing, 2)
      } minimal: {
        HiveCellView(look: story.look, width: 19).accessibilityLabel(story.word ?? "Hive")
      }
      .widgetURL(story.door)
      .keylineTint(story.isAsking ? .hiveCoral : nil)
    }
  }
}

struct HiveStory {
  enum Choice: Hashable {
    case answer(String)
    case open(String)
  }

  private static let longestChoice = 20

  let card: HiveCard?
  let reply: HiveLiveAttributes.Reply?
  let silent: Bool

  init(_ context: ActivityViewContext<HiveLiveAttributes>) {
    card = HiveCard.read(context.state)
    reply = context.state.reply
    silent = context.isStale
  }

  var chat: HiveCard.Chat? { card?.chat }

  var ask: HiveCard.Ask? { silent || chat?.state != .waits ? nil : chat?.ask }

  var isAsking: Bool { !silent && chat?.state == .waits }

  var isOwed: Bool { !silent && chat?.state == .done && chat?.owes == true }

  var isDone: Bool { !silent && chat?.state == .done && chat?.owes != true }

  var title: String { chat?.title ?? "Hive" }

  var line: String {
    guard let card else { return "Toque para ver seus chats" }
    if silent {
      return "Sem notícia do Hive"
    }
    switch card.chat?.state {
    case .works: return card.chat?.line ?? "Trabalhando"
    case .waits: return "Espera você"
    case .done, .rests, nil: return isOwed ? "Falta a sua resposta" : "Pronto, toque para abrir"
    }
  }

  var question: String { ask?.text ?? "Um chat espera a sua resposta" }

  var above: String {
    let others = card?.others ?? 0
    return others > 0 ? "\(title) · mais \(others) \(others == 1 ? "espera" : "esperam") você" : title
  }

  var beside: String? {
    guard isWorking, let others = card?.others, others > 0 else { return nil }
    return "mais \(others) \(others == 1 ? "chat" : "chats")"
  }

  var isWorking: Bool { !silent && chat?.state == .works }

  var step: String? {
    guard isWorking, let plan = chat?.plan else { return nil }
    return "\(min(plan.at + 1, plan.of)) de \(plan.of)"
  }

  var word: String? {
    if isAsking || isOwed {
      return "Sua vez"
    }
    return isDone ? "Pronto" : step
  }

  var look: HiveCellView.Look {
    if isAsking || isOwed {
      return .asking
    }
    if isDone {
      return .finished
    }
    guard isWorking else { return .filling(0) }
    return .filling(chat?.plan.map { (Double($0.at) + 0.4) / Double(max($0.of, 1)) } ?? 0.45)
  }

  var wall: HiveCard.Wall {
    if let wall = chat?.wall {
      return wall
    }
    let plan = chat?.plan
    return HiveCard.Wall(done: plan?.at ?? 0, hot: 0, run: 0, queue: max((plan?.of ?? 1) - (plan?.at ?? 0) - 1, 0))
  }

  var trouble: String? {
    guard let reply, reply.question == ask?.id, reply.state == .failed else { return nil }
    return "A resposta não foi. Tente de novo."
  }

  var sending: String? {
    guard let reply, reply.question == ask?.id else { return nil }
    switch reply.state {
    case .sending: return "Enviando a resposta…"
    case .sent: return "Resposta enviada"
    case .closed: return "Essa pergunta já foi respondida"
    case .failed: return nil
    }
  }

  var choices: [Choice] {
    guard let ask else { return [.open("Abrir o chat")] }
    let all = ask.options.count + ask.more
    let short = ask.options.prefix { HiveQuestion.option($0).count <= Self.longestChoice }
    if all == 0 {
      return [.open("Responder")]
    }
    if short.count == all {
      return short.map(Choice.answer)
    }
    let rest = Choice.open("Ver as \(all) opções")
    return short.isEmpty ? [rest] : [.answer(short[0]), .open("Ver as \(all)")]
  }

  var door: URL { chat.map { Shared.door("hive/open/\($0.seat)") } ?? Shared.door("hive/home") }
}

struct HiveLiveCard: View {
  let story: HiveStory
  let now: Date

  @Environment(\.isLuminanceReduced) private var dim

  var body: some View {
    let asks = story.isAsking
    ZStack(alignment: .leading) {
      if asks {
        HiveAsk(story: story, ink: dim ? .night : .coral)
          .transition(.opacity)
      } else {
        HiveNews(story: story, now: now)
          .transition(.opacity)
      }
    }
    .frame(maxWidth: .infinity, minHeight: 122, alignment: .leading)
    .background {
      GeometryReader { space in
        let now = CGPoint(x: space.size.width - 48, y: space.size.height / 2 - 23.5)
        HiveWall(now: story.look, wall: story.wall)
          .opacity(asks ? 0 : story.silent ? 0.45 : 1)
          .position(
            x: now.x - HiveWall.now.x + HiveWall.size.width / 2,
            y: now.y - HiveWall.now.y + HiveWall.size.height / 2
          )
        Circle()
          .fill(Color.hiveCoral)
          .frame(width: 52, height: 52)
          .scaleEffect(asks && !dim ? 18 : 0.01)
          .opacity(asks && !dim ? 1 : 0)
          .position(now)
        Hexagon()
          .stroke(dim ? Color.hiveCoral : Color.hiveNight, lineWidth: 10)
          .frame(width: 138, height: 138 * HiveCellView.ratio)
          .opacity(asks ? 0.13 : 0)
          .position(x: space.size.width - 38, y: space.size.height - 34)
      }
    }
    .animation(.smooth(duration: 0.9), value: asks)
    .dynamicTypeSize(...DynamicTypeSize.large)
  }
}

private struct HiveNews: View {
  let story: HiveStory
  let now: Date

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Text(story.title)
        .font(.figtree(.semibold, 17.5))
        .foregroundStyle(Color.paper)
        .lineLimit(2)
        .privacySensitive()
      Text(story.line)
        .font(.figtree(.medium, 14.5))
        .foregroundStyle(story.isOwed ? Color.hiveCoralText : story.isDone ? Color.hiveGreenText : Color.paper.opacity(0.68))
        .lineLimit(2)
        .privacySensitive(story.isWorking)
        .contentTransition(.opacity)
        .padding(.top, 3)
      HiveWhen(story: story, now: now, leads: true)
        .padding(.top, 10)
    }
    .padding(.leading, 18)
    .padding(.trailing, 140)
    .padding(.vertical, 14)
    .accessibilityElement(children: .combine)
    .accessibilityHint("Abre o chat")
  }
}

private struct HiveWhen: View {
  private static let ahead: TimeInterval = 30 * 60

  let story: HiveStory
  let now: Date
  var leads = false

  var body: some View {
    HStack(spacing: 5) {
      if story.isWorking, let chat = story.chat {
        HiveSince(at: chat.at, runs: true, now: now, ahead: Self.ahead, leads: leads)
        if let more = story.beside {
          Text("· \(more)").lineLimit(1)
        }
      } else if story.isDone || story.isOwed, let chat = story.chat {
        Text("Terminou \(whenSeen(chat.at, now))")
      }
    }
    .font(.figtree(.semibold, 13.5))
    .foregroundStyle(Color.paper.opacity(0.68))
  }
}

struct HiveAskInk {
  let label: Color
  let text: Color
  let first: Color
  let firstText: Color
  let other: Color
  let otherText: Color

  static let coral = HiveAskInk(
    label: Color(hex: 0x3D1104),
    text: .hiveNight,
    first: .hiveNight,
    firstText: .paper,
    other: Color(hex: 0xCD4D2C),
    otherText: .hiveNight
  )

  static let night = HiveAskInk(
    label: .paper.opacity(0.68),
    text: .paper,
    first: .hiveCoral,
    firstText: .hiveNight,
    other: .white.opacity(0.16),
    otherText: .paper
  )
}

private struct HiveAsk: View {
  let story: HiveStory
  let ink: HiveAskInk

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Text(story.trouble ?? story.above)
        .font(.figtree(.semibold, 13.5))
        .foregroundStyle(ink.label)
        .lineLimit(1)
        .privacySensitive(story.trouble == nil)
      HiveAskText(story: story, size: 19, color: ink.text)
        .padding(.top, 2)
      HiveChoices(story: story, ink: ink)
        .padding(.top, 10)
    }
    .padding(.horizontal, 18)
    .padding(.vertical, 13)
  }
}

private struct HiveAskText: View {
  private static let short = 62
  private static let long = 100

  let story: HiveStory
  let size: CGFloat
  let color: Color

  var body: some View {
    let length = story.question.count
    Text(story.question)
      .font(.figtree(.semibold, length <= Self.short ? size : length <= Self.long ? size - 3 : size - 4.5))
      .foregroundStyle(color)
      .lineLimit(length <= Self.short ? 2 : 3)
      .minimumScaleFactor(0.85)
      .multilineTextAlignment(.leading)
      .fixedSize(horizontal: false, vertical: true)
      .privacySensitive()
  }
}

private struct HiveChoices: View {
  let story: HiveStory
  let ink: HiveAskInk

  var body: some View {
    if let sending = story.sending {
      pill(sending, background: ink.other, color: ink.otherText)
    } else {
      HStack(spacing: 8) {
        ForEach(Array(story.choices.enumerated()), id: \.element) { index, choice in
          let background = index == 0 ? ink.first : ink.other
          let color = index == 0 ? ink.firstText : ink.otherText
          switch choice {
          case .answer(let option):
            if let chat = story.chat, let ask = story.ask {
              Button(intent: AnswerOnCard(option, to: ask.id, in: chat.seat)) {
                pill(HiveQuestion.option(option), background: background, color: color).privacySensitive()
              }
              .buttonStyle(.plain)
            }
          case .open(let text):
            Link(destination: story.door) {
              pill(text, background: background, color: color)
            }
          }
        }
      }
    }
  }

  private func pill(_ text: String, background: Color, color: Color) -> some View {
    Text(text)
      .font(.figtree(.semibold, 15))
      .foregroundStyle(color)
      .lineLimit(1)
      .minimumScaleFactor(0.8)
      .padding(.horizontal, 12)
      .frame(maxWidth: .infinity, minHeight: 44)
      .background(background, in: Capsule())
      .contentShape(Capsule())
  }
}

private struct HiveIsland: View {
  let story: HiveStory
  let now: Date

  var body: some View {
    Group {
      if story.isAsking {
        VStack(alignment: .leading, spacing: 12) {
          HStack(spacing: 13) {
            HiveCellView(look: story.look, width: 34)
            HiveAskText(story: story, size: 17, color: .paper)
          }
          HiveChoices(story: story, ink: .night)
        }
      } else {
        HStack(spacing: 14) {
          HiveCellView(look: story.look, width: 48)
          VStack(alignment: .leading, spacing: 3) {
            Text(story.title)
              .font(.figtree(.semibold, 17))
              .foregroundStyle(Color.paper)
              .lineLimit(1)
              .minimumScaleFactor(0.85)
              .privacySensitive()
            HStack(alignment: .firstTextBaseline, spacing: 10) {
              Text(story.line)
                .font(.figtree(.medium, 14.5))
                .foregroundStyle(story.isOwed ? Color.hiveCoralText : story.isDone ? Color.hiveGreenText : Color.paper.opacity(0.68))
                .lineLimit(1)
                .privacySensitive(story.isWorking)
              Spacer(minLength: 0)
              if story.isWorking {
                HiveWhen(story: story, now: now).layoutPriority(1)
              }
            }
          }
        }
        .accessibilityElement(children: .combine)
      }
    }
    .padding(.horizontal, 8)
    .padding(.bottom, 8)
    .dynamicTypeSize(...DynamicTypeSize.large)
  }
}

private struct HiveIslandWord: View {
  let story: HiveStory
  let now: Date

  var body: some View {
    Group {
      if let word = story.word {
        Text(word)
          .foregroundStyle(story.isAsking || story.isOwed ? Color.hiveCoralText : story.isDone ? Color.hiveGreenText : Color.paper)
          .contentTransition(.numericText())
      } else if story.isWorking {
        HiveWhen(story: story, now: now)
      }
    }
    .font(.figtree(.semibold, fixed: 14.5))
    .monospacedDigit()
    .lineLimit(1)
    .accessibilityLabel(story.step.map { "Passo \($0)" } ?? story.word ?? "Trabalhando")
  }
}
