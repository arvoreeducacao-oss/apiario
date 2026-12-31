package app.apiario.replies.calls

import android.annotation.SuppressLint
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.LayerDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.os.SystemClock
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.Chronometer
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.Space
import android.widget.TextView
import androidx.annotation.DrawableRes
import androidx.annotation.RequiresApi
import app.apiario.replies.R

private const val SKY = 0xFF243841.toInt()
private const val NIGHT = 0xFF0B0705.toInt()
private const val TEXT = 0xFFFFF9F4.toInt()
private const val TEXT_MUTED = 0xB8FFF9F4.toInt()
private const val ON_LIGHT = 0xFF1B120C.toInt()
private const val ROUND = 0x1FFFFFFF
private const val ANSWER = 0xFF2E8B57.toInt()
private const val HANG_UP = 0xFFE5484D.toInt()
private const val PRESSED = 0x33FFFFFF
private const val SKY_ENDS_AT = 0.62f

@SuppressLint("ViewConstructor", "SetTextI18n")
@RequiresApi(Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
internal class CallScreen(context: Context, onAnswer: () -> Unit) : LinearLayout(context) {
  private var isSpeakerOn = false
  private val tool = words(15f, "Medium", TEXT_MUTED)
  private val caller = words(30f, "ExtraBold", TEXT).apply {
    maxLines = 3
    ellipsize = TextUtils.TruncateAt.END
  }
  private val about = words(17f, "Medium", TEXT_MUTED).apply {
    maxLines = 3
    ellipsize = TextUtils.TruncateAt.END
  }
  private val state = words(17f, "Medium", TEXT_MUTED).apply { accessibilityLiveRegion = ACCESSIBILITY_LIVE_REGION_POLITE }
  private val time = Chronometer(context).apply {
    dress(this, 17f, "Medium", TEXT_MUTED)
    fontFeatureSettings = "tnum"
  }
  private val answer = Control("Atender", R.drawable.ic_call_answer, ANSWER, onAnswer)
  private val microphone = Control("Mudo", R.drawable.ic_call_mic_off, ROUND) { ToolCalls.switchMicrophone() }
  private val speaker = Control("Viva-voz", R.drawable.ic_call_speaker, ROUND) { ToolCalls.speaker(!isSpeakerOn) }
  private val hangUp = Control("Desligar", R.drawable.ic_call_hang_up, HANG_UP) { ToolCalls.hangUp() }
  private val controls = LinearLayout(context).apply {
    gravity = Gravity.CENTER
    listOf(hangUp, microphone, speaker, answer).forEach { addView(it, LayoutParams(0, LayoutParams.WRAP_CONTENT, 1f)) }
  }

  init {
    orientation = VERTICAL
    gravity = Gravity.CENTER_HORIZONTAL
    background = LayerDrawable(arrayOf(ColorDrawable(NIGHT), sky()))
    addView(tool, across(top = 40))
    addView(caller, across(top = 12))
    addView(about, across(top = 6))
    addView(state, across(top = 14))
    addView(time, across(top = 14))
    addView(Space(context), LayoutParams(0, 0, 1f))
    addView(controls, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT).apply {
      setMargins(dp(12), dp(24), dp(12), dp(36))
    })
  }

  fun show(look: CallLook) {
    val rings = look.state == CallState.ARRIVING
    isSpeakerOn = look.speaker
    tool.text = callOf(context, look.tool)
    caller.text = look.name
    about.text = look.subtitle
    about.show(look.subtitle.isNotEmpty())
    showTime(look)
    answer.show(rings)
    microphone.show(!rings)
    speaker.show(!rings)
    hangUp.name(if (rings) "Recusar" else "Desligar")
    microphone.switch(look.muted)
    speaker.switch(look.speaker)
    controls.alpha = if (look.isOver) 0.4f else 1f
    listOf(answer, microphone, speaker, hangUp).forEach { it.enable(!look.isOver) }
  }

  private fun showTime(look: CallLook) {
    val startedAt = look.startedAt.takeIf { look.state == CallState.ANSWERED }
    time.show(startedAt != null)
    state.show(startedAt == null)
    if (startedAt == null) {
      time.stop()
      state.text = stateOf(look)
    } else {
      time.base = SystemClock.elapsedRealtime() - (System.currentTimeMillis() - startedAt)
      time.start()
    }
  }

  private fun stateOf(look: CallLook): String =
    when (look.state) {
      CallState.ARRIVING -> "Tocando"
      CallState.CONNECTING -> "Conectando"
      CallState.RINGING -> "Chamando"
      CallState.RETURNING -> "A internet caiu. Voltando"
      else -> when (look.ended) {
        CallEnd.TAKEN -> "Atendida em outro lugar"
        CallEnd.MICROPHONE -> "Sem acesso ao microfone"
        CallEnd.FAILED -> "A ligação não completou"
        else -> "Ligação encerrada"
      }
    }

  private fun words(size: Float, weight: String, ink: Int) = TextView(context).also { dress(it, size, weight, ink) }

  private fun dress(view: TextView, size: Float, weight: String, ink: Int) {
    view.textSize = size
    view.typeface = figtree(weight)
    view.gravity = Gravity.CENTER
    view.setTextColor(ink)
  }

  private fun figtree(weight: String): Typeface {
    val number = if (weight == "Medium") 500 else 800
    return runCatching { Typeface.createFromAsset(context.assets, "fonts/Figtree_$number$weight.ttf") }
      .getOrElse { Typeface.create(Typeface.DEFAULT, number, false) }
  }

  private fun across(top: Int) =
    LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT).apply { setMargins(dp(24), dp(top), dp(24), 0) }

  private fun sky() = GradientDrawable().apply {
    orientation = GradientDrawable.Orientation.TOP_BOTTOM
    setColors(intArrayOf(SKY, NIGHT), floatArrayOf(0f, SKY_ENDS_AT))
  }

  private fun View.show(isShown: Boolean) {
    visibility = if (isShown) View.VISIBLE else View.GONE
  }

  private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

  private inner class Control(
    label: String,
    @DrawableRes icon: Int,
    private val fill: Int,
    onPress: () -> Unit,
  ) : LinearLayout(this@CallScreen.context) {
    private val picture = ImageView(context).apply {
      setImageResource(icon)
      scaleType = ImageView.ScaleType.CENTER_INSIDE
      setPadding(dp(18), dp(18), dp(18), dp(18))
    }
    private val under = words(14f, "Medium", TEXT_MUTED)

    init {
      orientation = VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      isClickable = true
      isFocusable = true
      addView(picture, LayoutParams(dp(68), dp(68)))
      addView(under, LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT).apply { topMargin = dp(8) })
      setOnClickListener { onPress() }
      name(label)
      paint(isOn = false)
    }

    fun name(label: String) {
      under.text = label
      contentDescription = label
    }

    fun switch(isOn: Boolean) {
      paint(isOn)
      stateDescription = if (isOn) "Ligado" else "Desligado"
    }

    fun enable(isEnabled: Boolean) {
      this.isEnabled = isEnabled
    }

    override fun getAccessibilityClassName(): CharSequence = Button::class.java.name

    private fun paint(isOn: Boolean) {
      val round = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(if (isOn) TEXT else fill)
      }
      picture.background = RippleDrawable(ColorStateList.valueOf(PRESSED), round, null)
      picture.imageTintList = ColorStateList.valueOf(if (isOn) ON_LIGHT else TEXT)
    }
  }
}
