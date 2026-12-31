import ExpoModulesCore
import UIKit

public class RecordingCardSubscriber: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    holdOrphans()
    return true
  }

  public func applicationDidBecomeActive(_ application: UIApplication) {
    holdOrphans()
  }

  public func applicationWillTerminate(_ application: UIApplication) {
    if #available(iOS 17.0, *) {
      RecordingCard.letGo()
    }
  }

  private func holdOrphans() {
    if #available(iOS 17.0, *) {
      Task { @MainActor in RecordingCard.shared.holdOrphans() }
    }
  }
}
