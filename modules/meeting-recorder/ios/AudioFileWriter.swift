import AVFoundation
import UniformTypeIdentifiers

final class AudioFileWriter: NSObject, AVAssetWriterDelegate {
  static let sampleRate = 48_000.0
  private static let bitRate = 32_000
  private static let segmentSeconds = 4.0

  private let handle: FileHandle
  private let writer: AVAssetWriter
  private let input: AVAssetWriterInput
  private let format: AVAudioFormat
  private var sampleFormat: CMAudioFormatDescription?
  private var frames: Int64 = 0

  init(url: URL) throws {
    FileManager.default.createFile(
      atPath: url.path,
      contents: nil,
      attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication]
    )
    handle = try FileHandle(forWritingTo: url)
    guard let format = AVAudioFormat(
      commonFormat: .pcmFormatInt16,
      sampleRate: Self.sampleRate,
      channels: 1,
      interleaved: true
    ) else {
      throw RecorderFailure.couldNotStart
    }
    self.format = format
    writer = AVAssetWriter(contentType: .mpeg4Movie)
    writer.outputFileTypeProfile = .mpeg4AppleHLS
    writer.preferredOutputSegmentInterval = CMTime(seconds: Self.segmentSeconds, preferredTimescale: 1)
    writer.initialSegmentStartTime = .zero
    input = AVAssetWriterInput(mediaType: .audio, outputSettings: [
      AVFormatIDKey: kAudioFormatMPEG4AAC,
      AVSampleRateKey: Self.sampleRate,
      AVNumberOfChannelsKey: 1,
      AVEncoderBitRateKey: Self.bitRate,
    ])
    input.expectsMediaDataInRealTime = true
    super.init()
    writer.delegate = self
    writer.add(input)
    guard writer.startWriting() else {
      throw writer.error ?? RecorderFailure.couldNotStart
    }
    writer.startSession(atSourceTime: .zero)
    CMAudioFormatDescriptionCreate(
      allocator: kCFAllocatorDefault,
      asbd: format.streamDescription,
      layoutSize: 0,
      layout: nil,
      magicCookieSize: 0,
      magicCookie: nil,
      extensions: nil,
      formatDescriptionOut: &sampleFormat
    )
  }

  var inputFormat: AVAudioFormat { format }

  func append(_ buffer: AVAudioPCMBuffer) {
    guard buffer.frameLength > 0, input.isReadyForMoreMediaData, let sample = sampleBuffer(from: buffer) else {
      return
    }
    if input.append(sample) {
      frames += Int64(buffer.frameLength)
    }
  }

  func close() async -> Bool {
    input.markAsFinished()
    await writer.finishWriting()
    try? handle.close()
    return writer.status == .completed
  }

  func assetWriter(
    _ writer: AVAssetWriter,
    didOutputSegmentData segmentData: Data,
    segmentType: AVAssetSegmentType,
    segmentReport: AVAssetSegmentReport?
  ) {
    try? handle.write(contentsOf: segmentData)
  }

  private func sampleBuffer(from buffer: AVAudioPCMBuffer) -> CMSampleBuffer? {
    guard let sampleFormat else { return nil }
    var timing = CMSampleTimingInfo(
      duration: CMTime(value: 1, timescale: CMTimeScale(Self.sampleRate)),
      presentationTimeStamp: CMTime(value: frames, timescale: CMTimeScale(Self.sampleRate)),
      decodeTimeStamp: .invalid
    )
    var sample: CMSampleBuffer?
    let created = CMSampleBufferCreate(
      allocator: kCFAllocatorDefault,
      dataBuffer: nil,
      dataReady: false,
      makeDataReadyCallback: nil,
      refcon: nil,
      formatDescription: sampleFormat,
      sampleCount: CMItemCount(buffer.frameLength),
      sampleTimingEntryCount: 1,
      sampleTimingArray: &timing,
      sampleSizeEntryCount: 0,
      sampleSizeArray: nil,
      sampleBufferOut: &sample
    )
    guard created == noErr, let sample else { return nil }
    let filled = CMSampleBufferSetDataBufferFromAudioBufferList(
      sample,
      blockBufferAllocator: kCFAllocatorDefault,
      blockBufferMemoryAllocator: kCFAllocatorDefault,
      flags: 0,
      bufferList: buffer.audioBufferList
    )
    return filled == noErr ? sample : nil
  }
}
