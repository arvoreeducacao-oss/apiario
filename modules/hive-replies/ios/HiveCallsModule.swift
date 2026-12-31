import ExpoModulesCore

public class HiveCallsModule: Module {
  private static let rehearsalAfter: UInt64 = 4_000_000_000

  public func definition() -> ModuleDefinition {
    Name("HiveCalls")

    Events("onCall", "onCallToken")

    OnCreate {
      Task { @MainActor [weak self] in
        HiveCalls.shared.onChange = { self?.sendEvent("onCall", ["call": HiveCalls.shared.status as Any]) }
        CallDesk.shared.onToken = { self?.sendEvent("onCallToken", [:]) }
      }
    }

    Function("level") { CallLevel.now }

    AsyncFunction("current") { () async -> [String: Any]? in
      await MainActor.run { HiveCalls.shared.status }
    }

    AsyncFunction("token") { () async -> String? in
      await MainActor.run { CallDesk.shared.token }
    }

    AsyncFunction("allow") { () async -> Bool in
      await CallEar.ask()
    }

    AsyncFunction("rehearse") { (title: String, line: String) async in
      let time = await MainActor.run { BackgroundTime("hive-rehearsal") }
      try? await Task.sleep(nanoseconds: Self.rehearsalAfter)
      await MainActor.run {
        HiveCalls.shared.rehearse(HiveCallLine(text: line, answers: [], isSet: false), title: title)
        time.end()
      }
    }

    AsyncFunction("answer") { (text: String) async in
      await MainActor.run { HiveCalls.shared.answer(text) }
    }

    AsyncFunction("mute") { (muted: Bool) async in
      await MainActor.run { HiveCalls.shared.mute(muted) }
    }

    AsyncFunction("type") { (typing: Bool) async in
      await MainActor.run { HiveCalls.shared.type(typing) }
    }

    AsyncFunction("speaker") { (on: Bool) async in
      await MainActor.run { HiveCalls.shared.speaker(on) }
    }

    AsyncFunction("hangUp") { () async in
      await MainActor.run { HiveCalls.shared.hangUp() }
    }
  }
}
