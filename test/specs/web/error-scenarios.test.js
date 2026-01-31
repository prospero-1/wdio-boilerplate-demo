const LoginPage = require('../../pageobjects/web/login.page');
const InventoryPage = require('../../pageobjects/web/inventory.page');
const CartPage = require('../../pageobjects/web/cart.page');
const CheckoutPage = require('../../pageobjects/web/checkout.page');
const assert = require('assert');
const { WEB_CREDENTIALS, TIMEOUTS } = require('../../constants');

/**
 * Web Negative/Error Scenario Tests
 *
 * Tests for invalid inputs, validation errors, and edge cases
 * Target: SauceDemo (saucedemo.com)
 */
describe('Web Error Scenarios', () => {
    describe('Login Validation', () => {
        beforeEach(async () => {
            await LoginPage.open();
        });

        it('should show error for empty username', async () => {
            await LoginPage.login('', WEB_CREDENTIALS.STANDARD_USER.password);

            const isErrorDisplayed = await LoginPage.isErrorDisplayed();
            assert.strictEqual(isErrorDisplayed, true, 'Error should be displayed for empty username');

            const errorContainsUsername = await LoginPage.errorContains('username');
            assert.strictEqual(errorContainsUsername, true, 'Error should mention username');
        });

        it('should show error for empty password', async () => {
            await LoginPage.login(WEB_CREDENTIALS.STANDARD_USER.username, '');

            const isErrorDisplayed = await LoginPage.isErrorDisplayed();
            assert.strictEqual(isErrorDisplayed, true, 'Error should be displayed for empty password');

            const errorContainsPassword = await LoginPage.errorContains('password');
            assert.strictEqual(errorContainsPassword, true, 'Error should mention password');
        });

        it('should show error for locked out user', async () => {
            // SauceDemo has a special locked_out_user account
            await LoginPage.login(WEB_CREDENTIALS.LOCKED_OUT_USER.username, WEB_CREDENTIALS.LOCKED_OUT_USER.password);

            const isErrorDisplayed = await LoginPage.isErrorDisplayed();
            assert.strictEqual(isErrorDisplayed, true, 'Error should be displayed for locked user');

            const errorContainsLocked = await LoginPage.errorContains('locked');
            assert.strictEqual(errorContainsLocked, true, 'Error should mention locked');
        });

        it('should show error for invalid credentials', async () => {
            await LoginPage.login(WEB_CREDENTIALS.INVALID_USER.username, WEB_CREDENTIALS.INVALID_USER.password);

            const isErrorDisplayed = await LoginPage.isErrorDisplayed();
            assert.strictEqual(isErrorDisplayed, true, 'Error should be displayed for invalid credentials');

            const isLoginSuccessful = await LoginPage.isLoginSuccessful();
            assert.strictEqual(isLoginSuccessful, false, 'Login should fail with invalid credentials');
        });
    });

    describe('Checkout Validation', () => {
        before(async () => {
            // Login first
            await LoginPage.open();
            await LoginPage.login(WEB_CREDENTIALS.STANDARD_USER.username, WEB_CREDENTIALS.STANDARD_USER.password);
            await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
        });

        beforeEach(async () => {
            // Navigate to checkout info step for each test
            await browser.url('/inventory.html');
            await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
            await InventoryPage.addProductToCart(0);
            await InventoryPage.goToCart();
            await CartPage.checkout();
        });

        it('should show error when submitting empty checkout form', async () => {
            const onInfoStep = await CheckoutPage.isOnInfoStep();
            assert.strictEqual(onInfoStep, true, 'Should be on checkout info step');

            await CheckoutPage.submitEmpty();

            const isValidationError = await CheckoutPage.isValidationErrorDisplayed();
            assert.strictEqual(isValidationError, true, 'Validation error should appear');
        });

        it('should show error when first name is missing', async () => {
            await CheckoutPage.fillShippingInfo('', 'User', '12345');
            await CheckoutPage.continue();

            const errorText = await CheckoutPage.getValidationError();
            assert.ok(
                errorText.toLowerCase().includes('first name'),
                `Error should mention first name, got: ${errorText}`
            );
        });

        it('should show error when last name is missing', async () => {
            await CheckoutPage.fillShippingInfo('Test', '', '12345');
            await CheckoutPage.continue();

            const errorText = await CheckoutPage.getValidationError();
            assert.ok(
                errorText.toLowerCase().includes('last name'),
                `Error should mention last name, got: ${errorText}`
            );
        });

        it('should show error when postal code is missing', async () => {
            await CheckoutPage.fillShippingInfo('Test', 'User', '');
            await CheckoutPage.continue();

            const errorText = await CheckoutPage.getValidationError();
            assert.ok(
                errorText.toLowerCase().includes('postal code'),
                `Error should mention postal code, got: ${errorText}`
            );
        });
    });
});
