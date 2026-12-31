import AVFoundation

@MainActor
final class CallSound {
  private static let heard = AVAudioFormat(standardFormatWithSampleRate: 24_000, channels: 1)
  private static let mostWaiting = 100

  private let engine = AVAudioEngine()
  private let player = AVAudioPlayerNode()
  private let onSaid: @Sendable (Data) -> Void
  private var changes: NSObjectProtocol?
  private var waiting: [Data] = []

  init(onSaid: @escaping @Sendable (Data) -> Void) {
    self.onSaid = onSaid
  }

  func start() {
    guard changes == nil else {
      return
    }
    changes = NotificationCenter.default.addObserver(
      forName: .AVAudioEngineConfigurationChange,
      object: engine,
      queue: .main
    ) { [weak self] _ in
      MainActor.assumeIsolated { self?.reopen() }
    }
    engine.attach(player)
    open()
  }

  func stop() {
    guard let changes else {
      return
    }
    NotificationCenter.default.removeObserver(changes)
    self.changes = nil
    close()
    engine.detach(player)
    waiting = []
  }

  func play(_ sound: Data) {
    guard engine.isRunning else {
      waiting = (waiting + [sound]).suffix(Self.mostWaiting)
      return
    }
    guard let buffer = Self.buffer(sound) else {
      return
    }
    player.scheduleBuffer(buffer, completionHandler: nil)
    if !player.isPlaying {
      player.play()
    }
  }

  func quiet() {
    waiting = []
    if engine.isRunning {
      player.stop()
    }
  }

  private func reopen() {
    if changes != nil, !engine.isRunning {
      open()
    }
  }

  private func open() {
    close()
    let input = engine.inputNode
    if !input.isVoiceProcessingEnabled {
      try? input.setVoiceProcessingEnabled(true)
    }
    engine.connect(player, to: engine.mainMixerNode, format: Self.heard)
    let format = input.outputFormat(forBus: 0)
    if let microphone = Microphone(format, onSaid: onSaid) {
      input.installTap(onBus: 0, bufferSize: 2048, format: format) { @Sendable buffer, _ in
        microphone.hear(buffer)
      }
    }
    engine.prepare()
    guard (try? engine.start()) != nil else {
      return
    }
    let sounds = waiting
    waiting = []
    sounds.forEach(play)
  }

  private func close() {
    engine.inputNode.removeTap(onBus: 0)
    player.stop()
    engine.stop()
  }

  private static func buffer(_ sound: Data) -> AVAudioPCMBuffer? {
    let count = sound.count / 2
    guard
      count > 0,
      let heard,
      let buffer = AVAudioPCMBuffer(pcmFormat: heard, frameCapacity: AVAudioFrameCount(count)),
      let samples = buffer.floatChannelData?[0]
    else {
      return nil
    }
    buffer.frameLength = AVAudioFrameCount(count)
    sound.withUnsafeBytes { bytes in
      for at in 0..<count {
        samples[at] = Float(Int16(littleEndian: bytes.loadUnaligned(fromByteOffset: at * 2, as: Int16.self))) / 32_768
      }
    }
    return buffer
  }
}

private final class Microphone: @unchecked Sendable {
  private static let piece = 3200

  private let said: AVAudioFormat
  private let converter: AVAudioConverter
  private let onSaid: @Sendable (Data) -> Void
  private var next: AVAudioPCMBuffer?
  private var kept = Data()

  init?(_ heard: AVAudioFormat, onSaid: @escaping @Sendable (Data) -> Void) {
    guard
      heard.sampleRate > 0,
      heard.channelCount > 0,
      let said = AVAudioFormat(commonFormat: .pcmFormatInt16, sampleRate: 16_000, channels: 1, interleaved: true),
      let converter = AVAudioConverter(from: heard, to: said)
    else {
      return nil
    }
    converter.channelMap = [0]
    self.said = said
    self.converter = converter
    self.onSaid = onSaid
  }

  func hear(_ buffer: AVAudioPCMBuffer) {
    let frames = Double(buffer.frameLength) * said.sampleRate / buffer.format.sampleRate
    guard let piece = AVAudioPCMBuffer(pcmFormat: said, frameCapacity: AVAudioFrameCount(frames) + 64) else {
      return
    }
    next = buffer
    converter.convert(to: piece, error: nil) { [self] _, status in
      status.pointee = next == nil ? .noDataNow : .haveData
      defer { next = nil }
      return next
    }
    guard let samples = piece.int16ChannelData?[0], piece.frameLength > 0 else {
      return
    }
    kept.append(Data(bytes: samples, count: Int(piece.frameLength) * 2))
    if kept.count >= Self.piece {
      onSaid(kept)
      kept = Data()
    }
  }
}
