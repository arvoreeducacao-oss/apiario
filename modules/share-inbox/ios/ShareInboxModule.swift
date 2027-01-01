import ExpoModulesCore

public class ShareInboxModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ShareInbox")

    Function("waiting") { () -> [String: Any]? in
      SharedInbox.ofApp?.waiting().map { id, batch in
        [
          "id": id,
          "tool": batch.tool ?? "",
          "text": batch.text,
          "files": batch.files.map { ["name": $0.name, "mime": $0.mime, "size": $0.size] as [String: Any] },
        ]
      }
    }

    AsyncFunction("read") { (id: String, file: Int, offset: Int, length: Int) -> String in
      guard let inbox = SharedInbox.ofApp else {
        throw CocoaError(.fileNoSuchFile)
      }
      return try inbox.read(id, file: file, offset: offset, length: length).base64EncodedString()
    }

    Function("remove") { (id: String) in
      SharedInbox.ofApp?.remove(id)
    }
  }
}
