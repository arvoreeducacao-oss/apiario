import AppIntents
import Foundation

struct NewChatByVoice: AppIntent {
  static var title: LocalizedStringResource { "Novo chat por voz no Hive" }
  static var description: IntentDescription { "Abre um chat novo no Hive, já ouvindo você." }
  static var openAppWhenRun: Bool { true }

  func perform() async throws -> some IntentResult {
    UserDefaults(suiteName: AppSettings.group)?.set(
      ["asked": "hive/voice", "at": Date.now.timeIntervalSince1970] as [String: Any],
      forKey: "door-asked"
    )
    await MainActor.run {
      NotificationCenter.default.post(name: Notification.Name("apiario.widget.asked"), object: nil)
    }
    return .result()
  }
}
