package app.apiario.dictation

import android.content.res.Configuration
import android.inputmethodservice.InputMethodService
import android.os.Build
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.Window
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.FrameLayout
import androidx.core.view.WindowCompat
import androidx.core.view.doOnPreDraw
import androidx.core.view.updateLayoutParams

class VoiceKeyboard : InputMethodService() {
  private var board: VoiceBoard? = null
  private var dictation: Dictation? = null
  private var hasListened = false
  private var isOpening = false

  override fun onCreate() {
    super.onCreate()
    window.window?.setLayout(MATCH_PARENT, MATCH_PARENT)
    dictation = Dictation(
      this,
      write = ::write,
      onStep = ::turn,
      onBeat = { elapsedMs, level -> board?.beat(elapsedMs, level) },
    )
  }

  override fun onCreateInputView(): View {
    val board = VoiceBoard(
      this,
      onConfirm = ::confirm,
      onAgain = { dictation?.run { if (canSendAgain) send() else start() } },
      onLeave = ::goBack,
    )
    this.board = board
    return FrameLayout(this).apply {
      addView(board, FrameLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT, Gravity.BOTTOM))
    }
  }

  override fun setInputView(view: View) {
    super.setInputView(view)
    view.updateLayoutParams { height = MATCH_PARENT }
    window.window?.findViewById<View>(android.R.id.inputArea)?.updateLayoutParams { height = MATCH_PARENT }
  }

  override fun onConfigureWindow(win: Window, isFullscreen: Boolean, isCandidatesOnly: Boolean) =
    win.setLayout(MATCH_PARENT, MATCH_PARENT)

  override fun onComputeInsets(outInsets: InputMethodService.Insets) {
    super.onComputeInsets(outInsets)
    val top = topOfBoard() ?: window.window?.decorView?.height ?: return
    outInsets.contentTopInsets = top
    outInsets.visibleTopInsets = top
  }

  override fun onEvaluateFullscreenMode(): Boolean = false

  override fun onStartInputView(editorInfo: EditorInfo?, restarting: Boolean) {
    super.onStartInputView(editorInfo, restarting)
    matchSystemBar()
    if (isOpening || dictation?.step != Step.Idle) return
    if (hasListened) goBack() else listenOnceDrawn(editorInfo)
  }

  override fun onFinishInputView(finishingInput: Boolean) {
    super.onFinishInputView(finishingInput)
    if (isOpening || dictation?.hasBarelyStarted == true) hasListened = false
    isOpening = false
    dictation?.leave()
  }

  override fun onDestroy() {
    dictation?.end()
    super.onDestroy()
  }

  private fun listenOnceDrawn(field: EditorInfo?) {
    val shown = board ?: return
    hasListened = true
    isOpening = true
    shown.doOnPreDraw { shown.post { if (isOpening) listen(field) } }
  }

  private fun listen(field: EditorInfo?) {
    isOpening = false
    if (field != null && isSecret(field.inputType)) {
      dictation?.refuse(R.string.dictation_secret)
    } else {
      dictation?.start()
    }
  }

  private fun topOfBoard(): Int? {
    val shown = board?.takeIf { it.isLaidOut && it.height > 0 } ?: return null
    return IntArray(2).also(shown::getLocationInWindow)[1]
  }

  private fun matchSystemBar() {
    val shown = window.window ?: return
    val isNight = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
    WindowCompat.getInsetsController(shown, shown.decorView).isAppearanceLightNavigationBars = !isNight
  }

  private fun confirm() {
    dictation?.confirm()
    if (dictation?.step == Step.Idle) goBack()
  }

  private fun turn(step: Step) {
    board?.show(step, isDemo = dictation?.isDemo == true)
  }

  private fun write(text: String): Boolean {
    val field = currentInputConnection
    val before = field?.getTextBeforeCursor(1, 0)?.lastOrNull()
    val isWritten = field?.commitText(spaced(text, before), 1) == true
    if (isWritten) goBack() else keepToPaste(text)
    return isWritten
  }

  private fun goBack() {
    dictation?.leave()
    val isBack = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) switchToPreviousInputMethod() else switchToLast()
    if (!isBack) requestHideSelf(0)
  }

  @Suppress("DEPRECATION")
  private fun switchToLast(): Boolean {
    val token = window.window?.attributes?.token ?: return false
    return getSystemService(InputMethodManager::class.java).switchToLastInputMethod(token)
  }
}
