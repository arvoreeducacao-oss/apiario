import Intents

enum TalkDoor {
  private static let mark = "talk:"

  static func intent(_ talk: Talk, face: INImage?) -> INSendMessageIntent {
    let intent = INSendMessageIntent(
      recipients: nil,
      outgoingMessageType: .outgoingMessageText,
      content: nil,
      speakableGroupName: INSpeakableString(spokenPhrase: talk.title),
      conversationIdentifier: mark + talk.key,
      serviceName: nil,
      sender: nil,
      attachments: nil
    )
    if let face {
      intent.setImage(face, forParameterNamed: \.speakableGroupName)
    }
    return intent
  }

  static func talk(_ intent: INSendMessageIntent) -> Talk? {
    guard
      let door = intent.conversationIdentifier, door.hasPrefix(mark),
      let (tool, id) = Talk.parts(of: String(door.dropFirst(mark.count)))
    else {
      return nil
    }
    return TalksKept.talks(of: tool).first { $0.id == id }
      ?? Talk(
        tool: tool,
        id: id,
        title: intent.speakableGroupName?.spokenPhrase ?? "",
        note: nil,
        at: nil,
        state: nil
      )
  }
}
