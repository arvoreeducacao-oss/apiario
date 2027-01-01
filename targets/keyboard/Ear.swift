import AVFoundation

final class Ear: NSObject, AVAudioRecorderDelegate {
  private static let longest: TimeInterval = 5 * 60
  private static let quietest: Float = -50

  enum Problem: Error {
    case didNotStart
  }

  let file = FileManager.default.temporaryDirectory.appendingPathComponent("dictation.m4a")
  private var recorder: AVAudioRecorder?
  private var onEnd: () -> Void = {}
  private var interruption: NSObjectProtocol?

  var seconds: TimeInterval { recorder?.currentTime ?? 0 }

  var level: Double {
    guard let recorder else {
      return 0
    }
    recorder.updateMeters()
    let power = max(recorder.averagePower(forChannel: 0), Self.quietest)
    return Double(1 - power / Self.quietest)
  }

  static var permission: AVAudioSession.RecordPermission { AVAudioSession.sharedInstance().recordPermission }

  static func ask() async -> Bool {
    await withCheckedContinuation { done in
      AVAudioSession.sharedInstance().requestRecordPermission { done.resume(returning: $0) }
    }
  }

  func open(onEnd: @escaping () -> Void) throws {
    forget()
    let session = AVAudioSession.sharedInstance()
    try session.setCategory(.playAndRecord, mode: .default, options: [.mixWithOthers, .allowBluetoothHFP])
    try session.setActive(true)
    let recorder = try AVAudioRecorder(url: file, settings: [
      AVFormatIDKey: kAudioFormatMPEG4AAC,
      AVSampleRateKey: 16_000,
      AVNumberOfChannelsKey: 1,
      AVEncoderBitRateKey: 32_000,
    ])
    recorder.isMeteringEnabled = true
    recorder.delegate = self
    guard recorder.record(forDuration: Self.longest) else {
      rest()
      throw Problem.didNotStart
    }
    self.onEnd = onEnd
    self.recorder = recorder
    interruption = NotificationCenter.default.addObserver(
      forName: AVAudioSession.interruptionNotification,
      object: session,
      queue: .main
    ) { [weak self] _ in self?.end() }
  }

  func close() -> TimeInterval {
    let length = seconds
    onEnd = {}
    recorder?.stop()
    recorder = nil
    interruption.map(NotificationCenter.default.removeObserver)
    interruption = nil
    rest()
    return length
  }

  func forget() {
    try? FileManager.default.removeItem(at: file)
  }

  func audioRecorderDidFinishRecording(_ recorder: AVAudioRecorder, successfully flag: Bool) {
    DispatchQueue.main.async { [weak self] in self?.end() }
  }

  private func end() {
    let ended = onEnd
    onEnd = {}
    ended()
  }

  private func rest() {
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
  }
}
