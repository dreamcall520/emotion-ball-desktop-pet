import AppKit
import SwiftUI
import WidgetKit

@main struct ShapeLayout {
    @MainActor static func main() throws {
        NSApplication.shared.setActivationPolicy(.prohibited)
        let output=URL(fileURLWithPath:CommandLine.arguments[1]);try FileManager.default.createDirectory(at:output,withIntermediateDirectories:true)
        let date=Date(),styles=["panel","ball","drop","glass","whale","sprout"]
        func render(_ style:String,_ compact:Bool,_ mono:Bool,_ amount:Int,_ color:String,_ dark:Bool,_ name:String) throws {
            let snapshot=HydrationWidgetSnapshot(state:"ready",syncedAt:date,cup:250,goal:2000,style:style,color:color,days:[HydrationWidgetDay(day:HydrationWidgetModel.dayKey(date),total:amount)])
            let view=HydrationNativeWaterContent(family:compact ? .systemSmall : .systemMedium,entry:HydrationWidgetEntry(date:date,snapshot:snapshot))
                .environment(\.widgetRenderingMode,mono ? .vibrant : .fullColor).environment(\.colorScheme,dark ? .dark : .light)
                .frame(width:compact ? 180 : 360,height:180).background(dark ? Color(red:0.10,green:0.15,blue:0.23) : .white)
            let renderer=ImageRenderer(content:view);renderer.scale=2
            guard let image=renderer.nsImage,let tiff=image.tiffRepresentation,let bitmap=NSBitmapImageRep(data:tiff),let png=bitmap.representation(using:.png,properties:[:]) else {fatalError("render failed")}
            try png.write(to:output.appendingPathComponent(name+".png"))
        }
        for style in styles {
            for compact in [true,false] {for mono in [false,true] {try render(style,compact,mono,1100,"mint",false,"\(compact ? "small" : "medium")-\(style)-\(mono ? "vibrant-branch" : "fullcolor")")}}
            for amount in [0,2000] {try render(style,true,false,amount,"mint",false,"small-\(style)-\(amount == 0 ? "empty" : "complete")")}
        }
        for color in ["original","blue","mint","violet","peach"] {try render("panel",true,false,2000,color,true,"small-panel-dark-\(color)")}
        print("41 isolated synthetic SwiftUI images; not WidgetKit system rendering")
    }
}
