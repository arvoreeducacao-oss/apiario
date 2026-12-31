import Foundation

struct CallTarget {
  private static let freshFor: TimeInterval = 90

  let notice: String
  let url: String
  let host: String
  let seat: String
  let call: String
  let at: Date

  var isFresh: Bool { Date.now.timeIntervalSince(at) < Self.freshFor }

  init?(_ payload: [AnyHashable: Any]) {
    guard
      let target = NoticeTarget(payload),
      target.tool == "hive",
      let page = URLComponents(string: target.url),
      let host = page.host,
      let seat = page.queryItems?.first(where: { $0.name == "open" })?.value,
      let call = page.queryItems?.first(where: { $0.name == "call" })?.value
    else {
      return nil
    }
    notice = target.id
    url = target.url
    self.host = page.port.map { "\(host):\($0)" } ?? host
    self.seat = seat
    self.call = call
    at = (payload["at"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) } ?? .now
  }
}
