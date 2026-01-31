const MobilePage = require('./base.page');

/**
 * Mobile App Login Page Object
 *
 * Configured for SauceLabs My Demo App RN
 * https://github.com/saucelabs/my-demo-app-rn
 *
 * Handles both Android and iOS with platform-specific selectors
 */
class LoginPage extends MobilePage {
    // Platform-adaptive selectors
    get menuButton() {
        // iOS uses a tab bar, Android uses hamburger menu
        if (this.isIOS) {
            // iOS: Menu is the 3rd tab in the bottom tab bar
            return $('~tab bar option menu');
        }
        return $('~open menu');
    }

    get loginMenuItem() {
        // Same accessibility ID on both platforms
        return $('~menu item log in');
    }

    get usernameInput() {
        // Same accessibility ID on both platforms
        return $('~Username input field');
    }

    get passwordInput() {
        // Same accessibility ID on both platforms
        return $('~Password input field');
    }

    get loginButton() {
        // Same accessibility ID on both platforms
        return $('~Login button');
    }

    get errorMessage() {
        return $('~generic-error-message');
    }

    get successIndicator() {
        // iOS uses "Products", Android uses "products screen"
        if (this.isIOS) {
            return $('~Products');
        }
        return $('~products screen');
    }

    get logoutMenuItem() {
        // Same accessibility ID on both platforms
        return $('~menu item log out');
    }

    /**
     * Wait for app to load (products catalog appears first)
     */
    async waitForAppToLoad() {
        // Wait for the app to fully load
        await driver.pause(3000);

        // Wait for the menu button to appear (tab bar on iOS, hamburger on Android)
        await this.menuButton.waitForDisplayed({ timeout: 20000 });
    }

    /**
     * Navigate to login screen via menu
     */
    async openLoginScreen() {
        await this.waitForAppToLoad();
        await this.menuButton.click();
        await driver.pause(1000); // Wait for menu animation
        await this.loginMenuItem.waitForDisplayed({ timeout: 5000 });
        await this.loginMenuItem.click();
        await this.usernameInput.waitForDisplayed({ timeout: 10000 });
    }

    /**
     * Perform login action
     */
    async login(username, password) {
        await this.usernameInput.waitForDisplayed({ timeout: 10000 });
        await this.usernameInput.setValue(username);
        await this.passwordInput.setValue(password);

        // Hide keyboard if needed
        try {
            if (await driver.isKeyboardShown()) {
                await driver.hideKeyboard();
            }
        } catch (e) {
            // Keyboard might not be shown
        }

        await this.loginButton.click();
    }

    /**
     * Check if login was successful
     * @param {string} screenshotPath - Optional path to save proof screenshot
     */
    async isLoginSuccessful(screenshotPath = null) {
        try {
            await this.successIndicator.waitForDisplayed({ timeout: 15000 });
            await this.menuButton.click();
            await this.logoutMenuItem.waitForDisplayed({ timeout: 5000 });

            // Capture screenshot showing logout option (proof of successful login)
            if (screenshotPath) {
                await browser.saveScreenshot(screenshotPath);
                console.log(`Screenshot saved: ${screenshotPath}`);
            }

            await driver.back();
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Get error message text
     */
    async getErrorMessage() {
        try {
            await this.errorMessage.waitForDisplayed({ timeout: 5000 });
            return await this.errorMessage.getText();
        } catch (error) {
            return '';
        }
    }

    /**
     * Check if we're on the login screen
     */
    async isOnLoginScreen() {
        try {
            await this.usernameInput.waitForDisplayed({ timeout: 10000 });
            return await this.usernameInput.isDisplayed();
        } catch (error) {
            return false;
        }
    }

    /**
     * Perform logout via menu
     */
    async logout() {
        await this.menuButton.click();
        await driver.pause(1000);
        await this.logoutMenuItem.waitForDisplayed({ timeout: 5000 });
        await this.logoutMenuItem.click();
        await driver.pause(2000);
    }

    /**
     * Check if user is logged out (login menu item visible)
     */
    async isLoggedOut() {
        try {
            await this.menuButton.click();
            await driver.pause(1000);
            await this.loginMenuItem.waitForDisplayed({ timeout: 5000 });
            const isVisible = await this.loginMenuItem.isDisplayed();
            // Close menu by tapping back or elsewhere
            try {
                await driver.back();
            } catch (e) {
                // Ignore
            }
            await driver.pause(500);
            return isVisible;
        } catch (error) {
            return false;
        }
    }
}

module.exports = new LoginPage();
