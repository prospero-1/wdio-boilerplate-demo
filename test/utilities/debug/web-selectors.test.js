/**
 * Debug test to help find correct selectors
 *
 * Run this test to discover the correct selectors for your app:
 *   npx wdio run ./config/wdio.conf.js --spec ./test/utilities/debug/web-selectors.test.js
 *
 * This test will:
 * 1. Navigate to your login page
 * 2. Search for common login form patterns
 * 3. List all interactive elements
 * 4. Take screenshots for inspection
 */

const SelectorsHelper = require('../helpers/selectors.helper');

describe('Debug - Find Login Selectors', () => {
    it('should help identify login form selectors', async () => {
        // Navigate to login page
        await browser.url('/login'); // Update this path if needed
        await SelectorsHelper.waitForPageLoad();

        // Log current page info
        await SelectorsHelper.logPageInfo();

        // Find potential login elements
        await SelectorsHelper.findLoginElements();

        // Get all interactive elements
        await SelectorsHelper.getAllInteractiveElements();

        // Take a screenshot
        await SelectorsHelper.takeDebugScreenshot('login-page');

        console.log('\nReview the output above to identify the correct selectors for your app.');
        console.log('Update test/pageobjects/web/login.page.js with the correct selectors.\n');
    });
});
