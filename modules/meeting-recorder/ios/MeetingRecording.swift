import AVFoundation
import UIKit

enum RecorderFailure: String, Error {
  case couldNotStart = "could-not-start"
  case interrupted = "interrupted"
}

enum RecorderState: String {
  case recording
  case paused
  case stopped
}

final class MeetingRecording {
  private static let firstTickSeconds = 4.0
  private static let tickSeconds = 20.0
  private static let tapFrames: AVAudioFrameCount = 4_800

  let id: String
  private let onChange: ([String: Any?]) -> Void
  private let onTick: ([String: Any?]) -> Void
  private let engine = AVAudioEngine()
  private let writer: AudioFileWriter
  private let writing = DispatchQueue(label: "apiario.meeting-recorder")
  private let startedAt = Date()
  private var state = RecorderState.recording
  private var recorded: TimeInterval = 0
  private var runningSince: Date?
  private var muted = false
  private var lent = false
  private var failure: RecorderFailure?
  private var timer: Timer?
  private var observers: [NSObjectProtocol] = []
  private(set) var level = 0.0

  init(
    id: String,
    url: URL,
    onChange: @escaping ([String: Any?]) -> Void,
    onTick: @escaping ([String: Any?]) -> Void
  ) throws {
    self.id = id
    self.onChange = onChange
    self.onTick = onTick
    try Self.openSession()
    writer = try AudioFileWriter(url: url)
    observe()
    try listen()
    runningSince = Date()
    schedule(after: Self.firstTickSeconds)
  }

  var isOpen: Bool { state != .stopped }

  var status: [String: Any?] {
    [
      "id": id,
      "mime": "audio/mp4",
      "startedAt": startedAt.timeIntervalSince1970 * 1000,
      "state": state.rawValue,
      "recordedMs": recorded * 1000,
      "runningSince": runningSince.map { $0.timeIntervalSince1970 * 1000 },
      "muted": muted,
      "failure": failure?.rawValue,
    ]
  }

  var shown: RecordingLiveAttributes.ContentState {
    .init(phase: phase, recorded: recorded, runningSince: runningSince)
  }

  private var phase: RecordingLiveAttributes.Phase {
    switch state {
    case .stopped: .sending
    case .paused: .paused
    case .recording: lent ? .onCall : runningSince == nil ? .waiting : .recording
    }
  }

  func pause() {
    guard state == .recording else { return }
    hold()
    state = .paused
    muted = false
    onChange(status)
    onTick(status)
  }

  func resume() throws {
    guard state == .paused else { return }
    if lent {
      state = .recording
      muted = true
      onChange(status)
      return
    }
    try Self.openSession()
    try listen()
    state = .recording
    runningSince = Date()
    schedule(after: Self.tickSeconds)
    onChange(status)
  }

  func lend() {
    lent = true
    guard state == .recording else { return }
    hold()
    muted = true
    onChange(status)
  }

  func wake() throws {
    if isWaiting {
      restart()
    } else {
      try resume()
    }
  }

  func takeBack() {
    lent = false
    if runningSince == nil { restart() }
  }

  var isWaiting: Bool { state == .recording && muted && !lent }

  func stop(because reason: RecorderFailure? = nil) async {
    guard state != .stopped else { return }
    hold()
    state = .stopped
    muted = false
    observers.forEach(NotificationCenter.default.removeObserver)
    observers = []
    writing.sync {}
    let closed = await writer.close()
    failure = reason ?? (closed ? nil : .interrupted)
    if !lent {
      try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }
    onChange(status)
  }

  private static func openSession() throws {
    let session = AVAudioSession.sharedInstance()
    try session.setCategory(.playAndRecord, mode: .default, options: [.mixWithOthers, .allowBluetoothHFP, .defaultToSpeaker])
    try session.setActive(true)
  }

  private func hold() {
    timer?.invalidate()
    timer = nil
    engine.inputNode.removeTap(onBus: 0)
    engine.stop()
    level = 0
    if let since = runningSince {
      recorded += Date().timeIntervalSince(since)
    }
    runningSince = nil
  }

  private func listen() throws {
    let source = engine.inputNode.outputFormat(forBus: 0)
    guard source.sampleRate > 0, let converter = AVAudioConverter(from: source, to: writer.inputFormat) else {
      throw RecorderFailure.couldNotStart
    }
    engine.inputNode.removeTap(onBus: 0)
    engine.inputNode.installTap(onBus: 0, bufferSize: Self.tapFrames, format: source) { [weak self] buffer, _ in
      self?.write(buffer, with: converter)
    }
    engine.prepare()
    try engine.start()
  }

  private func write(_ buffer: AVAudioPCMBuffer, with converter: AVAudioConverter) {
    let ratio = writer.inputFormat.sampleRate / buffer.format.sampleRate
    let capacity = AVAudioFrameCount(Double(buffer.frameLength) * ratio) + 64
    guard let converted = AVAudioPCMBuffer(pcmFormat: writer.inputFormat, frameCapacity: capacity) else { return }
    var delivered = false
    var problem: NSError?
    converter.convert(to: converted, error: &problem) { _, status in
      if delivered {
        status.pointee = .noDataNow
        return nil
      }
      delivered = true
      status.pointee = .haveData
      return buffer
    }
    guard problem == nil else { return }
    let loudest = peak(of: converted)
    writing.async { [writer] in writer.append(converted) }
    DispatchQueue.main.async { [weak self] in
      if self?.state == .recording { self?.level = loudest }
    }
  }

  private func peak(of buffer: AVAudioPCMBuffer) -> Double {
    guard let samples = buffer.int16ChannelData?[0] else { return 0 }
    var highest = 0
    for index in 0..<Int(buffer.frameLength) {
      highest = max(highest, abs(Int(samples[index])))
    }
    return Double(highest) / Double(Int16.max)
  }

  private func schedule(after seconds: TimeInterval) {
    timer?.invalidate()
    timer = Timer.scheduledTimer(withTimeInterval: seconds, repeats: false) { [weak self] _ in
      guard let self, self.state == .recording else { return }
      self.onTick(self.status)
      self.schedule(after: Self.tickSeconds)
    }
  }

  private func observe() {
    let center = NotificationCenter.default
    observers = [
      center.addObserver(
        forName: AVAudioSession.interruptionNotification,
        object: AVAudioSession.sharedInstance(),
        queue: .main
      ) { [weak self] in self?.interrupted($0) },
      center.addObserver(forName: .AVAudioEngineConfigurationChange, object: engine, queue: .main) { [weak self] _ in
        self?.restart()
      },
      center.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
        if self?.isWaiting == true { self?.restart() }
      },
    ]
  }

  private func interrupted(_ notification: Notification) {
    guard
      state == .recording,
      !lent,
      let raw = notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
      let type = AVAudioSession.InterruptionType(rawValue: raw)
    else { return }
    if type == .began {
      hold()
      muted = true
      onChange(status)
    } else {
      restart()
    }
  }

  private func restart() {
    guard state == .recording, !lent else { return }
    do {
      try Self.openSession()
      try listen()
      muted = false
      if runningSince == nil { runningSince = Date() }
      schedule(after: Self.tickSeconds)
    } catch {
      hold()
      muted = true
    }
    onChange(status)
  }
}
