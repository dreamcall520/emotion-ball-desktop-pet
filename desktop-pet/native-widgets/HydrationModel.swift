import Foundation

struct HydrationWidgetDay: Codable, Equatable {
    let day: String
    let total: Int
}

struct HydrationWidgetSnapshot: Codable {
    var schema = 1
    var sourceID: String? = nil
    var state: String
    var syncedAt: Date? = nil
    var cup = 250
    var goal = 2000
    var style = "panel"
    var color = "original"
    var days: [HydrationWidgetDay] = []

    private enum CodingKeys: String, CodingKey {
        case schema, sourceID, state, syncedAt, cup, goal, style, color, days
    }

    static var disconnected: Self { Self(state: "disconnected") }
    var hasData: Bool { syncedAt != nil || state == "example" }
    func total(at date: Date, calendar: Calendar = HydrationWidgetModel.calendar) -> Int {
        days.first(where: { $0.day == HydrationWidgetModel.dayKey(date, calendar: calendar) })?.total ?? 0
    }
    func displayTotal(at date: Date, calendar: Calendar = HydrationWidgetModel.calendar) -> Int? {
        guard hasData else { return nil }
        // Ready snapshots contain the complete ledger projection, so a new empty
        // day is truly zero. An error snapshot only attests to its last good day.
        if state == "error" {
            guard let syncedAt,
                  HydrationWidgetModel.dayKey(syncedAt, calendar: calendar) == HydrationWidgetModel.dayKey(date, calendar: calendar) else { return nil }
        }
        return total(at: date, calendar: calendar)
    }
    static func read() -> Self {
        guard let url = WidgetStore.directory?.appendingPathComponent("hydration-snapshot.json") else { return Self(state: "error") }
        do {
            let data = try Data(contentsOf: url)
            guard data.count <= 4 * 1024 * 1024 else { throw TodoReadError.invalid }
            let decoder = JSONDecoder(); decoder.dateDecodingStrategy = .secondsSince1970
            let value = try decoder.decode(Self.self, from: data)
            guard value.schema == 1, ["ready", "waiting", "disconnected", "error"].contains(value.state),
                  (1...5000).contains(value.cup), (0...20000).contains(value.goal),
                  Set(value.days.map(\.day)).count == value.days.count,
                  value.days.allSatisfy({ HydrationWidgetModel.normalizedDay($0.day) == $0.day && $0.total >= 0 && $0.total <= 9007199254740991 }) else { throw TodoReadError.invalid }
            return value
        } catch {
            let error = error as NSError
            if error.domain == NSCocoaErrorDomain && [NSFileReadNoSuchFileError, NSFileNoSuchFileError].contains(error.code) { return .disconnected }
            return Self(state: "error")
        }
    }
    func write() throws {
        let encoder = JSONEncoder(); encoder.dateEncodingStrategy = .secondsSince1970; encoder.outputFormatting = .sortedKeys
        try WidgetStore.atomicWrite(encoder.encode(self), name: "hydration-snapshot.json")
    }
    static func example(at date: Date) -> Self {
        Self(state: "example", days: [HydrationWidgetDay(day: HydrationWidgetModel.dayKey(date), total: 1100)])
    }
}

extension HydrationWidgetSnapshot {
    // Existing on-disk snapshots predate appearance. Only missing fields default;
    // explicit null, wrong types and unsupported styles must remain read errors.
    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        schema = try values.decode(Int.self, forKey: .schema)
        sourceID = try values.decodeIfPresent(String.self, forKey: .sourceID)
        state = try values.decode(String.self, forKey: .state)
        syncedAt = try values.decodeIfPresent(Date.self, forKey: .syncedAt)
        cup = try values.decode(Int.self, forKey: .cup)
        goal = try values.decode(Int.self, forKey: .goal)
        days = try values.decode([HydrationWidgetDay].self, forKey: .days)
        style = values.contains(.style) ? try values.decode(String.self, forKey: .style) : "panel"
        color = values.contains(.color) ? try values.decode(String.self, forKey: .color) : "original"
        guard HydrationWidgetModel.styles.contains(style), HydrationWidgetModel.colors.contains(color) else { throw TodoReadError.invalid }
    }
}

