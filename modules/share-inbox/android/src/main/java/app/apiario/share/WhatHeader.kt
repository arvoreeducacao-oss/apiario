package app.apiario.share

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import androidx.core.view.ViewCompat
import kotlin.concurrent.thread

@SuppressLint("ViewConstructor")
internal class WhatHeader(context: Context, close: () -> Unit) : LinearLayout(context) {
  private val preview = FrameLayout(context)
  private val title = context.text(Weight.BOLD, 20f, lines = 2)
  private val detail = context.text(Weight.REGULAR, 14f, Look.QUIET).apply { ellipsize = TextUtils.TruncateAt.MIDDLE }

  init {
    gravity = Gravity.CENTER_VERTICAL
    setPadding(dp(16), dp(12), dp(14), dp(14))
    ViewCompat.setAccessibilityHeading(title, true)
    val words = LinearLayout(context).apply {
      orientation = VERTICAL
      addView(title)
      addView(detail, LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(3) })
    }
    val leave = context.icon(R.drawable.share_icon_x).apply {
      contentDescription = context.getString(R.string.share_close)
      importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
      background = context.box(Look.BUTTON, 22)
      foreground = context.touch(22)
      setPadding(dp(13), dp(13), dp(13), dp(13))
      setOnClickListener { close() }
    }
    addView(preview)
    addView(words, LayoutParams(0, WRAP_CONTENT, 1f).apply { marginStart = dp(14); marginEnd = dp(14) })
    addView(leave, LayoutParams(dp(44), dp(44)))
  }

  fun show(kind: SharedKind, count: Int, draft: Draft?) {
    title.text = titleOf(kind, count, draft)
    detail.text = draft?.let { if (it.files.isEmpty()) it.text.replace('\n', ' ') else it.files.singleOrNull()?.name }.orEmpty()
    detail.visibility = if (detail.text.isEmpty()) GONE else VISIBLE
    val stacked = kind == SharedKind.PHOTO && count > 1
    preview.removeAllViews()
    preview.layoutParams = LayoutParams(dp(if (stacked) 62 else 52), dp(52))
    val frames = if (stacked) stack(count) else listOf(tile(kind, draft))
    if (kind == SharedKind.PHOTO && draft != null) fill(frames, draft)
  }

  private fun titleOf(kind: SharedKind, count: Int, draft: Draft?): String {
    val many = when {
      draft?.isEmpty == true -> return context.getString(R.string.share_send)
      kind == SharedKind.TEXT -> return context.getString(if (isLink(draft)) R.string.share_send_link else R.string.share_send_text)
      kind == SharedKind.SOUND -> R.plurals.share_send_sound
      kind == SharedKind.PHOTO -> R.plurals.share_send_photo
      kind == SharedKind.VIDEO -> R.plurals.share_send_video
      else -> R.plurals.share_send_file
    }
    return resources.getQuantityString(many, count.coerceAtLeast(1), count)
  }

  private fun isLink(draft: Draft?): Boolean = draft != null && LINK.matches(draft.text)

  private fun tile(kind: SharedKind, draft: Draft?): ImageView {
    val icon = when (kind) {
      SharedKind.SOUND -> R.drawable.share_icon_mic
      SharedKind.TEXT -> if (isLink(draft)) R.drawable.share_icon_link else R.drawable.share_icon_text
      else -> R.drawable.share_icon_file
    }
    return context.icon(icon).apply {
      setBackgroundColor(Look.TILE)
      setPadding(dp(13), dp(13), dp(13), dp(13))
      round(15)
      preview.addView(this, FrameLayout.LayoutParams(dp(52), dp(52)))
    }
  }

  private fun stack(count: Int): List<ImageView> {
    val turns = listOf(0f to 0, 10f to 8, -11f to -8).take(count.coerceAtMost(3))
    val frames = turns.map { (turn, aside) ->
      ImageView(context).apply {
        setBackgroundColor(Look.DOCK)
        scaleType = ImageView.ScaleType.CENTER_CROP
        round(12)
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        rotation = turn
        translationX = dp(aside).toFloat()
      }
    }
    frames.asReversed().forEach { preview.addView(it, FrameLayout.LayoutParams(dp(44), dp(44), Gravity.CENTER)) }
    return frames
  }

  private fun fill(frames: List<ImageView>, draft: Draft) {
    thread(name = "share-preview") {
      val pictures = frames.indices.map { thumbnail(SharedInbox.fileIn(draft.folder, it), dp(52)) }
      post { frames.zip(pictures).forEach { (frame, picture) -> picture?.let { show(frame, it) } } }
    }
  }

  private fun show(frame: ImageView, picture: Bitmap) {
    frame.setPadding(0, 0, 0, 0)
    frame.scaleType = ImageView.ScaleType.CENTER_CROP
    frame.setImageBitmap(picture)
  }

  private companion object {
    val LINK = Regex("https?://\\S+")
  }
}
