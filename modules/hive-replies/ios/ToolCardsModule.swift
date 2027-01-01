import ExpoModulesCore

public class ToolCardsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ToolCards")

    Events("onCardToken")

    OnCreate {
      guard #available(iOS 18.0, *) else { return }
      Task { @MainActor [weak self] in
        ToolCardFollower.shared.onToken = { self?.sendEvent("onCardToken", [:]) }
      }
    }

    AsyncFunction("phone") { () async -> [String: String]? in
      guard #available(iOS 18.0, *) else { return nil }
      return await MainActor.run { ToolCardFollower.shared.phone }
    }

    AsyncFunction("end") { (tool: String) async in
      guard #available(iOS 18.0, *) else { return }
      await ToolCardFollower.shared.end(tool)
    }

    AsyncFunction("leave") { () async in
      guard #available(iOS 18.0, *) else { return }
      await ToolCardFollower.shared.leave()
    }
  }
}
