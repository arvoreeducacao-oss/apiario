import SwiftUI
import WidgetKit

@main
struct Widgets: WidgetBundle {
  var body: some Widget {
    PolenWidget()
    AppsWidget()
    HiveWidget()
    NewChatWidget()
    AskWidget()
    RecordWidget()
    NoticesWidget()
    HiveLive()
    RecordingLive()
    RoomLive()
    if #available(iOS 18.0, *) {
      NewChatControl()
    }
  }
}
