package app.apiario.replies.calls

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.annotation.RequiresApi

@RequiresApi(Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
internal class CallReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      HANG_UP -> ToolCalls.hangUp()
      MICROPHONE -> ToolCalls.switchMicrophone()
    }
  }

  companion object {
    const val HANG_UP = "app.apiario.calls.HANG_UP"
    const val MICROPHONE = "app.apiario.calls.MICROPHONE"
  }
}
