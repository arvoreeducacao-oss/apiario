package app.apiario.replies

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.RemoteInput
import java.util.concurrent.Executors

private const val CONFIRM_TRIES = 4
private const val CONFIRM_WAIT_MS = 600L

internal class AnswerReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val asked = runCatching { AskedQuestion.fromJson(intent.getStringExtra(EXTRA_ASKED).orEmpty()) }.getOrNull() ?: return
    val answer = answerOf(intent, asked.question)
    if (answer == null) {
      QuestionNotice.ask(context, asked)
      return
    }
    val shown = QuestionNotice.short(answer)
    val pending = goAsync()
    worker.execute {
      try {
        if (!waitForUnlock(context)) {
          QuestionNotice.ask(context, asked, "Desbloqueie o celular para responder.")
          return@execute
        }
        QuestionNotice.tell(context, asked, "Enviando: $shown", leaves = false)
        when (send(context, asked, answer)) {
          Sent.DONE -> {
            QuestionNotice.tell(context, asked, "Resposta enviada: $shown", leaves = true)
            asked.forget(context)
          }
          Sent.CLOSED -> {
            QuestionNotice.tell(context, asked, "Essa pergunta já foi respondida.", leaves = true)
            asked.forget(context)
          }
          Sent.FAILED -> QuestionNotice.ask(context, asked, "A resposta não foi enviada. Tente de novo.")
        }
      } finally {
        pending.finish()
      }
    }
  }

  private fun answerOf(intent: Intent, question: Question): String? {
    if (intent.hasExtra(EXTRA_OPTION)) return question.options.getOrNull(intent.getIntExtra(EXTRA_OPTION, -1))
    val written = RemoteInput.getResultsFromIntent(intent)?.getCharSequence(WRITTEN)?.toString()?.trim().orEmpty()
    if (written.isEmpty()) return null
    val numbered = if (QuestionNotice.isListed(question.options)) written.toIntOrNull() else null
    return question.options.find { QuestionNotice.short(it) == written }
      ?: numbered?.let { question.options.getOrNull(it - 1) }
      ?: written
  }

  private enum class Sent { DONE, CLOSED, FAILED }

  private fun send(context: Context, asked: AskedQuestion, answer: String): Sent =
    try {
      val identity = IdentityStore.read(context)?.takeIf { it.host == asked.notice.host }
      if (identity == null) Sent.FAILED else send(context, HiveDevice(identity), asked, answer)
    } catch (_: Exception) {
      Sent.FAILED
    }

  private fun send(context: Context, device: HiveDevice, asked: AskedQuestion, answer: String): Sent {
    val seat = device.seat(asked.notice.seat)
    if (!asked.question.isAlert && device.openQuestion(seat)?.id != asked.question.id) return Sent.CLOSED
    val intent = device.answer(seat, asked.question, answer, IdentityStore.nextSeq(context))
    repeat(CONFIRM_TRIES) {
      Thread.sleep(CONFIRM_WAIT_MS)
      runCatching { device.settled(seat, intent) }.getOrNull()?.let { return if (it.ok) Sent.DONE else Sent.FAILED }
    }
    return Sent.DONE
  }

  private companion object {
    val worker = Executors.newSingleThreadExecutor()
  }
}
