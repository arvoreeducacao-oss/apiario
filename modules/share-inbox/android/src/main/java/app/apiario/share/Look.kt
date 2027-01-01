package app.apiario.share

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Outline
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.text.TextUtils
import android.util.TypedValue
import android.view.View
import android.view.ViewOutlineProvider
import android.widget.ImageView
import android.widget.TextView
import androidx.annotation.DrawableRes

internal object Look {
  val SHADE = Color.parseColor("#6B000000")
  val CARD = Color.parseColor("#1A120E")
  val DOCK = Color.parseColor("#30241D")
  val INK = Color.parseColor("#FFF9F4")
  val QUIET = Color.parseColor("#B8FFF9F4")
  val FAINT = Color.parseColor("#99FFF9F4")
  val HONEY = Color.parseColor("#FFC21A")
  val WORKS = Color.parseColor("#7CC7A4")
  val EDGE = Color.parseColor("#14FFFFFF")
  val TILE = Color.parseColor("#12FFFFFF")
  val FIELD = Color.parseColor("#17FFFFFF")
  val BUTTON = Color.parseColor("#1AFFFFFF")
  val GRABBER = Color.parseColor("#47FFFFFF")
  const val DIMMED = 0.35f
}

internal enum class Weight(val file: String) {
  REGULAR("fonts/Figtree_400Regular.ttf"),
  SEMIBOLD("fonts/Figtree_600SemiBold.ttf"),
  BOLD("fonts/Figtree_700Bold.ttf");

  private var loaded: Typeface? = null

  fun face(context: Context): Typeface = loaded
    ?: runCatching { Typeface.createFromAsset(context.assets, file) }
      .getOrElse { if (this == REGULAR) Typeface.DEFAULT else Typeface.DEFAULT_BOLD }
      .also { loaded = it }
}

internal fun Context.dp(value: Number): Int = (value.toFloat() * resources.displayMetrics.density).toInt()

internal fun View.dp(value: Number): Int = context.dp(value)

internal fun Context.box(color: Int, radius: Number, edge: Boolean = false) = GradientDrawable().apply {
  setColor(color)
  cornerRadius = dp(radius).toFloat()
  if (edge) setStroke(dp(1), Look.EDGE)
}

internal fun Context.touch(radius: Number = 0) =
  RippleDrawable(ColorStateList.valueOf(Look.BUTTON), null, box(Color.WHITE, radius))

internal fun Context.text(weight: Weight, size: Float, color: Int = Look.INK, lines: Int = 1) = TextView(this).apply {
  typeface = weight.face(context)
  setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
  setTextColor(color)
  maxLines = lines
  ellipsize = TextUtils.TruncateAt.END
  includeFontPadding = false
}

internal fun Context.icon(@DrawableRes name: Int, color: Int? = null) = ImageView(this).apply {
  setImageResource(name)
  color?.let { setColorFilter(it) }
  importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
}

internal fun View.round(radius: Number) {
  val corner = dp(radius).toFloat()
  clipToOutline = true
  outlineProvider = object : ViewOutlineProvider() {
    override fun getOutline(view: View, outline: Outline) = outline.setRoundRect(0, 0, view.width, view.height, corner)
  }
}
