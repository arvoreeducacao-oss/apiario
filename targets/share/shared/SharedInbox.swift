import Foundation

struct SharedFile: Codable, Equatable {
  let name: String
  let mime: String
  let size: Int
}

struct SharedBatch: Codable, Equatable {
  let tool: String?
  let talk: String?
  let text: String
  let files: [SharedFile]
}

struct SharedInbox {
  private static let content = "content.json"
  private static let life: TimeInterval = 60 * 60

  let root: URL

  static var ofApp: SharedInbox? {
    FileManager.default
      .containerURL(forSecurityApplicationGroupIdentifier: AppSettings.group)
      .map { SharedInbox(root: $0.appendingPathComponent("Library/Caches/shared", isDirectory: true)) }
  }

  func newFolder() throws -> URL {
    let folder = root.appendingPathComponent(UUID().uuidString, isDirectory: true)
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    return folder
  }

  static func file(in folder: URL, at index: Int) -> URL {
    folder.appendingPathComponent(String(index), isDirectory: false)
  }

  func keep(_ batch: SharedBatch, in folder: URL) throws {
    let bytes = try JSONEncoder().encode(batch)
    try bytes.write(to: folder.appendingPathComponent(Self.content), options: .atomic)
    folders()
      .filter { $0.lastPathComponent != folder.lastPathComponent }
      .forEach { try? FileManager.default.removeItem(at: $0) }
  }

  func waiting(now: Date = Date()) -> (id: String, batch: SharedBatch)? {
    let newest = folders()
      .compactMap { folder in moment(of: folder).map { (folder: folder, at: $0) } }
      .max { $0.at < $1.at }
    guard let newest else {
      return nil
    }
    guard now.timeIntervalSince(newest.at) < Self.life else {
      try? FileManager.default.removeItem(at: newest.folder)
      return nil
    }
    guard
      let bytes = try? Data(contentsOf: newest.folder.appendingPathComponent(Self.content)),
      let batch = try? JSONDecoder().decode(SharedBatch.self, from: bytes)
    else {
      return nil
    }
    return (newest.folder.lastPathComponent, batch)
  }

  func read(_ id: String, file index: Int, offset: Int, length: Int) throws -> Data {
    guard let folder = folders().first(where: { $0.lastPathComponent == id }) else {
      throw CocoaError(.fileNoSuchFile)
    }
    let source = try FileHandle(forReadingFrom: Self.file(in: folder, at: index))
    defer { try? source.close() }
    try source.seek(toOffset: UInt64(offset))
    return try source.read(upToCount: length) ?? Data()
  }

  func remove(_ id: String) {
    folders()
      .filter { $0.lastPathComponent == id }
      .forEach { try? FileManager.default.removeItem(at: $0) }
  }

  private func folders() -> [URL] {
    (try? FileManager.default.contentsOfDirectory(at: root, includingPropertiesForKeys: nil)) ?? []
  }

  private func moment(of folder: URL) -> Date? {
    let path = folder.appendingPathComponent(Self.content).path
    return try? FileManager.default.attributesOfItem(atPath: path)[.modificationDate] as? Date
  }
}
