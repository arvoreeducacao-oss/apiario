import AppIntents
import Foundation

enum RecordingControl: String {
  case pause, resume, stop

  func ask(_ recording: String) async {
    let asked = NSMutableDictionary(dictionary: ["recording": recording, "control": rawValue])
    NotificationCenter.default.post(name: Notification.Name("apiario.recording.asked"), object: asked)
    await (asked["work"] as? Task<Void, Never>)?.value
  }
}

@available(iOS 17.0, *)
struct PauseRecording: LiveActivityIntent {
  static var title: LocalizedStringResource { "Pausar a gravação" }
  static var isDiscoverable: Bool { false }
  static var authenticationPolicy: IntentAuthenticationPolicy { .alwaysAllowed }

  @Parameter(title: "Gravação") var recording: String

  init() {}

  init(_ recording: String) {
    self.recording = recording
  }

  func perform() async throws -> some IntentResult {
    await RecordingControl.pause.ask(recording)
    return .result()
  }
}

@available(iOS 17.0, *)
struct StopRecording: LiveActivityIntent {
  static var title: LocalizedStringResource { "Terminar a gravação" }
  static var isDiscoverable: Bool { false }
  static var authenticationPolicy: IntentAuthenticationPolicy { .alwaysAllowed }

  @Parameter(title: "Gravação") var recording: String

  init() {}

  init(_ recording: String) {
    self.recording = recording
  }

  func perform() async throws -> some IntentResult {
    await RecordingControl.stop.ask(recording)
    return .result()
  }
}

@available(iOS 18.0, *)
struct ResumeRecording: AudioRecordingIntent, LiveActivityIntent {
  static var title: LocalizedStringResource { "Continuar a gravação" }
  static var isDiscoverable: Bool { false }
  static var authenticationPolicy: IntentAuthenticationPolicy { .alwaysAllowed }

  @Parameter(title: "Gravação") var recording: String

  init() {}

  init(_ recording: String) {
    self.recording = recording
  }

  func perform() async throws -> some IntentResult {
    await RecordingControl.resume.ask(recording)
    return .result()
  }
}
