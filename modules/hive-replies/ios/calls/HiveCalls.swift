import CallKit
import Foundation

@MainActor
final class HiveCalls {
  static let shared = HiveCalls()

  private static let ringsFor: TimeInterval = 45

  var onChange: (() -> Void)?
  private(set) var call: HiveCall?
  private let desk = CallDesk.shared
  private var ringing: Timer?

  func ring(_ payload: [AnyHashable: Any], reported: @escaping () -> Void) {
    guard let target = CallTarget(payload), HiveKeychain.read()?.host == target.host else {
      desk.refuse("Hive", reported: reported)
      return
    }
    let call = HiveCall(target)
    call.read { [weak self, weak call] in
      if let self, let call {
        self.desk.rename(call)
        self.changed()
      }
    }
    report(call, takes: desk.isFree && target.isFresh, reported: reported)
  }

  func rehearse(_ line: HiveCallLine, title: String) {
    guard desk.isFree else {
      return
    }
    report(HiveCall(rehearsing: line, title: title), takes: true) {}
  }

  func type(_ typing: Bool) {
    call?.talk?.type(typing)
  }

  func answer(_ text: String) {
    call?.talk?.answer(text)
  }

  func hangUp() {
    if call != nil {
      desk.hangUp()
    }
  }

  func mute(_ muted: Bool) {
    if call != nil {
      desk.mute(muted)
    }
  }

  func speaker(_ on: Bool) {
    if call != nil {
      desk.speaker(on)
    }
  }

  var status: [String: Any]? {
    guard let call, call.stage == .talking, let talk = call.talk else {
      return nil
    }
    return [
      "id": call.id.uuidString,
      "title": call.title,
      "phase": talk.phase.rawValue,
      "startedAt": (call.answeredAt ?? .now).timeIntervalSince1970 * 1000,
      "words": talk.words,
      "said": talk.said,
      "answers": talk.offers,
      "muted": talk.muted,
      "speaker": CallDesk.onSpeaker,
      "hears": talk.hears,
    ]
  }

  func rings(_ call: HiveCall, rang: Bool) {
    guard rang else {
      end(call, .missed, reason: .unanswered)
      return
    }
    guard call.stage == .ringing else {
      return
    }
    ringing = Timer.scheduledTimer(withTimeInterval: Self.ringsFor, repeats: false) { [weak self] _ in
      MainActor.assumeIsolated { self?.end(call, .missed, reason: .unanswered) }
    }
  }

  func pickUp(_ call: HiveCall) {
    ringing?.invalidate()
    call.pickUp(CallTalk(
      call,
      onChange: { [weak self] in self?.changed() },
      onQuiet: { [weak self] in self?.hangUp() }
    ))
    changed()
  }

  func end(_ call: HiveCall, _ ended: HiveCall.Ended, reason: CXCallEndedReason? = nil) {
    guard call.stage != .ended else {
      return
    }
    call.stage = .ended
    let seconds = call.seconds
    let left = call.talk?.stop() ?? []
    if self.call === call {
      ringing?.invalidate()
      self.call = nil
      changed()
    }
    desk.finish(call, reason: reason)
    guard !call.isRehearsal else {
      return
    }
    let time = BackgroundTime("hive-call")
    Task {
      await call.read()
      for text in left {
        _ = await call.say(text)
      }
      if ended != .answered {
        await CallNotice.leave(call, quietly: ended == .declined)
      }
      await call.tell(ended, after: seconds)
      time.end()
    }
  }

  func changed() {
    onChange?()
  }

  private func report(_ call: HiveCall, takes: Bool, reported: @escaping () -> Void) {
    if takes {
      self.call = call
    }
    desk.report(call, takes: takes, reported: reported)
  }
}

extension HiveCall: DeskCall {
  var name: String { title }
  var isRinging: Bool { stage == .ringing }
  var takesKeys: Bool { false }

  func rang(_ rang: Bool) {
    HiveCalls.shared.rings(self, rang: rang)
  }

  func answered() {
    HiveCalls.shared.pickUp(self)
  }

  func audioStarted() {
    talk?.start()
  }

  func mute(_ muted: Bool) {
    talk?.mute(muted)
  }

  func closed(byPerson: Bool) {
    HiveCalls.shared.end(self, stage == .talking ? .answered : byPerson ? .declined : .missed)
  }

  func routeChanged() {
    HiveCalls.shared.changed()
  }
}
