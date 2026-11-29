import AppKit
import SwiftUI
import WidgetKit

@main struct HeaderLayout {
    @MainActor static func main() throws {
        NSApplication.shared.setActivationPolicy(.prohibited)
        let output = URL(fileURLWithPath: CommandLine.arguments[1])
        let date = Date()
        for (style,total,goal) in [("ball",9250,20000),("whale",4250,2000)] {
            for mono in [false,true] {
                let snapshot = HydrationWidgetSnapshot(state:"ready",syncedAt:date,cup:250,goal:goal,style:style,color:"original",days:[HydrationWidgetDay(day:HydrationWidgetModel.dayKey(date),total:total)])
                let view = HydrationNativeWaterContent(family:.systemMedium,entry:HydrationWidgetEntry(date:date,snapshot:snapshot))
                    .environment(\.widgetRenderingMode,mono ? .vibrant : .fullColor)
                    .frame(width:344,height:164).background(Color.white)
                let renderer = ImageRenderer(content:view);renderer.scale=2
                guard let image=renderer.nsImage,let tiff=image.tiffRepresentation,let bitmap=NSBitmapImageRep(data:tiff),let png=bitmap.representation(using:.png,properties:[:]) else {fatalError("render failed")}
                try png.write(to:output.appendingPathComponent("medium-\(style)-\(mono ? "vibrant-branch" : "fullcolor").png"))
            }
        }
        print("Four synthetic medium layouts at 344x164; not actual WidgetKit desktop compositing")
    }
}
