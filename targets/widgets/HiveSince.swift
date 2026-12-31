import SwiftUI

struct HiveSince: View {
  static let hour: TimeInterval = 60 * 60
  static let day = 24 * hour

  let at: Date
  let runs: Bool
  let now: Date
  var ahead: TimeInterval = 0
  var leads = false

  @Environment(\.isLuminanceReduced) private var dim

  var body: some View {
    if runs, spent < Self.day {
      Text(room)
        .hidden()
        .overlay(alignment: leads ? .leading : .trailing) {
          Text(at, style: .timer).multilineTextAlignment(leads ? .leading : .trailing).lineLimit(1).minimumScaleFactor(0.5)
        }
        .monospacedDigit()
        .fixedSize()
    } else {
      Text(moment(at, now)).monospacedDigit().fixedSize()
    }
  }

  private var spent: TimeInterval { now.timeIntervalSince(at) }

  private var room: String {
    let soon = spent + ahead
    return dim ? "00 minutos" : soon < Self.hour ? "00:00" : soon < 10 * Self.hour ? "0:00:00" : "00:00:00"
  }
}

func whenSeen(_ at: Date, _ now: Date) -> String {
  let said = moment(at, now)
  return said.contains(":") ? "às \(said)" : said == "ontem" ? said : "em \(said)"
}

func sinceWhen(_ at: Date, _ now: Date) -> String {
  let said = moment(at, now)
  return said.contains(":") ? "as \(said)" : said
}
