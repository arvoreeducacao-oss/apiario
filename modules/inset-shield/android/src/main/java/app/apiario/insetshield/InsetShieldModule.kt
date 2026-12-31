package app.apiario.insetshield

import android.content.Context
import android.view.WindowInsets
import androidx.core.view.WindowInsetsCompat
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.views.ExpoView

class InsetShieldModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("InsetShield")

    View(InsetShieldView::class) {}
  }
}

class InsetShieldView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override fun dispatchApplyWindowInsets(insets: WindowInsets): WindowInsets {
    WindowInsetsCompat.CONSUMED.toWindowInsets()?.let { super.dispatchApplyWindowInsets(it) }
    return insets
  }
}
