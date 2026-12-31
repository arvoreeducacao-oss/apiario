import Foundation
import TwilioVoice

@MainActor
final class TwilioLine: NSObject {
  private static let audio = DefaultAudioDevice()
  private static let connectionError = 31005
  private static let unanswered: Set<Int> = [31404, 31480, 31486, 31603]
  private static let weakSignals = Set(
    [
      TwilioVoice.Call.QualityWarning.highRtt,
      .highJitter,
      .highPacketsLostFraction,
      .lowMos,
    ].map { NSNumber(value: $0.rawValue) }
  )
  private static var opened = false

  private let onNews: (LineNews) -> Void
  private var voice: TwilioVoice.Call?
  private var muted = false
  private var connected = false

  private static func isUnanswered(_ error: Error?) -> Bool {
    guard let error = error as NSError? else {
      return true
    }
    return error.code == connectionError
      ? error.localizedDescription.contains("HANGUP")
      : unanswered.contains(error.code)
  }

  private static func prepare() {
    if !opened {
      opened = true
      TwilioVoiceSDK.audioDevice = audio
    }
  }

  init?(_ line: [String: Any], id: UUID, muted: Bool, onNews: @escaping (LineNews) -> Void) {
    guard let token = line["token"] as? String else {
      return nil
    }
    self.onNews = onNews
    self.muted = muted
    super.init()
    Self.prepare()
    let options = ConnectOptions(accessToken: token) { builder in
      builder.params = line["params"] as? [String: String] ?? [:]
      builder.uuid = id
    }
    voice = TwilioVoiceSDK.connect(options: options, delegate: self)
    voice?.isMuted = muted
  }

  private func close(_ error: Error?) {
    let end: LineNews.End = connected ? .hungUp : Self.isUnanswered(error) ? .unanswered : .failed
    onNews(.closed(end, code: (error as NSError?)?.code))
  }
}

extension TwilioLine: ToolLine {
  func sound(_ on: Bool) {
    Self.audio.isEnabled = on
  }

  func mute(_ muted: Bool) {
    self.muted = muted
    voice?.isMuted = muted
  }

  func press(_ digits: String) {
    voice?.sendDigits(digits)
  }

  func hangUp() {
    voice?.disconnect()
    voice = nil
    sound(false)
  }
}

extension TwilioLine: @preconcurrency CallDelegate {
  func callDidStartRinging(call: TwilioVoice.Call) {
    onNews(.ringing(call.sid))
  }

  func callDidConnect(call: TwilioVoice.Call) {
    connected = true
    call.isMuted = muted
    onNews(.connected(call.sid))
  }

  func callIsReconnecting(call: TwilioVoice.Call, error: Error) {
    onNews(.returning)
  }

  func callDidReconnect(call: TwilioVoice.Call) {
    onNews(.back)
  }

  func callDidReceiveQualityWarnings(
    call: TwilioVoice.Call,
    currentWarnings: Set<NSNumber>,
    previousWarnings: Set<NSNumber>
  ) {
    onNews(.weak(!currentWarnings.isDisjoint(with: Self.weakSignals)))
  }

  func callDidFailToConnect(call: TwilioVoice.Call, error: Error) {
    close(error)
  }

  func callDidDisconnect(call: TwilioVoice.Call, error: Error?) {
    close(error)
  }
}
