import AVFoundation
@preconcurrency import Speech

@MainActor
final class CallEar {
  private static let pause: TimeInterval = 1.5
  private static let lastWords: TimeInterval = 1.2
  private static let restAfterTrouble: TimeInterval = 1

  private(set) var words = ""
  private let engine = AVAudioEngine()
  private let recognizer: SFSpeechRecognizer?
  private let onWords: () -> Void
  private let onSaid: (String) -> Void
  private var asking: SFSpeechAudioBufferRecognitionRequest?
  private var task: SFSpeechRecognitionTask?
  private var turn = 0
  private var settling: Timer?
  private var finishing = false
  private var restsUntil = Date.distantPast

  init(_ language: CallLanguage, onWords: @escaping () -> Void, onSaid: @escaping (String) -> Void) {
    recognizer = SFSpeechRecognizer(locale: language.locale)
    self.onWords = onWords
    self.onSaid = onSaid
  }

  static var allowed: Bool {
    SFSpeechRecognizer.authorizationStatus() == .authorized
      && AVAudioSession.sharedInstance().recordPermission == .granted
  }

  static func ask() async -> Bool {
    let voice = await withCheckedContinuation { asked in
      SFSpeechRecognizer.requestAuthorization { @Sendable answer in asked.resume(returning: answer == .authorized) }
    }
    let microphone = await withCheckedContinuation { asked in
      AVAudioSession.sharedInstance().requestRecordPermission { @Sendable answer in asked.resume(returning: answer) }
    }
    return voice && microphone
  }

  func open() {
    guard
      asking == nil,
      Self.allowed,
      Date.now > restsUntil,
      let recognizer,
      recognizer.isAvailable
    else {
      return
    }
    let asking = SFSpeechAudioBufferRecognitionRequest()
    asking.shouldReportPartialResults = true
    asking.addsPunctuation = true
    asking.taskHint = .dictation
    asking.requiresOnDeviceRecognition = recognizer.supportsOnDeviceRecognition
    do {
      try listen(into: asking)
    } catch {
      quiet()
      restsUntil = Date.now.addingTimeInterval(Self.restAfterTrouble)
      return
    }
    turn += 1
    let mine = turn
    self.asking = asking
    task = recognizer.recognitionTask(with: asking) { @Sendable [weak self] result, error in
      let words = result?.bestTranscription.formattedString
      let ended = error != nil || result?.isFinal == true
      Task { @MainActor in self?.heard(words, ended: ended, in: mine) }
    }
  }

  func close() {
    turn += 1
    settling?.invalidate()
    settling = nil
    finishing = false
    quiet()
    asking?.endAudio()
    asking = nil
    task?.cancel()
    task = nil
    if !words.isEmpty {
      words = ""
      onWords()
    }
  }

  private func heard(_ heard: String?, ended: Bool, in mine: Int) {
    guard mine == turn else {
      return
    }
    if let heard, !heard.isEmpty, heard != words {
      words = heard
      onWords()
      if !finishing {
        settle(in: Self.pause) { $0.finish() }
      }
    }
    if ended {
      restsUntil = Date.now.addingTimeInterval(words.isEmpty ? Self.restAfterTrouble : 0)
      deliver()
    }
  }

  private func settle(in time: TimeInterval, then act: @escaping @MainActor (CallEar) -> Void) {
    settling?.invalidate()
    settling = Timer.scheduledTimer(withTimeInterval: time, repeats: false) { [weak self] _ in
      MainActor.assumeIsolated {
        if let self {
          act(self)
        }
      }
    }
  }

  private func finish() {
    finishing = true
    quiet()
    asking?.endAudio()
    settle(in: Self.lastWords) { $0.deliver() }
  }

  private func deliver() {
    let said = words.trimmingCharacters(in: .whitespacesAndNewlines)
    close()
    if !said.isEmpty {
      onSaid(said)
    }
  }

  private func listen(into asking: SFSpeechAudioBufferRecognitionRequest) throws {
    #if targetEnvironment(simulator)
    if CallRehearsal.speak(into: asking) {
      return
    }
    #endif
    let input = engine.inputNode
    let format = input.outputFormat(forBus: 0)
    guard format.sampleRate > 0, format.channelCount > 0 else {
      throw HiveRefusal(status: 0)
    }
    input.removeTap(onBus: 0)
    input.installTap(onBus: 0, bufferSize: 1024, format: format) { @Sendable buffer, _ in
      asking.append(buffer)
      CallLevel.hear(buffer)
    }
    engine.prepare()
    try engine.start()
  }

  private func quiet() {
    guard engine.isRunning else {
      return
    }
    engine.inputNode.removeTap(onBus: 0)
    engine.stop()
  }
}
