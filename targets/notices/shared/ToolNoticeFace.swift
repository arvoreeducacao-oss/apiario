import Intents
import UIKit
import UserNotifications

enum ToolNoticeFace {
  private static let side: CGFloat = 120
  private static let ground = UIColor(red: 0.14, green: 0.22, blue: 0.25, alpha: 1)
  private static let ink = UIColor(red: 1, green: 0.98, blue: 0.96, alpha: 1)

  static func put(_ notice: ToolNotice, on content: UNNotificationContent) async -> UNNotificationContent {
    let letters = initials(notice.title)
    guard notice.person == true, !letters.isEmpty else {
      return content
    }
    let intent = message(notice, letters, in: content.threadIdentifier)
    let interaction = INInteraction(intent: intent, response: nil)
    interaction.direction = .incoming
    do {
      try await interaction.donate()
      return try content.updating(from: intent)
    } catch {
      return content
    }
  }

  private static func message(
    _ notice: ToolNotice,
    _ letters: String,
    in conversation: String
  ) -> INSendMessageIntent {
    let face = face(letters)
    let writer = person(notice.title, conversation, face)
    let school = notice.subtitle.isEmpty ? nil : INSpeakableString(spokenPhrase: notice.subtitle)
    let intent = INSendMessageIntent(
      recipients: school == nil ? nil : [person("", "me", nil, isMe: true), writer],
      outgoingMessageType: .outgoingMessageText,
      content: nil,
      speakableGroupName: school,
      conversationIdentifier: conversation,
      serviceName: nil,
      sender: writer,
      attachments: nil
    )
    if school != nil {
      intent.setImage(face, forParameterNamed: \.speakableGroupName)
    }
    return intent
  }

  private static func person(_ name: String, _ id: String, _ face: INImage?, isMe: Bool = false) -> INPerson {
    INPerson(
      personHandle: INPersonHandle(value: id, type: .unknown),
      nameComponents: nil,
      displayName: isMe ? nil : name,
      image: face,
      contactIdentifier: nil,
      customIdentifier: id,
      isMe: isMe,
      suggestionType: .none
    )
  }

  private static func face(_ letters: String) -> INImage {
    let square = CGRect(x: 0, y: 0, width: side, height: side)
    let written = NSAttributedString(
      string: letters,
      attributes: [.font: UIFont.systemFont(ofSize: side * 0.4, weight: .semibold), .foregroundColor: ink]
    )
    let drawn = UIGraphicsImageRenderer(size: square.size).pngData { canvas in
      ground.setFill()
      canvas.fill(square)
      let size = written.size()
      written.draw(at: CGPoint(x: square.midX - size.width / 2, y: square.midY - size.height / 2))
    }
    return INImage(imageData: drawn)
  }

  private static func initials(_ name: String) -> String {
    let first = name.split(separator: " ").compactMap(\.first).filter(\.isLetter)
    return String([first.first, first.count > 1 ? first.last : nil].compactMap { $0 }).uppercased()
  }
}
