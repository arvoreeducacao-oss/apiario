import ExpoModulesCore
import Foundation

struct RoomFace: Record {
  @Field var title: String = ""
  @Field var people: String = ""
  @Field var since: Double = 0
  @Field var muted: Bool = false
  @Field var connected: Bool = true
}

public class RoomCardModule: Module {
  private var asked: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("RoomCard")

    Events("onRoomControl")

    OnCreate {
      let name = Notification.Name("apiario.room.asked")
      self.asked = NotificationCenter.default.addObserver(forName: name, object: nil, queue: nil) { [weak self] note in
        guard
          let asked = note.object as? [String: String],
          let room = asked["room"],
          let control = asked["control"]
        else {
          return
        }
        self?.sendEvent("onRoomControl", ["room": room, "control": control])
      }
    }

    OnDestroy {
      if let asked = self.asked {
        NotificationCenter.default.removeObserver(asked)
      }
    }

    AsyncFunction("show") { (id: String, face: RoomFace) async in
      guard #available(iOS 17.0, *) else { return }
      await LiveRoom.shared.show(
        id,
        RoomLiveAttributes.ContentState(
          title: face.title,
          people: face.people,
          since: Date(timeIntervalSince1970: face.since / 1000),
          muted: face.muted,
          connected: face.connected
        )
      )
    }

    AsyncFunction("end") { (id: String) async in
      guard #available(iOS 17.0, *) else { return }
      await LiveRoom.shared.end(id)
    }
  }
}
