package app.apiario.replies

import android.annotation.SuppressLint
import android.app.Notification
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.RemoteInput
import androidx.core.os.bundleOf
import app.apiario.widgets.NoticeInbox
import app.apiario.widgets.openIntent

internal const val EXTRA_ASKED = "asked"
internal const val EXTRA_OPTION = "option"
internal const val WRITTEN = "written"

private const val CHANNEL = "hive"
private const val TAG = "question:"
private const val EXTRA_SEAT = "app.apiario.seat"
private const val MOST_BUTTONS = 3
private const val SHORT_LABEL = 16
private const val LONGEST_QUESTION = 320
private const val LONGEST_OPTION = 90
private val RECOMMENDED = Regex("""\s*\((recommended|recomendad[oa])\)""", RegexOption.IGNORE_CASE)

internal object QuestionNotice {
  fun canShow(context: Context): Boolean = canShowNotice(context, CHANNEL)

  fun ask(context: Context, asked: AskedQuestion, problem: String? = null) {
    val options = asked.question.options
    val listed = isListed(options)
    val text = buildString {
      problem?.let { append(it).append("\n\n") }
      append(asked.question.text.clip(LONGEST_QUESTION))
      if (listed && asked.question.answerable) {
        options.forEachIndexed { index, option ->
          append(if (index == 0) "\n\n" else "\n").append(index + 1).append(". ").append(option.replace(RECOMMENDED, " (recomendada)").clip(LONGEST_OPTION))
        }
      }
    }
    val notice = plain(context, asked, text)
      .setContentText(problem ?: asked.question.text)
      .setCategory(NotificationCompat.CATEGORY_MESSAGE)
    if (asked.question.answerable) {
      if (options.size <= MOST_BUTTONS) {
        options.forEachIndexed { index, option ->
          notice.addAction(optionAction(context, asked, index, if (listed) "Opção ${index + 1}" else short(option)))
        }
      }
      if (options.size != MOST_BUTTONS) notice.addAction(writeAction(context, asked))
    }
    if (!asked.question.isAlert) dismissOlder(context, asked.notice)
    post(context, asked, notice)
  }

  fun tell(context: Context, asked: AskedQuestion, text: String, leaves: Boolean) {
    val notice = plain(context, asked, text).setSilent(true)
    if (leaves) notice.setTimeoutAfter(NOTICE_GONE_AFTER_MS)
    post(context, asked, notice)
  }

  fun dismiss(context: Context, id: String) = NotificationManagerCompat.from(context).cancel(tagOf(id), 0)

  private fun dismissOlder(context: Context, notice: Notice) =
    NotificationManagerCompat.from(context).activeNotifications
      .filter { it.tag?.startsWith(TAG) == true && it.tag != tagOf(notice.id) && !Question.isAlert(it.tag.removePrefix(TAG)) }
      .filter { it.notification.extras.getString(EXTRA_SEAT) == notice.seat }
      .forEach {
        val id = it.tag.removePrefix(TAG)
        dismiss(context, id)
        NoticeInbox.forget(context, id)
      }

  private fun plain(context: Context, asked: AskedQuestion, text: String): NotificationCompat.Builder =
    base(context)
      .setContentTitle(asked.chat)
      .setContentText(text)
      .setStyle(NotificationCompat.BigTextStyle().bigText(text))
      .addExtras(bundleOf(EXTRA_SEAT to asked.notice.seat))
      .setContentIntent(openIntent(context, "notice/${asked.notice.id}"))
      .setAutoCancel(true)
      .setOnlyAlertOnce(true)
      .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
      .setPublicVersion(locked(context, asked.question))

  private fun locked(context: Context, question: Question): Notification =
    base(context)
      .setContentTitle(if (question.isAlert) "Um chat do Hive tem um aviso para você" else "Um chat do Hive espera você")
      .setContentText(if (question.isAlert) "Toque para ler." else "Ele fez uma pergunta.")
      .build()

  private fun base(context: Context): NotificationCompat.Builder = noticeBase(context, CHANNEL)

  private fun optionAction(context: Context, asked: AskedQuestion, index: Int, label: String): NotificationCompat.Action {
    val intent = answerIntent(context, asked, index.toString()).putExtra(EXTRA_OPTION, index)
    return NotificationCompat.Action.Builder(0, label, answerBroadcast(context, intent, writes = false))
      .setAuthenticationRequired(true)
      .setAllowGeneratedReplies(false)
      .build()
  }

  private fun writeAction(context: Context, asked: AskedQuestion): NotificationCompat.Action {
    val many = asked.question.options.size > MOST_BUTTONS
    val field = RemoteInput.Builder(WRITTEN).setLabel(if (many) "Número da opção ou sua resposta" else "Sua resposta")
    if (many) field.setChoices(Array(asked.question.options.size) { (it + 1).toString() })
    return NotificationCompat.Action.Builder(
      0,
      if (asked.question.options.isEmpty() || many) "Responder" else "Outra resposta",
      answerBroadcast(context, answerIntent(context, asked, WRITTEN), writes = true),
    )
      .addRemoteInput(field.build())
      .setAuthenticationRequired(true)
      .setAllowGeneratedReplies(false)
      .build()
  }

  private fun answerIntent(context: Context, asked: AskedQuestion, answer: String): Intent =
    Intent(context, AnswerReceiver::class.java)
      .setData(Uri.fromParts("apiario-answer", "${asked.notice.id}/$answer", null))
      .putExtra(EXTRA_ASKED, asked.toJson())

  @SuppressLint("MissingPermission")
  private fun post(context: Context, asked: AskedQuestion, notice: NotificationCompat.Builder) {
    if (canShow(context)) NotificationManagerCompat.from(context).notify(tagOf(asked.notice.id), 0, notice.build())
  }

  private fun tagOf(id: String) = TAG + id

  fun isListed(options: List<String>): Boolean =
    options.size > MOST_BUTTONS || options.any { short(it).length > SHORT_LABEL }

  fun short(option: String): String = option.replace(RECOMMENDED, "").trim()
}
