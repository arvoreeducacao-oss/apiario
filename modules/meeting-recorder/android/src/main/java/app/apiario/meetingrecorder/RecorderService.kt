package app.apiario.meetingrecorder

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioManager
import android.media.AudioRecordingConfiguration
import android.media.MediaRecorder
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.util.Log
import androidx.annotation.RequiresApi
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import java.io.File

@RequiresApi(Build.VERSION_CODES.Q)
class RecorderService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private var recorder: MediaRecorder? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var runStartedAt = 0L

  private val hearing = object : AudioManager.AudioRecordingCallback() {
    override fun onRecordingConfigChanged(configs: MutableList<AudioRecordingConfiguration>) {
      val status = RecorderHub.status ?: return
      val muted = configs.any { it.isClientSilenced }
      if (status.state == RecorderState.RECORDING && status.muted != muted) {
        RecorderHub.publish(status.copy(muted = muted))
        refreshNotification()
      }
    }
  }

  private val tick = object : Runnable {
    override fun run() {
      RecorderHub.tick()
      handler.postDelayed(this, TICK_MS)
    }
  }

  private val letGo = Runnable { leaveForeground() }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_START -> begin(intent)
      ACTION_PAUSE -> pause()
      ACTION_RESUME -> resume()
      ACTION_STOP -> finish(null)
      else -> if (recorder == null) stopSelf()
    }
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    if (recorder != null) finish(FAILURE_INTERRUPTED)
    settle()
    super.onDestroy()
  }

  private fun begin(intent: Intent) {
    val id = intent.getStringExtra(EXTRA_ID)
    val path = intent.getStringExtra(EXTRA_PATH)
    if (recorder != null || id == null || path == null) return
    settle()
    val now = System.currentTimeMillis()
    val status = RecorderStatus(
      id = id,
      mime = MIME,
      startedAt = now,
      state = RecorderState.RECORDING,
      recordedMs = 0,
      runningSince = now,
      muted = false,
      failure = null,
    )
    try {
      ServiceCompat.startForeground(
        this,
        NOTIFICATION_ID,
        notificationFor(status),
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE else 0,
      )
      recorder = newRecorder(File(path)).also { it.start() }
    } catch (error: Exception) {
      Log.e(TAG, "could not start recording", error)
      closeRecorder()
      RecorderHub.publish(status.copy(state = RecorderState.STOPPED, runningSince = null, failure = FAILURE_START))
      leaveForeground()
      return
    }
    runStartedAt = SystemClock.elapsedRealtime()
    stayAwake(MAX_RECORDING_MS)
    RecorderHub.readLevel = { recorder?.maxAmplitude ?: 0 }
    RecorderHub.publish(status)
    handler.postDelayed(tick, FIRST_TICK_MS)
  }

  private fun newRecorder(file: File): MediaRecorder {
    val created = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) MediaRecorder(this) else legacyRecorder()
    return created.apply {
      setAudioSource(MediaRecorder.AudioSource.MIC)
      setOutputFormat(MediaRecorder.OutputFormat.OGG)
      setAudioEncoder(MediaRecorder.AudioEncoder.OPUS)
      setAudioChannels(1)
      setAudioSamplingRate(SAMPLE_RATE)
      setAudioEncodingBitRate(BIT_RATE)
      setOutputFile(file)
      setOnErrorListener { _, what, extra ->
        Log.e(TAG, "recorder failed $what $extra")
        finish(FAILURE_INTERRUPTED)
      }
      prepare()
      registerAudioRecordingCallback(mainExecutor, hearing)
    }
  }

  @Suppress("DEPRECATION")
  private fun legacyRecorder() = MediaRecorder()

  private fun pause() {
    val status = RecorderHub.status ?: return
    val active = recorder ?: return
    if (status.state != RecorderState.RECORDING) return
    active.pause()
    handler.removeCallbacks(tick)
    RecorderHub.publish(
      status.copy(state = RecorderState.PAUSED, recordedMs = recordedMs(status), runningSince = null, muted = false),
    )
    RecorderHub.tick()
    refreshNotification()
  }

  private fun resume() {
    val status = RecorderHub.status ?: return
    val active = recorder ?: return
    if (status.state != RecorderState.PAUSED) return
    active.resume()
    runStartedAt = SystemClock.elapsedRealtime()
    RecorderHub.publish(status.copy(state = RecorderState.RECORDING, runningSince = System.currentTimeMillis()))
    handler.postDelayed(tick, TICK_MS)
    refreshNotification()
  }

  private fun finish(failure: String?) {
    val status = RecorderHub.status
    val active = recorder
    if (status == null || active == null) {
      leaveForeground()
      return
    }
    val total = recordedMs(status)
    val stopped = try {
      active.stop()
      true
    } catch (error: RuntimeException) {
      Log.e(TAG, "could not close the recording", error)
      false
    }
    closeRecorder()
    stayUntilDelivered()
    RecorderHub.publish(
      status.copy(
        state = RecorderState.STOPPED,
        recordedMs = total,
        runningSince = null,
        muted = false,
        failure = failure ?: if (stopped) null else FAILURE_INTERRUPTED,
      ),
    )
    refreshNotification()
  }

  private fun stayUntilDelivered() {
    stayAwake(DELIVERY_LIMIT_MS)
    RecorderHub.release = { handler.post(letGo) }
    handler.postDelayed(letGo, DELIVERY_LIMIT_MS)
    handler.postDelayed(tick, TICK_MS)
  }

  private fun stayAwake(limitMs: Long) {
    val previous = wakeLock
    wakeLock = getSystemService(PowerManager::class.java)
      .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "$packageName:meeting-recorder")
      .also { it.acquire(limitMs) }
    previous?.let { if (it.isHeld) it.release() }
  }

  private fun recordedMs(status: RecorderStatus): Long =
    if (status.state == RecorderState.RECORDING) {
      status.recordedMs + SystemClock.elapsedRealtime() - runStartedAt
    } else {
      status.recordedMs
    }

  private fun closeRecorder() {
    handler.removeCallbacks(tick)
    RecorderHub.readLevel = null
    recorder?.release()
    recorder = null
  }

  private fun settle() {
    handler.removeCallbacks(tick)
    handler.removeCallbacks(letGo)
    RecorderHub.release = null
    wakeLock?.let { if (it.isHeld) it.release() }
    wakeLock = null
  }

  private fun leaveForeground() {
    settle()
    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  private fun refreshNotification() {
    val status = RecorderHub.status ?: return
    getSystemService(NotificationManager::class.java).notify(NOTIFICATION_ID, notificationFor(status))
  }

  private fun notificationFor(status: RecorderStatus): Notification {
    val manager = getSystemService(NotificationManager::class.java)
    manager.createNotificationChannel(
      NotificationChannel(CHANNEL_ID, "Gravação de reunião", NotificationManager.IMPORTANCE_DEFAULT).apply {
        setShowBadge(false)
        setSound(null, null)
        enableVibration(false)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      },
    )
    val recording = status.state == RecorderState.RECORDING
    val builder = NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_meeting_recorder)
      .setColor(ACCENT)
      .setContentTitle(titleFor(status))
      .setContentText(textFor(status))
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setRequestPromotedOngoing(true)
      .setCategory(NotificationCompat.CATEGORY_SERVICE)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .setShowWhen(recording)
      .setUsesChronometer(recording)
      .setContentIntent(openApp())
    if (status.state == RecorderState.STOPPED) return builder.setProgress(0, 0, true).build()
    if (recording) {
      builder
        .setWhen((status.runningSince ?: System.currentTimeMillis()) - status.recordedMs)
        .addAction(0, "Pausar", actionIntent(ACTION_PAUSE, 1))
    } else {
      builder.addAction(0, "Continuar", actionIntent(ACTION_RESUME, 2))
    }
    return builder.addAction(0, "Parar", actionIntent(ACTION_STOP, 3)).build()
  }

  private fun titleFor(status: RecorderStatus): String = when (status.state) {
    RecorderState.RECORDING -> "Gravando reunião"
    RecorderState.PAUSED -> "Gravação pausada"
    RecorderState.STOPPED -> "Mandando a gravação"
  }

  private fun textFor(status: RecorderStatus): String = when {
    status.muted -> "O microfone está em uso por outro app."
    status.state == RecorderState.PAUSED -> "Nada é gravado até você continuar."
    status.state == RecorderState.STOPPED -> "Ela vai para o ZumZum. Pode guardar o celular."
    else -> "A gravação segue com a tela bloqueada."
  }

  private fun openApp(): PendingIntent? =
    packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

  private fun actionIntent(action: String, code: Int): PendingIntent =
    PendingIntent.getService(
      this,
      code,
      Intent(this, RecorderService::class.java).setAction(action),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

  companion object {
    private const val TAG = "MeetingRecorder"
    private const val CHANNEL_ID = "recording"
    private const val NOTIFICATION_ID = 7301
    private const val SAMPLE_RATE = 48_000
    private const val BIT_RATE = 32_000
    private const val FIRST_TICK_MS = 4_000L
    private const val TICK_MS = 20_000L
    private const val MAX_RECORDING_MS = 12 * 60 * 60 * 1000L
    private const val DELIVERY_LIMIT_MS = 10 * 60 * 1000L
    private const val ACCENT = 0xFFF08A43.toInt()
    private const val EXTRA_ID = "id"
    private const val EXTRA_PATH = "path"
    private const val ACTION_START = "app.apiario.recorder.START"
    const val ACTION_PAUSE = "app.apiario.recorder.PAUSE"
    const val ACTION_RESUME = "app.apiario.recorder.RESUME"
    const val ACTION_STOP = "app.apiario.recorder.STOP"
    const val FAILURE_START = "could-not-start"
    const val FAILURE_INTERRUPTED = "interrupted"
    const val MIME = "audio/ogg"

    fun start(context: Context, id: String, file: File) {
      ContextCompat.startForegroundService(
        context,
        Intent(context, RecorderService::class.java)
          .setAction(ACTION_START)
          .putExtra(EXTRA_ID, id)
          .putExtra(EXTRA_PATH, file.absolutePath),
      )
    }

    fun send(context: Context, action: String) {
      context.startService(Intent(context, RecorderService::class.java).setAction(action))
    }
  }
}
