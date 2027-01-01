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
    ToolCardLive()
    if #available(iOS 18.0, *) {
      NewChatControl()
    }
  }
}
