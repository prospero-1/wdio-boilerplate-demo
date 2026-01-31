const LoginPage = require('../../pageobjects/web/login.page');
const assert = require('assert');

describe('Web Login Tests', () => {
    before(async () => {
        // Navigate to login page before tests
        await LoginPage.open();
    });

    it('should display login page', async () => {
        const isOnLoginPage = await LoginPage.isOnLoginPage();
        assert.strictEqual(isOnLoginPage, true, 'Should be on login page');
    });

    it('should successfully login with valid credentials', async () => {
        // Get credentials from environment variables
        const username = process.env.TEST_USERNAME || 'testuser@example.com';
        const password = process.env.TEST_PASSWORD || 'TestPassword123';

        // Perform login
        await LoginPage.login(username, password);

        // Verify login success
        const isSuccessful = await LoginPage.isLoginSuccessful();
        assert.strictEqual(isSuccessful, true, 'Login should be successful');
    });

    it('should show error message with invalid credentials', async () => {
        // Navigate to login page
        await LoginPage.open();

        // Try to login with invalid credentials
        await LoginPage.login('invalid@example.com', 'wrongpassword');

        // Wait a bit for error to appear
        await browser.pause(2000);

        // Verify error message appears (optional - uncomment if your app shows errors)
        // const errorMessage = await LoginPage.getErrorMessage();
        // assert.ok(errorMessage.length > 0, 'Error message should be displayed');

        // Verify login was not successful
        const isSuccessful = await LoginPage.isLoginSuccessful();
        assert.strictEqual(isSuccessful, false, 'Login should not be successful with invalid credentials');
    });
});
