import ExpoModulesCore
import UIKit

public class RoomCardSubscriber: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    if #available(iOS 17.0, *) {
      Task { @MainActor in LiveRoom.shared.endOrphans() }
    }
    return true
  }

  public func applicationWillTerminate(_ application: UIApplication) {
    if #available(iOS 17.0, *) {
      LiveRoom.letGo()
    }
  }
}
