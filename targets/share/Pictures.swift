import Foundation
import ImageIO
import UniformTypeIdentifiers

enum Pictures {
  private static let pageImages: Set<String> = ["image/png", "image/jpeg", "image/gif", "image/webp"]
  private static let largest = 5 * 1024 * 1024
  private static let longestSide = 4096
  private static let qualities = [0.9, 0.75, 0.6]

  static func needsJpeg(_ file: SharedFile) -> Bool {
    file.mime.hasPrefix("image/")
      && file.mime != "image/gif"
      && (!pageImages.contains(file.mime) || file.size > largest)
  }

  static func turnIntoJpeg(_ file: URL) -> Int? {
    let options: [CFString: Any] = [
      kCGImageSourceCreateThumbnailFromImageAlways: true,
      kCGImageSourceCreateThumbnailWithTransform: true,
      kCGImageSourceThumbnailMaxPixelSize: longestSide,
    ]
    guard
      let source = CGImageSourceCreateWithURL(file as CFURL, nil),
      let picture = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
    else {
      return nil
    }
    let draft = file.appendingPathExtension("jpg")
    for quality in qualities {
      guard write(picture, to: draft, quality: quality) else {
        return nil
      }
      if let size = Incoming.size(of: draft), size <= largest {
        break
      }
    }
    guard (try? FileManager.default.replaceItemAt(file, withItemAt: draft)) != nil else {
      return nil
    }
    return Incoming.size(of: file)
  }

  static func thumbnail(of file: URL, side: Int) -> CGImage? {
    let options: [CFString: Any] = [
      kCGImageSourceCreateThumbnailFromImageAlways: true,
      kCGImageSourceCreateThumbnailWithTransform: true,
      kCGImageSourceThumbnailMaxPixelSize: side,
    ]
    return CGImageSourceCreateWithURL(file as CFURL, nil)
      .flatMap { CGImageSourceCreateThumbnailAtIndex($0, 0, options as CFDictionary) }
  }

  private static func write(_ picture: CGImage, to target: URL, quality: Double) -> Bool {
    guard
      let writer = CGImageDestinationCreateWithURL(target as CFURL, UTType.jpeg.identifier as CFString, 1, nil)
    else {
      return false
    }
    CGImageDestinationAddImage(writer, picture, [kCGImageDestinationLossyCompressionQuality: quality] as CFDictionary)
    return CGImageDestinationFinalize(writer)
  }
}
