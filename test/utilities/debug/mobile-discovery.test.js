/**
 * Selector Discovery Test
 *
 * This test dumps the page source to help identify correct element selectors.
 * Run this when you need to find selectors for a new app or platform.
 *
 * Run with:
 *   npx wdio run ./config/wdio.browserstack.mobile.conf.js --spec ./test/utilities/debug/mobile-discovery.test.js
 */
const fs = require('fs');
const path = require('path');

describe('Selector Discovery', () => {
    const outputDir = path.join(process.cwd(), 'test-reports', 'discovery');

    before(async () => {
        // Ensure output directory exists
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }
    });

    it('should dump initial page source', async () => {
        // Wait for app to fully load
        await driver.pause(5000);

        const platform = driver.capabilities.platformName?.toLowerCase() || 'unknown';
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

        // Take screenshot
        const screenshotPath = path.join(outputDir, `${platform}-01-initial-${timestamp}.png`);
        await browser.saveScreenshot(screenshotPath);
        console.log(`Screenshot saved: ${screenshotPath}`);

        // Get and save full page source
        const source = await driver.getPageSource();
        const sourcePath = path.join(outputDir, `${platform}-01-initial-${timestamp}.xml`);
        fs.writeFileSync(sourcePath, source);
        console.log(`Page source saved: ${sourcePath}`);

        // Log platform info
        console.log('='.repeat(80));
        console.log('PLATFORM:', platform);
        console.log('DEVICE:', driver.capabilities.deviceName);
        console.log('='.repeat(80));

        // Search for key patterns and log findings
        const patterns = ['Menu', 'menu', 'Log In', 'Login', 'login', 'Cart', 'Catalog'];
        console.log('KEY PATTERNS FOUND:');
        for (const pattern of patterns) {
            const regex = new RegExp(`[^>]*${pattern}[^<]*`, 'gi');
            const matches = source.match(regex);
            if (matches) {
                console.log(`\n"${pattern}" found ${matches.length} times:`);
                matches.slice(0, 3).forEach(m => console.log('  ', m.trim().substring(0, 200)));
            }
        }
        console.log('='.repeat(80));
    });

    it('should dump page source after clicking menu', async () => {
        const platform = driver.capabilities.platformName?.toLowerCase() || 'unknown';
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

        // Try to click the menu - use different selectors per platform
        try {
            if (platform === 'ios') {
                // Try various iOS selectors for the Menu tab
                const menuSelectors = [
                    $('~Menu'),
                    $('-ios predicate string:label == "Menu"'),
                    $('-ios class chain:**/XCUIElementTypeButton[`label == "Menu"`]'),
                    $('//XCUIElementTypeButton[@name="Menu"]')
                ];

                for (const selector of menuSelectors) {
                    try {
                        await selector.waitForDisplayed({ timeout: 3000 });
                        await selector.click();
                        console.log('Clicked menu using:', selector.selector);
                        break;
                    } catch (e) {
                        console.log('Selector failed:', selector.selector);
                    }
                }
            } else {
                // Android - use known working selector
                const menu = await $('~open menu');
                await menu.waitForDisplayed({ timeout: 5000 });
                await menu.click();
            }

            await driver.pause(2000);

            // Take screenshot of menu open state
            const screenshotPath = path.join(outputDir, `${platform}-02-menu-open-${timestamp}.png`);
            await browser.saveScreenshot(screenshotPath);
            console.log(`Screenshot saved: ${screenshotPath}`);

            // Save page source with menu open
            const source = await driver.getPageSource();
            const sourcePath = path.join(outputDir, `${platform}-02-menu-open-${timestamp}.xml`);
            fs.writeFileSync(sourcePath, source);
            console.log(`Page source saved: ${sourcePath}`);

            // Search for login-related elements
            console.log('='.repeat(80));
            console.log('SEARCHING FOR LOGIN ELEMENTS:');
            const loginPatterns = ['Log In', 'Login', 'login', 'Sign In', 'signin'];
            for (const pattern of loginPatterns) {
                const regex = new RegExp(`[^>]*${pattern}[^<]*`, 'gi');
                const matches = source.match(regex);
                if (matches) {
                    console.log(`\n"${pattern}" found:`);
                    matches.slice(0, 5).forEach(m => console.log('  ', m.trim().substring(0, 200)));
                }
            }
            console.log('='.repeat(80));

        } catch (error) {
            console.log('Error clicking menu:', error.message);
            // Still save the current state for debugging
            const screenshotPath = path.join(outputDir, `${platform}-02-error-${timestamp}.png`);
            await browser.saveScreenshot(screenshotPath);
            const source = await driver.getPageSource();
            const sourcePath = path.join(outputDir, `${platform}-02-error-${timestamp}.xml`);
            fs.writeFileSync(sourcePath, source);
        }
    });
});
