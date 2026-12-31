import AppIntents
import Foundation

@available(iOS 17.0, *)
struct AnswerOnCard: LiveActivityIntent {
  static var title: LocalizedStringResource { "Responder ao Hive" }
  static var isDiscoverable: Bool { false }
  static var authenticationPolicy: IntentAuthenticationPolicy { .requiresAuthentication }

  @Parameter(title: "Chat") var seat: String
  @Parameter(title: "Pergunta") var question: String
  @Parameter(title: "Resposta") var answer: String

  init() {}

  init(_ answer: String, to question: String, in seat: String) {
    self.seat = seat
    self.question = question
    self.answer = answer
  }

  func perform() async throws -> some IntentResult {
    let asked = NSMutableDictionary(dictionary: ["seat": seat, "question": question, "answer": answer])
    NotificationCenter.default.post(name: Notification.Name("apiario.card.answered"), object: asked)
    await (asked["work"] as? Task<Void, Never>)?.value
    return .result()
  }
}
