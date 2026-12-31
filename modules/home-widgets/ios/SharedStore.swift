import Foundation
import WidgetKit

enum WidgetKind: String {
  case apps
  case record
  case notices
  case hive
  case polen

  static func reload(_ kinds: WidgetKind...) {
    kinds.forEach { WidgetCenter.shared.reloadTimelines(ofKind: $0.rawValue) }
  }
}

enum SharedStore {
  private static let noticePrefix = "notice."
  private static let noticeLife: Double = 3 * 24 * 60 * 60 * 1000
  private static let mostNotices = 50
  private static let askedKey = "door-asked"
  private static let askedLife: TimeInterval = 60
  private static let openedKey = "hive-opened"
  private static let openedLife: TimeInterval = 24 * 60 * 60

  static let store = UserDefaults(suiteName: AppSettings.group) ?? .standard

  static func notices() -> [[String: Any]] {
    let oldest = Date().timeIntervalSince1970 * 1000 - noticeLife
    return store.dictionaryRepresentation()
      .filter { $0.key.hasPrefix(noticePrefix) }
      .compactMap { $0.value as? [String: Any] }
      .filter { moment(of: $0) > oldest }
      .sorted { moment(of: $0) > moment(of: $1) }
  }

  static func keep(_ notice: [String: Any]) {
    guard let id = notice["id"] as? String else { return }
    store.set(notice, forKey: noticePrefix + id)
    dropOld()
  }

  static func remove(_ ids: [String]) -> Bool {
    let kept = ids.map { noticePrefix + $0 }.filter { store.object(forKey: $0) != nil }
    kept.forEach(store.removeObject)
    return !kept.isEmpty
  }

  static func dropOld() {
    let current = Set(notices().prefix(mostNotices).compactMap { $0["id"] as? String })
    store.dictionaryRepresentation().keys
      .filter { $0.hasPrefix(noticePrefix) && !current.contains(String($0.dropFirst(noticePrefix.count))) }
      .forEach(store.removeObject)
  }

  static func saveApp(home: [String], noticesOn: Bool) -> Bool {
    let same = store.stringArray(forKey: "home") == home
      && store.object(forKey: "notices-on") as? Bool == noticesOn
    if same {
      return false
    }
    store.set(home, forKey: "home")
    store.set(noticesOn, forKey: "notices-on")
    return true
  }

  static func saveRecording(_ recording: [String: Double]?) -> Bool {
    let current = store.dictionary(forKey: "recording") as? [String: Double]
    if current == recording {
      return false
    }
    if let recording {
      store.set(recording, forKey: "recording")
    } else {
      store.removeObject(forKey: "recording")
    }
    return true
  }

  static func doorKey() -> String? {
    store.string(forKey: "door-key")
  }

  static func takeAsked() -> String? {
    guard let kept = store.dictionary(forKey: askedKey) else {
      return nil
    }
    store.removeObject(forKey: askedKey)
    let age = Date.now.timeIntervalSince1970 - (kept["at"] as? Double ?? 0)
    return age < askedLife ? kept["asked"] as? String : nil
  }

  static func openedChat(_ seat: String) {
    let now = Date.now.timeIntervalSince1970
    let opened = store.dictionary(forKey: openedKey) as? [String: Double] ?? [:]
    store.set(opened.filter { now - $0.value < openedLife }.merging([seat: now]) { $1 }, forKey: openedKey)
  }

  private static func moment(of notice: [String: Any]) -> Double {
    notice["at"] as? Double ?? 0
  }
}
