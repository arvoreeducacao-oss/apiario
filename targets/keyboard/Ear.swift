import AVFoundation
import WebKit

@MainActor
final class Ear: NSObject {
  struct Refusal: Error {
    let code: String
  }

  private static let longest: TimeInterval = 5 * 60
  private static let patience: TimeInterval = 8
  private static let quietest = -50.0

  let file = FileManager.default.temporaryDirectory.appendingPathComponent("dictation.m4a")
  private(set) var level = 0.0
  private var page: WKWebView?
  private var isReady = false
  private var tape: AVAudioFile?
  private var samples = 0
  private var opening: CheckedContinuation<Void, any Error>?
  private var heart: Timer?
  private var onEnd: () -> Void = {}

  var seconds: TimeInterval { Double(samples) / Double(EarPage.rate) }

  static var permission: AVAudioSession.RecordPermission { AVAudioSession.sharedInstance().recordPermission }

  static func ask() async -> Bool {
    await withCheckedContinuation { done in
      AVAudioSession.sharedInstance().requestRecordPermission { done.resume(returning: $0) }
    }
  }

  func settle(in view: UIView) {
    guard page == nil else {
      return
    }
    let setup = WKWebViewConfiguration()
    setup.websiteDataStore = .nonPersistent()
    setup.allowsInlineMediaPlayback = true
    setup.mediaTypesRequiringUserActionForPlayback = []
    setup.userContentController.add(Messenger(self), name: "ear")
    let page = WKWebView(frame: CGRect(x: 0, y: 0, width: 1, height: 1), configuration: setup)
    page.uiDelegate = self
    page.navigationDelegate = self
    page.alpha = 0.01
    page.isUserInteractionEnabled = false
    page.accessibilityElementsHidden = true
    view.insertSubview(page, at: 0)
    self.page = page
    load()
  }

  func open(onEnd: @escaping () -> Void) async throws {
    _ = close()
    forget()
    tape = try AVAudioFile(
      forWriting: file,
      settings: [
        AVFormatIDKey: kAudioFormatMPEG4AAC,
        AVSampleRateKey: EarPage.rate,
        AVNumberOfChannelsKey: 1,
        AVEncoderBitRateKey: 32_000,
      ],
      commonFormat: .pcmFormatInt16,
      interleaved: true
    )
    self.onEnd = onEnd
    let limit = Task { [weak self] in
      try await Task.sleep(nanoseconds: UInt64(Self.patience * 1_000_000_000))
      self?.answer(.failure(Refusal(code: "timeout")))
    }
    defer { limit.cancel() }
    try await withCheckedThrowingContinuation { opening in
      self.opening = opening
      if isReady { listen() }
    }
  }

  func close() -> TimeInterval {
    let length = seconds
    onEnd = {}
    heart?.invalidate()
    heart = nil
    if tape != nil, isReady { run("hush()") }
    tape = nil
    samples = 0
    level = 0
    answer(.failure(CancellationError()))
    return length
  }

  func forget() {
    try? FileManager.default.removeItem(at: file)
  }

  private func load() {
    page?.loadHTMLString(EarPage.source, baseURL: EarPage.address)
  }

  private func run(_ script: String) {
    page?.evaluateJavaScript("void \(script)")
  }

  private func listen() {
    run("listen()")
    heart = .scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
      MainActor.assumeIsolated { self?.run("beat()") }
    }
  }

  private func answer(_ result: Result<Void, any Error>) {
    let waiting = opening
    opening = nil
    waiting?.resume(with: result)
  }

  private func end(_ reason: String) {
    if opening != nil {
      answer(.failure(Refusal(code: reason)))
    } else {
      let ended = onEnd
      onEnd = {}
      ended()
    }
  }

  fileprivate func hear(_ message: [String: Any]) {
    switch message["type"] as? String {
    case "ready":
      isReady = true
      if opening != nil { listen() }
    case "open": answer(.success(()))
    case "sound": keep(message["samples"] as? String, loudness: message["loudness"] as? Double ?? 0)
    case "ended": end(message["reason"] as? String ?? "ended")
    default: break
    }
  }

  private func keep(_ packed: String?, loudness: Double) {
    guard opening == nil, let tape, let heard = packed.flatMap({ Data(base64Encoded: $0) }) else {
      return
    }
    let count = heard.count / MemoryLayout<Int16>.size
    guard let sound = AVAudioPCMBuffer(pcmFormat: tape.processingFormat, frameCapacity: AVAudioFrameCount(count)),
      let room = sound.int16ChannelData?[0], count > 0
    else {
      return
    }
    heard.withUnsafeBytes { _ = $0.copyBytes(to: UnsafeMutableBufferPointer(start: room, count: count)) }
    sound.frameLength = AVAudioFrameCount(count)
    do {
      try tape.write(from: sound)
    } catch {
      end("tape")
      return
    }
    samples += count
    level = 1 - max(20 * log10(max(loudness, .leastNormalMagnitude)), Self.quietest) / Self.quietest
    if seconds >= Self.longest { end("longest") }
  }
}

extension Ear: WKUIDelegate, WKNavigationDelegate {
  func webView(
    _ webView: WKWebView,
    requestMediaCapturePermissionFor origin: WKSecurityOrigin,
    initiatedByFrame frame: WKFrameInfo,
    type: WKMediaCaptureType,
    decisionHandler: @escaping @MainActor (WKPermissionDecision) -> Void
  ) {
    decisionHandler(type == .microphone && origin.host == EarPage.address.host ? .grant : .deny)
  }

  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    isReady = false
    if tape != nil { end("page") }
    load()
  }
}

private final class Messenger: NSObject, WKScriptMessageHandler {
  private weak var ear: Ear?

  init(_ ear: Ear) { self.ear = ear }

  func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
    if let body = message.body as? [String: Any] { ear?.hear(body) }
  }
}
