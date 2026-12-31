package app.apiario.widgets

import android.os.Bundle

internal class OpenActivity : DoorActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    pass(intent?.data?.schemeSpecificPart)
  }
}
