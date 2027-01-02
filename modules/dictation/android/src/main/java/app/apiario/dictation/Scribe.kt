package app.apiario.dictation

import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.UUID
import org.json.JSONObject

private const val REACH_MS = 15_000
private const val PATIENCE_MS = 45_000

sealed interface Written {
  data class Text(val text: String) : Written
  data object Silence : Written
  data object SignedOut : Written
  data object Unavailable : Written
}

class Scribe(private val access: DictationAccess) {
  fun write(audio: File, heardMs: Long): Written = runCatching {
    val mark = UUID.randomUUID().toString()
    val connection = URL("${access.site.trimEnd('/')}/api/app/dictation").openConnection() as HttpURLConnection
    try {
      connection.run {
        requestMethod = "POST"
        doOutput = true
        instanceFollowRedirects = false
        connectTimeout = REACH_MS
        readTimeout = PATIENCE_MS
        setRequestProperty("Authorization", "Bearer ${access.token}")
        setRequestProperty("Content-Type", "multipart/form-data; boundary=$mark")
        outputStream.use { it.write(body(audio, heardMs, mark)) }
        when (responseCode) {
          200 -> Written.Text(JSONObject(inputStream.bufferedReader().readText()).getString("text").trim())
          401, 403 -> Written.SignedOut
          422 -> Written.Silence
          else -> Written.Unavailable
        }
      }
    } finally {
      connection.disconnect()
    }
  }.getOrDefault(Written.Unavailable)

  private fun body(audio: File, heardMs: Long, mark: String): ByteArray {
    val fields = listOf("ms" to heardMs.toString(), "language" to "pt").joinToString("") { (name, value) ->
      "--$mark\r\nContent-Disposition: form-data; name=\"$name\"\r\n\r\n$value\r\n"
    }
    val head = "--$mark\r\nContent-Disposition: form-data; name=\"audio\"; filename=\"dictation.m4a\"\r\nContent-Type: audio/mp4\r\n\r\n"
    return (fields + head).toByteArray() + audio.readBytes() + "\r\n--$mark--\r\n".toByteArray()
  }
}
