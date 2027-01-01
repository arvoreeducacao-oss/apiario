import Foundation

enum Moment {
  private static let language = Locale(identifier: "pt_BR")
  private static let hour: TimeInterval = 60 * 60

  static func text(_ date: Date, now: Date = Date(), calendar: Calendar = .current) -> String {
    let passed = now.timeIntervalSince(date)
    let days = calendar.dateComponents(
      [.day],
      from: calendar.startOfDay(for: date),
      to: calendar.startOfDay(for: now)
    ).day ?? 0
    if passed < 60 {
      return "agora"
    }
    if passed < hour {
      return "\(Int(passed / 60)) min"
    }
    if days == 0 || passed < 6 * hour {
      return "\(Int(passed / hour)) h"
    }
    if days == 1 {
      return "ontem"
    }
    return days < 7 ? weekday(date) : day(date)
  }

  private static func weekday(_ date: Date) -> String {
    let name = date.formatted(.dateTime.weekday(.wide).locale(language))
    return name.split(separator: "-").first.map(String.init) ?? name
  }

  private static func day(_ date: Date) -> String {
    let month = date.formatted(.dateTime.month(.abbreviated).locale(language)).replacingOccurrences(of: ".", with: "")
    return "\(Calendar.current.component(.day, from: date)) \(month)"
  }
}
