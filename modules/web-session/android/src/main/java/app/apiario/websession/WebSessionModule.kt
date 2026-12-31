package app.apiario.websession

import android.webkit.CookieManager
import android.webkit.WebStorage
import androidx.webkit.WebStorageCompat
import androidx.webkit.WebViewFeature
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class WebSessionModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WebSession")

    AsyncFunction("clear") { promise: Promise ->
      val storage = WebStorage.getInstance()
      if (WebViewFeature.isFeatureSupported(WebViewFeature.DELETE_BROWSING_DATA)) {
        WebStorageCompat.deleteBrowsingData(storage) { promise.resolve(null) }
      } else {
        storage.deleteAllData()
        val cookies = CookieManager.getInstance()
        cookies.removeAllCookies {
          cookies.flush()
          promise.resolve(null)
        }
      }
    }.runOnQueue(Queues.MAIN)
  }
}
