import UIKit

final class EmojiShelf: UICollectionViewLayout {
  static let top: CGFloat = KeyStyle.isNewest ? 4.1 : 25.5
  static let foot: CGFloat = 42

  private static let column: CGFloat = KeyStyle.isNewest ? 54.8 : 46
  private static let leastPitch: CGFloat = KeyStyle.isNewest ? 50 : 37
  private static let rest: CGFloat = KeyStyle.isNewest ? 1.8 : 0
  private static let fewest = KeyStyle.isNewest ? 1 : 2
  private static let side: CGFloat = KeyStyle.isNewest ? 7.5 : 4.7
  private static let between: CGFloat = 14
  private static let titleSide: CGFloat = 12.3

  private var cells: [[UICollectionViewLayoutAttributes]] = []
  private var shelves: [ClosedRange<CGFloat>] = []
  private var size = CGSize.zero

  override var collectionViewContentSize: CGSize { size }

  func start(of section: Int) -> CGFloat {
    guard shelves.indices.contains(section), let view = collectionView else {
      return 0
    }
    return min(shelves[section].lowerBound - Self.side, max(size.width - view.bounds.width, 0))
  }

  func section(at x: CGFloat) -> Int {
    shelves.lastIndex { $0.lowerBound - Self.side <= x + 1 } ?? 0
  }

  override func prepare() {
    super.prepare()
    guard let view = collectionView, view.bounds.height > 0, view.bounds.size.height != size.height || cells.isEmpty else {
      return
    }
    let room = view.bounds.height - Self.top - Self.rest
    let rows = max(Int((room / Self.leastPitch).rounded(.down)), 1)
    let pitch = room / CGFloat(rows)
    var x = Self.side
    cells = []
    shelves = []
    for section in 0..<view.numberOfSections {
      let count = view.numberOfItems(inSection: section)
      cells.append((0..<count).map { item in
        let attributes = UICollectionViewLayoutAttributes(forCellWith: IndexPath(item: item, section: section))
        attributes.frame = CGRect(
          x: x + CGFloat(item / rows) * Self.column, y: Self.top + CGFloat(item % rows) * pitch,
          width: Self.column, height: pitch
        )
        return attributes
      })
      let end = x + CGFloat(max((count + rows - 1) / rows, Self.fewest)) * Self.column
      shelves.append(x...end)
      x = end + Self.between
    }
    size = CGSize(width: x - Self.between + Self.side, height: view.bounds.height)
  }

  override func invalidateLayout(with context: UICollectionViewLayoutInvalidationContext) {
    super.invalidateLayout(with: context)
    if context.invalidateEverything || context.invalidateDataSourceCounts { cells = [] }
  }

  override func layoutAttributesForElements(in rect: CGRect) -> [UICollectionViewLayoutAttributes]? {
    shelves.indices.filter { shelves[$0].upperBound >= rect.minX && shelves[$0].lowerBound <= rect.maxX }.flatMap { section in
      cells[section].filter { $0.frame.intersects(rect) } + (KeyStyle.isNewest ? [] : [title(section)])
    }
  }

  override func layoutAttributesForItem(at path: IndexPath) -> UICollectionViewLayoutAttributes? {
    cells.indices.contains(path.section) ? cells[path.section][path.item] : nil
  }

  override func layoutAttributesForSupplementaryView(ofKind kind: String, at path: IndexPath) -> UICollectionViewLayoutAttributes? {
    title(path.section)
  }

  override func shouldInvalidateLayout(forBoundsChange bounds: CGRect) -> Bool {
    !KeyStyle.isNewest || bounds.size != collectionView?.bounds.size
  }

  override func invalidationContext(forBoundsChange bounds: CGRect) -> UICollectionViewLayoutInvalidationContext {
    let context = super.invalidationContext(forBoundsChange: bounds)
    context.invalidateSupplementaryElements(
      ofKind: UICollectionView.elementKindSectionHeader, at: shelves.indices.map { IndexPath(item: 0, section: $0) }
    )
    return context
  }

  private func title(_ section: Int) -> UICollectionViewLayoutAttributes {
    let attributes = UICollectionViewLayoutAttributes(
      forSupplementaryViewOfKind: UICollectionView.elementKindSectionHeader, with: IndexPath(item: 0, section: section)
    )
    let shelf = shelves[section]
    let first = shelf.lowerBound + Self.titleSide - Self.side
    let wide = min(shelf.upperBound - shelf.lowerBound, 220)
    let pinned = (collectionView?.contentOffset.x ?? 0) + Self.titleSide
    attributes.frame = CGRect(
      x: max(first, min(pinned, shelf.upperBound - wide)), y: 0, width: wide, height: Self.top
    )
    return attributes
  }
}
