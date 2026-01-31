/**
 * Web Login Page Object
 *
 * Currently configured for SauceDemo public demo site
 * Update the selectors below to match your target application
 */
class LoginPage {
    // SauceDemo selectors (working demo)
    get usernameInput() { return $('#user-name'); }
    get passwordInput() { return $('#password'); }
    get loginButton() { return $('#login-button'); }
    get errorMessage() { return $('[data-test="error"]'); }
    get successIndicator() { return $('.inventory_list'); } // Visible after successful login

    // UNCOMMENT AND UPDATE THESE FOR YOUR TARGET SITE:
    // get usernameInput() { return $('#username'); } // or $('input[name="email"]')
    // get passwordInput() { return $('#password'); } // or $('input[name="password"]')
    // get loginButton() { return $('button[type="submit"]'); } // or $('#login-button')
    // get errorMessage() { return $('.error-message'); }
    // get successIndicator() { return $('.user-profile'); } // Element visible after successful login

    /**
     * Navigate to login page
     */
    async open() {
        await browser.url('/'); // SauceDemo opens directly to login
        // For your target site, update to: await browser.url('/login');
    }

    /**
     * Perform login action
     * @param {string} username
     * @param {string} password
     */
    async login(username, password) {
        await this.usernameInput.waitForDisplayed({ timeout: 10000 });
        await this.usernameInput.setValue(username);
        await this.passwordInput.setValue(password);
        await this.loginButton.click();
    }

    /**
     * Check if login was successful
     * @returns {Promise<boolean>}
     */
    async isLoginSuccessful() {
        try {
            await this.successIndicator.waitForDisplayed({ timeout: 10000 });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Get error message text
     * @returns {Promise<string>}
     */
    async getErrorMessage() {
        await this.errorMessage.waitForDisplayed({ timeout: 5000 });
        return await this.errorMessage.getText();
    }

    /**
     * Check if we're on the login page
     * @returns {Promise<boolean>}
     */
    async isOnLoginPage() {
        await this.usernameInput.waitForDisplayed({ timeout: 10000 });
        return await this.usernameInput.isDisplayed();
    }

    /**
     * Check if error message is displayed
     * @returns {Promise<boolean>}
     */
    async isErrorDisplayed() {
        try {
            await this.errorMessage.waitForDisplayed({ timeout: 5000 });
            return await this.errorMessage.isDisplayed();
        } catch (error) {
            return false;
        }
    }

    /**
     * Check if error message contains expected text
     * @param {string} expectedText
     * @returns {Promise<boolean>}
     */
    async errorContains(expectedText) {
        try {
            const message = await this.getErrorMessage();
            return message.toLowerCase().includes(expectedText.toLowerCase());
        } catch (error) {
            return false;
        }
    }
}

module.exports = new LoginPage();
