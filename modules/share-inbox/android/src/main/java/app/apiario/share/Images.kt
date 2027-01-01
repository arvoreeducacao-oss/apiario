package app.apiario.share

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ImageDecoder
import android.os.Build
import java.io.File
import kotlin.math.max

private val PAGE_IMAGES = setOf("image/png", "image/jpeg", "image/gif", "image/webp")
private const val LARGEST_IMAGE = 5L * 1024 * 1024
private const val LONGEST_SIDE = 4096
private val QUALITIES = listOf(90, 75, 60)

internal fun needsJpeg(mime: String, size: Long): Boolean =
  mime.startsWith("image/") && mime != "image/gif" && (mime !in PAGE_IMAGES || size > LARGEST_IMAGE)

internal fun turnIntoJpeg(file: File): Boolean {
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return false
  val picture = runCatching { decode(file) }.getOrNull() ?: return false
  val draft = File(file.parentFile, "${file.name}.jpg")
  for (quality in QUALITIES) {
    draft.outputStream().use { picture.compress(Bitmap.CompressFormat.JPEG, quality, it) }
    if (draft.length() <= LARGEST_IMAGE) break
  }
  return draft.renameTo(file)
}

internal fun thumbnail(file: File, side: Int): Bitmap? = runCatching {
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
    val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(file.path, size)
    val options = BitmapFactory.Options().apply { inSampleSize = (minOf(size.outWidth, size.outHeight) / side).coerceAtLeast(1) }
    BitmapFactory.decodeFile(file.path, options)
  } else {
    ImageDecoder.decodeBitmap(ImageDecoder.createSource(file)) { decoder, info, _ ->
      decoder.setTargetSampleSize((minOf(info.size.width, info.size.height) / side).coerceAtLeast(1))
    }
  }
}.getOrNull()

private fun decode(file: File): Bitmap {
  val picture = ImageDecoder.decodeBitmap(ImageDecoder.createSource(file)) { decoder, info, _ ->
    val longest = max(info.size.width, info.size.height)
    if (longest > LONGEST_SIDE) {
      val scale = LONGEST_SIDE.toFloat() / longest
      decoder.setTargetSize((info.size.width * scale).toInt().coerceAtLeast(1), (info.size.height * scale).toInt().coerceAtLeast(1))
    }
    decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
  }
  if (!picture.hasAlpha()) return picture
  return Bitmap.createBitmap(picture.width, picture.height, Bitmap.Config.ARGB_8888).also {
    Canvas(it).apply {
      drawColor(Color.WHITE)
      drawBitmap(picture, 0f, 0f, null)
    }
  }
}
