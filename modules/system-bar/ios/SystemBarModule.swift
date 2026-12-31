import ExpoModulesCore

public class SystemBarModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SystemBar")

    View(SystemBarView.self) {
      Events("onChoose", "onCover")

      Prop("bar") { (view: SystemBarView, bar: BarRequest) in
        view.bar = bar
      }

      Prop("up") { (view: SystemBarView, up: Bool) in
        view.up = up
      }

      Prop("look") { (view: SystemBarView, look: String) in
        view.look = look == "light" ? .light : .dark
      }

      OnViewDidUpdateProps { (view: SystemBarView) in
        view.settle()
      }
    }
  }
}
