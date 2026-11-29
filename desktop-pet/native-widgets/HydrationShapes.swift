import Foundation
import SwiftUI
import WidgetKit

struct HydrationWaterPalette {
    let top: Color
    let middle: Color
    let bottom: Color
    let foam: Color
    private let stops: [UInt]
    init(style: String, color: String, dark: Bool) {
        let hex: [UInt]
        switch color {
        case "blue": hex = [0xb4e4f4, 0x78bddf, 0x558bbf, 0xe9faff]
        case "mint": hex = [0xc1e8df, 0x83c2b4, 0x55998e, 0xedfff8]
        case "violet": hex = [0xdfd6f3, 0xb4a0df, 0x8877bb, 0xf8f3ff]
        case "peach": hex = [0xf6d8cc, 0xeab6aa, 0xcb8a89, 0xfff6ed]
        default:
            switch style {
            case "ball": hex = [0x96daf4, 0x60b1e1, 0x4978bf, 0xe2fbff]
            case "drop": hex = [0xb0e7f6, 0x6dbde3, 0x4b85bf, 0xe2fbff]
            case "glass": hex = [0xb3e8fa, 0x73bcdf, 0x558cb8, 0xe2fbff]
            case "whale": hex = [0xb3dfe8, 0x77b8d2, 0x568ba8, 0xe2fbff]
            case "sprout": hex = [0xc9e8d9, 0x8fbea8, 0x6f9f94, 0xeffff5]
            default: hex = dark ? [0x6dbfe8, 0x347bd1, 0x252c81, 0xe2fbff] : [0xc4e9f9, 0xa8d9f3, 0xa8bfee, 0xe2fbff]
            }
        }
        func makeColor(_ value: UInt) -> Color {
            Color(red: Double((value >> 16) & 255) / 255, green: Double((value >> 8) & 255) / 255, blue: Double(value & 255) / 255)
        }
        top = makeColor(hex[0]); middle = makeColor(hex[1]); bottom = makeColor(hex[2]); foam = makeColor(hex[3]); stops = Array(hex.prefix(3))
    }
    func readableInk(at position: Double) -> Color {
        let position = max(0,min(1,position)), index = position < 0.5 ? 0 : 1
        let weight = (position - Double(index) * 0.5) * 2
        func channels(_ hex: UInt) -> [Double] { [Double((hex >> 16) & 255)/255,Double((hex >> 8) & 255)/255,Double(hex & 255)/255] }
        let first = channels(stops[index]), second = channels(stops[index+1])
        let linear = zip(first,second).map { a,b -> Double in
            let value = a+(b-a)*weight
            return value <= 0.04045 ? value/12.92 : pow((value+0.055)/1.055,2.4)
        }
        let luminance = linear[0]*0.2126+linear[1]*0.7152+linear[2]*0.0722
        // Choose the stronger contrast against the actual selected pastel/dark water.
        return (luminance+0.05)/0.065 >= 1.05/(luminance+0.05) ? Color(red:0.055,green:0.13,blue:0.19) : .white
    }
}

struct HydrationLiquidLayer: View {
    @Environment(\.widgetRenderingMode) private var mode
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let level: Double
    let style: String
    let color: String
    var body: some View {
        let palette = HydrationWaterPalette(style: style, color: color, dark: scheme == .dark)
        ZStack {
            if mode == .fullColor {
                HydrationWaterWave(level: level, phase: 1.2).fill(palette.top.opacity(0.52)).offset(y: -2)
                HydrationWaterWave(level: level, phase: 3.5)
                    .fill(LinearGradient(colors: [palette.top, palette.middle, palette.bottom], startPoint: .topLeading, endPoint: .bottomTrailing))
                HydrationWaterWave(level: level, phase: 3.5, closed: false).stroke(palette.foam.opacity(0.62), lineWidth: 0.7)
            } else {
                HydrationWaterWave(level: level, phase: 1.2).fill(Color.primary.opacity(0.10)).offset(y: -2)
                HydrationWaterWave(level: level, phase: 3.5).fill(Color.primary.opacity(mode == .vibrant ? 0.22 : 0.18))
                HydrationWaterWave(level: level, phase: 3.5, closed: false).stroke(Color.primary.opacity(mode == .vibrant ? 0.62 : 0.74), lineWidth: 1)
            }
        }
        .widgetAccentable(mode == .accented)
        .allowsHitTesting(false).accessibilityHidden(true)
        .animation(reduceMotion ? nil : .easeInOut(duration: 0.65), value: level)
    }
}

