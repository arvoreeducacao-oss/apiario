import UIKit

final class BackgroundTime {
  private var task = UIBackgroundTaskIdentifier.invalid

  init(_ name: String) {
    task = UIApplication.shared.beginBackgroundTask(withName: name) { [weak self] in self?.end() }
  }

  func end() {
    guard task != .invalid else {
      return
    }
    UIApplication.shared.endBackgroundTask(task)
    task = .invalid
  }
}
