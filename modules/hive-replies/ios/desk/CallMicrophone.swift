import Foundation

enum CallMicrophone {
  static func take() {
    NotificationCenter.default.post(name: Notification.Name("HiveCallTakesMicrophone"), object: nil)
  }

  static func giveBack() {
    NotificationCenter.default.post(name: Notification.Name("HiveCallGivesMicrophoneBack"), object: nil)
  }
}
