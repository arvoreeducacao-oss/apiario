import AVFoundation
import CallKit
import PushKit

@MainActor
final class CallDesk: NSObject {
  static let shared = CallDesk()

  private static let deactivates: UInt64 = 2_000_000_000

  var onToken: (() -> Void)?
  private(set) var token: String?
  private(set) var call: (any DeskCall)?
  private let provider = CXProvider(configuration: CallDesk.looks)
  private let controller = CXCallController()
  private var registry: PKPushRegistry?
  private var routes: NSObjectProtocol?

  private static var looks: CXProviderConfiguration {
    let looks = CXProviderConfiguration()
    looks.supportsVideo = false
    looks.maximumCallGroups = 1
    looks.maximumCallsPerCallGroup = 1
    looks.includesCallsInRecents = false
    looks.supportedHandleTypes = [.generic]
    looks.iconTemplateImageData = CallMark.image
    return looks
  }

  var isFree: Bool { call == nil }

  static var onSpeaker: Bool {
    AVAudioSession.sharedInstance().currentRoute.outputs.contains { $0.portType == .builtInSpeaker }
  }

  func start() {
    guard registry == nil else {
      return
    }
    provider.setDelegate(self, queue: .main)
    let registry = PKPushRegistry(queue: .main)
    registry.delegate = self
    registry.desiredPushTypes = [.voIP]
    self.registry = registry
    routes = NotificationCenter.default.addObserver(
      forName: AVAudioSession.routeChangeNotification,
      object: nil,
      queue: .main
    ) { [weak self] _ in
      MainActor.assumeIsolated { self?.call?.routeChanged() }
    }
    #if targetEnvironment(simulator)
    if let payload = CallRehearsal.payload {
      DispatchQueue.main.asyncAfter(deadline: .now() + 3) { self.ring(payload) {} }
    }
    #endif
  }

  func report(_ call: any DeskCall, takes: Bool, reported: @escaping () -> Void) {
    if takes {
      self.call = call
    }
    #if targetEnvironment(simulator)
    call.rang(takes)
    if takes {
      takeMicrophone()
      call.answered()
      try? AVAudioSession.sharedInstance().setActive(true)
      call.audioStarted()
    }
    reported()
    #else
    provider.reportNewIncomingCall(with: call.id, update: Self.update(call.name, keys: call.takesKeys)) { refusal in
      Task { @MainActor in
        call.rang(takes && refusal == nil)
        reported()
      }
    }
    #endif
  }

  func refuse(_ name: String, reported: @escaping () -> Void) {
    let unknown = UUID()
    provider.reportNewIncomingCall(with: unknown, update: Self.update(name)) { [weak self] _ in
      Task { @MainActor in
        self?.provider.reportCall(with: unknown, endedAt: nil, reason: .failed)
        reported()
      }
    }
  }

  func place(_ call: any DeskCall) async -> Bool {
    guard isFree else {
      return false
    }
    self.call = call
    #if targetEnvironment(simulator)
    takeMicrophone()
    call.answered()
    try? AVAudioSession.sharedInstance().setActive(true)
    call.audioStarted()
    return true
    #else
    let start = CXStartCallAction(call: call.id, handle: CXHandle(type: .generic, value: call.name))
    do {
      try await controller.request(CXTransaction(action: start))
      rename(call)
      return true
    } catch {
      if self.call === call {
        self.call = nil
      }
      return false
    }
    #endif
  }

  func rename(_ call: any DeskCall) {
    #if !targetEnvironment(simulator)
    provider.reportCall(with: call.id, updated: Self.update(call.name, keys: call.takesKeys))
    #endif
  }

  func connected(_ call: any DeskCall) {
    #if !targetEnvironment(simulator)
    provider.reportOutgoingCall(with: call.id, connectedAt: nil)
    #endif
  }

  func hangUp() {
    guard let call else {
      return
    }
    controller.request(CXTransaction(action: CXEndCallAction(call: call.id))) { [weak self] refusal in
      if refusal != nil {
        Task { @MainActor in
          self?.provider.reportCall(with: call.id, endedAt: nil, reason: .remoteEnded)
          call.closed(byPerson: true)
        }
      }
    }
  }

