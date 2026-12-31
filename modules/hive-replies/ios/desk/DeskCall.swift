import Foundation

@MainActor
protocol DeskCall: AnyObject, Sendable {
  var id: UUID { get }
  var name: String { get }
  var isRinging: Bool { get }
  var takesKeys: Bool { get }

  func rang(_ rang: Bool)
  func answered()
  func audioStarted()
  func audioStopped()
  func mute(_ muted: Bool)
  func press(_ digits: String)
  func closed(byPerson: Bool)
  func routeChanged()
}

extension DeskCall {
  func audioStopped() {}
  func press(_ digits: String) {}
}
