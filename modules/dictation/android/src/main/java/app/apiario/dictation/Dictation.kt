package app.apiario.dictation

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import androidx.annotation.StringRes
import java.util.concurrent.Executors
import kotlin.math.sin

private const val SHORTEST_MS = 400L
private const val BEAT_MS = 80L
private const val SAMPLE_MS = 900L

sealed interface Step {
  data object Idle : Step
  data object Listening : Step
  data object Writing : Step
  data class Told(@StringRes val text: Int, val again: Boolean = false, val isFinal: Boolean = false) : Step
}

fun clockOf(elapsedMs: Long): String {
  val seconds = elapsedMs / 1000
  return "%d:%02d".format(seconds / 60, seconds % 60)
}

class Dictation(
  private val context: Context,
  private val write: (String) -> Boolean,
  private val onStep: (Step) -> Unit,
  private val onBeat: (Long, Float) -> Unit,
) {
  private val main = Handler(Looper.getMainLooper())
  private val worker = Executors.newSingleThreadExecutor()
  private val ear = Ear(context)
  private var heardMs = 0L
  private var turn = 0
  private var demoStartedAt = 0L

  var isDemo = false
    private set

  var step: Step = Step.Idle
    private set(next) {
      field = next
      onStep(next)
    }

  val hasBarelyStarted: Boolean get() = step == Step.Listening && elapsedMs < SHORTEST_MS

  val canSendAgain: Boolean get() = (step as? Step.Told)?.again == true

  private val elapsedMs: Long
    get() = if (isDemo) SystemClock.elapsedRealtime() - demoStartedAt else ear.elapsedMs

  private val level: Float
    get() = if (isDemo) 0.35f + 0.25f * sin(elapsedMs / 200f) else ear.level

  private val beat = object : Runnable {
    override fun run() {
      if (step != Step.Listening) return
      onBeat(elapsedMs, level)
      main.postDelayed(this, BEAT_MS)
    }
  }

  fun start() {
    val isSignedIn = DictationStore.read(context) != null
    isDemo = !isSignedIn && DictationStore.isDemo(context)
    when {
      isDemo -> {
        demoStartedAt = SystemClock.elapsedRealtime()
        listen()
      }
      !isSignedIn -> tell(R.string.dictation_sign_in)
      !Ear.isAllowed(context) -> tell(R.string.dictation_microphone)
      !ear.open(onEnd = ::confirm) -> tell(R.string.dictation_busy)
      else -> listen()
    }
  }

  fun refuse(@StringRes text: Int) {
    step = Step.Told(text, isFinal = true)
  }

  fun confirm() {
    if (step != Step.Listening) return
    heardMs = if (isDemo) elapsedMs else ear.close()
    if (heardMs < SHORTEST_MS) leave() else send()
  }

  fun send() {
    val access = DictationStore.read(context)
    if (access == null && !isDemo) return tell(R.string.dictation_sign_in)
    turn += 1
    val mine = turn
    step = Step.Writing
    if (access == null) {
      val sample = Written.Text(context.getString(R.string.dictation_sample))
      main.postDelayed({ if (mine == turn) take(sample) }, SAMPLE_MS)
      return
    }
    worker.execute {
      val written = Scribe(access).write(ear.file, heardMs)
      main.post { if (mine == turn) take(written) }
    }
  }

  fun leave() {
    turn += 1
    ear.close()
    ear.forget()
    if (step != Step.Idle) step = Step.Idle
  }

  fun end() {
    leave()
    main.removeCallbacksAndMessages(null)
    worker.shutdownNow()
  }

  private fun listen() {
    step = Step.Listening
    main.post(beat)
  }

  private fun take(written: Written) {
    if (written == Written.Unavailable) {
      step = Step.Told(R.string.dictation_offline, again = true)
      return
    }
    ear.forget()
    when (written) {
      is Written.Text -> when {
        written.text.isEmpty() -> tell(R.string.dictation_silence)
        write(written.text) -> step = Step.Idle
        else -> tell(R.string.dictation_copied)
      }
      Written.Silence -> tell(R.string.dictation_silence)
      Written.SignedOut -> tell(R.string.dictation_signed_out)
      Written.Unavailable -> Unit
    }
  }

  private fun tell(@StringRes text: Int) {
    step = Step.Told(text)
  }
}
