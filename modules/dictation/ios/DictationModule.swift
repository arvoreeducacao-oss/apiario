import AVFoundation
import ExpoModulesCore

public final class DictationModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Dictation")

    OnCreate { Self.forgetFormerInstall() }

    Function("state") { () -> [String: Any] in
      let keyboard = Self.isKeyboardOn
      return [
        "microphone": Self.microphone,
        "keyboard": keyboard,
        "openAccess": keyboard && DictationStore.hasOpenAccess,
        "signedIn": DictationStore.access.read() != nil,
      ]
    }

    AsyncFunction("allowMicrophone") { () async -> Bool in
      await withCheckedContinuation { done in
        AVAudioSession.sharedInstance().requestRecordPermission { done.resume(returning: $0) }
      }
    }

    Function("save") { (site: URL, token: String) in
      try DictationStore.access.save(DictationAccess(site: site, token: token))
    }

    Function("clear") {
      DictationStore.access.clear()
    }

    Function("showDemo") { (on: Bool) in
      DictationStore.isDemo = on
    }
  }

  private static func forgetFormerInstall() {
    let seen = "dictation-installed"
    guard !UserDefaults.standard.bool(forKey: seen) else {
      return
    }
    DictationStore.forget()
    UserDefaults.standard.set(true, forKey: seen)
  }

  private static var isKeyboardOn: Bool {
    let keyboards = UserDefaults.standard.array(forKey: "AppleKeyboards") as? [String] ?? []
    return keyboards.contains("\(Bundle.main.bundleIdentifier ?? "").keyboard")
  }

  private static var microphone: String {
    switch AVAudioSession.sharedInstance().recordPermission {
    case .granted: "granted"
    case .denied: "denied"
    default: "undetermined"
    }
  }
}
