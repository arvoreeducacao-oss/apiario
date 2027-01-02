package app.apiario.dictation

import android.content.Context
import app.apiario.widgets.PhoneSecret
import org.json.JSONObject

data class DictationAccess(val site: String, val token: String)

object DictationStore {
  private val secret = PhoneSecret("apiario-dictation")

  fun read(context: Context): DictationAccess? = secret.read(context)?.let { kept ->
    runCatching { JSONObject(kept).run { DictationAccess(getString("site"), getString("token")) } }.getOrNull()
  }

  fun save(context: Context, access: DictationAccess) =
    secret.save(context, JSONObject().put("site", access.site).put("token", access.token).toString())

  fun clear(context: Context) = secret.clear(context)
}
