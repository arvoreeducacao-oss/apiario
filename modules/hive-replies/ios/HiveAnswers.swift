import ExpoModulesCore
import ExpoNotifications
import UIKit
import UserNotifications

public class HiveAnswersSubscriber: ExpoAppDelegateSubscriber {
  private let answers = HiveAnswers()
  private let toolAnswers = ToolAnswers()

  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    NotificationCenterManager.shared.addDelegate(answers)
    NotificationCenterManager.shared.addDelegate(toolAnswers)
    MainActor.assumeIsolated { CallDesk.shared.start() }
    if #available(iOS 17.0, *) {
      HiveCardAnswers.listen()
    }
    if #available(iOS 17.2, *) {
      Task { @MainActor in HiveLiveFollower.shared.follow() }
    }
    if #available(iOS 18.0, *) {
      Task { @MainActor in ToolCardFollower.shared.follow() }
    }
    return true
  }

  public func applicationDidBecomeActive(_ application: UIApplication) {
    if #available(iOS 17.2, *) {
      Task { @MainActor in HiveLiveFollower.shared.tell() }
    }
  }
}

final class HiveAnswers: NotificationDelegate {
  func didReceive(_ response: UNNotificationResponse, completionHandler: @escaping () -> Void) -> Bool {
    let request = response.notification.request
    guard
      let asked = AskedQuestion.read(request.content.userInfo),
      let answer = QuestionNotice.answer(response, asked.question)
    else {
      return false
    }
    let time = BackgroundTime("hive-answer")
    Task { @MainActor in
      await Self.reply(asked, answer, notice: request.identifier)
      time.end()
    }
    return true
  }

  @MainActor
  private static func reply(_ asked: AskedQuestion, _ answer: String, notice: String) async {
    switch await HiveReply.send(answer, to: asked.question.id, in: asked.seat, host: asked.host) {
    case .done:
      NoticeStore.forget([asked.id])
    case .closed:
      NoticeStore.forget([asked.id])
      let content = UNMutableNotificationContent()
      content.title = asked.chat
      content.body = "Essa pergunta já foi respondida."
      content.userInfo = asked.kept
      await show(content, notice)
    case .failed:
      await QuestionNotice.prepare(asked)
      let content = UNMutableNotificationContent()
      content.sound = .default
      await show(
        QuestionNotice.content(asked, over: content, problem: "A resposta não foi enviada. Tente de novo."),
        notice
      )
    }
  }

  private static func show(_ content: UNNotificationContent, _ identifier: String) async {
    let request = UNNotificationRequest(identifier: identifier, content: content, trigger: nil)
    try? await UNUserNotificationCenter.current().add(request)
  }
}