// These fixed paths use the same 240x220 outlines as hydration-ui/gallery.js.
// The two ball eyes retain the original EmotionBall 02 angled facial silhouette.
private enum HydrationVectors {
    private static let expression = try! NSRegularExpression(pattern: "[MLHVQCZ]|[-+]?(?:[0-9]*\\.[0-9]+|[0-9]+(?:\\.[0-9]*)?)")
    static func svg(_ data: String) -> Path {
        let text = data as NSString
        let tokens = expression.matches(in: data, range: NSRange(location: 0, length: text.length)).map { text.substring(with: $0.range) }
        var path = Path(), index = 0, command = "", current = CGPoint.zero, start = CGPoint.zero
        func values(_ count: Int) -> [CGFloat]? {
            guard index + count <= tokens.count else { return nil }
            let result = tokens[index..<(index + count)].compactMap { Double($0).map { CGFloat($0) } }
            guard result.count == count else { return nil }
            index += count; return result
        }
        while index < tokens.count {
            if tokens[index].count == 1 && "MLHVQCZ".contains(tokens[index]) { command = tokens[index]; index += 1 }
            switch command {
            case "M", "L":
                guard let p = values(2) else { return path }; current = CGPoint(x: p[0], y: p[1])
                if command == "M" { path.move(to: current); start = current; command = "L" } else { path.addLine(to: current) }
            case "H": guard let p = values(1) else { return path }; current.x = p[0]; path.addLine(to: current)
            case "V": guard let p = values(1) else { return path }; current.y = p[0]; path.addLine(to: current)
            case "Q":
                guard let p = values(4) else { return path }; current = CGPoint(x: p[2], y: p[3]); path.addQuadCurve(to: current, control: CGPoint(x: p[0], y: p[1]))
            case "C":
                guard let p = values(6) else { return path }; current = CGPoint(x: p[4], y: p[5]); path.addCurve(to: current, control1: CGPoint(x: p[0], y: p[1]), control2: CGPoint(x: p[2], y: p[3]))
            case "Z": path.closeSubpath(); current = start; command = ""
            default: return path
            }
        }
        return path
    }
    static func box(_ style: String) -> CGRect {
        switch style {
        case "ball": return CGRect(x: 0, y: 0, width: 228.54, height: 228.44)
        case "drop": return CGRect(x: 43, y: 8, width: 154, height: 203)
        case "glass": return CGRect(x: 55, y: 37, width: 130, height: 172)
        case "whale": return CGRect(x: 14, y: 72, width: 224, height: 139)
        default: return CGRect(x: 55, y: 36, width: 131, height: 173)
        }
    }
    static func transform(_ style: String, in rect: CGRect) -> CGAffineTransform {
        let box = box(style), scale = min(rect.width / box.width, rect.height / box.height)
        return CGAffineTransform(a: scale, b: 0, c: 0, d: scale, tx: rect.midX - box.midX * scale, ty: rect.midY - box.midY * scale)
    }
    static func outline(_ style: String) -> Path {
        switch style {
        case "ball": return Path(ellipseIn: CGRect(x: 0, y: 0, width: 228.54, height: 228.44))
        case "drop": return svg("M120 12 C111 37 50 89 50 132 C50 177 80 207 120 207 C160 207 190 177 190 132 C190 89 129 37 120 12 Z")
        case "glass": return svg("M61 46 Q120 38 179 46 L170 181 Q168 200 149 202 L91 202 Q72 200 70 181 Z")
        case "whale": return svg("M54 99 C73 69 126 71 158 94 C173 106 178 125 187 131 C205 125 215 112 216 95 C231 103 234 123 225 137 C241 145 238 161 229 170 C216 158 204 157 192 166 C171 201 97 207 53 184 C15 164 19 121 54 99 Z")
        default: return svg("M69 111 Q120 103 171 111 L166 184 Q166 200 150 201 L90 201 Q74 200 74 184 Z")
        }
    }
    static func face(_ style: String) -> Path {
        var path = Path()
        if style == "ball" {
            let left = svg("M130.36 45.98 L134.98 46.81 L138.97 49.28 L141.68 53.12 L145.79 61.62 L149.63 70.25 L151.99 76.91 L152.10 79.26 L150.59 83.68 L147.10 86.78 L142.56 87.93 L137.98 86.99 L134.17 84.24 L131.69 80.25 L127.03 69.40 L121.87 58.79 L120.72 54.26 L122.15 49.83 L125.76 46.89 Z")
            let right = svg("M176.61 37.08 L180.70 38.48 L184.20 41.03 L187.03 44.31 L189.26 48.03 L192.23 53.84 L194.92 59.77 L197.27 65.84 L198.47 70.01 L198.63 72.18 L197.58 76.33 L193.83 78.08 L189.76 76.69 L186.53 73.82 L184.25 70.13 L181.87 64.07 L178.49 56.07 L174.59 48.31 L171.86 42.42 L172.62 38.30 Z")
            path.addPath(left.applying(CGAffineTransform(a: 0.98, b: 0, c: 0, d: 0.99, tx: 136.15 - 136.62 * 0.98, ty: 66.75 - 66.73 * 0.99)))
            path.addPath(right.applying(CGAffineTransform(a: 0.74, b: 0, c: 0, d: 0.98, tx: 179.92 - 185.69 * 0.74, ty: 57.97 - 57.21 * 0.98)))
        } else if style == "whale" {
            path.addEllipse(in: CGRect(x: 53.7, y: 127.5, width: 6.6, height: 9))
            path.addPath(svg("M43 152 Q55 157 64 149").strokedPath(StrokeStyle(lineWidth: 2.5, lineCap: .round)))
        }
        return path
    }
}

