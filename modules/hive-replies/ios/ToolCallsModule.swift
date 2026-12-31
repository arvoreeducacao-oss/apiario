import ExpoModulesCore

public class ToolCallsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ToolCalls")

    Events("onToolCall")

    OnCreate {
      Task { @MainActor [weak self] in
        ToolCalls.shared.onChange = {
          self?.sendEvent("onToolCall", ["call": ToolCalls.shared.status as Any])
        }
      }
    }

    AsyncFunction("current") { () async -> [String: Any]? in
      await MainActor.run { ToolCalls.shared.status }
    }

    AsyncFunction("place") { (tool: String, key: String, title: String, subtitle: String, line: [String: Any]) async -> String in
      let call = await ToolCall(tool: tool, key: key, title: title, subtitle: subtitle, line: line)
      return await ToolCalls.shared.place(call).rawValue
    }

    AsyncFunction("hangUp") { () async in
      await MainActor.run { ToolCalls.shared.hangUp() }
    }

    AsyncFunction("mute") { (muted: Bool) async in
      await MainActor.run { ToolCalls.shared.mute(muted) }
    }

    AsyncFunction("speaker") { (on: Bool) async in
      await MainActor.run { ToolCalls.shared.speaker(on) }
    }

    AsyncFunction("press") { (digits: String) async in
      await MainActor.run { ToolCalls.shared.press(digits) }
    }

    AsyncFunction("send") { (message: [String: Any]) async in
      await MainActor.run { ToolCalls.shared.send(message) }
    }
  }
}
