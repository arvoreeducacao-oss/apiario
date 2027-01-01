import ExpoModulesCore

struct ToldTalk: Record {
  @Field var id = ""
  @Field var title = ""
  @Field var note: String?
  @Field var at: Double?
  @Field var state: String?

  func talk(of tool: String) -> Talk {
    Talk(
      tool: tool,
      id: id,
      title: title,
      note: note,
      at: at.map { Date(timeIntervalSince1970: $0 / 1000) },
      state: state.flatMap(Talk.State.init(rawValue:))
    )
  }
}

public class ShareInboxModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ShareInbox")

    Function("waiting") { () -> [String: Any]? in
      SharedInbox.ofApp?.waiting().map { id, batch in
        [
          "id": id,
          "tool": batch.tool ?? "",
          "talk": batch.talk ?? "",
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

    Function("keepTalks") { (tool: String, told: [ToldTalk]) in
      let talks = told.map { $0.talk(of: tool) }
      TalksKept.keep(talks, of: tool)
      if talks.isEmpty {
        TalkDonor.forget(tool)
      } else {
        TalkDonor.offerNewest(of: tool, talks)
      }
    }

    Function("offerTalk") { (tool: String, id: String) in
      if let talk = TalksKept.talks(of: tool).first(where: { $0.id == id }) {
        TalkDonor.offer(talk)
      }
    }

    Function("forgetTalks") {
      TalksKept.clear()
      TalkDonor.forget(nil)
    }
  }
}
