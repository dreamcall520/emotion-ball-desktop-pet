import Foundation

@main struct HydrationModelAcceptance {
    static func main() throws {
        var checks: [[String: Any]] = []
        func check(_ name: String, _ value: Bool) { checks.append(["name": name, "passed": value]) }
        func data(_ object: [String: Any]) throws -> Data { try JSONSerialization.data(withJSONObject: object) }
        func decode(_ object: [String: Any], at date: Date) throws -> HydrationWidgetSnapshot { try HydrationWidgetModel.decodeSource(data(object), now: date) }
        let now = ISO8601DateFormatter().date(from: "2026-11-29T04:00:00Z")!
        var shanghai = Calendar(identifier: .gregorian); shanghai.timeZone = TimeZone(identifier: "Asia/Shanghai")!
        let empty: [String: Any] = ["version": 2, "cup": 250, "goal": 2000, "entries": []]
        let zero = try decode(empty, at: now)
        check("valid_empty_ledger_is_ready_zero", zero.state == "ready" && zero.hasData && zero.total(at: now, calendar: shanghai) == 0)
        check("defaults_from_saved_ledger", zero.cup == 250 && zero.goal == 2000)
        check("legacy_missing_appearance_defaults_to_panel_original", zero.style == "panel" && zero.color == "original")
        let colorChoices = ["original", "blue", "mint", "violet", "peach"]
        check("all_six_shapes_and_five_colors_are_valid", try HydrationWidgetModel.styles.allSatisfy { shape in
            try colorChoices.allSatisfy { color in
                let value = try decode(empty.merging(["style": shape, "color": color], uniquingKeysWith: { _, next in next }), at: now)
                return value.style == shape && value.color == color
            }
        })
        for (alias, expected) in [("soft", "original"), ("waterline", "blue"), ("ring", "violet")] {
            let migrated = try decode(empty.merging(["style": alias], uniquingKeysWith: { _, next in next }), at: now)
            check("legacy_alias_" + alias, migrated.style == "panel" && migrated.color == expected)
        }
        let selectedMap = try decode(empty.merging(["style": "whale", "colors": ["whale": "mint", "ball": "peach"]], uniquingKeysWith: { _, next in next }), at: now)
        check("only_current_shape_color_is_selected", selectedMap.style == "whale" && selectedMap.color == "mint")
        let aliasOverride = try decode(empty.merging(["style": "waterline", "colors": ["panel": "peach"]], uniquingKeysWith: { _, next in next }), at: now)
        check("explicit_canonical_color_overrides_legacy_palette", aliasOverride.style == "panel" && aliasOverride.color == "peach")
        let source: [String: Any] = ["version": 2, "cup": 330, "goal": 2400, "entries": [
            ["day": "2026-11-28", "ml": 1250], ["day": "2026-11-29", "ml": 330], ["day": "2026-11-29", "ml": 250]]]
        let snapshot = try decode(source, at: now)
        check("today_matches_real_daily_sum", snapshot.total(at: now, calendar: shanghai) == 580 && snapshot.cup == 330 && snapshot.goal == 2400)
        let tomorrow = shanghai.date(byAdding: .day, value: 1, to: now)!
        check("tomorrow_is_zero_without_app_running", snapshot.total(at: tomorrow, calendar: shanghai) == 0)
        let legacy = try decode(["cup": 150, "goal": 0, "entries": [["day": "2026-1-2", "ml": 150]]], at: now)
        check("legacy_unpadded_day_normalizes_without_faking_time", legacy.days == [HydrationWidgetDay(day: "2026-01-02", total: 150)] && legacy.goal == 0)
        for (label, patch) in [
            ("bool_cup", ["cup": true]), ("zero_cup", ["cup": 0]), ("cup_over_limit", ["cup": 5001]),
            ("negative_goal", ["goal": -1]), ("fractional_goal", ["goal": 1000.1]),
            ("bool_schema", ["version": true]), ("unknown_schema", ["version": 3]),
            ("bad_calendar_date", ["entries": [["day": "2026-02-30", "ml": 250]]]),
            ("bool_ml", ["entries": [["day": "2026-11-29", "ml": true]]]),
            ("zero_ml", ["entries": [["day": "2026-11-29", "ml": 0]]]),
            ("fractional_ml", ["entries": [["day": "2026-11-29", "ml": 250.5]]]),
            ("missing_day", ["entries": [["ml": 250]]]), ("malformed_rows", ["entries": [NSNull()]]),
            ("unknown_style", ["style": "unknown"]), ("null_style", ["style": NSNull()]), ("object_style", ["style": [:]]),
            ("unknown_color", ["color": "red"]), ("null_color", ["color": NSNull()]), ("bool_color", ["color": true]),
            ("null_color_map", ["colors": NSNull()]), ("array_color_map", ["colors": []]),
            ("unknown_color_map_key", ["colors": ["unknown": "mint"]]), ("unknown_mapped_color", ["colors": ["panel": "red"]]),
            ("conflicting_selected_color", ["color": "blue", "colors": ["panel": "mint"]])
        ] as [(String, [String: Any])] {
            check("reject_" + label, (try? decode(empty.merging(patch, uniquingKeysWith: { _, new in new }), at: now)) == nil)
        }
        check("reject_oversized_source", (try? HydrationWidgetModel.decodeSource(Data(repeating: 32, count: 4 * 1024 * 1024 + 1), now: now)) == nil)
        check("zero_goal_fill_is_finite", HydrationWidgetModel.fill(total: 0, goal: 0) == 0 && HydrationWidgetModel.fill(total: 250, goal: 0).isFinite)
        check("fill_clamps_over_goal", HydrationWidgetModel.fill(total: 3000, goal: 2000) == 1)
        let dates = HydrationWidgetModel.timelineDates(after: now, calendar: shanghai)
        check("timeline_has_seven_local_midnights", dates.count == 8 && dates.dropFirst().allSatisfy { shanghai.component(.hour, from: $0) == 0 && shanghai.component(.minute, from: $0) == 0 })
        var losAngeles = Calendar(identifier: .gregorian); losAngeles.timeZone = TimeZone(identifier: "America/Los_Angeles")!
        let spring = ISO8601DateFormatter().date(from: "2026-03-08T08:00:00Z")!
        let fall = ISO8601DateFormatter().date(from: "2026-11-01T07:00:00Z")!
        check("DST_spring_uses_23_hour_day", HydrationWidgetModel.timelineDates(after: spring, calendar: losAngeles)[1].timeIntervalSince(spring) == 23 * 3600)
        check("DST_fall_uses_25_hour_day", HydrationWidgetModel.timelineDates(after: fall, calendar: losAngeles)[1].timeIntervalSince(fall) == 25 * 3600)
        let identifier = String(repeating: "a", count: 64)
        let goodInput = try WidgetSourceInput(["state": "data", "value": source])
        let good = WidgetBridgeSync.hydration(goodInput, old: .disconnected, sourceID: identifier, now: now)
        let repeated = WidgetBridgeSync.hydration(goodInput, old: good, sourceID: identifier, now: now.addingTimeInterval(60))
        check("same_source_keeps_sync_time_when_data_unchanged", repeated.syncedAt == good.syncedAt && repeated.sourceID == identifier)
        let whaleInput = try WidgetSourceInput(["state": "data", "value": source.merging(["style": "whale", "color": "mint"], uniquingKeysWith: { _, next in next })])
        let whale = WidgetBridgeSync.hydration(whaleInput, old: good, sourceID: identifier, now: now.addingTimeInterval(60))
        check("style_change_changes_reload_comparison_without_changing_totals", try WidgetBridgeSync.comparable(whale) != WidgetBridgeSync.comparable(good) && whale.days == good.days && whale.style == "whale")
        let recolorInput = try WidgetSourceInput(["state": "data", "value": source.merging(["style": "whale", "color": "peach"], uniquingKeysWith: { _, next in next })])
        let recolored = WidgetBridgeSync.hydration(recolorInput, old: whale, sourceID: identifier, now: now.addingTimeInterval(120))
        check("color_change_changes_reload_comparison_without_changing_totals", try WidgetBridgeSync.comparable(recolored) != WidgetBridgeSync.comparable(whale) && recolored.days == good.days && recolored.color == "peach")
        let appearanceRepeat = WidgetBridgeSync.hydration(recolorInput, old: recolored, sourceID: identifier, now: now.addingTimeInterval(180))
        check("same_appearance_preserves_sync_time_and_does_not_reload", try WidgetBridgeSync.comparable(appearanceRepeat) == WidgetBridgeSync.comparable(recolored) && appearanceRepeat.syncedAt == recolored.syncedAt)
        let invalidAppearanceInput = try WidgetSourceInput(["state": "data", "value": source.merging(["style": "unknown"], uniquingKeysWith: { _, next in next })])
        let invalidAppearance = WidgetBridgeSync.hydration(invalidAppearanceInput, old: recolored, sourceID: identifier, now: now)
        check("invalid_appearance_is_error_not_stale_ready_or_default", invalidAppearance.state == "error" && invalidAppearance.style == "whale" && invalidAppearance.color == "peach" && invalidAppearance.days == good.days)
        check("invalid_appearance_keeps_error_cross_day_protection", invalidAppearance.displayTotal(at: tomorrow, calendar: shanghai) == nil)
        let recovered = WidgetBridgeSync.hydration(whaleInput, old: invalidAppearance, sourceID: identifier, now: now)
        check("valid_appearance_recovers_from_error", recovered.state == "ready" && recovered.style == "whale" && recovered.color == "mint")
        let bad = try WidgetSourceInput(["state": "data", "value": ["cup": 0]])
        let retained = WidgetBridgeSync.hydration(bad, old: good, sourceID: identifier, now: now)
        check("bad_source_retains_prior_payload_with_error", retained.state == "error" && retained.hasData && retained.days == good.days)
        check("error_same_day_can_display_cached_value", retained.displayTotal(at: now, calendar: shanghai) == 580)
        check("error_next_day_is_unknown_not_zero", retained.displayTotal(at: tomorrow, calendar: shanghai) == nil)
        check("ready_next_day_displays_genuine_zero", good.displayTotal(at: tomorrow, calendar: shanghai) == 0)
        check("unconnected_view_has_no_fabricated_zero", HydrationWidgetSnapshot.disconnected.displayTotal(at: now, calendar: shanghai) == nil)
        let missing = try WidgetSourceInput(["state": "missing"])
        check("first_missing_source_waits_without_fake_record", WidgetBridgeSync.hydration(missing, old: .disconnected, sourceID: identifier, now: now).state == "waiting")
        check("missing_known_source_marks_error", WidgetBridgeSync.hydration(missing, old: good, sourceID: identifier, now: now).state == "error")
        let switched = WidgetBridgeSync.emptyHydration(String(repeating: "b", count: 64))
        check("profile_switch_clears_old_day_totals", !switched.hasData && switched.days.isEmpty && switched.sourceID != good.sourceID)
        let oldEnvelope: [String: Any] = ["schema": 1, "sourceID": identifier, "todo": ["state": "missing"], "weatherConfig": ["state": "missing"], "weatherCache": ["state": "missing"]]
        check("older_bridge_envelope_stays_compatible", try WidgetSyncInput(data(oldEnvelope)).hydration.state == "missing")
        let operation = UUID(uuidString: "01234567-89AB-4CDE-8F01-23456789ABCD")!
        let link = WidgetStore.hydrationAddLink(operationID: operation, cup: 330)
        let components = URLComponents(url: link, resolvingAgainstBaseURL: false)!
        check("add_link_has_fixed_host_and_exact_operation_cup", components.host == "hydration-add" && components.queryItems?.count == 2 && components.queryItems?.first(where: { $0.name == "cup" })?.value == "330" && components.queryItems?.first(where: { $0.name == "operation" })?.value == operation.uuidString.lowercased())
        let encoded = try WidgetBridgeSync.encoded(snapshot)
        var oldSnapshot = try JSONSerialization.jsonObject(with: encoded) as! [String: Any]
        oldSnapshot.removeValue(forKey: "style"); oldSnapshot.removeValue(forKey: "color")
        let decoder = JSONDecoder(); decoder.dateDecodingStrategy = .secondsSince1970
        let decodedOld = try decoder.decode(HydrationWidgetSnapshot.self, from: data(oldSnapshot))
        check("old_snapshot_decodes_without_appearance_fields", decodedOld.style == "panel" && decodedOld.color == "original" && decodedOld.days == snapshot.days && decodedOld.syncedAt == snapshot.syncedAt)
        let decodedNew = try decoder.decode(HydrationWidgetSnapshot.self, from: WidgetBridgeSync.encoded(whale))
        check("new_snapshot_roundtrip_preserves_selected_appearance", decodedNew.style == "whale" && decodedNew.color == "mint" && decodedNew.days == whale.days)
        check("invalid_snapshot_appearance_does_not_default_silently", (try? decoder.decode(HydrationWidgetSnapshot.self, from: data(oldSnapshot.merging(["style": "unknown"], uniquingKeysWith: { _, next in next })))) == nil)
        check("explicit_null_snapshot_appearance_is_not_legacy_missing", (try? decoder.decode(HydrationWidgetSnapshot.self, from: data(oldSnapshot.merging(["color": NSNull()], uniquingKeysWith: { _, next in next })))) == nil)
        let text = String(decoding: encoded, as: UTF8.self)
        check("snapshot_contains_no_entry_ids_times_or_color_map", !text.contains("entries") && !text.contains("at\"") && !text.contains("time\"") && !text.contains("\"colors\""))
        let result: [String: Any] = ["scope": "pure synthetic model and bridge transforms; no App Group IO, installation or system rendering", "passed": checks.filter { $0["passed"] as? Bool == true }.count, "total": checks.count, "checks": checks]
        print(String(decoding: try JSONSerialization.data(withJSONObject: result, options: [.prettyPrinted, .sortedKeys]), as: UTF8.self))
        if checks.contains(where: { $0["passed"] as? Bool != true }) { exit(1) }
    }
}
