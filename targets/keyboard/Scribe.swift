import Foundation

struct Scribe {
  enum Problem: Error {
    case heardNothing
    case signedOut
    case unavailable
  }

  private struct Answer: Decodable {
    let text: String
  }

  private static let patience: TimeInterval = 45

  let access: DictationAccess

  func write(_ audio: URL, seconds: TimeInterval) async throws -> String {
    let mark = UUID().uuidString
    var request = URLRequest(url: access.site.appendingPathComponent("api/app/dictation"))
    request.httpMethod = "POST"
    request.timeoutInterval = Self.patience
    request.setValue("Bearer \(access.token)", forHTTPHeaderField: "Authorization")
    request.setValue("multipart/form-data; boundary=\(mark)", forHTTPHeaderField: "Content-Type")
    let body = try Self.body(of: audio, seconds: seconds, mark: mark)
    let (data, response) = try await URLSession.shared.upload(for: request, from: body)
    switch (response as? HTTPURLResponse)?.statusCode {
    case 200: return try JSONDecoder().decode(Answer.self, from: data).text
    case 401, 403: throw Problem.signedOut
    case 422: throw Problem.heardNothing
    default: throw Problem.unavailable
    }
  }

  private static func body(of audio: URL, seconds: TimeInterval, mark: String) throws -> Data {
    var body = Data()
    func line(_ text: String) { body.append(Data("\(text)\r\n".utf8)) }
    for (name, value) in [("ms", String(Int(seconds * 1000))), ("language", "pt")] {
      line("--\(mark)")
      line("Content-Disposition: form-data; name=\"\(name)\"")
      line("")
      line(value)
    }
    line("--\(mark)")
    line("Content-Disposition: form-data; name=\"audio\"; filename=\"dictation.m4a\"")
    line("Content-Type: audio/mp4")
    line("")
    body.append(try Data(contentsOf: audio))
    line("")
    line("--\(mark)--")
    return body
  }
}
