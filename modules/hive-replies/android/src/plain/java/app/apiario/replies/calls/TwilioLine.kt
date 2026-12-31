package app.apiario.replies.calls

import android.content.Context
import org.json.JSONObject

@Suppress("UNUSED_PARAMETER")
internal fun openTwilioLine(
  context: Context,
  token: String,
  params: JSONObject?,
  muted: Boolean,
  onNews: (LineNews) -> Unit,
): ToolLine? = null
