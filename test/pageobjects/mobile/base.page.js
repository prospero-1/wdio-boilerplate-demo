/**
 * Mobile Base Page Object
 *
 * Provides shared functionality for all mobile page objects.
 * Extend this class to get platform detection helpers.
 */
class MobilePage {
    /**
     * Helper to check if running on iOS
     */
    get isIOS() {
        return driver.capabilities.platformName?.toLowerCase() === 'ios';
    }

    /**
     * Helper to check if running on Android
     */
    get isAndroid() {
        return driver.capabilities.platformName?.toLowerCase() === 'android';
    }
}

module.exports = MobilePage;
