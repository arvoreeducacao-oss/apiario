import Foundation

enum HiveHttp {
  private static let quick = session(5)
  private static let patient = session(20)

  private static func session(_ seconds: TimeInterval) -> URLSession {
    let settings = URLSessionConfiguration.ephemeral
    settings.timeoutIntervalForRequest = seconds
    settings.timeoutIntervalForResource = seconds
    return URLSession(configuration: settings, delegate: StayOnHost(), delegateQueue: nil)
  }

  static func send(
    _ url: String,
    method: String,
    headers: [String: String] = [:],
    body: Data = Data(),
    patiently: Bool = false
  ) async throws -> (status: Int, answer: Data) {
    guard let address = URL(string: url) else {
      throw HiveRefusal(status: 400)
    }
    var request = URLRequest(url: address)
    request.httpMethod = method
    request.setValue("application/json", forHTTPHeaderField: "content-type")
    headers.forEach { request.setValue($0.value, forHTTPHeaderField: $0.key) }
    if method != "GET" {
      request.httpBody = body
    }
    let (answer, response) = try await (patiently ? patient : quick).data(for: request)
    return ((response as? HTTPURLResponse)?.statusCode ?? 0, answer)
  }
}

private final class StayOnHost: NSObject, URLSessionTaskDelegate {
  func urlSession(
    _ session: URLSession,
    task: URLSessionTask,
    willPerformHTTPRedirection response: HTTPURLResponse,
    newRequest request: URLRequest,
    completionHandler: @escaping (URLRequest?) -> Void
  ) {
    completionHandler(nil)
  }
}
