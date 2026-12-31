package app.apiario.meetingrecorder

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.RandomAccessFile

private const val FULL_SCALE = 32_767.0

class RecorderUnsupported : CodedException("ERR_RECORDER_UNSUPPORTED", "Recording needs Android 10 or newer", null)

class RecorderNotAllowed : CodedException("ERR_RECORDER_NOT_ALLOWED", "The microphone permission is missing", null)

class RecorderBusy : CodedException("ERR_RECORDER_BUSY", "Another recording is running", null)

class MeetingRecorderModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("MeetingRecorder")

    Events("onChange", "onTick")

    OnCreate {
      RecorderHub.onChange = { sendEvent("onChange", it.toBundle()) }
      RecorderHub.onTick = { sendEvent("onTick", it.toBundle()) }
    }

    OnDestroy {
      RecorderHub.onChange = null
      RecorderHub.onTick = null
    }

    Function("isSupported") { Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q }

    Function("status") { RecorderHub.status?.toBundle() }

    Function("level") { (RecorderHub.readLevel?.invoke() ?: 0) / FULL_SCALE }

    AsyncFunction("start") { id: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) throw RecorderUnsupported()
      if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
        throw RecorderNotAllowed()
      }
      if (RecorderHub.status?.state.let { it == RecorderState.RECORDING || it == RecorderState.PAUSED }) throw RecorderBusy()
      RecorderService.start(context, id, recordingFile(id))
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("pause") { send(RecorderService.ACTION_PAUSE) }.runOnQueue(Queues.MAIN)

    AsyncFunction("resume") { send(RecorderService.ACTION_RESUME) }.runOnQueue(Queues.MAIN)

    AsyncFunction("stop") { send(RecorderService.ACTION_STOP) }.runOnQueue(Queues.MAIN)

    AsyncFunction("release") { RecorderHub.release?.invoke() }.runOnQueue(Queues.MAIN)

    AsyncFunction("read") { id: String, offset: Long, length: Int ->
      val file = recordingFile(id)
      if (!file.exists()) return@AsyncFunction ByteArray(0)
      RandomAccessFile(file, "r").use { source ->
        val size = (source.length() - offset).coerceIn(0, length.toLong()).toInt()
        ByteArray(size).also {
          source.seek(offset)
          source.readFully(it)
        }
      }
    }

    AsyncFunction("remove") { id: String -> recordingFile(id).delete() }
  }

  private fun send(action: String) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && RecorderHub.readLevel != null) {
      RecorderService.send(context, action)
    }
  }

  private fun recordingFile(id: String): File {
    require(id.matches(Regex("[A-Za-z0-9-]{1,64}"))) { "invalid recording id" }
    return File(File(context.filesDir, "recordings").apply { mkdirs() }, "$id.ogg")
  }
}
