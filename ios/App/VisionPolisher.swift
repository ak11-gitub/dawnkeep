import Foundation
#if canImport(FoundationModels)
import FoundationModels
#endif

/// Optional rewrite using Apple's on-device model. Hidden where it is unavailable.
enum VisionPolisher {
    static var isAvailable: Bool {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) { return SystemLanguageModel.default.isAvailable }
        #endif
        return false
    }

    static func polish(_ draft: String) async throws -> String {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            let session = LanguageModelSession(instructions: """
            Rewrite the person's notes as a first-person, present-tense passage they will hear every morning. \
            Use plain, concrete words. Keep every fact, name and number. Add nothing they did not say. \
            Keep it under 200 words. Return only the passage.
            """)
            return try await session.respond(to: draft).content
        }
        #endif
        return draft
    }
}
