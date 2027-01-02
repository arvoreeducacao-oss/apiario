package app.apiario.dictation

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context

private const val OPENERS = "([{\"“‘¿¡/"

fun spaced(text: String, before: Char?): String =
  if (before == null || before.isWhitespace() || before in OPENERS) text else " $text"

fun Context.keepToPaste(text: String) =
  getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText(text, text))
