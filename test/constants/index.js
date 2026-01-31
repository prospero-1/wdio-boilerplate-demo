/**
 * Test Constants
 *
 * Centralized configuration for test data, credentials, and timeouts.
 * Update these values when switching to a different target application.
 */

// Timeouts (in milliseconds)
const TIMEOUTS = {
    ELEMENT_WAIT: 10000,    // Standard element wait
    PAGE_LOAD: 15000,       // Full page/screen load
    ANIMATION: 500,         // UI animation settle
    NETWORK: 30000,         // Network operations (BrowserStack cloud)
    ERROR_MESSAGE: 5000,    // Error/validation message display
    APP_STARTUP: 20000      // Mobile app cold start
};

// Web Credentials (SauceDemo - saucedemo.com)
const WEB_CREDENTIALS = {
    STANDARD_USER: {
        username: 'standard_user',
        password: 'secret_sauce'
    },
    LOCKED_OUT_USER: {
        username: 'locked_out_user',
        password: 'secret_sauce'
    },
    PROBLEM_USER: {
        username: 'problem_user',
        password: 'secret_sauce'
    },
    INVALID_USER: {
        username: 'invalid_user',
        password: 'invalid_password'
    }
};

// Mobile Credentials (SauceLabs My Demo App RN)
const MOBILE_CREDENTIALS = {
    VALID_USER: {
        username: 'bob@example.com',
        password: '10203040'
    },
    INVALID_USER: {
        username: 'invalid@example.com',
        password: 'wrongpassword'
    }
};

// URLs
const URLS = {
    WEB_BASE: process.env.WEB_BASE_URL || 'https://www.saucedemo.com',
    INVENTORY: '/inventory.html',
    CART: '/cart.html',
    CHECKOUT_STEP_ONE: '/checkout-step-one.html',
    CHECKOUT_STEP_TWO: '/checkout-step-two.html',
    CHECKOUT_COMPLETE: '/checkout-complete.html'
};

// Test Data
const TEST_DATA = {
    CHECKOUT: {
        firstName: 'Test',
        lastName: 'User',
        postalCode: '12345'
    }
};

module.exports = {
    TIMEOUTS,
    WEB_CREDENTIALS,
    MOBILE_CREDENTIALS,
    URLS,
    TEST_DATA
};