struct HydrationFigureShape: Shape {
    let style: String
    func path(in rect: CGRect) -> Path { HydrationVectors.outline(style).applying(HydrationVectors.transform(style, in: rect)) }
}
private struct HydrationFaceShape: Shape {
    let style: String
    var holes = false
    func path(in rect: CGRect) -> Path {
        var path = holes ? HydrationVectors.outline(style) : Path()
        path.addPath(HydrationVectors.face(style))
        return path.applying(HydrationVectors.transform(style, in: rect))
    }
}
private struct HydrationDetailShape: Shape {
    let style: String
    let data: String
    func path(in rect: CGRect) -> Path { HydrationVectors.svg(data).applying(HydrationVectors.transform(style, in: rect)) }
}
private struct HydrationPlantShape: Shape {
    let level: Double
    let part: Int
    func path(in rect: CGRect) -> Path {
        let stemTop = 104 - 50 * min(1, max(0, (level - 0.18) / 0.60))
        var path = Path()
        if part == 0 {
            path = HydrationVectors.svg("M120 183 C118 145 120 112 120 \(stemTop)")
            if level >= 0.65 { path.addPath(HydrationVectors.svg("M120 78 Q141 53 152 65")) }
        }
        if part == 1 {
            let slots: [(CGFloat, CGFloat, CGFloat)] = [(-1,111,0.95),(1,106,0.9),(-1,99,0.95),(1,91,0.8),(-1,79,0.74),(1,65,0.5)]
            let count = level >= 0.55 ? 6 : level >= 0.25 ? 4 : 2
            for (index, slot) in slots.prefix(count).enumerated() {
                let scale = slot.2 * (index < 2 && level < 0.18 ? 0.5 : 1)
                let leaf = HydrationVectors.svg("M-5 -3 C-15 2 -29 -2 -33 -11 C-25 -18 -11 -14 -5 -3 Z")
                path.addPath(leaf.applying(CGAffineTransform(a: -slot.0 * scale, b: 0, c: 0, d: scale, tx: 120, ty: max(slot.1, stemTop + 3))))
            }
        }
        if part == 2 && level >= 0.65 && level < 0.85 {
            for index in 0..<5 {
                let petal = HydrationVectors.svg("M0 1 C-2 -3 -5 -8 0 -12 C4 -9 3 -3 0 1 Z")
                path.addPath(petal.applying(CGAffineTransform(rotationAngle: Double(index) * .pi * 2 / 5).concatenating(CGAffineTransform(translationX: 152, y: 65))))
            }
        }
        if part == 3 && level >= 0.85 {
            path = HydrationVectors.svg("M152 67 C141 64 138 75 144 83 C148 89 159 88 163 81 C168 72 161 64 152 67 Z")
        }
        if part == 4 && level >= 0.85 {
            path = HydrationVectors.svg("M152 63 L148 60 L149 65 L142 64 L147 70 L152 67 L157 71 L157 66 L163 66 L156 63 L156 59 Z")
        }
        return path.applying(HydrationVectors.transform("sprout", in: rect))
    }
}

