import AppIntents
import WidgetKit

enum HiveScene {
  case closed
  case old
  case away
  case board(HiveBoard, read: Date)
}

struct HiveMoment: TimelineEntry {
  let date: Date
  let look: HiveLook
  let scene: HiveScene
}

struct HiveMoments: AppIntentTimelineProvider {
  private static let refresh: TimeInterval = 15 * 60

  func placeholder(in context: Context) -> HiveMoment { sample(HiveLook()) }

  func snapshot(for look: HiveLook, in context: Context) async -> HiveMoment {
    context.isPreview ? sample(look) : HiveMoment(date: .now, look: look, scene: await Self.scene())
  }

  func timeline(for look: HiveLook, in context: Context) async -> Timeline<HiveMoment> {
    let scene = await Self.scene()
    let now = Date.now
    return Timeline(
      entries: scene.changes(after: now).map { HiveMoment(date: $0, look: look, scene: scene) },
      policy: .after(now.addingTimeInterval(Self.refresh))
    )
  }

  private func sample(_ look: HiveLook) -> HiveMoment {
    HiveMoment(date: .now, look: look, scene: .board(.sample, read: .now))
  }

  private static func scene() async -> HiveScene {
    guard let identity = HiveKeychain.read() else {
      return .closed
    }
    do {
      let kept = HiveKept.keep(try await HiveDevice(identity).board())
      return .board(kept.board.unopened, read: kept.at)
    } catch let refusal as HiveRefusal where refusal.status == 404 {
      return .old
    } catch let refusal as HiveRefusal where [401, 403].contains(refusal.status) {
      return .closed
    } catch {
      return HiveKept.board().map { .board($0.board.unopened, read: $0.at) } ?? .away
    }
  }
}

extension HiveScene {
  static let freshFor: TimeInterval = 25 * 60

  func changes(after now: Date) -> [Date] {
    guard case .board(let board, let read) = self else { return [now] }
    let widths = [HiveSince.hour, 10 * HiveSince.hour, HiveSince.day]
    let counted = board.chats.filter(\.state.runs).compactMap(\.at).flatMap { at in widths.map(at.addingTimeInterval) }
    let soon = now.addingTimeInterval(HiveSince.day)
    return [now] + (counted + [read.addingTimeInterval(Self.freshFor)]).filter { $0 > now && $0 < soon }.sorted()
  }
}

extension HiveBoard {
  var unopened: HiveBoard {
    HiveBoard(
      chats: chats.compactMap { chat in
        guard chat.state == .done, let at = chat.at, let opened = HiveKept.opened(chat.seat), opened >= at else {
          return chat
        }
        return chat.place == nil ? nil : chat.resting
      },
      computerSeen: computerSeen
    )
  }

  static var sample: HiveBoard {
    func ago(_ minutes: Double) -> Date { .now.addingTimeInterval(-minutes * 60) }
    return HiveBoard(
      chats: [
        Chat(
          seat: "calendar",
          title: "Teste da agenda no navegador",
          state: .waits,
          at: ago(4),
          line: "Duas reuniões podem ficar no mesmo horário?",
          place: 0
        ),
        Chat(
          seat: "books",
          title: "Busca de livros sem acento",
          state: .works,
          at: ago(12),
          line: "Conferindo os títulos com acento",
          plan: HivePlan(at: 3, of: 5),
          place: 1
        ),
        Chat(
          seat: "notices",
          title: "Avisos no celular",
          state: .done,
          at: ago(20),
          line: "O aviso repetido vinha de um aparelho antigo.",
          place: 2
        ),
      ],
      computerSeen: nil
    )
  }
}

private extension HiveBoard.Chat {
  var resting: Self {
    Self(seat: seat, title: title, state: .rests, at: at, line: line, place: place)
  }
}

extension HiveBoard.State {
  var runs: Bool { self == .waits || self == .works }
}
