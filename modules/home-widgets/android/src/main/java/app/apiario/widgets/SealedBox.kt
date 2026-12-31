package app.apiario.widgets

import android.util.Base64
import com.google.crypto.tink.subtle.Hkdf
import com.google.crypto.tink.subtle.X25519
import org.json.JSONObject
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

private const val TAG_BITS = 128
private const val KEY_BYTES = 32
private const val WEB_SAFE = Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP

object SealedBox {
  fun encode(bytes: ByteArray): String = Base64.encodeToString(bytes, WEB_SAFE)

  fun decode(text: String): ByteArray = Base64.decode(text, WEB_SAFE)

  fun open(box: JSONObject, agreer: ByteArray, info: String, bound: ByteArray = ByteArray(0)): ByteArray {
    val ephemeral = decode(box.getString("epk"))
    val shared = X25519.computeSharedSecret(agreer, ephemeral)
    val salt = ephemeral + X25519.publicFromPrivate(agreer)
    val key = Hkdf.computeHkdf("HMACSHA256", shared, salt, info.toByteArray(), KEY_BYTES)
    return Cipher.getInstance("AES/GCM/NoPadding").run {
      init(Cipher.DECRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(TAG_BITS, decode(box.getString("nonce"))))
      updateAAD(ephemeral + bound)
      doFinal(decode(box.getString("ct")))
    }
  }
}
