import AVFAudio
import Combine
import SwiftUI
import UIKit

@MainActor
final class Dictation: ObservableObject {
  enum Step: Equatable {
    case idle
    case opening
    case listening
    case writing
    case stuck(String, again: Bool)
  }

  private static let shortest: TimeInterval = 0.4
  private static let sample = "Este texto é um exemplo da demonstração. Com a sua conta, aqui entra o que você falou."
  static let bars = 12

  @Published private(set) var step = Step.idle
  @Published private(set) var seconds: TimeInterval = 0
  @Published private(set) var levels = [Double](repeating: 0, count: bars)
  private(set) var isDemo = false

  private let ear = Ear()
  private let hasOpenAccess: () -> Bool
  private let write: (String) -> Void
  private var work: Task<Void, Never>?
  private var heard: TimeInterval = 0

  init(hasOpenAccess: @escaping () -> Bool, write: @escaping (String) -> Void) {
    self.hasOpenAccess = hasOpenAccess
    self.write = write
  }

  func start() {
    guard hasOpenAccess() else {
      step = .stuck("Ligue o Acesso Total deste teclado nos Ajustes do iPhone.", again: false)
      return
    }
    let isSignedIn = DictationStore.access.read() != nil
    isDemo = !isSignedIn && DictationStore.isDemo
    guard isSignedIn || isDemo else {
      step = .stuck("Abra o Apiário e ligue o ditado nas Configurações.", again: false)
      return
    }
    work?.cancel()
    work = Task { await isDemo ? pretend() : listen() }
  }

  func confirm() {
    guard step == .listening else {
      return
    }
    work?.cancel()
    heard = isDemo ? seconds : ear.close()
    guard heard >= Self.shortest else {
      leave()
      return
    }
    send()
  }

  func send() {
    step = .writing
    work?.cancel()
    work = Task { await isDemo ? writeSample() : transcribe() }
  }

  func leave() {
    work?.cancel()
    work = nil
    _ = ear.close()
    ear.forget()
    step = .idle
  }

  func settle(in view: UIView) {
    guard hasOpenAccess() else {
      return
    }
    ear.settle(in: view)
  }

  private func listen() async {
    let allowed = Ear.permission == .undetermined ? await Ear.ask() : Ear.permission == .granted
    guard !Task.isCancelled else {
      return
    }
    guard allowed else {
      step = .stuck("Libere o microfone do Apiário nos Ajustes do iPhone.", again: false)
      return
    }
    seconds = 0
    levels = [Double](repeating: 0, count: Self.bars)
    step = .opening
    do {
      try await ear.open { [weak self] in self?.confirm() }
    } catch is CancellationError {
      return
    } catch {
      _ = ear.close()
      let code = (error as? Ear.Refusal)?.code ?? String((error as NSError).code)
      step = .stuck("O iPhone não deixou o teclado ouvir você (\(code)).", again: false)
      return
    }
    await follow { (ear.seconds, ear.level) }
  }

  private func pretend() async {
    let start = Date.now
    levels = [Double](repeating: 0, count: Self.bars)
    await follow {
      let time = Date.now.timeIntervalSince(start)
      return (time, 0.35 + 0.25 * sin(time * 5))
    }
  }

  private func follow(_ sound: () -> (time: TimeInterval, level: Double)) async {
    step = .listening
    UIImpactFeedbackGenerator(style: .light).impactOccurred()
    while !Task.isCancelled, step == .listening {
      let now = sound()
      seconds = now.time
      levels = Array(levels.dropFirst()) + [now.level]
      try? await Task.sleep(nanoseconds: 80_000_000)
    }
  }

  private func writeSample() async {
    try? await Task.sleep(nanoseconds: 900_000_000)
    guard !Task.isCancelled else {
      return
    }
    step = .idle
    write(Self.sample)
  }

  private func transcribe() async {
    guard let access = DictationStore.access.read() else {
      leave()
      return
    }
    do {
      let text = try await Scribe(access: access).write(ear.file, seconds: heard)
      guard !Task.isCancelled else {
        return
      }
      ear.forget()
      step = .idle
      if !text.isEmpty { write(text) }
    } catch {
      guard !Task.isCancelled else {
        return
      }
      step = stuck(on: error)
    }
  }

  private func stuck(on error: Error) -> Step {
    switch error as? Scribe.Problem {
    case .heardNothing:
      ear.forget()
      return .stuck("Não ouvi nada. Fale de novo.", again: false)
    case .signedOut:
      ear.forget()
      return .stuck("Abra o Apiário para entrar de novo no ZumZum.", again: false)
    case .unavailable, nil:
      return .stuck("O texto não chegou. Confira a internet.", again: true)
    }
  }
}
