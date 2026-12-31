package app.apiario.applock

import android.app.Application
import android.content.Context
import android.util.Base64
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.views.ExpoView
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec
import kotlin.experimental.xor
import kotlinx.coroutines.launch

private const val HMAC = "HmacSHA256"
private val FIRST_BLOCK = byteArrayOf(0, 0, 0, 1)

class AppLockModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AppLock")

    Events("onAway", "onBack")

    OnCreate {
      val application = appContext.reactContext?.applicationContext as? Application ?: throw Exceptions.ReactContextLost()
      Cover.onAway = { sendEvent("onAway") }
      Cover.onBack = { errand -> sendEvent("onBack", mapOf("errand" to errand)) }
      appContext.mainQueue.launch { Cover.watch(application, appContext.currentActivity) }
    }

    OnDestroy {
      Cover.onAway = null
      Cover.onBack = null
    }

    OnNewIntent { Cover.openedAgain() }

    OnActivityResult { _, _ -> Cover.resultArrived() }

    AsyncFunction("stretch") { pin: String, salt: String, rounds: Int ->
      Base64.encodeToString(stretch(pin.toByteArray(), salt.toByteArray(), rounds), Base64.NO_WRAP)
    }

    AsyncFunction("lift") { Cover.lift() }.runOnQueue(Queues.MAIN)

    AsyncFunction("bringBack") { Cover.bringBack() }.runOnQueue(Queues.MAIN)

    View(CurtainView::class) {}
  }

  private fun stretch(secret: ByteArray, salt: ByteArray, rounds: Int): ByteArray {
    val mac = Mac.getInstance(HMAC).apply { init(SecretKeySpec(secret, HMAC)) }
    var block = mac.doFinal(salt + FIRST_BLOCK)
    val key = block.copyOf()
    repeat(rounds - 1) {
      block = mac.doFinal(block)
      for (index in key.indices) key[index] = key[index] xor block[index]
    }
    return key
  }
}

class CurtainView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    post { if (isAttachedToWindow) Cover.curtainShown(this) }
  }

  override fun onWindowFocusChanged(focused: Boolean) {
    super.onWindowFocusChanged(focused)
    if (!focused) Cover.focusLost(rootView)
  }

  override fun onDetachedFromWindow() {
    super.onDetachedFromWindow()
    Cover.curtainGone(this)
  }
}
