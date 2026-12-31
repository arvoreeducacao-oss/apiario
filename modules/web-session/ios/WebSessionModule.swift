import ExpoModulesCore
import WebKit

public class WebSessionModule: Module {
  public func definition() -> ModuleDefinition {
    Name("WebSession")

    AsyncFunction("clear") { (promise: Promise) in
      HTTPCookieStorage.shared.removeCookies(since: .distantPast)
      WKWebsiteDataStore.default().removeData(
        ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(),
        modifiedSince: .distantPast
      ) {
        promise.resolve()
      }
    }.runOnQueue(.main)
  }
}
