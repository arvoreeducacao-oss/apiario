package app.apiario.applock

import android.app.Activity
import android.app.ActivityManager.TaskDescription
import android.app.Application
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.view.inspector.WindowInspector

private const val ERRAND_MS = 2 * 60 * 1000L
private val BACKGROUND = Color.rgb(11, 7, 5)

internal object Cover : Application.ActivityLifecycleCallbacks {
  var onAway: (() -> Unit)? = null
  var onBack: ((errand: Boolean) -> Unit)? = null

  private var watching = false
  private var sheet: View? = null
  private var putAway = emptyList<View>()
  private var curtain: View? = null
  private var awaySince: Long? = null
  private var errand = false
  private var reopened = false
  private var pardoning = false
  private var holding = false

  fun watch(application: Application, current: Activity?) {
    if (!watching) {
      watching = true
      application.registerActivityLifecycleCallbacks(this)
    }
    current?.let(::hideFromRecents)
  }

  fun resultArrived() {
    errand = awaySince?.let { SystemClock.elapsedRealtime() - it <= ERRAND_MS } ?: false
  }

  fun openedAgain() {
    reopened = true
  }

  fun curtainShown(view: View) {
    curtain = view
    holding = true
    putAwayDialogs(view.rootView)
    if (awaySince == null && !pardoning) lift()
  }

  fun curtainGone(view: View) {
    if (curtain === view) curtain = null
  }

  fun lift() {
    pardoning = false
    sheet?.let { (it.parent as? ViewGroup)?.removeView(it) }
    sheet = null
  }

  private fun putAwayDialogs(app: View) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
    val dialogs = WindowInspector.getGlobalWindowViews().filter { it !== app && it.visibility == View.VISIBLE && it.isOfApp() }
    dialogs.forEach { it.visibility = View.GONE }
    putAway = (putAway.filter { it.isAttachedToWindow } + dialogs).distinct()
  }

  private fun View.isOfApp(): Boolean {
    val type = (layoutParams as? WindowManager.LayoutParams)?.type ?: return true
    return type <= WindowManager.LayoutParams.LAST_SUB_WINDOW
  }

  fun focusLost(app: View) {
    if (holding) putAwayDialogs(app)
  }

  fun bringBack() {
    holding = false
    putAway.forEach { it.visibility = View.VISIBLE }
    putAway = emptyList()
  }

  override fun onActivityStopped(activity: Activity) {
    if (!activity.isMain()) return
    awaySince = SystemClock.elapsedRealtime()
    errand = false
    reopened = false
    raise(activity)
    holding = true
    putAwayDialogs(activity.window.decorView)
    onAway?.invoke()
  }

  override fun onActivityResumed(activity: Activity) {
    if (!activity.isMain()) return
    hideFromRecents(activity)
    if (awaySince == null) return
    awaySince = null
    pardoning = errand && !reopened
    if (!pardoning) putAwayDialogs(activity.window.decorView)
    onBack?.invoke(pardoning)
    if (curtain != null && !pardoning) lift()
  }

  override fun onActivityCreated(activity: Activity, state: Bundle?) {
    if (!activity.isMain()) return
    hideFromRecents(activity)
    if (awaySince != null) raise(activity)
  }

  override fun onActivityStarted(activity: Activity) = Unit

  override fun onActivityPaused(activity: Activity) = Unit

  override fun onActivitySaveInstanceState(activity: Activity, state: Bundle) = Unit

  override fun onActivityDestroyed(activity: Activity) = Unit

  private fun raise(activity: Activity) {
    val decor = activity.window.decorView as ViewGroup
    if (sheet?.parent === decor) return
    sheet?.let { (it.parent as? ViewGroup)?.removeView(it) }
    activity.currentFocus?.clearFocus()
    sheet = View(activity).apply {
      setBackgroundColor(BACKGROUND)
      isClickable = true
      isFocusable = true
      decor.addView(this, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    }
  }

  private fun hideFromRecents(activity: Activity) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      activity.setRecentsScreenshotEnabled(false)
      activity.setTaskDescription(TaskDescription.Builder().setBackgroundColor(BACKGROUND).setStatusBarColor(BACKGROUND).build())
    } else {
      activity.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
    }
  }

  private fun Activity.isMain() = componentName == packageManager.getLaunchIntentForPackage(packageName)?.component
}
