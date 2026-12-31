import Foundation

@MainActor
final class HiveCall {
  enum Stage {
    case ringing, talking, ended
  }

  enum Ended: String {
    case answered, missed, declined
  }

  private static let readTries = 3
  private static let readAgainAfter: UInt64 = 1_000_000_000
  private static let answerTries = 3

  let id = UUID()
  let target: CallTarget?
  private(set) var title: String
  private(set) var line: HiveCallLine?
  private(set) var talk: CallTalk?
  var stage = Stage.ringing
  private(set) var answeredAt: Date?
  private var device: HiveDevice?
  private var seat: HiveSeat?
  private var heardUpTo = 0
  private var reading: Task<Void, Never>?
  private var saying: Task<Bool, Never>?

  init(_ target: CallTarget) {
    self.target = target
    title = HiveKept.title(of: target.seat) ?? "Hive"
  }

  init(rehearsing line: HiveCallLine, title: String) {
    target = nil
    self.title = title
    self.line = line
  }

  var isRehearsal: Bool { target == nil }

  var seconds: Int { answeredAt.map { Int(Date.now.timeIntervalSince($0).rounded()) } ?? 0 }

  func read(onRead: @escaping () -> Void) {
    guard let target, reading == nil else {
      return
    }
    reading = Task {
      for attempt in 0..<Self.readTries {
        if attempt > 0 {
          try? await Task.sleep(nanoseconds: Self.readAgainAfter)
        }
        if (try? await open(target)) != nil {
          onRead()
          return
        }
      }
    }
  }

  func read() async {
    await reading?.value
  }

  func pickUp(_ talk: CallTalk) {
    stage = .talking
    answeredAt = .now
    self.talk = talk
  }

  func say(_ text: String, to question: HiveQuestion? = nil) async -> Bool {
    guard let target else {
      return true
    }
    let before = saying
    let saying = Task {
      _ = await before?.value
      return await send(text, to: question, about: target)
    }
    self.saying = saying
    return await saying.value
  }

  private func send(_ text: String, to question: HiveQuestion?, about target: CallTarget) async -> Bool {
    for attempt in 0..<Self.answerTries {
      if attempt > 0 {
        try? await Task.sleep(nanoseconds: Self.readAgainAfter)
      }
      if let device, let seat {
        let seq = HiveKeychain.nextSeq()
        let sent = if let question {
          (try? await device.answer(seat, question, QuestionNotice.meaning(text, question) ?? text, seq: seq)) != nil
        } else {
          (try? await device.say(seat, text, during: target.call, seq: seq)) != nil
        }
        if sent {
          return true
        }
      } else {
        try? await open(target)
      }
    }
    return false
  }

  func news() async -> [HiveEvent] {
    guard let device, let seat, let news = try? await device.news(seat, after: heardUpTo) else {
      return []
    }
    heardUpTo = max(heardUpTo, news.last)
    return news.events
  }

  func tell(_ ended: Ended, after seconds: Int) async {
    _ = await saying?.value
    guard let target, let device, let seat else {
      return
    }
    let told = CallIntent(
      id: target.call,
      ended: ended.rawValue,
      seconds: seconds,
      set: line?.isSet ?? false,
      line: line?.text ?? ""
    )
    try? await device.end(seat, told, seq: HiveKeychain.nextSeq())
  }

  var asked: AskedQuestion? {
    guard let target, let line else {
      return nil
    }
    return AskedQuestion(
      id: target.notice,
      url: target.url,
      host: target.host,
      seat: target.seat,
      chat: title,
      question: line.question(target.notice)
    )
  }

  private func open(_ target: CallTarget) async throws {
    guard let identity = HiveKeychain.read(), identity.host == target.host else {
      throw HiveRefusal(status: 403)
    }
    let device = try HiveDevice(identity)
    let seat = try await device.seat(target.seat)
    line = try await device.line(seat, call: target.call)
    title = seat.title
    heardUpTo = max(heardUpTo, seat.lastSeq)
    self.device = device
    self.seat = seat
  }
}
