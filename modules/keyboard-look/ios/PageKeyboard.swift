import UIKit
import WebKit

enum PageKeyboard {
  static func dress(_ view: UIView, as look: UIUserInterfaceStyle) {
    if let page = view as? WKWebView {
      page.scrollView.subviews.forEach { $0.overrideUserInterfaceStyle = look }
      return
    }
    view.subviews.forEach { dress($0, as: look) }
  }
}
