import AVFoundation
import os

enum CallLevel {
  private struct Heard {
    var value = 0.0
    var at = Date.distantPast
    var loudAt = Date.distantPast
  }

  private static let fadesIn: TimeInterval = 0.5
  private static let quietest = -50.0
  private static let loud = 0.35
  private static let breath: TimeInterval = 1.2
  private static let heard = OSAllocatedUnfairLock(initialState: Heard())

  static var now: Double {
    let last = heard.withLock { $0 }
    return max(0, last.value * (1 - Date.now.timeIntervalSince(last.at) / fadesIn))
  }

  static var someoneTalks: Bool {
    Date.now.timeIntervalSince(heard.withLock { $0.loudAt }) < breath
  }

  static func set(_ value: Double, theirs: Bool = false) {
    heard.withLock {
      $0.value = value
      $0.at = .now
      if theirs, value > loud {
        $0.loudAt = .now
      }
    }
  }

  static func pulse() {
    set(Double.random(in: 0.55...0.95))
  }

  static func hear(_ buffer: AVAudioPCMBuffer) {
    guard let samples = buffer.floatChannelData?[0], buffer.frameLength > 0 else {
      return
    }
    let count = Int(buffer.frameLength)
    let power = (0..<count).reduce(Float(0)) { $0 + samples[$1] * samples[$1] } / Float(count)
    let decibels = 10 * log10(Double(max(power, 1e-9)))
    set(min(1, max(0, 1 - decibels / quietest)), theirs: true)
  }
}
