import Foundation

enum HiveTalks {
  static let tool = Destination.hive.rawValue

  static func kept(over talks: [Talk]) -> [Talk] {
    HiveKept.board().map { merge($0.board, over: talks) } ?? talks
  }

  static func read(over talks: [Talk]) async -> [Talk]? {
    guard
      let identity = HiveKeychain.read(),
      let board = try? await HiveDevice(identity).board()
    else {
      return nil
    }
    return merge(HiveKept.keep(board).board, over: talks)
  }

  static func merge(_ board: HiveBoard, over talks: [Talk]) -> [Talk] {
    let ids = Set(talks.map(\.id))
    var chats = board.chats
    let known = talks.map { talk -> Talk in
      guard talk.tool == tool else {
        return talk
      }
      guard let spot = chats.firstIndex(where: {
        $0.seat == talk.id || ($0.title == talk.title && !ids.contains($0.seat))
      }) else {
        return talk.now(nil)
      }
      let chat = chats.remove(at: spot)
      return talk.now(chat.now, title: chat.title, at: chat.at)
    }
    return known + chats.map {
      Talk(tool: tool, id: $0.seat, title: $0.title, note: nil, at: $0.at, state: $0.now)
    }
  }
}

private extension HiveBoard.Chat {
  var now: Talk.State? {
    switch state {
    case .waits: .waits
    case .works: .works
    case .done, .rests: nil
    }
  }
}
