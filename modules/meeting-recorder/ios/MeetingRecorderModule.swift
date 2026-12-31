import AVFoundation
import ExpoModulesCore
import UIKit

final class RecorderNotAllowedException: Exception, @unchecked Sendable {
  override var code: String { "ERR_RECORDER_NOT_ALLOWED" }
  override var reason: String { "The microphone permission is missing" }
}

final class RecorderBusyException: Exception, @unchecked Sendable {
  override var code: String { "ERR_RECORDER_BUSY" }
  override var reason: String { "Another recording is running" }
}

final class InvalidRecordingException: Exception, @unchecked Sendable {
  override var code: String { "ERR_RECORDER_INVALID_ID" }
  override var reason: String { "The recording id is invalid" }
}

enum DeliveryStep: String, Enumerable {
  case sending
  case sent
  case held
}

private func microphoneAllowed() -> Bool {
  if #available(iOS 17.0, *) {
    return AVAudioApplication.shared.recordPermission == .granted
  }
  return AVAudioSession.sharedInstance().recordPermission == .granted
}

public class MeetingRecorderModule: Module {
  private var current: MeetingRecording?
  private var loan: MicrophoneLoan?
  private var delivery = UIBackgroundTaskIdentifier.invalid

  public func definition() -> ModuleDefinition {
    Name("MeetingRecorder")

    Events("onChange", "onTick")

    OnCreate {
      DispatchQueue.main.async { [weak self] in
        self?.loan = MicrophoneLoan { self?.current }
      }
      self.obeyCard()
    }

    Function("isSupported") { true }

    Function("status") { self.current?.status }

    Function("level") { self.current?.level ?? 0 }

    AsyncFunction("start") { (id: String) in
      let url = try self.fileURL(id)
      guard microphoneAllowed() else {
        throw RecorderNotAllowedException()
      }
      if self.current?.isOpen == true || self.loan?.isOut == true {
        throw RecorderBusyException()
      }
      let recording = try MeetingRecording(
        id: id,
        url: url,
        onChange: { [weak self] in
          if self?.current?.isWaiting == false { WaitingNotice.clear() }
          self?.sendEvent("onChange", $0)
          self?.showCard()
        },
        onTick: { [weak self] in self?.sendEvent("onTick", $0) }
      )
      self.current = recording
      self.sendEvent("onChange", recording.status)
      self.showCard()
    }.runOnQueue(.main)

    AsyncFunction("pause") { self.current?.pause() }.runOnQueue(.main)

    AsyncFunction("resume") { try self.current?.resume() }.runOnQueue(.main)

    AsyncFunction("stop") { @MainActor in
      self.stayUntilDelivered()
      await self.current?.stop()
    }

    AsyncFunction("release") { self.release() }.runOnQueue(.main)

    AsyncFunction("requestPermission") { (promise: Promise) in
      if #available(iOS 17.0, *) {
        AVAudioApplication.requestRecordPermission { promise.resolve($0) }
      } else {
        AVAudioSession.sharedInstance().requestRecordPermission { promise.resolve($0) }
      }
    }

    AsyncFunction("read") { (id: String, offset: Int, length: Int) -> Data in
      guard let handle = try? FileHandle(forReadingFrom: self.fileURL(id)) else { return Data() }
      defer { try? handle.close() }
      try handle.seek(toOffset: UInt64(offset))
      return try handle.read(upToCount: length) ?? Data()
    }

    AsyncFunction("remove") { (id: String) async in
      try? FileManager.default.removeItem(at: self.fileURL(id))
      if #available(iOS 17.0, *) {
        await RecordingCard.shared.drop(id)
      }
    }

    AsyncFunction("tell") { (id: String, step: DeliveryStep, sentBytes: Double) async in
      if #available(iOS 17.0, *) {
        await self.tellCard(id, step, sentBytes)
      }
    }
  }

  @available(iOS 17.0, *)
  @MainActor
  private func tellCard(_ id: String, _ step: DeliveryStep, _ sentBytes: Double) {
    switch step {
    case .sending: RecordingCard.shared.sending(id, share: sentBytes / max(size(id), 1))
    case .sent: RecordingCard.shared.finish(id, sent: true)
    case .held: RecordingCard.shared.finish(id, sent: false)
    }
  }

  private func showCard() {
    guard #available(iOS 17.0, *) else { return }
    Task { @MainActor [weak self] in
      if let current = self?.current { RecordingCard.shared.show(current) }
    }
  }

  private func obeyCard() {
    let asked = Notification.Name("apiario.recording.asked")
    NotificationCenter.default.addObserver(forName: asked, object: nil, queue: nil) { [weak self] note in
      guard
        let self,
        let asked = note.object as? NSMutableDictionary,
        let id = asked["recording"] as? String,
        let control = asked["control"] as? String
      else {
        return
      }
      asked["work"] = Task { @MainActor in await self.obey(control, on: id) }
    }
  }

  @MainActor
  private func obey(_ control: String, on id: String) async {
    guard let current, current.id == id, current.isOpen else { return }
    switch control {
    case "pause":
      current.pause()
    case "stop":
      stayUntilDelivered()
      await current.stop()
    default:
      try? current.wake()
      if current.shown.phase != .recording {
        await WaitingNotice.leave()
      }
    }
  }

  private func size(_ id: String) -> Double {
    guard let path = try? fileURL(id).path else { return 0 }
    let size = try? FileManager.default.attributesOfItem(atPath: path)[.size] as? NSNumber
    return size?.doubleValue ?? 0
  }

  private func stayUntilDelivered() {
    release()
    delivery = UIApplication.shared.beginBackgroundTask(withName: "meeting-recorder") { [weak self] in
      self?.release()
    }
  }

  private func release() {
    guard delivery != .invalid else { return }
    UIApplication.shared.endBackgroundTask(delivery)
    delivery = .invalid
  }

  private func fileURL(_ id: String) throws -> URL {
    guard id.range(of: "^[A-Za-z0-9-]{1,64}$", options: .regularExpression) != nil else {
      throw InvalidRecordingException()
    }
    let folder = try FileManager.default
      .url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
      .appendingPathComponent("recordings", isDirectory: true)
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    return folder.appendingPathComponent("\(id).m4a")
  }
}
