package app.apiario.widgets

import android.graphics.Path
import android.graphics.PointF
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.min

internal const val CELL_WIDTH = 104f
internal const val CELL_HEIGHT = 116f
private const val CELL_CORNER = 14f
private const val STEP_X = 112f
private const val STEP_Y = 97f
private const val MAX_UNIT = 1.2f
private const val EVEN_ROWS = 0.92f
private const val COLUMN_GAP = 8f

internal class Comb(val unit: Float, val centers: List<PointF>)

private fun rowPlans(count: Int): List<List<Int>> {
  if (count == 0) return listOf(emptyList())
  return (1..count).flatMap { first -> rowPlans(count - first).map { rest -> listOf(first) + rest } }
}

private fun lattice(rows: List<Int>): List<PointF> {
  var start = 0f
  var shift = 0.5f
  return rows.flatMapIndexed { row, cells ->
    if (row > 0) {
      start += when (cells - rows[row - 1]) {
        1 -> -0.5f
        -1 -> 0.5f
        else -> shift.also { shift = -shift }
      }
    }
    (0 until cells).map { PointF((start + it) * STEP_X, row * STEP_Y) }
  }
}

private fun column(cells: Int): List<PointF> = (0 until cells).map { PointF(0f, it * (CELL_HEIGHT + COLUMN_GAP)) }

private fun spread(points: List<PointF>, width: Float, height: Float): Comb {
  val left = points.minOf { it.x }
  val right = points.maxOf { it.x }
  val bottom = points.maxOf { it.y }
  val unit = min(min(width / (right - left + CELL_WIDTH), height / (bottom + CELL_HEIGHT)), MAX_UNIT)
  return Comb(unit, points.map { PointF((it.x - (left + right) / 2) * unit, (it.y - bottom / 2) * unit) })
}

internal fun arrange(count: Int, width: Float, height: Float): Comb {
  if (count == 0) return Comb(0f, emptyList())
  val combs = rowPlans(count).mapNotNull { rows ->
    val steps = rows.zipWithNext { above, below -> abs(above - below) }
    if (steps.any { it > 1 }) return@mapNotNull null
    spread(lattice(rows), width, height) to if (steps.contains(0)) EVEN_ROWS else 1f
  }
  return (combs + (spread(column(count), width, height) to EVEN_ROWS)).maxBy { (comb, taste) -> comb.unit * taste }.first
}

internal fun hexagon(centerX: Float, centerY: Float, unit: Float, inset: Float = 0.75f): Path {
  val halfWidth = (CELL_WIDTH / 2 - inset) * unit
  val halfHeight = (CELL_HEIGHT / 2 - inset) * unit
  val points = listOf(
    PointF(centerX, centerY - halfHeight),
    PointF(centerX + halfWidth, centerY - halfHeight / 2),
    PointF(centerX + halfWidth, centerY + halfHeight / 2),
    PointF(centerX, centerY + halfHeight),
    PointF(centerX - halfWidth, centerY + halfHeight / 2),
    PointF(centerX - halfWidth, centerY - halfHeight / 2),
  )
  val path = Path()
  points.forEachIndexed { index, vertex ->
    val start = towards(vertex, points[(index + 5) % 6], CELL_CORNER * unit)
    val end = towards(vertex, points[(index + 1) % 6], CELL_CORNER * unit)
    if (index == 0) path.moveTo(start.x, start.y) else path.lineTo(start.x, start.y)
    path.quadTo(vertex.x, vertex.y, end.x, end.y)
  }
  path.close()
  return path
}

private fun towards(from: PointF, to: PointF, distance: Float): PointF {
  val ratio = min(distance / hypot(to.x - from.x, to.y - from.y), 0.5f)
  return PointF(from.x + (to.x - from.x) * ratio, from.y + (to.y - from.y) * ratio)
}
