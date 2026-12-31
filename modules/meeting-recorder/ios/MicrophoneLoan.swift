import Foundation
import UIKit
import UserNotifications

final class MicrophoneLoan {
  private static let tries: [UInt64] = [1, 3]

  private(set) var isOut = false
  private let current: () -> MeetingRecording?
  private var observers: [NSObjectProtocol] = []

  init(current: @escaping () -> MeetingRecording?) {
    self.current = current
    observe("HiveCallTakesMicrophone") { $0.lend() }
    observe("HiveCallGivesMicrophoneBack") { $0.takeBack() }
  }

  private func observe(_ name: String, then work: @escaping (MicrophoneLoan) -> Void) {
    observers.append(NotificationCenter.default.addObserver(
      forName: Notification.Name(name),
      object: nil,
      queue: nil
    ) { [weak self] _ in
      if let self { work(self) }
    })
  }

  private func lend() {
    isOut = true
    current()?.lend()
  }

  private func takeBack() {
    isOut = false
    current()?.takeBack()
    guard current()?.isWaiting == true else { return }
    var time = UIBackgroundTaskIdentifier.invalid
    time = UIApplication.shared.beginBackgroundTask(withName: "meeting-recorder-microphone") {
      UIApplication.shared.endBackgroundTask(time)
    }
    Task { @MainActor in
      for seconds in Self.tries {
        try? await Task.sleep(nanoseconds: seconds * 1_000_000_000)
        guard current()?.isWaiting == true else { break }
        current()?.takeBack()
      }
      if current()?.isWaiting == true, UIApplication.shared.applicationState != .active {
        await WaitingNotice.leave()
      }
      UIApplication.shared.endBackgroundTask(time)
    }
  }
}

enum WaitingNotice {
  private static let id = "meeting-recorder-waits"

  static func leave() async {
    let content = UNMutableNotificationContent()
    content.title = "A gravação da reunião parou"
    content.body = "Abra o Apiário para continuar gravando."
    content.sound = .default
    let request = UNNotificationRequest(identifier: id, content: content, trigger: nil)
    try? await UNUserNotificationCenter.current().add(request)
  }

  static func clear() {
    UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: [id])
  }
}
