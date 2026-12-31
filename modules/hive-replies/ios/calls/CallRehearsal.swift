#if targetEnvironment(simulator)
import AVFoundation
import Speech

enum CallRehearsal {
  private static let chunk: AVAudioFrameCount = 4096
  @MainActor private static var spoke = false

  static var payload: [AnyHashable: Any]? {
    ProcessInfo.processInfo.environment["HIVE_RING"].map {
      ["id": "call:rehearsal", "tool": "hive", "url": $0, "at": Date.now.timeIntervalSince1970 * 1000]
    }
  }

  @MainActor
  static func speak(into asking: SFSpeechAudioBufferRecognitionRequest) -> Bool {
    guard let path = ProcessInfo.processInfo.environment["HIVE_HEARS"] else {
      return false
    }
    guard !spoke, let file = try? AVAudioFile(forReading: URL(fileURLWithPath: path)) else {
      return true
    }
    spoke = true
    Task.detached {
      while let buffer = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: chunk) {
        guard (try? file.read(into: buffer)) != nil, buffer.frameLength > 0 else {
          return
        }
        asking.append(buffer)
        CallLevel.hear(buffer)
        try? await Task.sleep(nanoseconds: UInt64(Double(buffer.frameLength) / file.processingFormat.sampleRate * 1e9))
      }
    }
    return true
  }
}
#endif
