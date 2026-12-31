package app.apiario.widgets

import android.content.Context
import com.google.crypto.tink.subtle.X25519
import org.json.JSONObject

internal class PolenPhone(val agreer: ByteArray, val service: String? = null, val token: String? = null) {
  val key: String get() = SealedBox.encode(X25519.publicFromPrivate(agreer))

  private fun save(context: Context) = secret.save(
    context,
    JSONObject().put("agreer", SealedBox.encode(agreer)).put("service", service).put("token", token).toString(),
  )

  companion object {
    private val secret = PhoneSecret("apiario-polen")

    fun read(context: Context): PolenPhone? = secret.read(context)?.let { kept ->
      runCatching {
        JSONObject(kept).run { PolenPhone(SealedBox.decode(getString("agreer")), text("service"), text("token")) }
      }.getOrNull()
    }

    @Synchronized
    fun ready(context: Context): PolenPhone =
      read(context) ?: PolenPhone(X25519.generatePrivateKey()).also { it.save(context) }

    @Synchronized
    fun link(context: Context, token: String, service: String) =
      PolenPhone(ready(context).agreer, service, token).save(context)

    @Synchronized
    fun drop(context: Context, token: String) {
      read(context)?.takeIf { it.token == token }?.let { PolenPhone(it.agreer, it.service).save(context) }
    }

    fun clear(context: Context) {
      secret.clear(context)
      PolenShelf.clear(context)
    }
  }
}

internal fun JSONObject.text(name: String): String? = if (isNull(name)) null else optString(name)
