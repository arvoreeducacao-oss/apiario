package app.apiario.dictation

import android.annotation.SuppressLint
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.View
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.ProgressBar
import android.widget.TextView
import androidx.annotation.DrawableRes
import androidx.annotation.StringRes
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import kotlin.math.roundToInt

private const val TALL_DP = 232
private const val KEY_DP = 56
private const val CONFIRM_DP = 96
private const val SIDE_DP = 20

@SuppressLint("ViewConstructor")
class VoiceBoard(
  context: Context,
  onConfirm: () -> Unit,
  onAgain: () -> Unit,
  onLeave: () -> Unit,
) : FrameLayout(context) {
  private val ink = context.getColor(R.color.dictation_ink)
  private val soft = context.getColor(R.color.dictation_soft)
  private val surface = context.getColor(R.color.dictation_surface)
  private val key = context.getColor(R.color.dictation_key)

  private val waves = Waves(context, ink, wide = dp(200), tall = dp(72))
  private val clock = words(17f)
  private val note = words(16f)
  private val demo = words(14f)
  private val spinner = ProgressBar(context)
  private val confirm = pill(R.drawable.dictation_check, R.string.dictation_confirm, CONFIRM_DP, ink, surface, onConfirm)
  private val again = words(16f)

  init {
    setBackgroundColor(context.getColor(R.color.dictation_board))
    clock.fontFeatureSettings = "tnum"
    clock.importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
    spinner.indeterminateTintList = ColorStateList.valueOf(soft)
    note.accessibilityLiveRegion = ACCESSIBILITY_LIVE_REGION_POLITE
    demo.setText(R.string.dictation_demo)
    demo.setTextColor(soft)
    again.run {
      setText(R.string.dictation_again)
      setTextColor(surface)
      background = pressable(ink)
      isClickable = true
      setOnClickListener { onAgain() }
    }
    val cancel = pill(R.drawable.dictation_cancel, R.string.dictation_back, KEY_DP, key, soft, onLeave)
    val middle = dp(TALL_DP - KEY_DP - 28)
    addView(waves, spot(Gravity.TOP or Gravity.CENTER_HORIZONTAL, top = (middle - dp(72)) / 2))
    addView(spinner, spot(Gravity.TOP or Gravity.CENTER_HORIZONTAL, top = middle / 2 - dp(34), size = dp(32)))
    addView(note, spot(Gravity.TOP or Gravity.CENTER_HORIZONTAL, top = middle / 2 + dp(8), side = dp(32)))
    addView(demo, spot(Gravity.TOP or Gravity.CENTER_HORIZONTAL, top = (middle + dp(72)) / 2 + dp(4), side = dp(24)))
    addView(clock, spot(Gravity.TOP or Gravity.CENTER_HORIZONTAL, top = dp(TALL_DP - KEY_DP), side = dp(KEY_DP + SIDE_DP)))
    addView(cancel, LayoutParams(dp(KEY_DP), dp(KEY_DP), Gravity.TOP or Gravity.START).at(start = dp(SIDE_DP)))
    addView(confirm, LayoutParams(dp(CONFIRM_DP), dp(KEY_DP), Gravity.TOP or Gravity.END).at(end = dp(SIDE_DP)))
    addView(again, LayoutParams(dp(CONFIRM_DP), dp(KEY_DP), Gravity.TOP or Gravity.END).at(end = dp(SIDE_DP)))
    minimumHeight = dp(TALL_DP)
    ViewCompat.setOnApplyWindowInsetsListener(this) { view, insets ->
      view.setPadding(0, 0, 0, insets.getInsets(WindowInsetsCompat.Type.systemBars()).bottom)
      insets
    }
    show(Step.Idle)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    requestApplyInsets()
  }

  fun show(step: Step, isDemo: Boolean = false) {
    val told = step as? Step.Told
    waves.isVisible = step == Step.Listening
    clock.isVisible = step == Step.Listening
    demo.isVisible = step == Step.Listening && isDemo
    spinner.isVisible = step == Step.Writing
    confirm.isVisible = step == Step.Listening
    again.isVisible = told?.isFinal == false
    note.isVisible = step == Step.Writing || told != null
    note.text = told?.let { context.getString(it.text) } ?: context.getString(R.string.dictation_writing)
    if (step == Step.Listening) {
      clock.text = clockOf(0)
      performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
      announceForAccessibility(context.getString(R.string.dictation_listening))
    }
  }

  fun beat(elapsedMs: Long, level: Float) {
    waves.hear(level)
    clock.text = clockOf(elapsedMs)
  }

  private var View.isVisible: Boolean
    get() = visibility == VISIBLE
    set(shown) {
      visibility = if (shown) VISIBLE else GONE
    }

  private fun words(size: Float) = TextView(context).apply {
    textSize = size
    gravity = Gravity.CENTER
    setTextColor(ink)
  }

  private fun pill(
    @DrawableRes icon: Int,
    @StringRes label: Int,
    wide: Int,
    fill: Int,
    tint: Int,
    onPress: () -> Unit,
  ): View = FrameLayout(context).apply {
    minimumWidth = dp(wide)
    contentDescription = context.getString(label)
    background = pressable(fill)
    isClickable = true
    setOnClickListener { onPress() }
    val picture = ImageView(context).apply {
      setImageResource(icon)
      imageTintList = ColorStateList.valueOf(tint)
      importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
    }
    addView(picture, LayoutParams(dp(24), dp(24), Gravity.CENTER))
  }

  private fun pressable(fill: Int): RippleDrawable {
    val shape = GradientDrawable().apply {
      cornerRadius = dp(KEY_DP / 2).toFloat()
      setColor(fill)
    }
    return RippleDrawable(ColorStateList.valueOf(context.getColor(R.color.dictation_touch)), shape, null)
  }

  private fun spot(where: Int, top: Int, side: Int = 0, size: Int = LayoutParams.WRAP_CONTENT) =
    LayoutParams(size, size, where).apply {
      topMargin = top
      leftMargin = side
      rightMargin = side
    }

  private fun LayoutParams.at(start: Int = 0, end: Int = 0) = apply {
    topMargin = dp(TALL_DP - KEY_DP - 14)
    marginStart = start
    marginEnd = end
  }

  private fun dp(value: Int) = (value * resources.displayMetrics.density).roundToInt()
}
