import ManagedSettings
import ManagedSettingsUI
import UIKit

/// The screen people see when they open a locked app.
final class MorningShield: ShieldConfigurationDataSource {
    private var screen: ShieldConfiguration {
        let night = UIColor(red: 0.07, green: 0.11, blue: 0.18, alpha: 1)
        let straw = UIColor(red: 0.96, green: 0.86, blue: 0.62, alpha: 1)
        return ShieldConfiguration(
            backgroundColor: night,
            icon: UIImage(systemName: "sunrise.fill"),
            title: .init(text: "Not yet", color: straw),
            subtitle: .init(text: "Open Dawnkeep and finish your morning. This app opens after that.", color: .white),
            primaryButtonLabel: .init(text: "Close", color: night),
            primaryButtonBackgroundColor: straw
        )
    }

    override func configuration(shielding application: Application) -> ShieldConfiguration { screen }
    override func configuration(shielding application: Application, in category: ActivityCategory) -> ShieldConfiguration { screen }
    override func configuration(shielding webDomain: WebDomain) -> ShieldConfiguration { screen }
    override func configuration(shielding webDomain: WebDomain, in category: ActivityCategory) -> ShieldConfiguration { screen }
}
