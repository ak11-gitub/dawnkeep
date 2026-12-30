import AVFoundation
import Observation
import Speech

/// Speech to text. Stays on the device wherever the language supports it.
/// Not main-actor isolated: the audio tap runs on a real-time audio thread.
@Observable
final class Dictation {
    private(set) var isListening = false
    var problem: String?

    @ObservationIgnored private let engine = AVAudioEngine()
    @ObservationIgnored private var request: SFSpeechAudioBufferRecognitionRequest?
    @ObservationIgnored private var task: SFSpeechRecognitionTask?

    /// `onText` receives the whole transcript so far, on the main thread.
    func start(onText: @escaping (String) -> Void) {
        problem = nil
        SFSpeechRecognizer.requestAuthorization { speech in
            AVAudioApplication.requestRecordPermission { mic in
                DispatchQueue.main.async {
                    guard speech == .authorized, mic else {
                        self.problem = "Allow the microphone and speech recognition in iOS Settings, or type instead."
                        return
                    }
                    self.begin(onText)
                }
            }
        }
    }

    private func begin(_ onText: @escaping (String) -> Void) {
        guard !isListening else { return }
        guard let recognizer = SFSpeechRecognizer() ?? SFSpeechRecognizer(locale: Locale(identifier: "en-US")),
              recognizer.isAvailable else {
            problem = "Dictation is not available right now. You can type instead."
            return
        }
        let request = SFSpeechAudioBufferRecognitionRequest()
        request.shouldReportPartialResults = true
        request.addsPunctuation = true
        request.requiresOnDeviceRecognition = recognizer.supportsOnDeviceRecognition
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.record, mode: .measurement, options: .duckOthers)
            try session.setActive(true, options: .notifyOthersOnDeactivation)
            let input = engine.inputNode
            let format = input.outputFormat(forBus: 0)
            guard format.sampleRate > 0, format.channelCount > 0 else {
                problem = "No microphone was found."
                return
            }
            input.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in
                request.append(buffer)
            }
            engine.prepare()
            try engine.start()
        } catch {
            engine.inputNode.removeTap(onBus: 0)
            problem = "The microphone could not start: \(error.localizedDescription)"
            return
        }
        self.request = request
        isListening = true
        task = recognizer.recognitionTask(with: request) { result, error in
            let text = result?.bestTranscription.formattedString
            let ended = error != nil || (result?.isFinal ?? false)
            DispatchQueue.main.async {
                guard self.request === request else { return }
                if let text, !text.isEmpty { onText(text) }
                if ended { self.stop() }
            }
        }
    }

    func stop() {
        guard isListening else { return }
        isListening = false
        engine.stop()
        engine.inputNode.removeTap(onBus: 0)
        request?.endAudio()
        task?.finish()
        request = nil
        task = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }
}
