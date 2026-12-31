import AppIntents
import Foundation

enum RoomControl: String {
  case microphone, leave

  func ask(_ room: String) {
    NotificationCenter.default.post(
      name: Notification.Name("apiario.room.asked"),
      object: ["room": room, "control": rawValue]
    )
  }
}

@available(iOS 17.0, *)
struct SwitchRoomMicrophone: LiveActivityIntent {
  static var title: LocalizedStringResource { "Ligar ou desligar o microfone" }
  static var isDiscoverable: Bool { false }
  static var authenticationPolicy: IntentAuthenticationPolicy { .alwaysAllowed }

  @Parameter(title: "Sala") var room: String

  init() {}

  init(_ room: String) {
    self.room = room
  }

  func perform() async throws -> some IntentResult {
    RoomControl.microphone.ask(room)
    return .result()
  }
}

@available(iOS 17.0, *)
struct LeaveRoom: LiveActivityIntent {
  static var title: LocalizedStringResource { "Sair da sala" }
  static var isDiscoverable: Bool { false }
  static var authenticationPolicy: IntentAuthenticationPolicy { .alwaysAllowed }

  @Parameter(title: "Sala") var room: String

  init() {}

  init(_ room: String) {
    self.room = room
  }

  func perform() async throws -> some IntentResult {
    RoomControl.leave.ask(room)
    return .result()
  }
}
