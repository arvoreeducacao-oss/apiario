import Foundation
import UniformTypeIdentifiers

struct Draft {
  let folder: URL
  let text: String
  let files: [SharedFile]
  let tooLarge: [String]
  let tooMany: Bool

  var isEmpty: Bool { text.isEmpty && files.isEmpty }
}

struct Incoming {
  private static let mostFiles = 10
  private static let largestFile = 30 * 1024 * 1024
  private static let largestPhoto = 100 * 1024 * 1024
  private static let largestRecording = 96 * 1024 * 1024
  private static let soundsWithoutType = ["opus": "audio/ogg", "ogg": "audio/ogg", "oga": "audio/ogg"]

  private enum Taken {
    case kept(SharedFile)
    case tooLarge(String)
    case unread
  }

  let providers: [NSItemProvider]

  init(_ items: [Any]) {
    providers = items.compactMap { $0 as? NSExtensionItem }.flatMap { $0.attachments ?? [] }
  }

  var guess: (kind: SharedKind, count: Int) {
    let kinds = providers.filter { !Self.isText($0) }.map(Self.kind)
    return (SharedKind(of: kinds), min(kinds.count, Self.mostFiles))
  }

  private static func kind(of provider: NSItemProvider) -> SharedKind {
    let ending = (provider.suggestedName as NSString?)?.pathExtension.lowercased() ?? ""
    if let mime = soundsWithoutType[ending] {
      return SharedKind(mime: mime)
    }
    return (UTType(filenameExtension: ending) ?? fileType(of: provider)).map(SharedKind.init(type:)) ?? .file
  }

  func take(into folder: URL) async -> Draft {
    var texts: [String] = []
    var files: [SharedFile] = []
    var tooLarge: [String] = []
    var seen = 0

    for provider in providers {
      if let text = await Self.text(of: provider) {
        if !texts.contains(where: { $0.contains(text) }) {
          texts.append(text)
        }
        continue
      }
      seen += 1
      guard seen <= Self.mostFiles else {
        continue
      }
      switch await Self.take(provider, to: SharedInbox.file(in: folder, at: files.count)) {
      case .kept(let file): files.append(file)
      case .tooLarge(let name): tooLarge.append(name)
      case .unread: break
      }
    }

    return Draft(
      folder: folder,
      text: texts.joined(separator: "\n"),
      files: files,
      tooLarge: tooLarge,
      tooMany: seen > Self.mostFiles
    )
  }

  private static let textTypes = [UTType.url, UTType.plainText]

  private static func isText(_ provider: NSItemProvider) -> Bool {
    !provider.hasItemConformingToTypeIdentifier(UTType.fileURL.identifier)
      && textTypes.contains { provider.hasItemConformingToTypeIdentifier($0.identifier) }
  }

  private static func text(of provider: NSItemProvider) async -> String? {
    guard isText(provider) else {
      return nil
    }
    for type in textTypes where provider.hasItemConformingToTypeIdentifier(type.identifier) {
      let item = try? await provider.loadItem(forTypeIdentifier: type.identifier)
      let text = (item as? URL)?.absoluteString
        ?? item as? String
        ?? (item as? Data).flatMap { Self.text(packed: $0, as: type) }
      if let text = text?.trimmingCharacters(in: .whitespacesAndNewlines), !text.isEmpty {
        return text
      }
    }
    return nil
  }

  private static func text(packed data: Data, as type: UTType) -> String? {
    if type == .url, let link = try? NSURL.object(withItemProviderData: data, typeIdentifier: type.identifier) {
      return link.absoluteString
    }
    return String(data: data, encoding: .utf8)
  }

  private static func take(_ provider: NSItemProvider, to target: URL) async -> Taken {
    guard let type = fileType(of: provider) else {
      return .unread
    }
    let suggested = provider.suggestedName
    let taken: Taken = await withCheckedContinuation { done in
      provider.loadFileRepresentation(forTypeIdentifier: type.identifier) { source, _ in
        done.resume(returning: copy(source, named: suggested, as: type, to: target))
      }
    }
    guard case .kept(let file) = taken, Pictures.needsJpeg(file), let size = Pictures.turnIntoJpeg(target) else {
      return taken
    }
    let name = (file.name as NSString).deletingPathExtension
    return .kept(SharedFile(name: "\(name).jpg", mime: "image/jpeg", size: size))
  }

  private static func fileType(of provider: NSItemProvider) -> UTType? {
    let types = provider.registeredTypeIdentifiers.compactMap { UTType($0) }
    return types.first { $0.conforms(to: .image) }
      ?? types.first { $0.conforms(to: .data) && !$0.conforms(to: .url) }
  }

  private static func copy(
    _ source: URL?,
    named suggested: String?,
    as type: UTType,
    to target: URL
  ) -> Taken {
    guard let source, let size = size(of: source) else {
      return .unread
    }
    let name = name(for: source, suggested: suggested, type: type)
    let mime = mime(of: type, name: name)
    guard size <= largest(mime) else {
      return .tooLarge(name)
    }
    do {
      try FileManager.default.copyItem(at: source, to: target)
    } catch {
      return .unread
    }
    return .kept(SharedFile(name: name, mime: mime, size: size))
  }

  private static func mime(of type: UTType, name: String) -> String {
    let ending = (name as NSString).pathExtension.lowercased()
    return soundsWithoutType[ending]
      ?? type.preferredMIMEType
      ?? UTType(filenameExtension: ending)?.preferredMIMEType
      ?? "application/octet-stream"
  }

  private static func largest(_ mime: String) -> Int {
    switch SharedKind(mime: mime) {
    case .photo: largestPhoto
    case .sound, .video: largestRecording
    case .text, .file: largestFile
    }
  }

  private static func name(for source: URL, suggested: String?, type: UTType) -> String {
    let name = suggested.flatMap { $0.isEmpty ? nil : $0 } ?? source.lastPathComponent
    guard (name as NSString).pathExtension.isEmpty else {
      return name
    }
    let ending = source.pathExtension.isEmpty ? type.preferredFilenameExtension : source.pathExtension
    return ending.map { "\(name).\($0)" } ?? name
  }

  static func size(of file: URL) -> Int? {
    (try? FileManager.default.attributesOfItem(atPath: file.path)[.size] as? NSNumber)?.intValue
  }
}
