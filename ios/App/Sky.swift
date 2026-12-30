import SwiftUI

/// The background is the progress bar: night at the first step, daylight at the last.
enum Sky: Int, CaseIterable {
    case night, first, dawn, day

    var colors: [Color] {
        switch self {
        case .night: [Color(hex: 0x0B1220), Color(hex: 0x16233A)]
        case .first: [Color(hex: 0x13233F), Color(hex: 0x3A4F6B)]
        case .dawn: [Color(hex: 0x23405F), Color(hex: 0x7A5A4A)]
        case .day: [Color(hex: 0xBFD6E0), Color(hex: 0xF7E3B5)]
        }
    }

    var ink: Color { self == .day ? Color(hex: 0x142033) : Color(hex: 0xF6F1E4) }
    /// Button fill; its label uses `onAccent`.
    var accent: Color { self == .day ? Color(hex: 0x142033) : Color(hex: 0xF5DB9E) }
    var onAccent: Color { self == .day ? Color(hex: 0xF7EFD9) : Color(hex: 0x142033) }
    var scheme: ColorScheme { self == .day ? .light : .dark }
}

extension Color {
    init(hex: UInt32) {
        self.init(red: Double(hex >> 16 & 0xFF) / 255, green: Double(hex >> 8 & 0xFF) / 255, blue: Double(hex & 0xFF) / 255)
    }
}

private struct SkyKey: EnvironmentKey { static let defaultValue = Sky.day }

extension EnvironmentValues {
    var sky: Sky {
        get { self[SkyKey.self] }
        set { self[SkyKey.self] = newValue }
    }
}

extension View {
    func sky(_ sky: Sky) -> some View {
        frame(maxWidth: .infinity, maxHeight: .infinity)
            .background {
                LinearGradient(colors: sky.colors, startPoint: .top, endPoint: .bottom).ignoresSafeArea()
            }
            .foregroundStyle(sky.ink)
            .tint(sky.accent)
            .environment(\.sky, sky)
            .environment(\.colorScheme, sky.scheme)
            .preferredColorScheme(sky.scheme)
            .animation(.easeInOut(duration: 1.2), value: sky)
    }
}

struct MainButton: ButtonStyle {
    @Environment(\.sky) private var sky
    @Environment(\.isEnabled) private var isEnabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline)
            .frame(maxWidth: .infinity, minHeight: 54)
            .background(sky.accent, in: RoundedRectangle(cornerRadius: 14))
            .foregroundStyle(sky.onAccent)
            .opacity(isEnabled ? (configuration.isPressed ? 0.8 : 1) : 0.4)
    }
}

/// Text box with a dictation button underneath.
struct SpokenField: View {
    @Binding var text: String
    let placeholder: String
    @State private var dictation = Dictation()
    @Environment(\.sky) private var sky

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            TextField(placeholder, text: $text, axis: .vertical)
                .font(.system(.title3, design: .serif))
                .lineLimit(4...10)
                .padding(16)
                .background(sky.ink.opacity(0.1), in: RoundedRectangle(cornerRadius: 14))
                .disabled(dictation.isListening)
            Button {
                if dictation.isListening {
                    dictation.stop()
                } else {
                    let before = text.isEmpty ? "" : text + " "
                    dictation.start { text = before + $0 }
                }
            } label: {
                Label(dictation.isListening ? "Stop listening" : "Speak", systemImage: dictation.isListening ? "stop.fill" : "mic.fill")
                    .frame(minHeight: 44)
            }
            if let problem = dictation.problem { Text(problem).font(.footnote) }
        }
        .onDisappear { dictation.stop() }
    }
}
