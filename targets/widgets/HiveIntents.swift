import AppIntents

struct LookAgain: AppIntent {
  static var title: LocalizedStringResource { "Olhar de novo" }
  static var isDiscoverable: Bool { false }

  func perform() async throws -> some IntentResult { .result() }
}
