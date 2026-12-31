import Foundation

struct PolenWhen {
  private enum Day {
    case today
    case yesterday
    case before
  }

  private let day: Day
  private let clock: String
  private let date: String
  private let single: Bool

  init(_ at: Date, now: Date) {
    let calendar = Calendar.current
    let parts = calendar.dateComponents([.day, .month, .hour, .minute], from: at)
    let yesterday = calendar.date(byAdding: .day, value: -1, to: now) ?? now
    day = calendar.isDate(at, inSameDayAs: now) ? .today : calendar.isDate(at, inSameDayAs: yesterday) ? .yesterday : .before
    clock = String(format: "%d:%02d", parts.hour ?? 0, parts.minute ?? 0)
    date = String(format: "%02d/%02d", parts.day ?? 0, parts.month ?? 0)
    single = (parts.hour ?? 0) < 2
  }

  var from: String {
    switch day {
    case .today: "\(single ? "da" : "das") \(clock)"
    case .yesterday: "de ontem, \(clock)"
    case .before: "de \(date)"
    }
  }

  var since: String {
    switch day {
    case .today: "desde \(single ? "a" : "as") \(clock)"
    case .yesterday: "desde ontem, \(clock)"
    case .before: "desde \(date)"
    }
  }

  var stopped: String {
    let at = "\(single ? "à" : "às") \(clock)"
    return switch day {
    case .today: "Parou \(at)"
    case .yesterday: "Parou ontem, \(at)"
    case .before: "Parou em \(date)"
    }
  }
}
