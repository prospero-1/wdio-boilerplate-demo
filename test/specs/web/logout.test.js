const LoginPage = require('../../pageobjects/web/login.page');
const InventoryPage = require('../../pageobjects/web/inventory.page');
const assert = require('assert');
const { WEB_CREDENTIALS, TIMEOUTS } = require('../../constants');

/**
 * Web Logout Tests
 *
 * Tests for logout functionality
 * Target: SauceDemo (saucedemo.com)
 */
describe('Web Logout Tests', () => {
    beforeEach(async () => {
        // Fresh login for each test
        await LoginPage.open();
        await LoginPage.login(WEB_CREDENTIALS.STANDARD_USER.username, WEB_CREDENTIALS.STANDARD_USER.password);
        await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
    });

    it('should logout successfully via menu', async () => {
        // Verify we're logged in
        const isInventoryDisplayed = await InventoryPage.isDisplayed();
        assert.strictEqual(isInventoryDisplayed, true, 'Should be on inventory page');

        // Perform logout
        await InventoryPage.logout();

        // Verify we're back on login page
        await LoginPage.usernameInput.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
        const isOnLoginPage = await LoginPage.isOnLoginPage();
        assert.strictEqual(isOnLoginPage, true, 'Should be redirected to login page after logout');
    });

    it('should clear session after logout', async () => {
        // Perform logout
        await InventoryPage.logout();
        await LoginPage.usernameInput.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

        // Try to access inventory directly
        await browser.url('/inventory.html');

        // Should be redirected to login or show error
        const isOnLoginPage = await LoginPage.isOnLoginPage();
        assert.strictEqual(isOnLoginPage, true, 'Should not access inventory without login');

        // Should show error
        const isErrorDisplayed = await LoginPage.isErrorDisplayed();
        assert.strictEqual(isErrorDisplayed, true, 'Should show error for unauthorized access');
    });

    it('should allow login again after logout', async () => {
        // Perform logout
        await InventoryPage.logout();
        await LoginPage.usernameInput.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

        // Login again
        await LoginPage.login(WEB_CREDENTIALS.STANDARD_USER.username, WEB_CREDENTIALS.STANDARD_USER.password);

        // Verify successful login
        const isInventoryDisplayed = await InventoryPage.isDisplayed();
        assert.strictEqual(isInventoryDisplayed, true, 'Should be able to login again after logout');
    });
});
