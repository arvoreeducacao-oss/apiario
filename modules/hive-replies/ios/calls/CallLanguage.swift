import AVFoundation
import NaturalLanguage

enum CallLanguage: String {
  case portuguese = "pt-BR"
  case english = "en-US"

  private static let longestSaid = 600

  static func of(_ text: String) -> CallLanguage {
    let reader = NLLanguageRecognizer()
    reader.languageConstraints = [.portuguese, .english]
    reader.languageHints = [.portuguese: 0.6, .english: 0.4]
    reader.processString(text)
    return reader.dominantLanguage == .english ? .english : .portuguese
  }

  var locale: Locale { Locale(identifier: rawValue) }

  var voice: AVSpeechSynthesisVoice? {
    AVSpeechSynthesisVoice.speechVoices()
      .filter { $0.language == rawValue && $0.quality != .default }
      .max { $0.quality.rawValue < $1.quality.rawValue }
      ?? AVSpeechSynthesisVoice(language: rawValue)
  }

  var sent: String { self == .english ? "Got it." : "Certo, passei para o chat." }

  var notSent: String {
    self == .english ? "I could not send that. Say it again." : "Não consegui mandar. Fale de novo."
  }

  var unread: String {
    self == .english ? "I could not read the message. It is in the chat." : "Não consegui ler o recado. Ele está na conversa."
  }

  var deaf: String {
    self == .english
      ? "I cannot hear you yet. Open Apiário, tap Test in the settings and allow the microphone."
      : "Ainda não consigo ouvir você. Abra o Apiário, toque em Testar nas configurações e permita o microfone."
  }

  func repeated(_ text: String) -> String {
    self == .english ? "I heard: \(text)" : "Ouvi: \(text)"
  }

  static func spoken(_ text: String) -> String {
    let plain = text
      .replacingOccurrences(of: #"!?\[([^\]]*)\]\([^)]*\)"#, with: "$1", options: .regularExpression)
      .replacingOccurrences(of: #"https?://\S+"#, with: "", options: .regularExpression)
      .replacingOccurrences(of: #"(?m)^\s*(#{1,6}|[-*>]|\d+\.)\s+"#, with: "", options: .regularExpression)
      .replacingOccurrences(of: #"[*_`~|]+"#, with: "", options: .regularExpression)
      .replacingOccurrences(of: #"\s+"#, with: " ", options: .regularExpression)
      .trimmingCharacters(in: .whitespacesAndNewlines)
    guard plain.count > longestSaid else {
      return plain
    }
    let start = plain.prefix(longestSaid)
    let end = start.lastIndex { ".!?".contains($0) }
    return end.map { String(start[...$0]) } ?? String(start)
  }
}
