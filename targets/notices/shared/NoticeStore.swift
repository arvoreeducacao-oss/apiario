import Foundation
import UserNotifications
import WidgetKit

struct NoticeTarget {
  let id: String
  let tool: String
  let url: String
  let ticket: String?

  init?(_ userInfo: [AnyHashable: Any]) {
    let target = userInfo["body"] as? [AnyHashable: Any] ?? userInfo
    guard
      let id = target["id"] as? String,
      let tool = target["tool"] as? String,
      let url = target["url"] as? String
    else {
      return nil
    }
    self.id = id
    self.tool = tool
    self.url = url
    ticket = target["ticket"] as? String
  }
}

enum NoticeStore {
  private static let store = UserDefaults(suiteName: AppSettings.group)

  static func keep(_ content: UNNotificationContent) {
    guard let target = NoticeTarget(content.userInfo) else {
      return
    }
    store?.set(
      [
        "id": target.id,
        "tool": target.tool,
        "title": content.title,
        "body": content.body,
        "url": target.url,
        "at": Date.now.timeIntervalSince1970 * 1000,
      ] as [String: Any],
      forKey: key(target.id)
    )
    reload()
  }

  static func forget(_ ids: [String]) {
    guard !ids.isEmpty else {
      return
    }
    ids.forEach { store?.removeObject(forKey: key($0)) }
    reload()
  }

  static func forget(opening url: String) {
    let kept = store?.dictionaryRepresentation() ?? [:]
    forget(kept.compactMap { name, value in
      guard name.hasPrefix(key("")), let notice = value as? [String: Any], notice["url"] as? String == url else {
        return nil
      }
      return notice["id"] as? String
    })
  }

  private static func key(_ id: String) -> String { "notice.\(id)" }

  private static func reload() {
    ["apps", "notices", "hive"].forEach { WidgetCenter.shared.reloadTimelines(ofKind: $0) }
  }
}
