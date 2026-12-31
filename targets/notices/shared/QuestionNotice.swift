import Foundation
import UserNotifications

enum QuestionNotice {
  private static let categories = "hive-question."
  private static let option = "option."
  private static let written = "written"
  private static let mostButtons = 8
  private static let longestLabel = 30
  private static let longestQuestion = 320
  private static let longestOption = 90

  static func content(
    _ asked: AskedQuestion,
    over plain: UNNotificationContent,
    problem: String? = nil
  ) -> UNNotificationContent {
    guard let content = plain.mutableCopy() as? UNMutableNotificationContent else {
      return plain
    }
    let question = asked.question
    var parts = [clip(question.text, longestQuestion)]
    if let problem {
      parts.insert(problem, at: 0)
    }
    if question.answerable, isListed(question.options) {
      let lines = question.options.enumerated().map { index, option in
        "\(index + 1). \(clip(HiveQuestion.option(option, recommendedAs: " (recomendada)"), longestOption))"
      }
      parts.append(lines.joined(separator: "\n"))
    }
    content.title = asked.chat
    content.body = parts.joined(separator: "\n\n")
    content.threadIdentifier = thread(asked.seat)
    content.userInfo.merge(asked.kept) { $1 }
    if question.answerable {
      content.categoryIdentifier = categories + asked.id
    }
    return content
  }

  static func prepare(_ asked: AskedQuestion) async {
    let center = UNUserNotificationCenter.current()
    let shown = await center.deliveredNotifications().map(\.request)
    if !asked.question.isAlert {
      let older = questions(shown, of: asked.seat).filter { NoticeTarget($0.content.userInfo)?.id != asked.id }
      center.removeDeliveredNotifications(withIdentifiers: older.map(\.identifier))
      NoticeStore.forget(older.compactMap { NoticeTarget($0.content.userInfo)?.id })
    }
    guard asked.question.answerable else {
      return
    }
    let inUse = Set(shown.map(\.content.categoryIdentifier))
    let mine = categories + asked.id
    let others = await center.notificationCategories().filter {
      $0.identifier != mine && (!$0.identifier.hasPrefix(categories) || inUse.contains($0.identifier))
    }
    center.setNotificationCategories(others.union([category(mine, asked.question)]))
    _ = await center.notificationCategories()
  }

  static func clear(_ seat: String) async {
    let center = UNUserNotificationCenter.current()
    let answered = questions(await center.deliveredNotifications().map(\.request), of: seat)
    center.removeDeliveredNotifications(withIdentifiers: answered.map(\.identifier))
    NoticeStore.forget(answered.compactMap { NoticeTarget($0.content.userInfo)?.id })
  }

  static func answer(_ response: UNNotificationResponse, _ question: HiveQuestion) -> String? {
    let action = response.actionIdentifier
    if action.hasPrefix(option), let index = Int(action.dropFirst(option.count)) {
      return question.options.indices.contains(index) ? question.options[index] : nil
    }
    guard action == written, let reply = response as? UNTextInputNotificationResponse else {
      return nil
    }
    return meaning(reply.userText, question)
  }

  static func meaning(_ text: String, _ question: HiveQuestion) -> String? {
    let answer = text.trimmingCharacters(in: .whitespacesAndNewlines)
    if answer.isEmpty {
      return nil
    }
    if let same = question.options.first(where: { short($0) == answer }) {
      return same
    }
    if isListed(question.options), let number = Int(answer), question.options.indices.contains(number - 1) {
      return question.options[number - 1]
    }
    return answer
  }

  private static func questions(_ shown: [UNNotificationRequest], of seat: String) -> [UNNotificationRequest] {
    shown.filter {
      $0.content.threadIdentifier == thread(seat)
        && !HiveQuestion.isAlert(NoticeTarget($0.content.userInfo)?.id ?? "")
    }
  }

  private static func category(_ identifier: String, _ question: HiveQuestion) -> UNNotificationCategory {
    let options = question.options
    let listed = isListed(options)
    let buttons = options.prefix(mostButtons).enumerated().map { index, label in
      UNNotificationAction(
        identifier: option + String(index),
        title: listed ? "Opção \(index + 1)" : short(label),
        options: .authenticationRequired
      )
    }
    let write = UNTextInputNotificationAction(
      identifier: written,
      title: options.isEmpty ? "Responder" : "Outra resposta",
      options: .authenticationRequired,
      textInputButtonTitle: "Enviar",
      textInputPlaceholder: "Sua resposta"
    )
    return UNNotificationCategory(
      identifier: identifier,
      actions: buttons + [write],
      intentIdentifiers: [],
      hiddenPreviewsBodyPlaceholder: question.isAlert
        ? "Um chat do Hive tem um aviso para você."
        : "Um chat do Hive fez uma pergunta."
    )
  }

  private static func isListed(_ options: [String]) -> Bool {
    options.count > mostButtons || options.contains { short($0).count > longestLabel }
  }

  private static func short(_ option: String) -> String { HiveQuestion.option(option) }

  private static func clip(_ text: String, _ size: Int) -> String {
    text.count <= size ? text : text.prefix(size - 1).trimmingCharacters(in: .whitespaces) + "…"
  }

  private static func thread(_ seat: String) -> String { "hive.\(seat)" }
}
