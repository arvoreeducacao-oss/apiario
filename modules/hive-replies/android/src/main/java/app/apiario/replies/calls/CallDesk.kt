package app.apiario.replies.calls

import android.annotation.SuppressLint
import android.content.ComponentName
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.OutcomeReceiver
import android.telecom.CallAttributes
import android.telecom.CallControl
import android.telecom.CallControlCallback
import android.telecom.CallEndpoint
import android.telecom.CallEventCallback
import android.telecom.CallException
import android.telecom.DisconnectCause
import android.telecom.PhoneAccount
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import androidx.annotation.RequiresApi
import java.util.function.Consumer

private const val ACCOUNT = "tools"
private const val ACCOUNT_NAME = "Apiário"
private val QUIET_PLACES =
  listOf(CallEndpoint.TYPE_BLUETOOTH, CallEndpoint.TYPE_WIRED_HEADSET, CallEndpoint.TYPE_EARPIECE)

internal interface DeskCall {
  fun answered()

  fun closedByPerson()

  fun muted(on: Boolean)

  fun routed(onSpeaker: Boolean)
}

@RequiresApi(Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
internal class CallDesk(private val context: Context, private val call: DeskCall) {
  private val telecom = context.getSystemService(TelecomManager::class.java)
  private val executor = context.mainExecutor
  private var control: CallControl? = null
  private var endpoints: List<CallEndpoint> = emptyList()
  private var cause: DisconnectCause? = null
  private var isMuted = false

  @SuppressLint("MissingPermission")
  fun open(name: String, arriving: Boolean, onOpen: (Boolean) -> Unit) {
    try {
      val direction = if (arriving) CallAttributes.DIRECTION_INCOMING else CallAttributes.DIRECTION_OUTGOING
      val wanted = CallAttributes.Builder(account(), direction, name, Uri.fromParts("sip", ACCOUNT, null))
        .setCallType(CallAttributes.AUDIO_CALL)
        .build()
      telecom.addCall(wanted, executor, Opening(onOpen), Handshakes(), Events())
    } catch (_: RuntimeException) {
      onOpen(false)
    }
  }

  fun answer(onAnswer: (Boolean) -> Unit) {
    control?.answer(CallAttributes.AUDIO_CALL, executor, outcome(onAnswer)) ?: onAnswer(false)
  }

  fun connected() {
    control?.setActive(executor, outcome {})
  }

  fun speaker(on: Boolean) {
    val place = if (on) {
      endpoints.find { it.endpointType == CallEndpoint.TYPE_SPEAKER }
    } else {
      QUIET_PLACES.firstNotNullOfOrNull { type -> endpoints.find { it.endpointType == type } }
    }
    if (place != null) control?.requestCallEndpointChange(place, executor, outcome {})
  }

  fun close(code: Int) {
    val cause = DisconnectCause(code)
    this.cause = cause
    control?.disconnect(cause, executor, outcome {})
    control = null
  }

  private fun account(): PhoneAccountHandle {
    val handle = PhoneAccountHandle(ComponentName(context.packageName, context.packageName), ACCOUNT)
    telecom.registerPhoneAccount(
      PhoneAccount.builder(handle, ACCOUNT_NAME)
        .setCapabilities(
          PhoneAccount.CAPABILITY_SELF_MANAGED or PhoneAccount.CAPABILITY_SUPPORTS_TRANSACTIONAL_OPERATIONS,
        )
        .setExtras(Bundle().apply { putBoolean(ACCOUNT, true) })
        .build(),
    )
    return handle
  }

  private fun outcome(onDone: (Boolean) -> Unit) = object : OutcomeReceiver<Void?, CallException> {
    override fun onResult(result: Void?) = onDone(true)

    override fun onError(problem: CallException) = onDone(false)
  }

  private inner class Opening(private val onOpen: (Boolean) -> Unit) : OutcomeReceiver<CallControl, CallException> {
    override fun onResult(result: CallControl) {
      val closing = cause
      if (closing == null) {
        control = result
        onOpen(true)
      } else {
        result.disconnect(closing, executor, outcome {})
      }
    }

    override fun onError(problem: CallException) = onOpen(false)
  }

  private inner class Handshakes : CallControlCallback {
    override fun onAnswer(type: Int, done: Consumer<Boolean>) {
      call.answered()
      done.accept(true)
    }

    override fun onDisconnect(cause: DisconnectCause, done: Consumer<Boolean>) {
      control = null
      call.closedByPerson()
      done.accept(true)
    }

    override fun onSetActive(done: Consumer<Boolean>) = done.accept(true)

    override fun onSetInactive(done: Consumer<Boolean>) = done.accept(false)

    override fun onCallStreamingStarted(done: Consumer<Boolean>) = done.accept(false)
  }

  private inner class Events : CallEventCallback {
    override fun onCallEndpointChanged(place: CallEndpoint) =
      call.routed(place.endpointType == CallEndpoint.TYPE_SPEAKER)

    override fun onAvailableCallEndpointsChanged(places: MutableList<CallEndpoint>) {
      endpoints = places
    }

    override fun onMuteStateChanged(muted: Boolean) {
      if (muted != isMuted) {
        isMuted = muted
        call.muted(muted)
      }
    }

    override fun onCallStreamingFailed(reason: Int) = Unit

    override fun onEvent(event: String, extras: Bundle) = Unit
  }
}
