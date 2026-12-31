import AVFoundation

@MainActor
final class CallVoice: NSObject {
  private static let settle: TimeInterval = 0.12

  private let mouth = AVSpeechSynthesizer()
  private var saying: AVSpeechUtterance?
  private var done: CheckedContinuation<Void, Never>?

  override init() {
    super.init()
    mouth.delegate = self
  }

  func say(_ text: String, in language: CallLanguage) async {
    stop()
    guard !text.isEmpty else {
      return
    }
    let words = AVSpeechUtterance(string: text)
    words.voice = language.voice
    words.preUtteranceDelay = Self.settle
    saying = words
    await withCheckedContinuation { waiting in
      done = waiting
      mouth.speak(words)
    }
  }

  func stop() {
    if mouth.isSpeaking {
      mouth.stopSpeaking(at: .immediate)
    }
    finish()
  }

  private func finish() {
    CallLevel.set(0)
    saying = nil
    let waiting = done
    done = nil
    waiting?.resume()
  }
}

extension CallVoice: AVSpeechSynthesizerDelegate {
  nonisolated func speechSynthesizer(
    _ synthesizer: AVSpeechSynthesizer,
    willSpeakRangeOfSpeechString characterRange: NSRange,
    utterance: AVSpeechUtterance
  ) {
    CallLevel.pulse()
  }

  nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
    let ended = ObjectIdentifier(utterance)
    Task { @MainActor in
      if saying.map(ObjectIdentifier.init) == ended {
        finish()
      }
    }
  }
}
