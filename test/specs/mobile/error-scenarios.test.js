const LoginPage = require('../../pageobjects/mobile/login.page');
const ProductsPage = require('../../pageobjects/mobile/products.page');
const assert = require('assert');

/**
 * Mobile Error Scenario Tests for SauceLabs My Demo App RN
 *
 * Tests for invalid inputs and error handling
 */
describe('Mobile App Error Scenarios', () => {
    before(async () => {
        await ProductsPage.waitForLoad();
    });

    describe('Login Validation', () => {
        beforeEach(async () => {
            // Navigate to login screen
            await LoginPage.openLoginScreen();
        });

        afterEach(async () => {
            // Navigate back to products if still on login or error screen
            try {
                const productsVisible = await ProductsPage.isDisplayed();
                if (!productsVisible) {
                    await driver.back();
                    await driver.pause(500);
                    // Try again if still not on products
                    const stillNotProducts = !(await ProductsPage.isDisplayed());
                    if (stillNotProducts) {
                        await driver.back();
                        await driver.pause(500);
                    }
                }
            } catch (e) {
                // Ignore
            }
        });

        it('should show error for invalid credentials', async () => {
            await LoginPage.login('invalid@example.com', 'wrongpassword');
            await driver.pause(2000);

            const errorMessage = await LoginPage.getErrorMessage();
            assert.ok(
                errorMessage.length > 0,
                'Error message should be displayed for invalid credentials'
            );
        });

        it('should not login with empty username', async () => {
            await LoginPage.login('', '10203040');
            await driver.pause(1000);

            // Should still be on login screen or show error
            const isOnLoginScreen = await LoginPage.isOnLoginScreen();
            const errorMessage = await LoginPage.getErrorMessage();

            assert.ok(
                isOnLoginScreen || errorMessage.length > 0,
                'Should remain on login screen or show error with empty username'
            );
        });

        it('should not login with empty password', async () => {
            await LoginPage.login('bob@example.com', '');
            await driver.pause(1000);

            // Should still be on login screen or show error
            const isOnLoginScreen = await LoginPage.isOnLoginScreen();
            const errorMessage = await LoginPage.getErrorMessage();

            assert.ok(
                isOnLoginScreen || errorMessage.length > 0,
                'Should remain on login screen or show error with empty password'
            );
        });
    });
});
