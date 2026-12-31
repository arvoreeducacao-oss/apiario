import ActivityKit
import Foundation

@available(iOS 17.0, *)
enum HiveCardAnswers {
  private typealias Card = Activity<HiveLiveAttributes>

  private static let answered = Notification.Name("apiario.card.answered")

  static func listen() {
    NotificationCenter.default.addObserver(forName: answered, object: nil, queue: nil) { note in
      guard
        let asked = note.object as? NSMutableDictionary,
        let seat = asked["seat"] as? String,
        let question = asked["question"] as? String,
        let answer = asked["answer"] as? String
      else {
        return
      }
      asked["work"] = Task { @MainActor in
        await send(answer, to: question, in: seat)
      }
    }
  }

  @MainActor
  private static func send(_ answer: String, to question: String, in seat: String) async {
    await say(.sending, about: question)
    let sent = await HiveReply.send(answer, to: question, in: seat)
    switch sent {
    case .done: await say(.sent, about: question)
    case .closed: await say(.closed, about: question)
    case .failed: await say(.failed, about: question)
    }
    if sent != .failed {
      await QuestionNotice.clear(seat)
    }
  }

  private static func say(_ state: HiveLiveAttributes.Reply.State, about question: String) async {
    for card in Card.activities {
      let shown = card.content
      await card.update(ActivityContent(
        state: .init(box: shown.state.box, reply: .init(question: question, state: state)),
        staleDate: shown.staleDate
      ))
    }
  }
}
