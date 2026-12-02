import AppKit
import ApplicationServices
import Foundation
let args=CommandLine.arguments
let bundle="local.xiaokun.qiuqiu.hydration-development"
guard let app=NSRunningApplication.runningApplications(withBundleIdentifier:bundle).first else {exit(2)}
func value(_ node:AXUIElement,_ key:String)->CFTypeRef? {var v:CFTypeRef?;AXUIElementCopyAttributeValue(node,key as CFString,&v);return v}
let root=AXUIElementCreateApplication(app.processIdentifier)
let windows=value(root,kAXWindowsAttribute) as? [AXUIElement] ?? []
func title(_ w:AXUIElement)->String {value(w,kAXTitleAttribute) as? String ?? ""}
func origin(_ w:AXUIElement)->CGPoint {var p=CGPoint.zero;if let v=value(w,kAXPositionAttribute){AXValueGetValue(v as! AXValue,.cgPoint,&p)};return p}
func setOrigin(_ w:AXUIElement,_ point:CGPoint){var p=point;AXUIElementSetAttributeValue(w,kAXPositionAttribute as CFString,AXValueCreate(.cgPoint,&p)!)}
func post(_ type:CGEventType,_ p:CGPoint){let e=CGEvent(mouseEventSource:nil,mouseType:type,mouseCursorPosition:p,mouseButton:.left)!;e.setIntegerValueField(.mouseEventClickState,value:1);e.post(tap:.cghidEventTap)}
if args[1]=="restore" {
 let object=try JSONSerialization.jsonObject(with:Data(contentsOf:URL(fileURLWithPath:args[2]))) as! [String:Any]
 for old in object["windows"] as! [[String:Any]] {if let w=windows.first(where:{title($0)==old["title"] as? String}),let x=old["x"] as? Double,let y=old["y"] as? Double {setOrigin(w,CGPoint(x:x,y:y))}}
} else if args[1]=="drag" {
 guard let w=windows.first(where:{title($0)==args[2]}) else {exit(3)}
 let cursor=CGEvent(source:nil)!.location,before=origin(w)
 let p=CGPoint(x:before.x+Double(args[3])!,y:before.y+Double(args[4])!)
 app.activate(options:[]);AXUIElementPerformAction(w,kAXRaiseAction as CFString);RunLoop.current.run(until:Date(timeIntervalSinceNow:0.15))
 post(.mouseMoved,p);post(.leftMouseDown,p);post(.leftMouseUp,p);Thread.sleep(forTimeInterval:0.2)
 post(.leftMouseDown,p)
 for i in 1...12 {post(.leftMouseDragged,CGPoint(x:p.x+42*Double(i)/12,y:p.y+22*Double(i)/12));Thread.sleep(forTimeInterval:0.02)}
 post(.leftMouseUp,CGPoint(x:p.x+42,y:p.y+22));Thread.sleep(forTimeInterval:0.15)
 let after=origin(w);setOrigin(w,before);post(.mouseMoved,cursor)
 print(String(data:try JSONSerialization.data(withJSONObject:["dx":after.x-before.x,"dy":after.y-before.y,"moved":after != before,"accessibilityTrusted":AXIsProcessTrusted()]),encoding:.utf8)!)
} else if args[1]=="click" {
 let cursor=CGEvent(source:nil)!.location,p=CGPoint(x:Double(args[2])!,y:Double(args[3])!)
 post(.mouseMoved,p);post(.leftMouseDown,p);post(.leftMouseUp,p);Thread.sleep(forTimeInterval:0.1);post(.mouseMoved,cursor)
} else if args[1]=="dump" {print(String(data:try JSONSerialization.data(withJSONObject:windows.map{w in ["title":title(w),"x":origin(w).x,"y":origin(w).y]},options:[.sortedKeys]),encoding:.utf8)!)}
