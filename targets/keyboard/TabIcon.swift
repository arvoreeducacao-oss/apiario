import UIKit

enum TabIcon {
  private struct Stroke {
    let path: String
    var line: CGFloat?
    var clears = false
  }

  private static let side: CGFloat = 23.9
  private static let grid: CGFloat = 550

  static let dog = image([
    Stroke(path: "M145 225C145 145 195 95 272 95C349 95 399 145 399 225C399 265 450 275 450 332C450 392 405 430 350 430C315 430 295 415 272 415C249 415 230 430 195 430C140 430 97 392 97 332C97 275 145 265 145 225Z"),
    Stroke(path: "M190 99C110 99 42 200 42 285C42 320 80 325 95 285C104 260 122 243 127 228C123 180 148 125 190 99Z"),
    Stroke(path: "M354 99C434 99 502 200 502 285C502 320 464 325 449 285C440 260 422 243 417 228C421 180 396 125 354 99Z"),
    Stroke(path: "M325 210C370 210 398 260 398 300C398 340 370 358 340 358C300 358 277 325 277 285C277 240 300 210 325 210Z", clears: true),
    Stroke(path: "M203 265C232 265 232 341 203 341C174 341 174 265 203 265Z", clears: true),
    Stroke(path: "M341 262C376 262 376 348 341 348C306 348 306 262 341 262Z"),
    Stroke(path: "M341 278C357 278 357 332 341 332C325 332 325 278 341 278Z", clears: true),
    Stroke(path: "M247 366C255 350 289 350 297 366C297 380 284 393 272 393C260 393 247 380 247 366Z", clears: true),
    Stroke(path: "M230 455C230 437 255 432 272 440C289 432 313 437 313 455C313 475 290 487 272 487C253 487 230 475 230 455Z"),
  ])

  static let apple = image([
    Stroke(path: "M279 197C255 197 215 182 188 182C135 185 103 235 103 295C103 370 150 477 207 477C235 477 250 462 279 462C308 462 323 477 351 477C408 477 456 370 456 295C456 235 423 185 370 182C343 182 303 197 279 197Z", line: 31),
    Stroke(path: "M222 108C250 108 268 145 270 185", line: 30),
    Stroke(path: "M268 180C272 120 310 80 361 79C361 130 330 180 268 180Z"),
  ])

  static let car = image([
    Stroke(path: "M108 437H75C62 437 58 427 58 412V392C58 377 73 372 73 357C73 302 122 275 185 257C215 202 250 150 285 134C320 122 400 122 430 134C470 172 525 252 526 302V375C526 385 535 387 535 402V423C535 434 527 437 515 437H488", line: 28),
    Stroke(path: "M212 437H382", line: 28),
    Stroke(path: "M206 415C206 475 116 475 116 415C116 355 206 355 206 415Z", line: 30),
    Stroke(path: "M479 415C479 475 389 475 389 415C389 355 479 355 479 415Z", line: 30),
    Stroke(path: "M222 265C250 215 280 175 305 162C340 155 390 155 412 162C430 185 440 225 438 255C438 263 432 267 425 267H225Z"),
    Stroke(path: "M242 383H352", line: 15),
    Stroke(path: "M75 337C80 300 110 285 130 290C132 322 108 345 80 342Z"),
    Stroke(path: "M524 284C490 284 490 318 524 318Z"),
    Stroke(path: "M438 134L458 112", line: 14),
  ], shift: -25)

  static let bulb = image([
    Stroke(path: "M219 393C217 318 161 258 161 190C161 135 207 93 269 93C331 93 374 135 374 190C374 258 320 318 317 393Z", line: 30),
    Stroke(path: "M221 435H315", line: 22),
    Stroke(path: "M217 463H322C317 490 292 498 269 498C245 498 222 490 217 463Z"),
  ])

  private static func image(_ strokes: [Stroke], shift: CGFloat = 0) -> UIImage {
    UIGraphicsImageRenderer(size: CGSize(width: side, height: side)).image { drawing in
      drawing.cgContext.scaleBy(x: side / grid, y: side / grid)
      drawing.cgContext.translateBy(x: shift, y: 0)
      for stroke in strokes {
        let path = outline(stroke.path)
        if let line = stroke.line {
          path.lineWidth = line
          path.lineCapStyle = .round
          path.lineJoinStyle = .round
          path.stroke()
        } else {
          path.fill(with: stroke.clears ? .clear : .normal, alpha: 1)
        }
      }
    }.withRenderingMode(.alwaysTemplate)
  }

  private static func outline(_ drawing: String) -> UIBezierPath {
    let path = UIBezierPath()
    let scanner = Scanner(string: drawing)
    func next() -> CGFloat { CGFloat(scanner.scanDouble() ?? 0) }
    func point() -> CGPoint { CGPoint(x: next(), y: next()) }
    while let step = scanner.scanCharacter() {
      switch step {
      case "M": path.move(to: point())
      case "L": path.addLine(to: point())
      case "H": path.addLine(to: CGPoint(x: next(), y: path.currentPoint.y))
      case "V": path.addLine(to: CGPoint(x: path.currentPoint.x, y: next()))
      case "C":
        let (first, second, end) = (point(), point(), point())
        path.addCurve(to: end, controlPoint1: first, controlPoint2: second)
      default: path.close()
      }
    }
    return path
  }
}
