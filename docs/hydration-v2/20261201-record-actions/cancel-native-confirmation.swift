import AppKit
import ApplicationServices
import Foundation

// This helper can only cancel this App's record confirmation, never accept it.
let bundle = "local.xiaokun.qiuqiu.hydration-development"
guard let app = NSRunningApplication.runningApplications(withBundleIdentifier: bundle).first else { exit(2) }
func value(_ node: AXUIElement, _ key: String) -> CFTypeRef? {
    var result: CFTypeRef?
    AXUIElementCopyAttributeValue(node, key as CFString, &result)
    return result
}
func string(_ node: AXUIElement, _ key: String) -> String { value(node, key) as? String ?? "" }
func descendants(_ node: AXUIElement, _ depth: Int = 0) -> [AXUIElement] {
    if depth > 12 { return [] }
    let children = (value(node, kAXChildrenAttribute) as? [AXUIElement] ?? [])
        + (value(node, "AXSheets") as? [AXUIElement] ?? [])
    return [node] + children.flatMap { descendants($0, depth + 1) }
}
let root = AXUIElementCreateApplication(app.processIdentifier)
let windows = value(root, kAXWindowsAttribute) as? [AXUIElement] ?? []
for window in windows {
    for candidate in descendants(window) {
        let role = string(candidate, kAXRoleAttribute), subrole = string(candidate, kAXSubroleAttribute)
        if role != kAXSheetRole && subrole != kAXDialogSubrole { continue }
        let nodes = descendants(candidate)
        let texts = nodes.filter { string($0, kAXRoleAttribute) == kAXStaticTextRole }
            .map { string($0, kAXValueAttribute) }.filter { !$0.isEmpty }
        let message = texts.joined(separator: " ")
        if !message.contains("清空今日饮水记录") && !message.contains("撤销上一杯") { continue }
        let buttons = nodes.filter { string($0, kAXRoleAttribute) == kAXButtonRole }
        guard let cancel = buttons.first(where: { string($0, kAXTitleAttribute) == "取消" }) else { continue }
        let labels = buttons.map { string($0, kAXTitleAttribute) }
        let status = AXUIElementPerformAction(cancel, kAXPressAction as CFString)
        RunLoop.current.run(until: Date(timeIntervalSinceNow: 0.2))
        let result: [String: Any] = ["cancelled": status == .success, "pid": app.processIdentifier,
                                   "message": message, "buttons": labels]
        print(String(data: try JSONSerialization.data(withJSONObject: result, options: [.sortedKeys]), encoding: .utf8)!)
        exit(status == .success ? 0 : 4)
    }
}
exit(3)
