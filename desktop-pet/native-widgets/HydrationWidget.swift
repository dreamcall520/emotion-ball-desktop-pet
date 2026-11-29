import SwiftUI
import WidgetKit

struct HydrationWidgetEntry: TimelineEntry {
    let date: Date
    let snapshot: HydrationWidgetSnapshot
    // Identifies this rendered link for duplicate cold-start deliveries. The host
    // assigns a fresh ledger operation for each accepted click, so a second tap
    // before WidgetKit refreshes is still a distinct cup.
    let operationID: UUID
    init(date: Date, snapshot: HydrationWidgetSnapshot, operationID: UUID = UUID()) {
        self.date = date; self.snapshot = snapshot; self.operationID = operationID
    }
}

struct HydrationWidgetProvider: TimelineProvider {
    func placeholder(in context: Context) -> HydrationWidgetEntry {
        HydrationWidgetEntry(date: Date(), snapshot: .disconnected)
    }
    func getSnapshot(in context: Context, completion: @escaping (HydrationWidgetEntry) -> Void) {
        let now = Date(), source = HydrationWidgetSnapshot.read()
        var snapshot = source
        if context.isPreview {
            snapshot = .example(at: now)
            // Gallery content is synthetic; copy appearance only from a valid
            // ready projection, never the user's totals, cup, target or times.
            if source.state == "ready" && source.hasData {
                snapshot.style = source.style
                snapshot.color = source.color
            }
        }
        completion(HydrationWidgetEntry(date: now, snapshot: snapshot))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<HydrationWidgetEntry>) -> Void) {
        let now = Date(), source = HydrationWidgetSnapshot.read()
        // Calendar midnights advance the displayed total to the real next local day
        // even when the containing App is closed; this is not a fixed 24h timer.
        let entries = HydrationWidgetModel.timelineDates(after: now).map { HydrationWidgetEntry(date: $0, snapshot: source) }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

struct HydrationWaterWave: Shape {
    var level: Double
    var phase: Double
    var closed = true
    var animatableData: Double { get { level } set { level = newValue } }
    func path(in rect: CGRect) -> Path {
        let fill = max(0, min(1, level))
        let y = rect.height * (1 - fill)
        let amplitude = min(3.6, rect.height * 0.022) * min(1, fill * 14, (1 - fill) * 14)
        var path = Path(); path.move(to: CGPoint(x: 0, y: y))
        for step in 0...64 {
            let x = CGFloat(step) / 64 * rect.width
            let offset = sin(Double(step) / 64 * .pi * 2 + phase) * amplitude
            path.addLine(to: CGPoint(x: x, y: y + offset))
        }
        if closed {
            path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
            path.addLine(to: CGPoint(x: rect.minX, y: rect.maxY))
            path.closeSubpath()
        }
        return path
    }
}

struct HydrationNativeWaterView: View {
    @Environment(\.widgetFamily) private var family
    let entry: HydrationWidgetEntry
    var body: some View { HydrationNativeWaterContent(family: family, entry: entry) }
}

// Explicit layout input keeps this content independently renderable without
// overriding WidgetKit's read-only widgetFamily environment outside a widget.
struct HydrationNativeWaterContent: View {
    let family: WidgetFamily
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.widgetRenderingMode) private var renderingMode
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let entry: HydrationWidgetEntry
    private var compact: Bool { family == .systemSmall }
    private var usesContainer: Bool { source.style != "panel" }
    private var source: HydrationWidgetSnapshot { entry.snapshot }
    private var displayedTotal: Int? { source.displayTotal(at: entry.date) }
    private var displaysData: Bool { displayedTotal != nil }
    private var total: Int { displayedTotal ?? 0 }
    private var waterLevel: Double { HydrationWidgetModel.fill(total: total, goal: source.goal) }
    private func textInk(x: Double,y: Double,muted: Bool) -> Color {
        if renderingMode != .fullColor { return muted ? .secondary : .primary }
        if !usesContainer && displaysData && waterLevel > 1-y {
            let horizontalWeight = compact ? 0.5 : 0.8
            return HydrationWaterPalette(style:source.style,color:source.color,dark:colorScheme == .dark)
                .readableInk(at:x*horizontalWeight+y*(1-horizontalWeight))
        }
        if colorScheme == .dark { return muted ? Color(red:0.71,green:0.78,blue:0.87) : Color(red:0.91,green:0.95,blue:1) }
        return muted ? Color(red:0.40,green:0.46,blue:0.54) : Color(red:0.12,green:0.17,blue:0.23)
    }
    private var ink: Color { textInk(x:compact ? 0.27 : 0.20,y:compact ? 0.38 : 0.44,muted:false) }
    private var secondary: Color { textInk(x:0.25,y:0.60,muted:true) }
    private var headerInk: Color { textInk(x:0.24,y:0.16,muted:true) }
    private var decorationInk: Color { renderingMode == .fullColor ? Color(red: 0.48, green: 0.68, blue: 0.84) : .primary }
    private var goalLabel: String {
        source.goal == 0 ? "不设目标" : "目标 " + String(format: "%g", Double(source.goal) / 1000) + " L"
    }
    private var addLabel: some View {
        HStack(spacing: 3) {
            Text("+").font(.system(size: compact ? 13 : 14, weight: .regular))
            Text(source.cup, format: .number.grouping(.never)).font(.system(size: compact ? 11 : 12, weight: .medium))
            Text("mL").font(.system(size: compact ? 9 : 10))
        }
        .foregroundStyle(textInk(x:0.82,y:0.16,muted:false).opacity(0.94))
        .padding(.horizontal, compact ? 8 : 11).frame(height: compact ? 25 : 29)
        .background(.white.opacity(colorScheme == .dark ? 0.10 : 0.58), in: Capsule())
        .overlay(Capsule().strokeBorder(.white.opacity(colorScheme == .dark ? 0.24 : 0.88), lineWidth: 1))
    }
    private var showsZeroState: Bool {
        !usesContainer && displaysData && total == 0 && ["ready", "example"].contains(source.state)
    }
    private var zeroStateDecoration: some View {
        VStack(spacing: compact ? 4 : 5) {
            ZStack(alignment: .bottom) {
                Image(systemName: "drop")
                    .font(.system(size: compact ? 25 : 28, weight: .ultraLight))
                    .foregroundStyle(decorationInk.opacity(colorScheme == .dark ? 0.65 : 0.62))
                    .offset(y: -5)
                Ellipse().stroke(decorationInk.opacity(0.32), lineWidth: 0.6)
                    .frame(width: compact ? 44 : 50, height: 5)
                Ellipse().stroke(decorationInk.opacity(0.26), lineWidth: 0.5)
                    .frame(width: compact ? 29 : 33, height: 3).offset(y: -1)
            }
            .frame(width: compact ? 52 : 60, height: compact ? 33 : 36)
            Text("从第一杯开始")
                .font(.system(size: compact ? 9 : 9.5, weight: .regular))
                .foregroundStyle(secondary.opacity(0.76)).lineLimit(1)
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
    private var header: some View {
        HStack(spacing: 5) {
            Image(systemName: "drop.fill").font(.system(size: compact ? 10 : 11))
                .foregroundStyle(renderingMode == .fullColor ? HydrationWaterPalette(style:source.style,color:source.color,dark:colorScheme == .dark).middle : Color.primary.opacity(0.65))
            Text("喝水").font(.system(size: compact ? 11 : 12, weight: .medium)).foregroundStyle(headerInk)
            if !usesContainer && !compact && displaysData && !showsZeroState {
                Rectangle().fill(headerInk.opacity(0.28)).frame(width: 1, height: 10).padding(.horizontal, 3)
                Text(goalLabel).font(.system(size: 10)).foregroundStyle(headerInk)
            }
            Spacer(minLength: 3)
            if displaysData && source.state != "error" {
                Link(destination: WidgetStore.hydrationAddLink(operationID: entry.operationID, cup: source.cup)) { addLabel }
                    .buttonStyle(.plain).accessibilityLabel("记录一杯，\(source.cup)毫升")
            }
        }.frame(height:compact ? 25 : 29)
    }
    private var amountReadout: some View {
        HStack(alignment: .firstTextBaseline, spacing: 4) {
            Text(total, format: .number.grouping(.automatic))
                .font(.system(size: usesContainer ? (compact ? 26 : 38) : (compact ? 34 : 43), weight: .medium, design: .default))
                .tracking(compact ? -0.8 : -1.2).monospacedDigit().lineLimit(1).minimumScaleFactor(0.65)
                .contentTransition(.numericText(value: Double(total)))
                .animation(reduceMotion ? nil : .easeInOut(duration: 0.5), value: total)
            Text("mL").font(.system(size: compact ? 10 : 12)).foregroundStyle(secondary)
        }.foregroundStyle(ink).frame(height:usesContainer && compact ? 31 : nil,alignment:.leading)
    }
    private var goalReadout: some View {
        Text(goalLabel).font(.system(size: usesContainer && compact ? 9.5 : 10))
            .foregroundStyle(secondary).lineLimit(1).minimumScaleFactor(0.8)
    }
    @ViewBuilder private var status: some View {
        if source.state == "example" { Text("示例").font(.system(size: 9)).foregroundStyle(secondary) }
        else if source.state == "error" { Text("同步暂停 · 保留上次记录").font(.system(size: 9)).foregroundStyle(secondary).lineLimit(1).minimumScaleFactor(0.8) }
        else if source.goal > 0 && total >= source.goal {
            HStack(spacing: 4) {
                Text("小目标达成啦").font(.system(size: usesContainer && compact ? 9 : 10))
                Image(systemName: "heart").font(.system(size: 9, weight: .regular))
            }.foregroundStyle(secondary).accessibilityElement(children: .ignore).accessibilityLabel("小目标达成啦")
        }
    }
    private var containerContent: some View {
        Group {
            if compact {
                VStack(alignment:.leading,spacing:2) {
                    amountReadout
                    goalReadout.frame(height:12,alignment:.leading)
                    status
                    HydrationContainerFigure(style:source.style,color:source.color,level:waterLevel)
                        .frame(maxWidth:.infinity,maxHeight:.infinity).padding(.top,2)
                }
            } else {
                HStack(spacing:12) {
                    VStack(alignment:.leading,spacing:6) {
                        amountReadout
                        goalReadout
                        status
                    }.frame(maxWidth:.infinity,alignment:.leading).layoutPriority(1)
                    HydrationContainerFigure(style:source.style,color:source.color,level:waterLevel).frame(width:130)
                }
            }
        }.frame(maxWidth:.infinity,maxHeight:.infinity)
    }
    private var content: some View {
        VStack(alignment: .leading, spacing: usesContainer ? (compact ? 5 : 8) : (compact ? 8 : 9)) {
            header
            if showsZeroState {
                zeroStateDecoration.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center).allowsHitTesting(false)
            } else if displaysData && usesContainer {
                containerContent
            } else if displaysData {
                amountReadout
                if compact { goalReadout }
                status
                Spacer(minLength:0)
            } else {
                Spacer(minLength: 0)
                Text(source.state == "error" ? "暂时无法读取" : "开始记录喝水").font(.system(size: compact ? 17 : 20, weight: .medium)).foregroundStyle(ink)
                Text("打开喝水").font(.system(size: 11)).foregroundStyle(secondary)
                Spacer(minLength:0)
            }
        }.padding(compact ? 14 : 16)
    }
    var body: some View {
        ZStack {
            // Water is content, so macOS may remove the container background
            // in vibrant mode without removing the actual measured water level.
            if displaysData && !usesContainer { HydrationLiquidLayer(level:waterLevel,style:source.style,color:source.color) }
            content
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .clipped()
        .containerBackground(for: .widget) {
            LinearGradient(colors: colorScheme == .dark ? [Color(red: 0.13, green: 0.20, blue: 0.29), Color(red: 0.08, green: 0.12, blue: 0.20)] : [Color(red: 0.90, green: 0.96, blue: 1), .white], startPoint: .top, endPoint: .bottom)
        }
        .widgetURL(WidgetStore.link("hydration"))
    }
}

struct QiuqiuHydrationWaterWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "QiuqiuNativeHydrationWater", provider: HydrationWidgetProvider()) { HydrationNativeWaterView(entry: $0) }
            .configurationDisplayName("喝水")
            .description("轻点记录一杯水。")
            .supportedFamilies([.systemSmall, .systemMedium])
            .contentMarginsDisabled()
    }
}
