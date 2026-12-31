import Foundation
import UserNotifications

enum ToolNoticeLook {
  private static let categories = "tool-notice."
  private static let symbols = [
    "call": "phone",
    "done": "checkmark",
    "reply": "arrowshape.turn.up.left",
  ]

  static func content(
    _ notice: ToolNotice,
    over plain: UNNotificationContent,
    problem: String? = nil,
    answerable: Bool = true
  ) async -> UNNotificationContent {
    guard let content = plain.mutableCopy() as? UNMutableNotificationContent else {
      return plain
    }
    content.title = notice.title
    content.subtitle = notice.subtitle
    content.body = problem ?? notice.body
    content.userInfo.merge(notice.kept) { $1 }
    content.categoryIdentifier = answerable ? await category(notice.actions) : ""
    return await ToolNoticeFace.put(notice, on: content)
  }

  private static func category(_ actions: [ToolNotice.Action]) async -> String {
    guard !actions.isEmpty else {
      return ""
    }
    let identifier = categories + actions.map { "\($0.id):\($0.does.rawValue):\($0.label)" }.joined(separator: "|")
    let center = UNUserNotificationCenter.current()
    let known = await center.notificationCategories()
    if !known.contains(where: { $0.identifier == identifier }) {
      let category = UNNotificationCategory(
        identifier: identifier,
        actions: actions.map(button),
        intentIdentifiers: [],
        hiddenPreviewsBodyPlaceholder: "Desbloqueie para ver o aviso."
      )
      center.setNotificationCategories(known.union([category]))
      _ = await center.notificationCategories()
    }
    return identifier
  }

  private static func button(_ action: ToolNotice.Action) -> UNNotificationAction {
    let icon = action.icon.flatMap { symbols[$0] }.map { UNNotificationActionIcon(systemImageName: $0) }
    guard action.does == .reply else {
      return UNNotificationAction(
        identifier: action.id,
        title: action.label,
        options: action.does == .open ? .foreground : .authenticationRequired,
        icon: icon
      )
    }
    return UNTextInputNotificationAction(
      identifier: action.id,
      title: action.label,
      options: .authenticationRequired,
      icon: icon,
      textInputButtonTitle: "Enviar",
      textInputPlaceholder: action.placeholder ?? ""
    )
  }
}
