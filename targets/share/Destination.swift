import UniformTypeIdentifiers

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

  init(type: UTType) {
    if type.conforms(to: .image) {
      self = .photo
    } else if type.conforms(to: .audio) {
      self = .sound
    } else {
      self = type.conforms(to: .movie) ? .video : .file
    }
  }

  init(of kinds: [SharedKind]) {
    guard let first = kinds.first else {
      self = .text
      return
    }
    self = kinds.allSatisfy { $0 == first } ? first : .file
  }

  init(_ files: [SharedFile]) {
    self.init(of: files.map { SharedKind(mime: $0.mime) })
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

  var begins: String {
    switch self {
    case .zumzum: "nota nova"
    case .polen: "conversa nova"
    case .hive: "chat novo"
    case .revoada: "outra conversa"
    case .propolis: "pedido novo"
    }
  }

  func says(_ state: Talk.State) -> String {
    switch state {
    case .waits: "espera você"
    case .works: self == .propolis ? "em andamento" : "trabalhando"
    }
  }

  static func offered(for kind: SharedKind) -> [Destination] {
    taking(kind).filter { AppSettings.tools.contains($0.rawValue) }
  }

  private static func taking(_ kind: SharedKind) -> [Destination] {
    switch kind {
    case .sound: [.zumzum, .polen, .hive, .revoada]
    case .photo: [.polen, .hive, .propolis, .revoada]
    case .video, .text, .file: [.polen, .hive, .revoada]
    }
  }
}
