import ExpoNotifications
import UserNotifications

final class ToolAnswers: NotificationDelegate {
  private static let longestQuote = 160

  func didReceive(_ response: UNNotificationResponse, completionHandler: @escaping () -> Void) -> Bool {
    let request = response.notification.request
    guard
      let notice = ToolNotice.read(request.content.userInfo),
      let action = notice.actions.first(where: { $0.id == response.actionIdentifier }),
      action.does != .open
    else {
      return false
    }
    let text = (response as? UNTextInputNotificationResponse)?.userText
      .trimmingCharacters(in: .whitespacesAndNewlines)
    let time = BackgroundTime("notice-answer")
    Task { @MainActor in
      await Self.answer(notice, action, text, on: request)
      time.end()
    }
    return true
  }

  @MainActor
  private static func answer(
    _ notice: ToolNotice,
    _ action: ToolNotice.Action,
    _ text: String?,
    on request: UNNotificationRequest
  ) async {
    if action.does == .reply, text?.isEmpty != false {
      await show(notice, on: request, problem: nil, answerable: true)
      return
    }
    switch await notice.answer(action, text) {
    case .done:
      NoticeStore.forget(opening: notice.url)
    case .refused:
      await show(notice, on: request, problem: refused(action, text), answerable: true)
    case .unsure:
      await show(notice, on: request, problem: unsure(action, text), answerable: false)
    }
  }

  private static func refused(_ action: ToolNotice.Action, _ text: String?) -> String {
    guard let text else {
      return "“\(action.label)” não funcionou. Tente de novo ou toque para abrir."
    }
    return "Não foi enviada: “\(quote(text))”. Tente de novo ou toque para abrir."
  }

  private static func unsure(_ action: ToolNotice.Action, _ text: String?) -> String {
    guard let text else {
      return "Não deu para confirmar “\(action.label)”. Toque para conferir."
    }
    return "Não deu para confirmar o envio: “\(quote(text))”. Toque para conferir antes de mandar de novo."
  }

  private static func quote(_ text: String) -> String {
    text.count <= longestQuote ? text : text.prefix(longestQuote - 1) + "…"
  }

  private static func show(
    _ notice: ToolNotice,
    on request: UNNotificationRequest,
    problem: String?,
    answerable: Bool
  ) async {
    let plain = UNMutableNotificationContent()
    plain.threadIdentifier = request.content.threadIdentifier
    plain.sound = problem == nil ? nil : .default
    let content = await ToolNoticeLook.content(notice, over: plain, problem: problem, answerable: answerable)
    let again = UNNotificationRequest(identifier: request.identifier, content: content, trigger: nil)
    try? await UNUserNotificationCenter.current().add(again)
  }
}
