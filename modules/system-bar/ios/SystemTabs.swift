import UIKit

struct BarPlace: Equatable {
  let id: String
  let label: String
  let icon: String
  let iconOn: String
  let badge: Int

  func looksLike(_ other: BarPlace) -> Bool {
    id == other.id && label == other.label && icon == other.icon && iconOn == other.iconOn
  }
}

struct BarAction: Equatable {
  let id: String
  let label: String
  let icon: String
}

@available(iOS 26.0, *)
final class SystemTabs: UITabBarController, UITabBarControllerDelegate {
  private static let mostCounted = 99
  private static let slide = 0.32
  private static let bounce = 0.12

  var onChoose: ((String) -> Void)?
  var onCover: ((CGFloat) -> Void)?

  private var places: [BarPlace] = []
  private var action: BarAction?
  private var covered: CGFloat = 0
  private var raised = false
  private var waitsForSize = false
  private var lowered: CGAffineTransform {
    CGAffineTransform(translationX: 0, y: tabBar.bounds.height)
  }

  override func viewDidLoad() {
    super.viewDidLoad()
    delegate = self
    view.backgroundColor = .clear
    view.isHidden = true
    view.accessibilityElementsHidden = true
    tabBar.tintColor = BarInk.chosen
    tabBar.unselectedItemTintColor = BarInk.rest
    tabBar.standardAppearance = BarInk.appearance
    tabBar.scrollEdgeAppearance = BarInk.appearance
  }

  override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    let height = tabBar.bounds.height
    if height > 0, height != covered {
      covered = height
      onCover?(height)
      if !raised {
        view.transform = lowered
      }
    }
    fillChosenIcons()
  }

  func show(_ next: [BarPlace], action nextAction: BarAction?) {
    let same = next.elementsEqual(places) { $0.looksLike($1) } && nextAction == action
    places = next
    action = nextAction
    if !same {
      setTabs(next.map(tab) + (nextAction.map { [tab($0)] } ?? []), animated: false)
      waitsForSize = true
      fillChosenIcons()
    }
    count()
  }

  func choose(_ id: String?) {
    if let tab = tabs.first(where: { $0.identifier == id }), tab !== selectedTab {
      selectedTab = tab
    }
  }

  func raise(_ up: Bool) {
    guard up != raised else {
      return
    }
    raised = up
    view.accessibilityElementsHidden = !up
    view.isHidden = false
    let settle = { self.view.transform = up ? .identity : self.lowered }
    let finish = { (_: Bool) in self.view.isHidden = !self.raised }
    guard !UIAccessibility.isReduceMotionEnabled else {
      settle()
      finish(true)
      return
    }
    UIView.animate(
      springDuration: Self.slide,
      bounce: up ? Self.bounce : 0,
      options: [.beginFromCurrentState, .allowUserInteraction],
      animations: settle,
      completion: finish
    )
  }

  func touched(at point: CGPoint, in source: UIView, with event: UIEvent?) -> UIView? {
    guard raised else {
      return nil
    }
    let hit = tabBar.hitTest(tabBar.convert(point, from: source), with: event)
    return hit === tabBar ? nil : hit
  }

  func tabBarController(_ controller: UITabBarController, shouldSelectTab tab: UITab) -> Bool {
    onChoose?(tab.identifier)
    return tab.identifier != action?.id
  }

  private func tab(_ place: BarPlace) -> UITab {
    UITab(title: place.label, image: image(place.icon), identifier: place.id) { _ in EmptyPage() }
  }

  private func tab(_ action: BarAction) -> UITab {
    let tab = UISearchTab(
      title: action.label,
      image: image(action.icon),
      identifier: action.id
    ) { _ in EmptyPage() }
    tab.automaticallyActivatesSearch = false
    return tab
  }

  private func fillChosenIcons() {
    guard waitsForSize, tabBar.bounds.width > 0 else {
      return
    }
    waitsForSize = false
    tabBar.layoutIfNeeded()
    for (place, item) in zip(places, tabBar.items ?? []) {
      item.image = image(place.icon)?.withTintColor(BarInk.rest, renderingMode: .alwaysOriginal)
      item.selectedImage = image(place.iconOn)
    }
  }

  private func count() {
    for (place, tab) in zip(places, tabs) {
      let badge = place.badge > Self.mostCounted ? "\(Self.mostCounted)+" : "\(place.badge)"
      tab.badgeValue = place.badge > 0 ? badge : nil
    }
  }

  private func image(_ png: String) -> UIImage? {
    Data(base64Encoded: png)
      .flatMap { UIImage(data: $0, scale: 3) }?
      .withRenderingMode(.alwaysTemplate)
  }
}

private final class EmptyPage: UIViewController {
  override func loadView() {
    view = UIView()
    view.backgroundColor = .clear
    view.isUserInteractionEnabled = false
  }
}
