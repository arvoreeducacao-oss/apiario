package app.apiario.replies

import android.util.Base64
import app.apiario.widgets.SealedBox
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.DataOutputStream
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

private const val SEAL_INFO = "hive-seal-v1"
private const val NONCE_BYTES = 12
private const val TAG_BITS = 128

internal class Sealed(val nonce: String, val ct: String)

internal object HiveCrypto {
  private val source = SecureRandom()

  fun random(size: Int): ByteArray = ByteArray(size).also(source::nextBytes)

  fun encode(bytes: ByteArray): String = SealedBox.encode(bytes)

  fun decode(text: String): ByteArray = SealedBox.decode(text)

  fun sha256(bytes: ByteArray): ByteArray = MessageDigest.getInstance("SHA-256").digest(bytes)

  fun hex(bytes: ByteArray): String = bytes.joinToString("") { "%02x".format(it) }

  fun framed(vararg fields: Any): ByteArray {
    val bytes = ByteArrayOutputStream()
    val out = DataOutputStream(bytes)
    for (field in fields) {
      val raw = field as? ByteArray ?: field.toString().toByteArray()
      out.writeInt(raw.size)
      out.write(raw)
    }
    return bytes.toByteArray()
  }

  fun fingerprint(signer: ByteArray): String =
    "SHA256:" + Base64.encodeToString(sha256(framed("ssh-ed25519", signer)), Base64.NO_PADDING or Base64.NO_WRAP)

  fun encrypt(key: ByteArray, aad: String, plain: ByteArray): Sealed {
    val nonce = random(NONCE_BYTES)
    return Sealed(encode(nonce), encode(cipher(Cipher.ENCRYPT_MODE, key, nonce, aad.toByteArray()).doFinal(plain)))
  }

  fun decrypt(key: ByteArray, aad: String, box: JSONObject): ByteArray =
    cipher(Cipher.DECRYPT_MODE, key, decode(box.getString("nonce")), aad.toByteArray()).doFinal(decode(box.getString("ct")))

  fun open(agreer: ByteArray, box: JSONObject): ByteArray = SealedBox.open(box, agreer, SEAL_INFO)

  private fun cipher(mode: Int, key: ByteArray, nonce: ByteArray, aad: ByteArray): Cipher =
    Cipher.getInstance("AES/GCM/NoPadding").apply {
      init(mode, SecretKeySpec(key, "AES"), GCMParameterSpec(TAG_BITS, nonce))
      updateAAD(aad)
    }
}
