import AppIntents
import SwiftUI
import WidgetKit

struct HiveLockView: View {
  let counts: HiveCounts?

  @Environment(\.widgetFamily) private var family

  var body: some View {
    Group {
      switch family {
      case .accessoryInline:
        Text(line)
      case .accessoryCircular:
        ZStack {
          AccessoryWidgetBackground()
          if let counts, !counts.waiting.isEmpty || counts.working > 0 {
            VStack(spacing: 0) {
              Text("\(counts.waiting.isEmpty ? counts.working : counts.waiting.count)")
                .font(.figtree(.extrabold, 24))
                .widgetAccentable()
              Text(counts.waiting.isEmpty ? "ativos" : counts.waiting.count == 1 ? "espera" : "esperam")
                .font(.figtree(.semibold, 11))
            }
            .minimumScaleFactor(0.7)
          } else {
            Logo(tool: .hive, size: 34)
          }
        }
      default:
        VStack(alignment: .leading, spacing: 2) {
          HStack(spacing: 6) {
            Logo(tool: .hive, size: 16)
            Text("Hive")
          }
          .widgetAccentable()
          if let counts {
            if !counts.waiting.isEmpty {
              Text(counts.waits)
            }
            Text(counts.works).opacity(counts.waiting.isEmpty ? 1 : 0.75)
          } else {
            Text("Abra o Hive")
          }
        }
        .font(.figtree(.semibold, 15))
        .lineLimit(1)
        .minimumScaleFactor(0.8)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
      }
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(line)
    .widgetURL(counts?.door ?? Shared.door("hive/home"))
  }

  private var line: String {
    guard let counts else { return "Hive" }
    return "Hive: \(counts.waiting.isEmpty ? counts.works.lowercased() : counts.waits)"
  }
}
