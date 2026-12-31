import ExpoModulesCore
import UIKit

public class KeyboardLookModule: Module {
  public func definition() -> ModuleDefinition {
    Name("KeyboardLook")

    View(KeyboardLookView.self) {
      Prop("look") { (view: KeyboardLookView, look: String) in
        view.look = look == "light" ? .light : .dark
      }
    }
  }
}

public class KeyboardLookView: ExpoView {
  var look = UIUserInterfaceStyle.unspecified {
    didSet {
      PageKeyboard.dress(self, as: look)
    }
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    PageKeyboard.dress(self, as: look)
  }
}
