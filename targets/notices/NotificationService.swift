import Foundation
import UserNotifications

final class NotificationService: UNNotificationServiceExtension {
  private let turn = NSLock()
  private var plain: UNNotificationContent?
  private var deliver: ((UNNotificationContent) -> Void)?
  private var work: Task<Void, Never>?

  override func didReceive(
    _ request: UNNotificationRequest,
    withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void
  ) {
    let content = request.content
    plain = content
    deliver = contentHandler
    if content.sound != nil {
      NoticeStore.keep(content)
    }
    work = Task { finish(await Self.dressed(content)) }
  }

  private static func dressed(_ content: UNNotificationContent) async -> UNNotificationContent {
    if let asked = await AskedQuestion.find(content.userInfo), !Task.isCancelled {
      await QuestionNotice.prepare(asked)
      return QuestionNotice.content(asked, over: content)
    }
    if let notice = await ToolNotice.find(content.userInfo), !Task.isCancelled {
      return await ToolNoticeLook.content(notice, over: content)
    }
    return content
  }

  override func serviceExtensionTimeWillExpire() {
    work?.cancel()
    if let plain {
      finish(plain)
    }
  }

  private func finish(_ content: UNNotificationContent) {
    let handler = turn.withLock {
      defer { deliver = nil }
      return deliver
    }
    handler?(content)
  }
}