struct HydrationContainerFigure: View {
    @Environment(\.widgetRenderingMode) private var mode
    @Environment(\.colorScheme) private var scheme
    let style: String
    let color: String
    let level: Double
    private var monochrome: Bool { mode != .fullColor }
    var body: some View {
        GeometryReader { proxy in
            let rect = CGRect(origin: .zero, size: proxy.size)
            let shape = HydrationFigureShape(style: style)
            let bounds = shape.path(in: rect).boundingRect
            let palette = HydrationWaterPalette(style: style, color: color, dark: scheme == .dark)
            ZStack(alignment: .topLeading) {
                Group {
                    if style == "ball" && !monochrome {
                        shape.fill(RadialGradient(colors: [.white, Color(red:0.94,green:0.93,blue:0.90),Color(red:0.80,green:0.79,blue:0.75)],center:.init(x:0.29,y:0.22),startRadius:0,endRadius:max(bounds.width,bounds.height)))
                    } else {
                        shape.fill(monochrome ? Color.primary.opacity(style == "ball" ? 0.34 : 0.12) : Color.white.opacity(scheme == .dark ? 0.08 : 0.42))
                    }
                    ZStack(alignment: .topLeading) {
                        Color.clear
                        HydrationLiquidLayer(level: level, style: style, color: color)
                            .frame(width: bounds.width, height: bounds.height).offset(x:bounds.minX,y:bounds.minY)
                    }.frame(width:proxy.size.width,height:proxy.size.height).clipShape(shape)
                }
                .mask {
                    if monochrome && ["ball","whale"].contains(style) { HydrationFaceShape(style:style,holes:true).fill(.white,style:FillStyle(eoFill:true)) }
                    else { shape.fill(.white) }
                }
                shape.stroke(monochrome ? Color.primary.opacity(0.68) : Color(red:0.60,green:0.73,blue:0.81).opacity(0.75),lineWidth:0.8)
                if ["ball","whale"].contains(style) {
                    if monochrome { HydrationFaceShape(style:style).stroke(Color.primary.opacity(0.65),lineWidth:0.55) }
                    else { HydrationFaceShape(style:style).fill(style == "ball" ? Color(white:0.10) : (scheme == .dark && level < 0.55 ? Color(red:0.75,green:0.86,blue:0.91) : Color(red:0.16,green:0.26,blue:0.32))) }
                }
                if style == "drop" {
                    HydrationDetailShape(style:style,data:"M83 98 C68 119 68 140 78 154").stroke(monochrome ? Color.primary.opacity(0.36) : .white.opacity(0.7),style:StrokeStyle(lineWidth:1.5,lineCap:.round))
                }
                if style == "glass" {
                    HydrationDetailShape(style:style,data:"M61 46 C61 36.7 179 36.7 179 46 C179 55.3 61 55.3 61 46 Z").stroke(monochrome ? Color.primary.opacity(0.48) : Color(red:0.65,green:0.77,blue:0.84),lineWidth:0.8)
                    HydrationDetailShape(style:style,data:"M81 67 L88 178").stroke(monochrome ? Color.primary.opacity(0.3) : .white.opacity(0.65),style:StrokeStyle(lineWidth:1.7,lineCap:.round))
                }
                if style == "whale" {
                    HydrationDetailShape(style:style,data:"M96 166 Q117 158 130 180 Q116 183 106 181 Z").fill(monochrome ? Color.primary.opacity(0.25) : palette.bottom.opacity(0.55))
                }
                if style == "sprout" {
                    HydrationPlantShape(level:level,part:0).stroke(monochrome ? Color.primary.opacity(0.7) : Color(red:0.34,green:0.54,blue:0.44),style:StrokeStyle(lineWidth:1,lineCap:.round))
                    HydrationPlantShape(level:level,part:1).fill(monochrome ? Color.primary.opacity(0.62) : Color(red:0.48,green:0.67,blue:0.55))
                    HydrationPlantShape(level:level,part:2).fill(monochrome ? Color.primary.opacity(0.62) : Color(red:0.92,green:0.73,blue:0.29))
                    HydrationPlantShape(level:level,part:3).fill(monochrome ? Color.primary.opacity(0.62) : Color(red:0.87,green:0.47,blue:0.38))
                    HydrationPlantShape(level:level,part:4).fill(monochrome ? Color.primary.opacity(0.78) : Color(red:0.39,green:0.58,blue:0.44))
                    HydrationDetailShape(style:style,data:"M84 125 L88 180").stroke(monochrome ? Color.primary.opacity(0.3) : .white.opacity(0.60),style:StrokeStyle(lineWidth:1.5,lineCap:.round))
                }
            }
            .frame(width:proxy.size.width,height:proxy.size.height)
        }
        .clipped().allowsHitTesting(false).accessibilityHidden(true)
    }
}
