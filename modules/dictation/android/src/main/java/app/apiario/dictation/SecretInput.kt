package app.apiario.dictation

import android.text.InputType

private val SECRET_TEXT = setOf(
  InputType.TYPE_TEXT_VARIATION_PASSWORD,
  InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD,
  InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD,
)

fun isSecret(inputType: Int): Boolean {
  val variation = inputType and InputType.TYPE_MASK_VARIATION
  return when (inputType and InputType.TYPE_MASK_CLASS) {
    InputType.TYPE_CLASS_TEXT -> variation in SECRET_TEXT
    InputType.TYPE_CLASS_NUMBER -> variation == InputType.TYPE_NUMBER_VARIATION_PASSWORD
    else -> false
  }
}
