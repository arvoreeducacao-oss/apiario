package app.apiario.dictation

import android.Manifest
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.Settings
import android.view.inputmethod.InputMethodManager
import expo.modules.interfaces.permissions.PermissionsStatus
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class DictationModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("Dictation")

    Function("state") {
      mapOf(
        "microphone" to if (Ear.isAllowed(context)) "granted" else "undetermined",
        "keyboard" to isKeyboardOn(),
        "openAccess" to true,
        "signedIn" to (DictationStore.read(context) != null),
      )
    }

    AsyncFunction("allowMicrophone") { promise: Promise ->
      val permissions = appContext.permissions ?: throw Exceptions.PermissionsModuleNotFound()
      permissions.askForPermissions(
        { answers ->
          promise.resolve(answers[Manifest.permission.RECORD_AUDIO]?.status == PermissionsStatus.GRANTED)
        },
        Manifest.permission.RECORD_AUDIO,
      )
    }

    Function("save") { site: String, token: String ->
      DictationStore.save(context, DictationAccess(site, token))
    }

    Function("clear") { DictationStore.clear(context) }

    Function("showDemo") { on: Boolean -> DictationStore.showDemo(context, on) }

    Function("openKeyboards") {
      context.startActivity(
        Intent(Settings.ACTION_INPUT_METHOD_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    }
  }

  private fun isKeyboardOn(): Boolean {
    val ours = ComponentName(context, VoiceKeyboard::class.java)
    return context.getSystemService(InputMethodManager::class.java)
      .enabledInputMethodList
      .any { it.component == ours }
  }
}
