package app.apiario.replies.calls

import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import okio.ByteString
import org.json.JSONException
import org.json.JSONObject
import java.util.concurrent.TimeUnit

private const val OPENS_IN_S = 10L
private const val LOOKS_EVERY_S = 5L
private const val RETURNS_FOR_MS = 20_000L
private const val RETURNS_AFTER_MS = 700L
private const val LONGEST_SHOWN = 32_000
private const val DONE = 1000
private val REFUSALS = setOf(401, 403, 404, 409, 410)

private val road = OkHttpClient.Builder()
  .connectTimeout(OPENS_IN_S, TimeUnit.SECONDS)
  .readTimeout(0, TimeUnit.SECONDS)
  .pingInterval(LOOKS_EVERY_S, TimeUnit.SECONDS)
  .followRedirects(false)
  .build()

internal class SocketLine private constructor(
  private val request: Request,
  @Volatile private var muted: Boolean,
  private val onNews: (LineNews) -> Unit,
) : ToolLine {
  private val main = Handler(Looper.getMainLooper())
  private val voice = CallSound(::say)
  private var socket: WebSocket? = null
  private var lostAt = SystemClock.elapsedRealtime()
  private var isIn = false
  private var isAnswered = false
  private var isOver = false

  @Volatile
  private var mouth: WebSocket? = null

  init {
    connect()
    voice.start()
  }

  override fun mute(muted: Boolean) {
    this.muted = muted
    tell(JSONObject().put("type", "muted").put("on", muted))
  }

  override fun send(message: JSONObject) = tell(JSONObject().put("type", "page").put("message", message))

  override fun hangUp() {
    isOver = true
    mouth = null
    main.removeCallbacksAndMessages(null)
    voice.stop()
    socket?.close(DONE, null)
    socket = null
  }

  private fun connect() {
    socket = road.newWebSocket(request, Ear())
  }

  private fun say(sound: ByteString) {
    if (!muted) mouth?.send(sound)
  }

  private fun tell(message: JSONObject) {
    if (isIn) socket?.send(message.toString())
  }

  private fun entered() {
    isIn = true
    tell(JSONObject().put("type", "muted").put("on", muted))
  }

  private fun heed(message: JSONObject, size: Int) {
    when (message.optString("type")) {
      "answered" -> {
        mouth = socket
        onNews(if (isAnswered) LineNews.Back else LineNews.Connected(null))
        isAnswered = true
      }
      "show" -> message.optJSONObject("shown")?.takeIf { size <= LONGEST_SHOWN }?.let { onNews(LineNews.Shown(it)) }
      "end" -> close(farewell())
    }
  }

  private fun lost(status: Int?) {
    mouth = null
    socket = null
    if (isIn) lostAt = SystemClock.elapsedRealtime()
    isIn = false
    when {
      status in REFUSALS -> close(if (isAnswered) LineNews.End.HUNG_UP else LineNews.End.FAILED, status)
      SystemClock.elapsedRealtime() - lostAt > RETURNS_FOR_MS -> close(LineNews.End.FAILED, status)
      else -> {
        if (isAnswered) onNews(LineNews.Returning)
        main.postDelayed({ connect() }, RETURNS_AFTER_MS)
      }
    }
  }

  private fun farewell() = if (isAnswered) LineNews.End.HUNG_UP else LineNews.End.UNANSWERED

  private fun close(end: LineNews.End, code: Int? = null) {
    hangUp()
    onNews(LineNews.Closed(end, code))
  }

  private inner class Ear : WebSocketListener() {
    override fun onOpen(webSocket: WebSocket, response: Response) = onMain(webSocket, ::entered)

    override fun onMessage(webSocket: WebSocket, bytes: ByteString) = voice.play(bytes)

    override fun onMessage(webSocket: WebSocket, text: String) {
      val message = try {
        JSONObject(text)
      } catch (_: JSONException) {
        return
      }
      if (message.optString("type") == "quiet") voice.quiet() else onMain(webSocket) { heed(message, text.length) }
    }

    override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
      webSocket.close(DONE, null)
      onMain(webSocket) { if (code == DONE) close(farewell()) else lost(null) }
    }

    override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
      val status = response?.code
      onMain(webSocket) { lost(status) }
    }

    private fun onMain(from: WebSocket, work: () -> Unit) {
      main.post { if (!isOver && from === socket) work() }
    }
  }

  companion object {
    fun open(url: String, token: String, muted: Boolean, onNews: (LineNews) -> Unit): SocketLine? {
      val address = url.takeIf { it.startsWith("wss://") }?.replaceFirst("wss", "https")?.toHttpUrlOrNull() ?: return null
      val request = Request.Builder().url(address).header("Authorization", "Bearer $token").build()
      return SocketLine(request, muted, onNews)
    }
  }
}
