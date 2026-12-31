import CommonCrypto
import ExpoModulesCore

public class AppLockModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AppLock")

    Events("onAway", "onBack")

    OnCreate {
      DispatchQueue.main.async { [weak self] in
        Cover.shared.onAway = { self?.sendEvent("onAway") }
        Cover.shared.onBack = { self?.sendEvent("onBack", ["errand": false]) }
        Cover.shared.watch()
      }
    }

    OnDestroy {
      DispatchQueue.main.async {
        Cover.shared.onAway = nil
        Cover.shared.onBack = nil
      }
    }

    AsyncFunction("stretch") { (pin: String, salt: String, rounds: Int) -> String in
      guard let key = stretch(pin, salt: Data(salt.utf8), rounds: rounds) else {
        throw StretchFailed()
      }
      return key.base64EncodedString()
    }

    AsyncFunction("lift") {
      Cover.shared.lift()
    }.runOnQueue(.main)

    AsyncFunction("bringBack") {
      Cover.shared.bringBack()
    }.runOnQueue(.main)

    View(CurtainView.self) {}
  }
}

public class CurtainView: ExpoView {
  public override func didMoveToWindow() {
    super.didMoveToWindow()
    guard window != nil else {
      Cover.shared.curtainGone(self)
      return
    }
    DispatchQueue.main.async { [weak self] in
      if let self, self.window != nil {
        Cover.shared.curtainShown(self)
      }
    }
  }
}

private final class StretchFailed: Exception, @unchecked Sendable {
  override var reason: String {
    "The PIN could not be stretched"
  }
}

private func stretch(_ pin: String, salt: Data, rounds: Int) -> Data? {
  var key = Data(count: Int(CC_SHA256_DIGEST_LENGTH))
  let size = key.count
  let status = key.withUnsafeMutableBytes { output in
    salt.withUnsafeBytes { input in
      CCKeyDerivationPBKDF(
        CCPBKDFAlgorithm(kCCPBKDF2),
        pin,
        pin.utf8.count,
        input.bindMemory(to: UInt8.self).baseAddress,
        salt.count,
        CCPseudoRandomAlgorithm(kCCPRFHmacAlgSHA256),
        UInt32(rounds),
        output.bindMemory(to: UInt8.self).baseAddress,
        size
      )
    }
  }
  return status == kCCSuccess ? key : nil
}
