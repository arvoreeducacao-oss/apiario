import Foundation

enum HiveReply {
  enum Sent {
    case done, closed, failed
  }

  private static let confirmTries = 4
  private static let confirmWait: UInt64 = 600_000_000

  @MainActor
  static func send(_ answer: String, to question: String, in seat: String, host: String? = nil) async -> Sent {
    guard
      let identity = HiveKeychain.read(),
      host == nil || identity.host == host,
      let device = try? HiveDevice(identity)
    else {
      return .failed
    }
    do {
      let seat = try await device.seat(seat)
      guard let open = try await asked(question, seat, device) else {
        return .closed
      }
      let intent = try await device.answer(seat, open, answer, seq: HiveKeychain.nextSeq())
      for _ in 0..<confirmTries {
        try await Task.sleep(nanoseconds: confirmWait)
        if let accepted = try? await device.settled(seat, intent: intent) {
          return accepted ? .done : .failed
        }
      }
      return .done
    } catch {
      return .failed
    }
  }

  private static func asked(_ id: String, _ seat: HiveSeat, _ device: HiveDevice) async throws -> HiveQuestion? {
    if HiveQuestion.isAlert(id) {
      return HiveQuestion(id: id, text: "", options: [], answerable: true)
    }
    guard let open = try await device.openQuestion(seat), open.id == id else {
      return nil
    }
    return open
  }
}
