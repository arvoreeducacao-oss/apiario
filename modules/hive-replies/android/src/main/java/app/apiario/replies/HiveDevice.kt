package app.apiario.replies

import com.google.crypto.tink.subtle.Ed25519Sign
import com.google.crypto.tink.subtle.X25519
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.util.concurrent.TimeUnit

private const val CLIENT = "1"
private const val EVENTS_READ = 80
private const val OFF_THE_CLOCK = "off the clock"
private val JSON_TYPE = "application/json".toMediaType()
private val SEAT_ID = Regex("^[A-Za-z0-9._-]{1,120}$")
private val CALL_ID = Regex("^[a-z0-9-]{6,40}$")

internal class HiveRefusal(val status: Int, message: String) : IOException(message)

internal class Seat(val id: String, val title: String, val keyId: String, val keys: Map<String, ByteArray>, val lastSeq: Long)

internal class Question(val id: String, val text: String, val options: List<String>, val answerable: Boolean) {
  val isAlert: Boolean
    get() = isAlert(id)

  companion object {
    private const val BUZZ = "buzz:"
    private const val CALL = "call:"

    fun isAlert(id: String): Boolean = id.startsWith(BUZZ) || id.startsWith(CALL)

    fun callOf(id: String): String? = if (id.startsWith(CALL)) id.substringAfterLast(':') else null
  }
}

internal class Settled(val ok: Boolean)

internal object HiveHttp {
  private val client = OkHttpClient.Builder()
    .callTimeout(5, TimeUnit.SECONDS)
    .followRedirects(false)
    .build()

  private val patient = client.newBuilder()
    .callTimeout(20, TimeUnit.SECONDS)
    .readTimeout(20, TimeUnit.SECONDS)
    .build()

  fun send(
    url: String,
    method: String,
    headers: Map<String, String>,
    body: String,
    patiently: Boolean = false,
  ): Pair<Int, JSONObject> {
    val request = Request.Builder().url(url).method(method, if (method == "GET") null else body.toRequestBody(JSON_TYPE))
    headers.forEach { (name, value) -> request.header(name, value) }
    (if (patiently) patient else client).newCall(request.build()).execute().use { response ->
      val text = response.body?.string().orEmpty()
      return response.code to (runCatching { JSONObject(text) }.getOrNull() ?: JSONObject())
    }
  }
}

