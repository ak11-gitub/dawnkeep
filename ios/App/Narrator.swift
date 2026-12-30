import AVFoundation
import Observation

/// Plays the vision, either the user's recording or the system voice, and records it.
@Observable
final class Narrator: NSObject, AVAudioPlayerDelegate, AVSpeechSynthesizerDelegate {
    enum State { case idle, playing, paused, finished, recording }

    private(set) var state = State.idle
    private(set) var progress = 0.0
    var problem: String?

    @ObservationIgnored private var player: AVAudioPlayer?
    @ObservationIgnored private var recorder: AVAudioRecorder?
    @ObservationIgnored private let voice = AVSpeechSynthesizer()
    @ObservationIgnored private var spokenLength = 1
    @ObservationIgnored private var timer: Timer?

    override init() {
        super.init()
        voice.delegate = self
    }

    func play(script: String, recording: URL?) {
        stop()
        // Nothing to read must not leave someone locked out.
        if recording == nil, script.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { return finish() }
        do {
            try AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
            try AVAudioSession.sharedInstance().setActive(true)
            if let recording {
                let player = try AVAudioPlayer(contentsOf: recording)
                player.delegate = self
                guard player.play() else {
                    problem = "Your recording could not be played."
                    return
                }
                self.player = player
                timer = Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [weak self] _ in
                    guard let self, let player = self.player, player.duration > 0, player.isPlaying else { return }
                    self.progress = player.currentTime / player.duration
                }
            } else {
                let utterance = AVSpeechUtterance(string: script)
                utterance.rate = AVSpeechUtteranceDefaultSpeechRate * 0.9
                utterance.voice = AVSpeechSynthesisVoice(language: AVSpeechSynthesisVoice.currentLanguageCode())
                spokenLength = max(1, (script as NSString).length)
                voice.speak(utterance)
            }
            state = .playing
        } catch {
            problem = "Audio could not start: \(error.localizedDescription)"
        }
    }

    func togglePause() {
        switch state {
        case .playing:
            if let player { player.pause() } else { voice.pauseSpeaking(at: .word) }
            state = .paused
        case .paused:
            if let player { player.play() } else { voice.continueSpeaking() }
            state = .playing
        default:
            break
        }
    }

    func startRecording(to url: URL) {
        stop()
        AVAudioApplication.requestRecordPermission { allowed in
            DispatchQueue.main.async {
                guard allowed else {
                    self.problem = "Allow the microphone in iOS Settings to record."
                    return
                }
                do {
                    try AVAudioSession.sharedInstance().setCategory(.playAndRecord, options: .defaultToSpeaker)
                    try AVAudioSession.sharedInstance().setActive(true)
                    let recorder = try AVAudioRecorder(url: url, settings: [
                        AVFormatIDKey: Int(kAudioFormatMPEG4AAC),
                        AVSampleRateKey: 44_100,
                        AVNumberOfChannelsKey: 1,
                    ])
                    guard recorder.record() else {
                        self.problem = "Recording could not start."
                        return
                    }
                    self.recorder = recorder
                    self.state = .recording
                } catch {
                    self.problem = "Recording could not start: \(error.localizedDescription)"
                }
            }
        }
    }

    func stop() {
        timer?.invalidate()
        timer = nil
        player?.stop()
        player = nil
        recorder?.stop()
        recorder = nil
        if voice.isSpeaking || voice.isPaused { voice.stopSpeaking(at: .immediate) }
        progress = 0
        state = .idle
    }

    private func finish() {
        timer?.invalidate()
        timer = nil
        player = nil
        progress = 1
        state = .finished
    }

    func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
        DispatchQueue.main.async { if self.player === player { self.finish() } }
    }

    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        DispatchQueue.main.async { if self.state == .playing { self.finish() } }
    }

    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer,
                           willSpeakRangeOfSpeechString characterRange: NSRange,
                           utterance: AVSpeechUtterance) {
        DispatchQueue.main.async {
            if self.state == .playing { self.progress = Double(characterRange.location) / Double(self.spokenLength) }
        }
    }
}
