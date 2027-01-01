package app.apiario.share

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.RandomAccessFile
import java.util.UUID

internal data class SharedFile(val name: String, val mime: String, val size: Long)

internal data class SharedBatch(
  val id: String,
  val tool: String,
  val talk: String,
  val text: String,
  val files: List<SharedFile>,
) {
  fun toMap() = mapOf(
    "id" to id,
    "tool" to tool,
    "talk" to talk,
    "text" to text,
    "files" to files.map { mapOf("name" to it.name, "mime" to it.mime, "size" to it.size.toDouble()) },
  )
}

internal object SharedInbox {
  private const val CONTENT = "content.json"
  private const val LIFE_MS = 60 * 60 * 1000L

  private fun root(context: Context) = File(context.cacheDir, "shared")

  private fun folders(context: Context): List<File> = root(context).listFiles()?.filter { it.isDirectory }.orEmpty()

  fun newFolder(context: Context): File = File(root(context), UUID.randomUUID().toString()).apply { mkdirs() }

  fun fileIn(folder: File, index: Int) = File(folder, index.toString())

  fun keep(context: Context, draft: Draft, target: Target) {
    val (folder, text, files) = draft
    val listed = JSONArray(files.map { JSONObject().put("name", it.name).put("mime", it.mime).put("size", it.size) })
    val content = JSONObject()
      .put("tool", target.destination.id)
      .put("talk", target.talk?.id.orEmpty())
      .put("text", text)
      .put("files", listed)
    val written = File(folder, "$CONTENT.new")
    written.writeText(content.toString())
    written.renameTo(File(folder, CONTENT))
    folders(context).filter { it != folder }.forEach { it.deleteRecursively() }
  }

  fun waiting(context: Context): SharedBatch? {
    val newest = folders(context)
      .map { File(it, CONTENT) }
      .filter { it.exists() }
      .maxByOrNull { it.lastModified() }
      ?: return null
    val folder = newest.parentFile ?: return null
    if (System.currentTimeMillis() - newest.lastModified() > LIFE_MS) {
      folder.deleteRecursively()
      return null
    }
    return runCatching { read(folder.name, newest.readText()) }.getOrNull()
  }

  fun read(context: Context, id: String, file: Int, offset: Long, length: Int): ByteArray {
    val folder = folders(context).first { it.name == id }
    return RandomAccessFile(fileIn(folder, file), "r").use { source ->
      source.seek(offset)
      ByteArray((source.length() - offset).coerceIn(0, length.toLong()).toInt()).also(source::readFully)
    }
  }

  fun remove(context: Context, id: String) {
    folders(context).filter { it.name == id }.forEach { it.deleteRecursively() }
  }

  private fun read(id: String, content: String): SharedBatch {
    val kept = JSONObject(content)
    val files = kept.getJSONArray("files")
    return SharedBatch(
      id,
      kept.optString("tool"),
      kept.optString("talk"),
      kept.getString("text"),
      List(files.length()) { index ->
        files.getJSONObject(index).let { SharedFile(it.getString("name"), it.getString("mime"), it.getLong("size")) }
      },
    )
  }
}
