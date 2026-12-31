package app.apiario.meetingrecorder

import android.os.Bundle

enum class RecorderState(val value: String) {
  RECORDING("recording"),
  PAUSED("paused"),
  STOPPED("stopped"),
}

data class RecorderStatus(
  val id: String,
  val mime: String,
  val startedAt: Long,
  val state: RecorderState,
  val recordedMs: Long,
  val runningSince: Long?,
  val muted: Boolean,
  val failure: String?,
) {
  fun toBundle() = Bundle().apply {
    putString("id", id)
    putString("mime", mime)
    putDouble("startedAt", startedAt.toDouble())
    putString("state", state.value)
    putDouble("recordedMs", recordedMs.toDouble())
    if (runningSince == null) putString("runningSince", null) else putDouble("runningSince", runningSince.toDouble())
    putBoolean("muted", muted)
    putString("failure", failure)
  }
}

object RecorderHub {
  @Volatile
  var status: RecorderStatus? = null
    private set

  @Volatile
  var onChange: ((RecorderStatus) -> Unit)? = null

  @Volatile
  var onTick: ((RecorderStatus) -> Unit)? = null

  @Volatile
  var readLevel: (() -> Int)? = null

  @Volatile
  var release: (() -> Unit)? = null

  fun publish(next: RecorderStatus) {
    status = next
    onChange?.invoke(next)
  }

  fun tick() {
    status?.let { onTick?.invoke(it) }
  }
}
