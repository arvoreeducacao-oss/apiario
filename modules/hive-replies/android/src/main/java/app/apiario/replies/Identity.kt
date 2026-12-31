package app.apiario.replies

import android.content.Context
import app.apiario.widgets.PhoneSecret
import org.json.JSONObject

private const val STORE = "apiario-hive"
private const val LAST_SEQ = "last-seq"

internal class Identity(val host: String, val audience: String, val signer: ByteArray, val agreer: ByteArray) {
  fun toJson(): String =
    JSONObject()
      .put("host", host)
      .put("audience", audience)
      .put("signer", HiveCrypto.encode(signer))
      .put("agreer", HiveCrypto.encode(agreer))
      .toString()

  companion object {
    fun fromJson(text: String): Identity =
      JSONObject(text).run {
        Identity(
          host = getString("host"),
          audience = getString("audience"),
          signer = HiveCrypto.decode(getString("signer")),
          agreer = HiveCrypto.decode(getString("agreer")),
        )
      }
  }
}

internal object IdentityStore {
  private val secret = PhoneSecret(STORE)

  fun read(context: Context): Identity? = secret.read(context)?.let { kept -> runCatching { Identity.fromJson(kept) }.getOrNull() }

  fun save(context: Context, identity: Identity) = secret.save(context, identity.toJson())

  fun clear(context: Context) = secret.clear(context)

  @Synchronized
  fun nextSeq(context: Context): Long {
    val store = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)
    val next = maxOf(System.currentTimeMillis(), store.getLong(LAST_SEQ, 0) + 1)
    store.edit().putLong(LAST_SEQ, next).commit()
    return next
  }
}
