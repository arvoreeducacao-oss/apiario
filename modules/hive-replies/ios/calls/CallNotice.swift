import Foundation
import UserNotifications

@MainActor
enum CallNotice {
  static func leave(_ call: HiveCall, quietly: Bool) async {
    guard let target = call.target else {
      return
    }
    let plain = UNMutableNotificationContent()
    plain.title = call.title
    plain.body = "Este chat ligou para você. O recado está na conversa."
    plain.sound = quietly ? nil : .default
    plain.userInfo = ["id": target.notice, "tool": "hive", "url": target.url]
    let content = await dressed(plain, call)
    NoticeStore.keep(content)
    let request = UNNotificationRequest(identifier: target.notice, content: content, trigger: nil)
    try? await UNUserNotificationCenter.current().add(request)
  }

  private static func dressed(_ plain: UNNotificationContent, _ call: HiveCall) async -> UNNotificationContent {
    guard let asked = call.asked else {
      return plain
    }
    await QuestionNotice.prepare(asked)
    return QuestionNotice.content(asked, over: plain)
  }
}
