import ExpoModulesCore
import UIKit

public class SystemBarView: ExpoView {
  let onChoose = EventDispatcher()
  let onCover = EventDispatcher()

  var bar = BarRequest()
  var up = false
  var look = UIUserInterfaceStyle.dark

  private var controller: UIViewController?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    backgroundColor = .clear
    if #available(iOS 26.0, *) {
      let tabs = SystemTabs()
      tabs.onChoose = { [weak self] id in self?.onChoose(["id": id]) }
      tabs.onCover = { [weak self] height in self?.onCover(["height": height]) }
      controller = tabs
    }
  }

  public override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      leave()
    } else {
      join()
    }
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    controller?.viewIfLoaded?.bounds.size = bounds.size
    controller?.viewIfLoaded?.center = CGPoint(x: bounds.midX, y: bounds.midY)
  }

  public override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    guard #available(iOS 26.0, *), let tabs = controller as? SystemTabs else {
      return nil
    }
    return tabs.touched(at: point, in: self, with: event)
  }

  func settle() {
    guard #available(iOS 26.0, *), let tabs = controller as? SystemTabs else {
      return
    }
    tabs.overrideUserInterfaceStyle = look
    tabs.show(bar.places, action: bar.action)
    tabs.choose(bar.active)
    tabs.raise(up)
  }

  private func join() {
    guard let controller, controller.parent == nil, let host = hostController() else {
      return
    }
    host.addChild(controller)
    addSubview(controller.view)
    setNeedsLayout()
    controller.didMove(toParent: host)
  }

  private func leave() {
    guard let controller, controller.parent != nil else {
      return
    }
    controller.willMove(toParent: nil)
    controller.view.removeFromSuperview()
    controller.removeFromParent()
  }

  private func hostController() -> UIViewController? {
    var next: UIResponder? = self
    while let responder = next {
      if let host = responder as? UIViewController {
        return host
      }
      next = responder.next
    }
    return nil
  }
}