enum HydrationWidgetModel {
    static let styles: Set<String> = ["panel", "ball", "drop", "glass", "whale", "sprout"]
    static let colors: Set<String> = ["original", "blue", "mint", "violet", "peach"]
    private static let aliases = ["soft": "original", "waterline": "blue", "ring": "violet"]
    static var calendar: Calendar { var value = Calendar(identifier: .gregorian); value.timeZone = .current; return value }
    static func dayKey(_ date: Date, calendar: Calendar = HydrationWidgetModel.calendar) -> String {
        let parts = calendar.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", parts.year!, parts.month!, parts.day!)
    }
    static func normalizedDay(_ value: String) -> String? {
        guard value.range(of: #"^\d{4}-\d{1,2}-\d{1,2}$"#, options: .regularExpression) != nil else { return nil }
        let parts = value.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3, parts[0] >= 1000,
              let date = calendar.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2], hour: 12)) else { return nil }
        let normalized = dayKey(date)
        return normalized == String(format: "%04d-%02d-%02d", parts[0], parts[1], parts[2]) ? normalized : nil
    }
    static func integer(_ value: Any?, _ minimum: Int, _ maximum: Int) -> Int? {
        guard let number = TodoModel.number(value), number.rounded(.down) == number,
              number >= Double(minimum), number <= Double(maximum) else { return nil }
        return Int(number)
    }
    static func appearance(_ root: [String: Any]) throws -> (style: String, color: String) {
        let raw = root["style"] ?? "panel"
        guard let rawStyle = raw as? String, styles.contains(rawStyle) || aliases[rawStyle] != nil else { throw TodoReadError.invalid }
        let style = styles.contains(rawStyle) ? rawStyle : "panel"
        var color = aliases[rawStyle] ?? "original"
        var mapped: String? = nil
        if let value = root["colors"] {
            guard let map = value as? [String: String], map.allSatisfy({ styles.contains($0.key) && colors.contains($0.value) }) else { throw TodoReadError.invalid }
            mapped = map[style]
            if let mapped { color = mapped }
        }
        // The JS bridge exports only these two selected fields, never the map.
        if let value = root["color"] {
            guard let selected = value as? String, colors.contains(selected), mapped == nil || mapped == selected else { throw TodoReadError.invalid }
            color = selected
        }
        return (style, color)
    }
    static func decodeSource(_ data: Data, now: Date) throws -> HydrationWidgetSnapshot {
        guard data.count <= 4 * 1024 * 1024,
              let root = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              root["version"] == nil || [1, 2].contains(integer(root["version"], 1, 2) ?? -1),
              let cup = integer(root["cup"], 1, 5000), let goal = integer(root["goal"], 0, 20000),
              let entries = root["entries"] as? [[String: Any]] else { throw TodoReadError.invalid }
        let appearance = try appearance(root)
        var totals: [String: Int] = [:]
        for entry in entries {
            guard let rawDay = entry["day"] as? String, let day = normalizedDay(rawDay),
                  let amount = integer(entry["ml"], 1, 5000) else { throw TodoReadError.invalid }
            let next = (totals[day] ?? 0).addingReportingOverflow(amount)
            guard !next.overflow, next.partialValue <= 9007199254740991 else { throw TodoReadError.invalid }
            totals[day] = next.partialValue
        }
        return HydrationWidgetSnapshot(state: "ready", syncedAt: now, cup: cup, goal: goal, style: appearance.style, color: appearance.color,
            days: totals.keys.sorted().map { HydrationWidgetDay(day: $0, total: totals[$0]!) })
    }
    static func fill(total: Int, goal: Int) -> Double {
        max(0, min(1, Double(total) / Double(goal > 0 ? goal : total + 500)))
    }
    static func timelineDates(after date: Date, calendar: Calendar = HydrationWidgetModel.calendar) -> [Date] {
        let start = calendar.startOfDay(for: date)
        return [date] + (1...7).compactMap { calendar.date(byAdding: .day, value: $0, to: start) }
    }
}