  func mute(_ muted: Bool) {
    guard let call else {
      return
    }
    controller.request(CXTransaction(action: CXSetMutedCallAction(call: call.id, muted: muted))) { refusal in
      if refusal != nil {
        Task { @MainActor in call.mute(muted) }
      }
    }
  }

  func speaker(_ on: Bool) {
    try? AVAudioSession.sharedInstance().overrideOutputAudioPort(on ? .speaker : .none)
    call?.routeChanged()
  }

  func finish(_ call: any DeskCall, reason: CXCallEndedReason?) {
    #if !targetEnvironment(simulator)
    if let reason {
      provider.reportCall(with: call.id, endedAt: nil, reason: reason)
    }
    #endif
    if self.call === call {
      self.call = nil
      giveMicrophoneBack()
    }
  }

  private func ring(_ payload: [AnyHashable: Any], reported: @escaping () -> Void) {
    if payload["ticket"] == nil {
      HiveCalls.shared.ring(payload, reported: reported)
    } else {
      ToolCalls.shared.ring(payload, reported: reported)
    }
  }

  private func takeMicrophone() {
    CallMicrophone.take()
    let session = AVAudioSession.sharedInstance()
    try? session.setCategory(.playAndRecord, mode: .voiceChat, options: [.allowBluetoothHFP])
  }

  private func giveMicrophoneBack() {
    let time = BackgroundTime("call-microphone")
    Task {
      try? await Task.sleep(nanoseconds: Self.deactivates)
      if isFree {
        CallMicrophone.giveBack()
      }
      time.end()
    }
  }

  private static func update(_ name: String, keys: Bool = false) -> CXCallUpdate {
    let update = CXCallUpdate()
    update.remoteHandle = CXHandle(type: .generic, value: name)
    update.localizedCallerName = name
    update.hasVideo = false
    update.supportsHolding = false
    update.supportsGrouping = false
    update.supportsUngrouping = false
    update.supportsDTMF = keys
    return update
  }
}

extension CallDesk: @preconcurrency PKPushRegistryDelegate {
  func pushRegistry(_ registry: PKPushRegistry, didUpdate credentials: PKPushCredentials, for type: PKPushType) {
    token = HiveCrypto.hex(credentials.token)
    onToken?()
  }

  func pushRegistry(_ registry: PKPushRegistry, didInvalidatePushTokenFor type: PKPushType) {
    token = nil
  }

  func pushRegistry(
    _ registry: PKPushRegistry,
    didReceiveIncomingPushWith payload: PKPushPayload,
    for type: PKPushType,
    completion: @escaping () -> Void
  ) {
    ring(payload.dictionaryPayload, reported: completion)
  }
}

extension CallDesk: @preconcurrency CXProviderDelegate {
  func providerDidReset(_ provider: CXProvider) {
    call?.closed(byPerson: false)
  }

  func provider(_ provider: CXProvider, perform action: CXStartCallAction) {
    guard let call, call.id == action.callUUID else {
      action.fail()
      return
    }
    takeMicrophone()
    call.answered()
    provider.reportOutgoingCall(with: call.id, startedConnectingAt: nil)
    action.fulfill()
  }

  func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
    guard let call, call.id == action.callUUID, call.isRinging else {
      action.fail()
      return
    }
    takeMicrophone()
    call.answered()
    action.fulfill()
  }

  func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
    if let call, call.id == action.callUUID {
      call.closed(byPerson: true)
    }
    action.fulfill()
  }

  func provider(_ provider: CXProvider, perform action: CXSetMutedCallAction) {
    call?.mute(action.isMuted)
    action.fulfill()
  }

  func provider(_ provider: CXProvider, perform action: CXPlayDTMFCallAction) {
    call?.press(action.digits)
    action.fulfill()
  }

  func provider(_ provider: CXProvider, didActivate audioSession: AVAudioSession) {
    call?.audioStarted()
  }

  func provider(_ provider: CXProvider, didDeactivate audioSession: AVAudioSession) {
    call?.audioStopped()
    if isFree {
      CallMicrophone.giveBack()
    }
  }
}
