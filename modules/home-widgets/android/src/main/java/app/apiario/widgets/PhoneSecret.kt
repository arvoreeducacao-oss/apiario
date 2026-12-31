package app.apiario.widgets

import android.content.Context
import android.content.SharedPreferences
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

private const val KEPT = "identity"
private const val KEYSTORE = "AndroidKeyStore"
private const val CIPHER = "AES/GCM/NoPadding"
private const val NONCE_BYTES = 12
private const val TAG_BITS = 128

class PhoneSecret(private val name: String) {
  @Synchronized
  fun read(context: Context): String? {
    val kept = store(context).getString(KEPT, null) ?: return null
    return runCatching {
      val bytes = Base64.decode(kept, Base64.NO_WRAP)
      val cipher = Cipher.getInstance(CIPHER)
      cipher.init(Cipher.DECRYPT_MODE, deviceKey(), GCMParameterSpec(TAG_BITS, bytes, 0, NONCE_BYTES))
      String(cipher.doFinal(bytes, NONCE_BYTES, bytes.size - NONCE_BYTES))
    }.getOrNull()
  }

  @Synchronized
  fun save(context: Context, value: String) {
    val cipher = Cipher.getInstance(CIPHER)
    cipher.init(Cipher.ENCRYPT_MODE, deviceKey())
    val bytes = cipher.iv + cipher.doFinal(value.toByteArray())
    store(context).edit().putString(KEPT, Base64.encodeToString(bytes, Base64.NO_WRAP)).commit()
  }

  @Synchronized
  fun clear(context: Context) {
    store(context).edit().clear().commit()
  }

  private fun deviceKey(): SecretKey {
    val keys = KeyStore.getInstance(KEYSTORE).apply { load(null) }
    (keys.getKey(name, null) as? SecretKey)?.let { return it }
    val spec = KeyGenParameterSpec.Builder(name, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setKeySize(256)
      .build()
    return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE).run {
      init(spec)
      generateKey()
    }
  }

  private fun store(context: Context): SharedPreferences = context.getSharedPreferences(name, Context.MODE_PRIVATE)
}
