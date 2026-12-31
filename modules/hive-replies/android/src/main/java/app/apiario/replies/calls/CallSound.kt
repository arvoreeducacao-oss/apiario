package app.apiario.replies.calls

import android.annotation.SuppressLint
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.AudioTrack
import android.media.MediaRecorder
import okio.ByteString
import okio.ByteString.Companion.toByteString
import java.util.concurrent.LinkedBlockingQueue
import kotlin.concurrent.thread

private const val SAID_RATE = 16_000
private const val HEARD_RATE = 24_000
private const val SAID_PIECE = 3200
private const val HEARD_PIECE = 1920
private const val HEARD_AHEAD = HEARD_PIECE * 5
private const val AGAIN_AFTER_MS = 500L

internal class CallSound(private val onSaid: (ByteString) -> Unit) {
  private class Heard(val turn: Int, val sound: ByteArray)

  private val waiting = LinkedBlockingQueue<Heard>()

  @Volatile
  private var turn = 0

  @Volatile
  private var isOn = false
  private var threads: List<Thread> = emptyList()

  fun start() {
    if (isOn) return
    isOn = true
    threads = listOf(
      thread(name = "call-microphone") { whileOn(::listen) },
      thread(name = "call-speaker") { whileOn(::speak) },
    )
  }

  fun stop() {
    isOn = false
    threads.forEach(Thread::interrupt)
    threads = emptyList()
    waiting.clear()
  }

  fun play(sound: ByteString) {
    waiting.add(Heard(turn, sound.substring(0, sound.size - sound.size % 2).toByteArray()))
  }

  fun quiet() {
    turn += 1
    waiting.clear()
  }

  private fun whileOn(work: () -> Unit) {
    try {
      while (isOn) {
        runCatching(work).onFailure { if (it is InterruptedException) throw it }
        if (isOn) Thread.sleep(AGAIN_AFTER_MS)
      }
    } catch (_: InterruptedException) {
      return
    }
  }

  @SuppressLint("MissingPermission")
  private fun listen() {
    val room = AudioRecord.getMinBufferSize(SAID_RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
    val microphone = AudioRecord(
      MediaRecorder.AudioSource.VOICE_COMMUNICATION,
      SAID_RATE,
      AudioFormat.CHANNEL_IN_MONO,
      AudioFormat.ENCODING_PCM_16BIT,
      maxOf(room, SAID_PIECE * 2),
    )
    try {
      microphone.startRecording()
      val piece = ByteArray(SAID_PIECE)
      var filled = 0
      while (isOn) {
        val read = microphone.read(piece, filled, piece.size - filled)
        if (read < 0) return
        filled += read
        if (filled == piece.size) {
          if (isOn) onSaid(piece.toByteString())
          filled = 0
        }
      }
    } finally {
      microphone.release()
    }
  }

  private fun speak() {
    val speaker = newSpeaker()
    try {
      speaker.play()
      while (isOn) {
        val heard = waiting.take()
        if (!say(speaker, heard)) return
      }
    } finally {
      speaker.release()
    }
  }

  private fun say(speaker: AudioTrack, heard: Heard): Boolean {
    var at = 0
    while (isOn && at < heard.sound.size) {
      if (heard.turn != turn) {
        speaker.pause()
        speaker.flush()
        speaker.play()
        return true
      }
      val written = speaker.write(heard.sound, at, minOf(HEARD_PIECE, heard.sound.size - at))
      if (written <= 0) return false
      at += written
    }
    return true
  }

  private fun newSpeaker(): AudioTrack {
    val room = AudioTrack.getMinBufferSize(HEARD_RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT)
    return AudioTrack.Builder()
      .setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
          .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
          .build(),
      )
      .setAudioFormat(
        AudioFormat.Builder()
          .setSampleRate(HEARD_RATE)
          .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
          .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
          .build(),
      )
      .setBufferSizeInBytes(maxOf(room, HEARD_AHEAD))
      .setTransferMode(AudioTrack.MODE_STREAM)
      .build()
  }
}
