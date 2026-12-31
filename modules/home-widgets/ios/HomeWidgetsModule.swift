import ExpoModulesCore

struct NoticeRecord: Record {
  @Field var id: String = ""
  @Field var tool: String = ""
  @Field var title: String = ""
  @Field var body: String = ""
  @Field var url: String = ""
  @Field var at: Double = 0

  var kept: [String: Any] {
    ["id": id, "tool": tool, "title": title, "body": body, "url": url, "at": at]
  }
}

struct AppRecord: Record {
  @Field var home: [String] = []
  @Field var noticesOn: Bool = false
}

struct RecordingRecord: Record {
  @Field var recordedMs: Double = 0
  @Field var runningSince: Double?

  var kept: [String: Double] {
    var kept = ["recordedMs": recordedMs]
    kept["runningSince"] = runningSince
    return kept
  }
}

public class HomeWidgetsModule: Module {
  private var leaving: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("HomeWidgets")

    Events("onAsk")

    OnCreate {
      WidgetDoor.onAsk = { [weak self] in self?.sendEvent("onAsk") }
      SharedStore.dropOld()
      Self.show(nil)
      leaving = NotificationCenter.default.addObserver(
        forName: UIApplication.willTerminateNotification,
        object: nil,
        queue: .main
      ) { _ in Self.show(nil) }
    }

    OnDestroy {
      WidgetDoor.onAsk = nil
      leaving.map(NotificationCenter.default.removeObserver)
    }

    OnAppEntersBackground {
      WidgetKind.reload(.hive, .polen)
    }

    Function("notices") { SharedStore.notices() }

    Function("keepNotice") { (notice: NoticeRecord) in
      SharedStore.keep(notice.kept)
      WidgetKind.reload(.apps, .notices)
    }

    Function("removeNotices") { (ids: [String]) in
      if SharedStore.remove(ids) {
        WidgetKind.reload(.apps, .notices)
      }
    }

    Function("takeAsked") { WidgetDoor.take() }

    Function("showApp") { (app: AppRecord) in
      if SharedStore.saveApp(home: app.home, noticesOn: app.noticesOn) {
        WidgetKind.reload(.apps, .notices)
      }
    }

    Function("showRecording") { (recording: RecordingRecord?) in
      Self.show(recording)
    }

    Function("showSample") { (contents: String?) in
      if PolenShelf.show(sample: contents) {
        WidgetKind.reload(.polen)
      }
    }

    Function("widgetsLinked") { PolenShelf.sample != nil || PolenPhone.read()?.token != nil }

    Function("widgetsKey") { () throws -> String? in
      try PolenPhone.ready().key.map { HiveCrypto.encode($0.publicKey.rawRepresentation) }
    }

    Function("linkWidgets") { (token: String, service: String) throws in
      try PolenPhone.link(token, to: service)
      WidgetKind.reload(.polen)
    }

    AsyncFunction("unlinkWidgets") { () async in
      await PolenShelf.leave()
      WidgetKind.reload(.polen)
    }

    AsyncFunction("readWidgets") { () async -> [[String: Any]] in
      let cards = await PolenShelf.read().cards
      WidgetKind.reload(.polen)
      return cards.map { ["id": $0.id, "title": $0.content.title, "read": $0.content.view != nil] }
    }
  }

  private static func show(_ recording: RecordingRecord?) {
    if SharedStore.saveRecording(recording?.kept) {
      WidgetKind.reload(.record)
    }
  }
}
