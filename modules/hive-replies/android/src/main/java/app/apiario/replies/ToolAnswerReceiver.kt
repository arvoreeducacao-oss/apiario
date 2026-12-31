package app.apiario.replies

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.RemoteInput
import app.apiario.widgets.NoticeInbox
import java.util.concurrent.Executors

private const val LONGEST_QUOTE = 160

internal class ToolAnswerReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val notice = runCatching { ToolNotice.fromJson(intent.getStringExtra(EXTRA_NOTICE).orEmpty()) }.getOrNull() ?: return
    val action = notice.actions.find { it.id == intent.getStringExtra(EXTRA_ACTION) } ?: return
    val text = RemoteInput.getResultsFromIntent(intent)?.getCharSequence(WRITTEN)?.toString()?.trim()
    if (action.writes && text.isNullOrEmpty()) {
      ToolNoticeCard.show(context, notice)
      return
    }
    val pending = goAsync()
    worker.execute {
      try {
        answer(context, notice, action, text)
      } finally {
        pending.finish()
      }
    }
  }

  private fun answer(context: Context, notice: ToolNotice, action: ToolAction, text: String?) {
    if (!waitForUnlock(context)) {
      ToolNoticeCard.show(context, notice, "Desbloqueie o celular para responder.")
      return
    }
    val quote = text?.clip(LONGEST_QUOTE)
    if (quote != null) ToolNoticeCard.tell(context, notice, "Enviando: $quote", leaves = false)
    when (ToolNoticeRoad.answer(notice, action, text)) {
      ToolAnswered.DONE -> {
        ToolNoticeCard.idsOf(context, notice).forEach { NoticeInbox.forget(context, it) }
        if (quote == null) {
          ToolNoticeCard.leave(context, notice)
        } else {
          ToolNoticeCard.tell(context, notice, "Enviada: $quote", leaves = true)
        }
      }
      ToolAnswered.REFUSED -> ToolNoticeCard.show(context, notice, refused(action, quote))
      ToolAnswered.UNSURE -> ToolNoticeCard.show(context, notice, unsure(action, quote), answerable = false)
    }
  }

  private fun refused(action: ToolAction, quote: String?): String =
    if (quote == null) {
      "“${action.label}” não funcionou. Tente de novo ou toque para abrir."
    } else {
      "Não foi enviada: “$quote”. Tente de novo ou toque para abrir."
    }

  private fun unsure(action: ToolAction, quote: String?): String =
    if (quote == null) {
      "Não deu para confirmar “${action.label}”. Toque para conferir."
    } else {
      "Não deu para confirmar o envio: “$quote”. Toque para conferir antes de mandar de novo."
    }

  private companion object {
    val worker = Executors.newSingleThreadExecutor()
  }
}
