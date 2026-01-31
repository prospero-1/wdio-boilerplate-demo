const LoginPage = require('../../pageobjects/mobile/login.page');
const ProductsPage = require('../../pageobjects/mobile/products.page');
const assert = require('assert');

/**
 * Mobile Logout Tests for SauceLabs My Demo App RN
 *
 * Tests logout functionality on mobile
 */
describe('Mobile App Logout Tests', () => {
    before(async () => {
        // Wait for app to load
        await ProductsPage.waitForLoad();

        // Login first
        await LoginPage.openLoginScreen();
        await LoginPage.login('bob@example.com', '10203040');
        await driver.pause(2000);

        // Verify login success - should be back on products
        await ProductsPage.waitForLoad();
    });

    it('should logout successfully via menu', async () => {
        // Perform logout
        await LoginPage.logout();

        // Verify logout - should see Login menu item again
        const isLoggedOut = await LoginPage.isLoggedOut();
        assert.strictEqual(isLoggedOut, true, 'Should be logged out - Login menu item should be visible');
    });

    it('should be able to login again after logout', async () => {
        // Navigate to login
        await LoginPage.openLoginScreen();

        // Login again
        await LoginPage.login('bob@example.com', '10203040');
        await driver.pause(2000);

        // Verify login success
        const isSuccessful = await LoginPage.isLoginSuccessful();
        assert.strictEqual(isSuccessful, true, 'Should be able to login after logout');
    });
});