internal class HiveDevice(
  private val identity: Identity,
  private val base: String = "https://${identity.host}/sync",
) {
  private val signer = Ed25519Sign(identity.signer)
  private val fingerprint = HiveCrypto.fingerprint(Ed25519Sign.KeyPair.newKeyPairFromSeed(identity.signer).publicKey)
  private var clockOffset = 0L

  fun seat(id: String): Seat {
    if (!SEAT_ID.matches(id)) throw HiveRefusal(400, "that is not a chat")
    val view = call("GET", "/seats/$id")
    val wraps = view.optJSONObject("wraps") ?: JSONObject()
    val keys = wraps.keys().asSequence().mapNotNull { keyId ->
      runCatching { keyId to HiveCrypto.open(identity.agreer, wraps.getJSONObject(keyId)) }.getOrNull()
    }.toMap()
    return Seat(id, titleOf(id, view, keys), view.getString("keyId"), keys, view.optLong("lastSeq"))
  }

  fun openQuestion(seat: Seat): Question? {
    var open: JSONObject? = null
    for ((_, event) in events(seat, maxOf(0, seat.lastSeq - EVENTS_READ))) {
      when (event.optString("type")) {
        "question" -> open = event
        "question-closed" -> if (open?.optString("id") == event.optString("id")) open = null
      }
    }
    return open?.let(::questionOf)
  }

  fun lastBuzz(seat: Seat, notice: String): Question? =
    events(seat, maxOf(0, seat.lastSeq - EVENTS_READ))
      .map { (_, event) -> event }
      .lastOrNull { it.optString("type") == "buzz" && it.optString("text").isNotBlank() }
      ?.let { Question(notice, it.getString("text"), textsOf(it.optJSONArray("answers")), answerable = true) }

  fun line(seat: Seat, notice: String, call: String): Question? {
    if (!CALL_ID.matches(call)) throw HiveRefusal(400, "that is not a call")
    val held = call("GET", "/seats/${seat.id}/calls/$call")
    val entry = held.getJSONObject("event")
    val keyId = entry.getString("keyId")
    val key = seat.keys[keyId] ?: HiveCrypto.open(identity.agreer, held.getJSONObject("wrap"))
    val event = JSONObject(String(HiveCrypto.decrypt(key, "${seat.id}|events|${entry.getLong("seq")}|$keyId", entry)))
    return event.optString("text").takeIf { it.isNotBlank() }
      ?.let { Question(notice, it, textsOf(event.optJSONArray("answers")), answerable = true) }
  }

  fun answer(seat: Seat, question: Question, value: String, seq: Long): Long {
    val key = seat.keys[seat.keyId] ?: throw HiveRefusal(403, "this phone holds no key for that chat")
    val intent = if (question.isAlert) {
      JSONObject().put("type", "say").put("text", value).putOpt("call", Question.callOf(question.id))
    } else {
      JSONObject()
        .put("type", "answer")
        .put("id", question.id)
        .put("answers", JSONObject().put(question.text, value))
    }
    val box = HiveCrypto.encrypt(key, "${seat.id}|intents|$fingerprint:$seq|${seat.keyId}", intent.toString().toByteArray())
    val signature = signer.sign(
      HiveCrypto.framed("hive-entry-v1", seat.id, "intents", seq, seat.keyId, box.nonce, box.ct, fingerprint),
    )
    val entry = JSONObject()
      .put("seat", seat.id)
      .put("lane", "intents")
      .put("seq", seq)
      .put("keyId", seat.keyId)
      .put("nonce", box.nonce)
      .put("ct", box.ct)
      .put("by", fingerprint)
      .put("sig", HiveCrypto.encode(signature))
    return call("POST", "/seats/${seat.id}/intents", entry).getLong("n")
  }

  fun settled(seat: Seat, intent: Long): Settled? =
    events(seat, seat.lastSeq)
      .map { (_, event) -> event }
      .find { it.optString("type") == "intent-done" && it.optLong("n") == intent }
      ?.let { Settled(it.optBoolean("ok")) }

  fun leave() {
    call("POST", "/roster/revoke", JSONObject().put("fingerprint", fingerprint))
  }

  private fun titleOf(id: String, view: JSONObject, keys: Map<String, ByteArray>): String =
    runCatching {
      val box = view.getJSONObject("title")
      val keyId = box.getString("keyId")
      String(HiveCrypto.decrypt(keys.getValue(keyId), "$id|title|0|$keyId", box))
    }.getOrDefault("").ifBlank { id }

  private fun questionOf(event: JSONObject): Question? {
    val questions = event.optJSONArray("questions") ?: return null
    val first = questions.optJSONObject(0) ?: return null
    val options = (first.optJSONArray("options") ?: JSONArray()).let { list ->
      (0 until list.length()).map { list.getJSONObject(it).optString("label") }.filter { it.isNotBlank() }
    }
    return Question(
      id = event.getString("id"),
      text = first.getString("question"),
      options = options,
      answerable = questions.length() == 1 && !first.optBoolean("multiSelect"),
    )
  }

  private fun textsOf(list: JSONArray?): List<String> =
    if (list == null) emptyList() else (0 until list.length()).map { list.optString(it) }.filter { it.isNotBlank() }

  private fun events(seat: Seat, from: Long): List<Pair<Long, JSONObject>> {
    val list = call("GET", "/seats/${seat.id}/events?from=$from").optJSONArray("events") ?: return emptyList()
    return (0 until list.length()).mapNotNull { index ->
      val entry = list.getJSONObject(index)
      val seq = entry.getLong("seq")
      val keyId = entry.getString("keyId")
      runCatching {
        val key = seat.keys.getValue(keyId)
        seq to JSONObject(String(HiveCrypto.decrypt(key, "${seat.id}|events|$seq|$keyId", entry)))
      }.getOrNull()
    }
  }

  private fun call(method: String, path: String, payload: JSONObject? = null, again: Boolean = true): JSONObject {
    val body = payload?.toString().orEmpty()
    val at = (System.currentTimeMillis() + clockOffset).toString()
    val nonce = HiveCrypto.hex(HiveCrypto.random(16))
    val digest = HiveCrypto.framed(
      "hive-request-v1", method, path, HiveCrypto.hex(HiveCrypto.sha256(body.toByteArray())), at, nonce, identity.audience,
    )
    val headers = mapOf(
      "x-hive-key" to fingerprint,
      "x-hive-at" to at,
      "x-hive-nonce" to nonce,
      "x-hive-signature" to HiveCrypto.encode(signer.sign(digest)),
      "x-hive-client" to CLIENT,
    )
    val (status, answer) = HiveHttp.send("$base$path", method, headers, body)
    if (status == 401 && again && answer.optString("error") == OFF_THE_CLOCK && answer.has("serverAt")) {
      clockOffset = answer.getLong("serverAt") - System.currentTimeMillis()
      return call(method, path, payload, again = false)
    }
    if (status !in 200..299) throw HiveRefusal(status, answer.optString("error"))
    return answer
  }

  companion object {
    fun pair(host: String, code: String, name: String, base: String = "https://$host/sync"): Identity {
      val signer = Ed25519Sign.KeyPair.newKeyPair()
      val agreer = X25519.generatePrivateKey()
      val asked = JSONObject()
        .put("code", code)
        .put("name", name)
        .put("signer", HiveCrypto.encode(signer.publicKey))
        .put("agreer", HiveCrypto.encode(X25519.publicFromPrivate(agreer)))
        .put("client", CLIENT.toInt())
      val (status, answer) = HiveHttp.send("$base/pair", "POST", emptyMap(), asked.toString())
      if (status !in 200..299 || !answer.optBoolean("paired")) throw HiveRefusal(status, answer.optString("error"))
      return Identity(host, answer.getString("fingerprint"), signer.privateKey, agreer)
    }
  }
}
