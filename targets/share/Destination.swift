enum SharedKind {
  case sound
  case photo
  case video
  case text
  case file

  init(mime: String) {
    switch mime.prefix(while: { $0 != "/" }) {
    case "audio": self = .sound
    case "image": self = .photo
    case "video": self = .video
    default: self = .file
    }
  }

  init(_ files: [SharedFile]) {
    guard let first = files.first.map({ SharedKind(mime: $0.mime) }) else {
      self = .text
      return
    }
    self = files.allSatisfy { SharedKind(mime: $0.mime) == first } ? first : .file
  }
}

enum Destination: String, Identifiable {
  case zumzum
  case polen
  case hive
  case revoada
  case propolis

  var id: String { rawValue }

  var name: String {
    switch self {
    case .zumzum: "ZumZum"
    case .polen: "Pólen"
    case .hive: "Hive"
    case .revoada: "Revoada"
    case .propolis: "Própolis"
    }
  }

  var becomes: String {
    switch self {
    case .zumzum: "Nota com transcrição e resumo"
    case .polen: "Conversa nova"
    case .hive: "Chat novo"
    case .revoada: "Mensagem numa conversa do time"
    case .propolis: "Pedido novo"
    }
  }

  static func offered(for kind: SharedKind) -> [Destination] {
    taking(kind).filter { AppSettings.tools.contains($0.rawValue) }
  }

  private static func taking(_ kind: SharedKind) -> [Destination] {
    switch kind {
    case .sound: [.zumzum, .polen, .revoada, .hive]
    case .photo: [.polen, .hive, .revoada, .propolis]
    case .video, .text, .file: [.polen, .hive, .revoada]
    }
  }
}
