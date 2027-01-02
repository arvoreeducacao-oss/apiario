package app.apiario.dictation

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaRecorder
import android.os.Build
import android.os.SystemClock
import androidx.core.content.ContextCompat
import java.io.File
import kotlin.math.log10

private const val LONGEST_MS = 5 * 60 * 1000
private const val SAMPLE_RATE = 16_000
private const val BIT_RATE = 32_000
private const val QUIETEST_DB = -50.0
private const val FULL_SCALE = 32_767.0

class Ear(private val context: Context) {
  val file = File(context.cacheDir, "dictation.m4a")

  private val audio = context.getSystemService(AudioManager::class.java)
  private var recorder: MediaRecorder? = null
  private var focus: AudioFocusRequest? = null
  private var openedAt = 0L

  val elapsedMs: Long get() = if (recorder == null) 0 else SystemClock.elapsedRealtime() - openedAt

  val level: Float
    get() {
      val loudest = recorder?.maxAmplitude?.takeIf { it > 0 } ?: return 0f
      val power = (20 * log10(loudest / FULL_SCALE)).coerceAtLeast(QUIETEST_DB)
      return (1 - power / QUIETEST_DB).toFloat()
    }

  fun open(onEnd: () -> Unit): Boolean {
    forget()
    val opened = runCatching(::newRecorder).getOrNull() ?: return false
    return runCatching {
      opened.run {
        setAudioSource(MediaRecorder.AudioSource.MIC)
        setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
        setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
        setAudioChannels(1)
        setAudioSamplingRate(SAMPLE_RATE)
        setAudioEncodingBitRate(BIT_RATE)
        setMaxDuration(LONGEST_MS)
        setOutputFile(file.path)
        setOnInfoListener { _, what, _ -> if (what == MediaRecorder.MEDIA_RECORDER_INFO_MAX_DURATION_REACHED) onEnd() }
        setOnErrorListener { _, _, _ -> onEnd() }
        prepare()
        quietOthers()
        start()
      }
      recorder = opened
      openedAt = SystemClock.elapsedRealtime()
    }.onFailure {
      opened.release()
      letOthersPlay()
      forget()
    }.isSuccess
  }

  fun close(): Long {
    val heard = elapsedMs
    val open = recorder ?: return 0
    recorder = null
    val kept = runCatching { open.stop() }.isSuccess
    open.release()
    letOthersPlay()
    return if (kept) heard else 0
  }

  fun forget() {
    file.delete()
  }

  private fun quietOthers() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val speech = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ASSISTANT)
      .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
      .build()
    focus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE)
      .setAudioAttributes(speech)
      .build()
      .also { audio.requestAudioFocus(it) }
  }

  private fun letOthersPlay() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) focus?.let { audio.abandonAudioFocusRequest(it) }
    focus = null
  }

  @Suppress("DEPRECATION")
  private fun newRecorder() =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) MediaRecorder(context) else MediaRecorder()

  companion object {
    fun isAllowed(context: Context): Boolean =
      ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
  }
}
