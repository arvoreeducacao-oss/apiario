import ExpoModulesCore

struct BarRequest: Convertible {
  var places: [BarPlace] = []
  var active: String?
  var action: BarAction?

  static func convert(from value: Any?, appContext: AppContext) throws -> BarRequest {
    let asked = value as? [String: Any] ?? [:]
    let items = asked["items"] as? [Any] ?? []
    let places = items.compactMap(place)
    if places.isEmpty || places.count < items.count {
      refuse("\(items.count - places.count) of \(items.count) places")
    }
    return BarRequest(
      places: places,
      active: asked["active"].flatMap(name),
      action: asked["action"].flatMap(action)
    )
  }

  private static func place(_ value: Any) -> BarPlace? {
    guard let place = value as? [String: Any], let id = place["id"] as? String else {
      return nil
    }
    return BarPlace(
      id: id,
      label: place["label"] as? String ?? "",
      icon: place["icon"] as? String ?? "",
      iconOn: place["iconOn"] as? String ?? "",
      badge: place["badge"] as? Int ?? 0
    )
  }

  private static func name(_ value: Any) -> String? {
    let name = value as? String
    if name == nil {
      refuse("the mark")
    }
    return name
  }

  private static func action(_ value: Any) -> BarAction? {
    guard let action = value as? [String: Any], let id = action["id"] as? String else {
      refuse("the round button")
      return nil
    }
    return BarAction(
      id: id,
      label: action["label"] as? String ?? "",
      icon: action["icon"] as? String ?? ""
    )
  }

  private static func refuse(_ what: String) {
    log.error("SystemBar could not read \(what), and drew the rest")
  }
}
