import ExpoModulesCore
import WidgetKit

public class HiveRepliesModule: Module {
  private static let deviceName = "Apiário"

  public func definition() -> ModuleDefinition {
    Name("HiveReplies")

    Function("known") { () -> [String: String]? in
      HiveKeychain.read().map { ["host": $0.host, "audience": $0.audience] }
    }

    AsyncFunction("pair") { (host: String, code: String) async throws in
      let identity = try await HiveDevice.pair(host: host, code: code, name: Self.deviceName)
      await Self.leave()
      try HiveKeychain.save(identity)
      Self.reloadWidget()
      if #available(iOS 17.2, *) {
        await HiveLiveFollower.shared.tell()
      }
    }

    AsyncFunction("leave") { () async in
      await Self.leave()
    }
  }

  private static func leave() async {
    guard let identity = HiveKeychain.read() else {
      return
    }
    HiveKeychain.clear()
    reloadWidget()
    if #available(iOS 17.2, *) {
      await HiveLiveFollower.shared.close()
    }
    try? await HiveDevice(identity).leave()
  }

  private static func reloadWidget() {
    WidgetCenter.shared.reloadTimelines(ofKind: "hive")
  }
}
