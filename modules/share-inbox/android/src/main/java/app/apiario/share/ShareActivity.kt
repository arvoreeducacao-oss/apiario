package app.apiario.share

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import androidx.core.view.WindowCompat
import kotlin.concurrent.thread

internal data class Target(val destination: Destination, val talk: Talk? = null)

internal class ShareActivity : Activity() {
  private sealed interface Step {
    data object Choosing : Step
    data class Leaving(val target: Target) : Step
    data class Stuck(val reason: String) : Step
  }

  private lateinit var drawer: Drawer
  private lateinit var shelf: TalkShelf
  private var step: Step = Step.Choosing
  private var draft: Draft? = null
  private var kind = SharedKind.TEXT
  private var suggested: Talk? = null
  private var kept = false

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val incoming = Incoming.of(this, intent)
    if (incoming == null) {
      finish()
      return
    }
    WindowCompat.setDecorFitsSystemWindows(window, false)
    kind = incoming.guess(this)
    shelf = TalkShelf(Destination.entries.flatMap { Talks.of(this, it.id) }, Talks.picked(this))
    suggested = suggestion()
    suggested?.let { talk -> targetOf(talk)?.let { step = Step.Leaving(it) } }
    drawer = Drawer(this, close = { finish() }, choose = ::send, onAsked = { show() })
    setContentView(drawer)
    drawer.showWhat(kind, incoming.count, null)
    show()
    thread(name = "share-inbox") {
      val taken = runCatching { incoming.take(applicationContext) }.getOrNull()
      runOnUiThread { if (isFinishing || isDestroyed) taken?.folder?.deleteRecursively() else read(taken) }
    }
  }

  override fun onDestroy() {
    if (!kept) draft?.folder?.deleteRecursively()
    super.onDestroy()
  }

  private fun suggestion(): Talk? {
    val key = intent.getStringExtra(Intent.EXTRA_SHORTCUT_ID) ?: return null
    val tool = key.substringBefore(':')
    return Talks.of(this, tool).find { it.key == key }
  }

  private fun targetOf(talk: Talk): Target? = Destination.of(talk.tool)?.takeIf { it.takes(kind) }?.let { Target(it, talk) }

  private fun talks(asked: String): List<Target> = shelf.found(asked).mapNotNull(::targetOf)

  private fun show() {
    val now = step
    val chosen = (now as? Step.Leaving)?.target
    if (now is Step.Stuck) {
      drawer.showStuck(now.reason)
      return
    }
    val straight = suggested?.let(::targetOf)?.takeIf { it == chosen }
    drawer.showReason(warning())
    drawer.showPlaces(
      talks = if (straight != null) listOf(straight) else talks(drawer.asked),
      hasTalks = straight != null || talks("").isNotEmpty(),
      destinations = if (straight != null) emptyList() else Destination.offered(kind),
      searches = straight == null,
      chosen = chosen,
    )
  }

  private fun read(taken: Draft?) {
    draft = taken
    if (taken == null || taken.isEmpty) {
      taken?.folder?.deleteRecursively()
      stop(taken?.tooLarge?.takeIf { it.isNotEmpty() }?.let { getString(R.string.share_too_large, it.joinToString()) } ?: getString(R.string.share_nothing))
      return
    }
    kind = SharedKind.of(taken.files.map { it.mime })
    drawer.showWhat(kind, taken.files.size, taken)
    val offered = Destination.offered(kind)
    val chosen = (step as? Step.Leaving)?.target
    when {
      offered.isEmpty() -> stop(getString(R.string.share_nobody))
      chosen != null && warning() == null && chosen.destination in offered -> leave(chosen)
      chosen != null -> {
        step = Step.Choosing
        show()
      }
      offered.size == 1 && talks("").isEmpty() && warning() == null -> send(Target(offered.first()))
      else -> show()
    }
  }

  private fun stop(reason: String) {
    step = Step.Stuck(reason)
    show()
  }

  private fun send(target: Target) {
    if (step != Step.Choosing) return
    step = Step.Leaving(target)
    show()
    if (draft != null) leave(target)
  }

  private fun leave(target: Target) {
    val draft = draft ?: return
    val home = packageManager.getLaunchIntentForPackage(packageName)
    if (home == null || runCatching { SharedInbox.keep(this, draft, target) }.isFailure) {
      stop(getString(R.string.share_nothing))
      return
    }
    kept = true
    target.talk?.let { Talks.pick(this, it) }
    startActivity(home.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    finish()
  }

  private fun warning(): String? {
    val draft = draft ?: return null
    return when {
      draft.tooLarge.isNotEmpty() -> getString(R.string.share_too_large, draft.tooLarge.joinToString())
      draft.unread.isNotEmpty() -> getString(R.string.share_unread, draft.unread.joinToString())
      draft.tooMany -> getString(R.string.share_too_many)
      else -> null
    }
  }
}
