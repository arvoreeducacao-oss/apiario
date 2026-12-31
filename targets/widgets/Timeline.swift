import AppIntents
import WidgetKit

struct Moment<Look: WidgetConfigurationIntent>: TimelineEntry {
  let date: Date
  let look: Look
  let phone: Phone
}

struct Moments<Look: WidgetConfigurationIntent>: AppIntentTimelineProvider {
  func placeholder(in context: Context) -> Moment<Look> {
    Moment(date: .now, look: Look(), phone: .sample)
  }

  func snapshot(for look: Look, in context: Context) async -> Moment<Look> {
    Moment(date: .now, look: look, phone: context.isPreview ? .sample : Shared.phone())
  }

  func timeline(for look: Look, in context: Context) async -> Timeline<Moment<Look>> {
    let now = Date.now
    let tomorrow = Calendar.current.date(byAdding: .day, value: 1, to: Calendar.current.startOfDay(for: now))
    return Timeline(
      entries: [Moment(date: now, look: look, phone: Shared.phone(now: now))],
      policy: .after(tomorrow ?? now.addingTimeInterval(60 * 60))
    )
  }
}
