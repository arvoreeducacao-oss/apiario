package app.apiario.replies.calls

import android.Manifest
import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.WindowInsets
import androidx.annotation.RequiresApi
import kotlinx.coroutines.Job

private const val EXTRA_ANSWERS = "answers"
private const val MICROPHONE = 1
private const val GOODBYE_MS = 1200L

@RequiresApi(Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
internal class CallActivity : Activity() {
  private val main = Handler(Looper.getMainLooper())
  private val keyguard by lazy { getSystemService(KeyguardManager::class.java) }
  private lateinit var screen: CallScreen
  private var watching: Job? = null
  private var latest: CallLook? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setShowWhenLocked(true)
    setTurnScreenOn(true)
    window.setDecorFitsSystemWindows(false)
    screen = CallScreen(this, onAnswer = ::answer)
    screen.setOnApplyWindowInsetsListener { view, insets ->
      val bars = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
      view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      insets
    }
    setContentView(screen)
    watching = ToolCalls.watch(::show)
    if (savedInstanceState == null) follow(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    follow(intent)
    show(latest)
  }

  override fun onDestroy() {
    watching?.cancel()
    main.removeCallbacksAndMessages(null)
    super.onDestroy()
  }

  override fun onRequestPermissionsResult(code: Int, permissions: Array<out String>, results: IntArray) {
    super.onRequestPermissionsResult(code, permissions, results)
    if (code != MICROPHONE) return
    if (results.firstOrNull() == PackageManager.PERMISSION_GRANTED) take() else ToolCalls.withoutMicrophone()
  }

  private fun follow(intent: Intent) {
    if (intent.getBooleanExtra(EXTRA_ANSWERS, false)) answer()
  }

  private fun answer() {
    when {
      checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED -> take()
      keyguard.isKeyguardLocked -> keyguard.requestDismissKeyguard(
        this,
        object : KeyguardManager.KeyguardDismissCallback() {
          override fun onDismissSucceeded() = askForMicrophone()
        },
      )
      else -> askForMicrophone()
    }
  }

  private fun askForMicrophone() = requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), MICROPHONE)

  private fun take() = ToolCalls.answer()

  private fun show(look: CallLook?) {
    latest = look
    main.removeCallbacksAndMessages(null)
    when {
      look == null -> finish()
      look.isOver -> {
        screen.show(look)
        main.postDelayed({ finish() }, GOODBYE_MS)
      }
      look.state != CallState.ARRIVING && !keyguard.isKeyguardLocked -> openTool()
      else -> screen.show(look)
    }
  }

  private fun openTool() {
    packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it) }
    finish()
  }

  companion object {
    fun intent(context: Context, answers: Boolean): Intent =
      Intent(context, CallActivity::class.java)
        .setAction(if (answers) "answer" else "show")
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION)
        .putExtra(EXTRA_ANSWERS, answers)
  }
}
