package app.apiario.share

import android.content.ContentResolver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
import androidx.core.content.IntentCompat
import java.io.File

internal data class Draft(
  val folder: File,
  val text: String,
  val files: List<SharedFile>,
  val tooLarge: List<String>,
  val unread: List<String>,
  val tooMany: Boolean,
) {
  val isEmpty: Boolean get() = text.isEmpty() && files.isEmpty()
}

internal class Incoming(
  private val text: String,
  private val files: List<Uri>,
  private val type: String,
) {
  private sealed interface Taken {
    data class Kept(val file: SharedFile) : Taken
    data class TooLarge(val name: String) : Taken
    data class Unread(val name: String) : Taken
  }

  val count: Int get() = minOf(files.size, MOST_FILES)

  fun guess(context: Context): SharedKind =
    SharedKind.of(files.map { runCatching { mimeOf(context.contentResolver, it) }.getOrDefault(type) })

  fun take(context: Context): Draft {
    val folder = SharedInbox.newFolder(context)
    val kept = mutableListOf<SharedFile>()
    val tooLarge = mutableListOf<String>()
    val unread = mutableListOf<String>()
    files.take(MOST_FILES).forEach { uri ->
      when (val taken = take(context.contentResolver, uri, SharedInbox.fileIn(folder, kept.size))) {
        is Taken.Kept -> kept += taken.file
        is Taken.TooLarge -> tooLarge += taken.name
        is Taken.Unread -> unread += taken.name
      }
    }
    return Draft(folder, text, kept, tooLarge, unread, files.size > MOST_FILES)
  }

  private fun take(resolver: ContentResolver, uri: Uri, target: File): Taken {
    val mime = mimeOf(resolver, uri).let { if (it == "application/ogg") "audio/ogg" else it }
    val name = nameOf(resolver, uri, mime)
    val fits = runCatching { copy(resolver, uri, target, largestOf(mime)) }.getOrNull()
    if (fits != true) {
      target.delete()
      return if (fits == null) Taken.Unread(name) else Taken.TooLarge(name)
    }
    if (needsJpeg(mime, target.length()) && turnIntoJpeg(target)) {
      return Taken.Kept(SharedFile("${name.substringBeforeLast('.')}.jpg", "image/jpeg", target.length()))
    }
    return Taken.Kept(SharedFile(name, mime, target.length()))
  }

  private fun largestOf(mime: String): Long = when (mime.substringBefore('/')) {
    "image" -> LARGEST_PHOTO
    "audio", "video" -> LARGEST_RECORDING
    else -> LARGEST_FILE
  }

  private fun copy(resolver: ContentResolver, uri: Uri, target: File, most: Long): Boolean {
    val source = checkNotNull(resolver.openInputStream(uri))
    source.use { input ->
      target.outputStream().use { output ->
        val piece = ByteArray(64 * 1024)
        var total = 0L
        while (true) {
          val read = input.read(piece)
          if (read < 0) return true
          total += read
          if (total > most) return false
          output.write(piece, 0, read)
        }
      }
    }
  }

  private fun mimeOf(resolver: ContentResolver, uri: Uri): String {
    val said = runCatching { resolver.getType(uri) }.getOrNull() ?: type
    if ('*' !in said) return said
    val extension = displayName(resolver, uri)?.substringAfterLast('.', "")?.lowercase()
    return extension?.let(MimeTypeMap.getSingleton()::getMimeTypeFromExtension) ?: "application/octet-stream"
  }

  private fun nameOf(resolver: ContentResolver, uri: Uri, mime: String): String {
    val name = displayName(resolver, uri)?.trim()?.takeIf { it.isNotEmpty() }
      ?: if (mime.startsWith("image/")) "foto" else "arquivo"
    if ('.' in name) return name
    val extension = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime) ?: return name
    return "$name.$extension"
  }

  private fun displayName(resolver: ContentResolver, uri: Uri): String? = runCatching {
    resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
      if (it.moveToFirst()) it.getString(0) else null
    }
  }.getOrNull()

  companion object {
    const val MOST_FILES = 10
    private const val LARGEST_FILE = 30L * 1024 * 1024
    private const val LARGEST_PHOTO = 100L * 1024 * 1024
    private const val LARGEST_RECORDING = 96L * 1024 * 1024

    fun of(context: Context, intent: Intent?): Incoming? {
      val type = intent?.type ?: return null
      val files = when (intent.action) {
        Intent.ACTION_SEND -> listOfNotNull(IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri::class.java))
        Intent.ACTION_SEND_MULTIPLE ->
          IntentCompat.getParcelableArrayListExtra(intent, Intent.EXTRA_STREAM, Uri::class.java).orEmpty()
        else -> return null
      }
      return Incoming(
        intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()?.trim().orEmpty(),
        files.filter { it.scheme == ContentResolver.SCHEME_CONTENT && !isOurs(context, it) },
        type,
      )
    }

    private fun isOurs(context: Context, uri: Uri): Boolean =
      uri.authority?.substringAfterLast('@')?.startsWith(context.packageName) == true
  }
}
