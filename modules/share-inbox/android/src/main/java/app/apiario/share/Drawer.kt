package app.apiario.share

import android.animation.ObjectAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.text.InputType
import android.text.SpannableString
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.animation.DecelerateInterpolator
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.doOnLayout
import androidx.core.widget.doAfterTextChanged
import kotlin.math.max

private const val INSET = 8
private const val ROOM_ABOVE = 56
private const val WIDEST = 560
private const val LEAVES_AFTER = 110
private const val ARRIVES_MS = 260L

@SuppressLint("ViewConstructor")
internal class Drawer(
  context: Context,
  private val close: () -> Unit,
  private val choose: (Target) -> Unit,
  private val onAsked: () -> Unit,
) : FrameLayout(context) {
  private val card = LinearLayout(context)
  private val header = WhatHeader(context, close)
  private val reason = context.text(Weight.REGULAR, 15f, Look.QUIET, lines = 6)
  private val searchField = EditText(context)
  private val wipe = context.icon(R.drawable.share_icon_x)
  private val search = LinearLayout(context)
  private val body = FrameLayout(context)
  private val rows = LinearLayout(context)
  private val list = ScrollView(context)
  private val fade = View(context)
  private val dock = LinearLayout(context)
  private var searching = false
  private var hasDock = false

  val asked: String get() = searchField.text.toString()

  init {
    background = ColorDrawable(Look.SHADE)
    setOnClickListener { close() }
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
    makeCard()
    makeSearch()
    makeBody()
    addView(card, LayoutParams(MATCH_PARENT, WRAP_CONTENT, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL))
    followInsets()
    card.doOnLayout { arrive() }
  }

  fun showWhat(kind: SharedKind, count: Int, draft: Draft?) = header.show(kind, count, draft)

  fun showReason(text: String?) {
    val news = text.orEmpty()
    if (reason.text.toString() == news) return
    reason.text = news
    reason.visibility = if (news.isEmpty()) GONE else VISIBLE
    if (news.isNotEmpty()) reason.announceForAccessibility(news)
  }

  fun showStuck(text: String) {
    showReason(text)
    search.visibility = GONE
    body.visibility = GONE
  }

  fun showPlaces(
    talks: List<Target>,
    hasTalks: Boolean,
    destinations: List<Destination>,
    searches: Boolean,
    chosen: Target?,
  ) {
    search.visibility = if (hasTalks && searches) VISIBLE else GONE
    searchField.isEnabled = chosen == null
    list.visibility = if (hasTalks) VISIBLE else GONE
    rows.removeAllViews()
    if (hasTalks) {
      talks.forEach { rows.addView(row(it, chosen)) }
      if (talks.isEmpty()) rows.addView(nobody())
    }
    hasDock = destinations.isNotEmpty()
    dock.removeAllViews()
    destinations.forEach { dock.addView(item(Target(it), chosen), LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f)) }
    settleDock()
  }

  private fun makeCard() = card.run {
    orientation = LinearLayout.VERTICAL
    background = context.box(Look.CARD, 38, edge = true)
    clipToOutline = true
    isClickable = true
    isFocusableInTouchMode = true
    hideFocusHighlight()
    val grabber = View(context).apply { background = context.box(Look.GRABBER, 3) }
    val top = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      addView(grabber, LinearLayout.LayoutParams(dp(36), dp(5)).apply { topMargin = dp(8); gravity = Gravity.CENTER_HORIZONTAL })
      addView(header)
    }
    followFinger(top)
    addView(top)
    reason.visibility = GONE
    addView(reason, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { setMargins(dp(20), 0, dp(20), dp(16)) })
  }

  private fun View.hideFocusHighlight() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) defaultFocusHighlightEnabled = false
  }

  private fun makeSearch() {
    searchField.run {
      background = null
      hint = context.getString(R.string.share_search)
      setHintTextColor(Look.QUIET)
      setTextColor(Look.INK)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
      typeface = Weight.REGULAR.face(context)
      inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
      imeOptions = EditorInfo.IME_ACTION_SEARCH or EditorInfo.IME_FLAG_NO_EXTRACT_UI
      setPadding(0, 0, 0, 0)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        textCursorDrawable = context.box(Look.HONEY, 1).apply { setSize(dp(2), dp(20)) }
      }
      doAfterTextChanged {
        wipe.visibility = if (it.isNullOrEmpty()) GONE else VISIBLE
        onAsked()
      }
    }
    wipe.run {
      visibility = GONE
      contentDescription = context.getString(R.string.share_search_clear)
      importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_YES
      setPadding(dp(15), dp(15), dp(15), dp(15))
      setOnClickListener { searchField.setText("") }
    }
    search.run {
      gravity = Gravity.CENTER_VERTICAL
      background = context.box(Look.FIELD, 22)
      setPadding(dp(16), 0, 0, 0)
      addView(context.icon(R.drawable.share_icon_search, Look.QUIET), LinearLayout.LayoutParams(dp(19), dp(19)))
      addView(searchField, LinearLayout.LayoutParams(0, MATCH_PARENT, 1f).apply { marginStart = dp(10); marginEnd = dp(8) })
      addView(wipe, LinearLayout.LayoutParams(dp(44), dp(44)))
    }
    card.addView(search, LinearLayout.LayoutParams(MATCH_PARENT, dp(44)).apply { setMargins(dp(14), 0, dp(14), dp(8)) })
  }

  private fun makeBody() {
    rows.orientation = LinearLayout.VERTICAL
    list.run {
      isVerticalScrollBarEnabled = false
      clipToPadding = false
      addView(rows)
    }
    fade.background = GradientDrawable(
      GradientDrawable.Orientation.TOP_BOTTOM,
      intArrayOf(Look.CARD and 0x00FFFFFF, Look.CARD, Look.CARD),
    )
    dock.run {
      background = context.box(Look.DOCK, 30, edge = true)
      clipToOutline = true
      isClickable = true
      setPadding(dp(4), 0, dp(4), 0)
      addOnLayoutChangeListener { _, _, top, _, bottom, _, oldTop, _, oldBottom ->
        if (bottom - top != oldBottom - oldTop) post(::settleDock)
      }
    }
    body.run {
      addView(list, LayoutParams(MATCH_PARENT, WRAP_CONTENT))
      addView(fade, LayoutParams(MATCH_PARENT, 0, Gravity.BOTTOM))
      addView(dock, LayoutParams(MATCH_PARENT, WRAP_CONTENT, Gravity.BOTTOM).apply { setMargins(dp(INSET), 0, dp(INSET), dp(16)) })
    }
    card.addView(body, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
  }

  private fun settleDock() {
    val shown = hasDock && !searching
    val overTalks = shown && list.visibility == VISIBLE
    dock.visibility = if (shown) VISIBLE else GONE
    fade.visibility = if (overTalks) VISIBLE else GONE
    rows.setPadding(0, 0, 0, if (overTalks) dock.height + dp(24) else dp(16))
    val height = dock.height + dp(50)
    if (overTalks && fade.layoutParams.height != height) {
      fade.layoutParams = fade.layoutParams.apply { this.height = height }
    }
  }

  private fun row(target: Target, chosen: Target?): View {
    val talk = checkNotNull(target.talk)
    val destination = target.destination
    val says = talk.state?.let { context.getString(destination.says(it)) } ?: talk.note
    val line = listOfNotNull(destination.label, says).joinToString(" · ")
    val moment = talk.at?.let { Moment.text(context, it) }
    val title = context.text(Weight.SEMIBOLD, 16f).apply { text = lit(talk.title) }
    val words = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      addView(title)
      addView(lineOf(line, talk.state), LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(4) })
    }
    return LinearLayout(context).apply {
      gravity = Gravity.CENTER_VERTICAL
      minimumHeight = dp(66)
      setPadding(dp(16), dp(10), dp(20), dp(10))
      background = context.touch()
      alpha = if (chosen == null || chosen == target) 1f else Look.DIMMED
      isEnabled = chosen == null
      contentDescription = listOfNotNull(talk.title, destination.label, says, moment).joinToString(", ")
      setOnClickListener { choose(target) }
      addView(mark(destination, Look.TILE), LinearLayout.LayoutParams(dp(46), dp(46)))
      addView(words, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { marginStart = dp(14); marginEnd = dp(10) })
      if (chosen == target) {
        addView(waiting(), LinearLayout.LayoutParams(dp(22), dp(22)))
      } else if (moment != null) {
        val time = context.text(Weight.REGULAR, 13f, Look.FAINT).apply { text = moment }
        addView(time, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { gravity = Gravity.TOP; topMargin = dp(5) })
      }
    }
  }

  private fun lineOf(line: String, state: Talk.State?): View {
    val words = context.text(Weight.REGULAR, 14f, Look.QUIET).apply { text = line }
    if (state == null) return words
    val dot = View(context).apply { background = context.box(if (state == Talk.State.WAITS) Look.HONEY else Look.WORKS, 4) }
    return LinearLayout(context).apply {
      gravity = Gravity.CENTER_VERTICAL
      addView(dot, LinearLayout.LayoutParams(dp(7), dp(7)).apply { marginEnd = dp(6) })
      addView(words)
    }
  }

  private fun lit(title: String): CharSequence {
    val words = TalkShelf.words(asked)
    if (words.isEmpty()) return title
    val plain = TalkShelf.plain(title)
    return SpannableString(title).apply {
      words.forEach { word ->
        val start = plain.indexOf(word)
        if (start >= 0) setSpan(ForegroundColorSpan(Look.HONEY), start, start + word.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
      }
    }
  }

  private fun item(target: Target, chosen: Target?): View {
    val destination = target.destination
    val begins = context.getString(destination.begins)
    val picture = FrameLayout(context).apply {
      val mark = mark(destination, Look.BUTTON)
      mark.alpha = if (chosen == target) 0.25f else 1f
      addView(mark, LayoutParams(dp(46), dp(46)))
      if (chosen == target) addView(waiting(), LayoutParams(dp(22), dp(22), Gravity.CENTER))
    }
    return LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      setPadding(dp(2), dp(14), dp(2), dp(13))
      background = context.touch(30)
      alpha = if (chosen == null || chosen == target) 1f else Look.DIMMED
      isEnabled = chosen == null
      contentDescription = "${destination.label}, $begins"
      setOnClickListener { choose(target) }
      addView(picture, LinearLayout.LayoutParams(dp(46), dp(46)))
      addView(context.text(Weight.SEMIBOLD, 13f).apply { text = destination.label }, below(7))
      addView(context.text(Weight.REGULAR, 12f, Look.QUIET, lines = 2).apply { text = begins; gravity = Gravity.CENTER }, below(3))
    }
  }

  private fun below(space: Int) = LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { topMargin = dp(space) }

  private fun mark(destination: Destination, ground: Int) = context.icon(destination.logo).apply {
    background = context.box(ground, 15)
    setPadding(dp(8.5), dp(8.5), dp(8.5), dp(8.5))
  }

  private fun waiting() = ProgressBar(context).apply {
    indeterminateTintList = ColorStateList.valueOf(Look.INK)
  }

  private fun nobody() = context.text(Weight.REGULAR, 15f, Look.QUIET).apply {
    setText(R.string.share_search_none)
    gravity = Gravity.CENTER
    minimumHeight = dp(66)
    layoutParams = LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT)
  }

  private fun followInsets() = ViewCompat.setOnApplyWindowInsetsListener(this) { _, insets ->
    val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
    val keyboard = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
    searching = keyboard > bars.bottom
    setPadding(
      bars.left + dp(INSET),
      bars.top + dp(if (searching) INSET else ROOM_ABOVE),
      bars.right + dp(INSET),
      max(bars.bottom, keyboard) + dp(INSET),
    )
    val widest = resources.displayMetrics.widthPixels > dp(WIDEST)
    card.layoutParams = (card.layoutParams as LayoutParams).apply {
      width = if (widest) dp(WIDEST) else MATCH_PARENT
      height = if (searching) MATCH_PARENT else WRAP_CONTENT
    }
    search.background = context.box(Look.FIELD, 22).apply { if (searching) setStroke(dp(1.5), Look.FAINT) }
    settleDock()
    insets
  }

  @SuppressLint("ClickableViewAccessibility")
  private fun followFinger(handle: View) {
    var from = 0f
    handle.setOnTouchListener { _, event ->
      when (event.actionMasked) {
        MotionEvent.ACTION_DOWN -> from = event.rawY
        MotionEvent.ACTION_MOVE -> card.translationY = max(0f, event.rawY - from)
        MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL ->
          if (card.translationY > dp(LEAVES_AFTER)) close() else card.animate().translationY(0f).setDuration(ARRIVES_MS).start()
      }
      true
    }
  }

  private fun arrive() {
    card.translationY = card.height.toFloat()
    card.animate().translationY(0f).setDuration(ARRIVES_MS).setInterpolator(DecelerateInterpolator(2f)).start()
    ObjectAnimator.ofInt(background, "alpha", 0, 255).setDuration(ARRIVES_MS).start()
  }
}
