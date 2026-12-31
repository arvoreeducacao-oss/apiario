package app.apiario.googlecredential

import android.app.Activity
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CredentialOption
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class SignInCanceled : CodedException("ERR_SIGN_IN_CANCELED", "The person closed the account picker", null)

class NoGoogleAccount : CodedException("ERR_NO_GOOGLE_ACCOUNT", "No Google account can sign in here", null)

class SignInFailed(cause: Throwable) : CodedException("ERR_SIGN_IN_FAILED", cause.message ?: "Google did not answer", cause)

class GoogleCredentialModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GoogleCredential")

    AsyncFunction("choose") Coroutine { serverClientId: String, nonce: String ->
      read(GetSignInWithGoogleOption.Builder(serverClientId).setNonce(nonce).build())
    }

    AsyncFunction("renew") Coroutine { serverClientId: String, nonce: String ->
      read(
        GetGoogleIdOption.Builder()
          .setServerClientId(serverClientId)
          .setFilterByAuthorizedAccounts(true)
          .setAutoSelectEnabled(true)
          .setNonce(nonce)
          .build(),
      )
    }

    AsyncFunction("forget") Coroutine { ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest())
    }
  }

  private suspend fun read(option: CredentialOption): String {
    val activity: Activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
    val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
    val credential = try {
      withContext(Dispatchers.Main) {
        CredentialManager.create(activity).getCredential(activity, request).credential
      }
    } catch (error: GetCredentialCancellationException) {
      throw SignInCanceled()
    } catch (error: NoCredentialException) {
      throw NoGoogleAccount()
    } catch (error: GetCredentialException) {
      throw SignInFailed(error)
    }
    if (credential !is CustomCredential || credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
      throw NoGoogleAccount()
    }
    return GoogleIdTokenCredential.createFrom(credential.data).idToken
  }
}
