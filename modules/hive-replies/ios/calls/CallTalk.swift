import Foundation

@MainActor
final class CallTalk {
  enum Phase: String {
    case speaking, listening, sending, waiting
  }

  private struct Said {
    let text: String
    var options: [String] = []
  }

  private static let look: UInt64 = 200_000_000
  private static let lookForNews: UInt64 = 2_000_000_000
  private static let quietEnd: TimeInterval = 30
  private static let waitingEnd: TimeInterval = 240
  private static let lastWords: TimeInterval = 5
  private static let theirTurn: TimeInterval = 4
  private static let longestTurn: TimeInterval = 10

  private(set) var phase = Phase.speaking
  private(set) var words = ""
  private(set) var said = ""
  private(set) var muted = false
  private var typing = false
  private var quietSince = Date.now
  private(set) var offers: [String] = []
  private let call: HiveCall
  private let voice = CallVoice()
  private let onChange: () -> Void
  private let onQuiet: () -> Void
  private var ear: CallEar?
  private var language = CallLanguage.portuguese
  private var toSend: [String] = []
  private var toSay: [Said] = []
  private var spoken: Set<String> = []
  private var awaits = false
  private var closesAt: Date?
  private var listensFrom = Date.distantPast
  private var question: HiveQuestion?
  private var work: Task<Void, Never>?
  private var reading: Task<Void, Never>?

  init(_ call: HiveCall, onChange: @escaping () -> Void, onQuiet: @escaping () -> Void) {
    self.call = call
    self.onChange = onChange
    self.onQuiet = onQuiet
  }

  var hears: Bool { CallEar.allowed }

  func start() {
    guard work == nil else {
      return
    }
    work = Task { await converse() }
  }

  func stop() -> [String] {
    let left = toSend + [ear?.words ?? ""].filter { !$0.isEmpty }
    toSend = []
    work?.cancel()
    reading?.cancel()
    ear?.close()
    voice.stop()
    return left
  }

  func mute(_ muted: Bool) {
    self.muted = muted
    rest()
    onChange()
  }

  func type(_ typing: Bool) {
    self.typing = typing
    rest()
  }

  private func rest() {
    quietSince = .now
    if muted || typing {
      ear?.close()
    }
  }

  func answer(_ text: String) {
    ear?.close()
    closesAt = nil
    said = text
    toSend.append(text)
    voice.stop()
    onChange()
  }

  private func converse() async {
    await call.read()
    guard !Task.isCancelled else {
      return
    }
    guard let line = call.line else {
      await speak(language.unread)
      onQuiet()
      return
    }
    language = CallLanguage.of(line.text)
    offers = line.answers
    listen()
    await speak(line.text)
    if !hears {
      await speak(language.deaf, shown: false)
    }
    reading = Task { await follow() }
    listensFrom = .now
    quietSince = .now
    while !Task.isCancelled {
      if let text = toSend.first {
        toSend.removeFirst()
        await send(text)
        quietSince = .now
        continue
      }
      let hearing = !(ear?.words.isEmpty ?? true)
      if !hearing, !toSay.isEmpty, !isTheirTurn {
        let next = toSay.removeFirst()
        await speak(next.text, offering: next.options)
        quietSince = .now
        listensFrom = toSay.isEmpty ? .now : .distantPast
        closesAt = closesAt.map { max($0, .now + 1) }
        continue
      }
      if let closesAt, Date.now > closesAt, toSay.isEmpty {
        onQuiet()
        return
      }
      if !muted, !typing, closesAt == nil {
        ear?.open()
      }
      turn((awaits || closesAt != nil) && !hearing ? .waiting : .listening)
      if hearing {
        quietSince = .now
      }
      if Date.now.timeIntervalSince(quietSince) > (awaits || muted || typing ? Self.waitingEnd : Self.quietEnd) {
        onQuiet()
        return
      }
      try? await Task.sleep(nanoseconds: Self.look)
    }
  }

  private var isTheirTurn: Bool {
    let listened = Date.now.timeIntervalSince(listensFrom)
    guard hears, !muted, !typing, closesAt == nil, listened < Self.longestTurn else {
      return false
    }
    return listened < Self.theirTurn || CallLevel.someoneTalks
  }

  private func listen() {
    ear = CallEar(
      language,
      onWords: { [weak self] in self?.hear() },
      onSaid: { [weak self] in self?.answer($0) }
    )
  }

  private func hear() {
    guard let words = ear?.words, !words.isEmpty else {
      return
    }
    said = words
    onChange()
  }

  private func send(_ text: String) async {
    turn(.sending)
    let sent = await call.say(text, to: question)
    guard !Task.isCancelled else {
      return
    }
    if sent {
      question = nil
      offers = []
    }
    awaits = sent && !call.isRehearsal
    let answer = call.isRehearsal ? language.repeated(text) : sent ? language.sent : language.notSent
    await speak(answer, shown: call.isRehearsal || !sent)
  }

  private func speak(_ text: String, offering options: [String] = [], shown: Bool = true) async {
    ear?.close()
    let spoken = CallLanguage.spoken(text)
    if shown {
      words = spoken
    }
    turn(.speaking)
    await voice.say(options.isEmpty ? spoken : "\(spoken) \(options.joined(separator: ", ")).", in: language)
  }

  private func turn(_ next: Phase) {
    if phase != next || next == .speaking {
      phase = next
      onChange()
    }
  }

  private func follow() async {
    while !Task.isCancelled {
      try? await Task.sleep(nanoseconds: Self.lookForNews)
      for event in await call.news() {
        heed(event)
        guard let said = Self.saidByChat(event), spoken.insert(event.told ?? said.text).inserted else {
          continue
        }
        awaits = false
        toSay.append(said)
      }
    }
  }

  private func heed(_ event: HiveEvent) {
    if event.type == "question", let asked = event.question, asked.answerable {
      question = asked
      offers = asked.options.map { HiveQuestion.option($0) }
    } else if event.type == "question-closed", event.id == question?.id {
      question = nil
      offers = []
      onChange()
    } else if event.hangsUp {
      close()
    }
  }

  private func close() {
    guard phase != .sending, toSend.isEmpty, !typing, ear?.words.isEmpty ?? true else {
      return
    }
    ear?.close()
    closesAt = .now + Self.lastWords
  }

  private static func saidByChat(_ event: HiveEvent) -> Said? {
    switch event.type {
    case "assistant":
      event.text.isEmpty ? nil : Said(text: event.text)
    case "question":
      event.question.map { Said(text: $0.text, options: $0.options.map { HiveQuestion.option($0) }) }
    default:
      nil
    }
  }
}
