/**
 * Helper functions for finding elements
 * Useful when inspecting and updating selectors
 */

class SelectorsHelper {
    /**
     * Log all elements that match common login form patterns
     * Use this to help identify correct selectors
     */
    async findLoginElements() {
        console.log('\n=== Searching for Login Form Elements ===\n');

        // Username/Email field candidates
        const usernameCandidates = [
            'input[type="email"]',
            'input[type="text"]',
            'input[name="username"]',
            'input[name="email"]',
            'input[id*="user"]',
            'input[id*="email"]',
            'input[placeholder*="email"]',
            'input[placeholder*="username"]'
        ];

        console.log('Username/Email field candidates:');
        for (const selector of usernameCandidates) {
            try {
                const element = await $(selector);
                if (await element.isExisting()) {
                    console.log(`  ✓ Found: ${selector}`);
                }
            } catch (e) {
                // Element not found, continue
            }
        }

        // Password field candidates
        const passwordCandidates = [
            'input[type="password"]',
            'input[name="password"]',
            'input[id*="password"]',
            'input[id*="pass"]'
        ];

        console.log('\nPassword field candidates:');
        for (const selector of passwordCandidates) {
            try {
                const element = await $(selector);
                if (await element.isExisting()) {
                    console.log(`  ✓ Found: ${selector}`);
                }
            } catch (e) {
                // Element not found, continue
            }
        }

        // Submit button candidates
        const buttonCandidates = [
            'button[type="submit"]',
            'input[type="submit"]',
            'button*=Log in',
            'button*=Sign in',
            'button*=Login',
            'a*=Log in'
        ];

        console.log('\nSubmit button candidates:');
        for (const selector of buttonCandidates) {
            try {
                const element = await $(selector);
                if (await element.isExisting()) {
                    console.log(`  ✓ Found: ${selector}`);
                }
            } catch (e) {
                // Element not found, continue
            }
        }

        console.log('\n=== End of Search ===\n');
    }

    /**
     * Take a screenshot for debugging
     * @param {string} filename - Name for the screenshot
     */
    async takeDebugScreenshot(filename = 'debug') {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const path = `./errorShots/${filename}-${timestamp}.png`;
        await browser.saveScreenshot(path);
        console.log(`Screenshot saved: ${path}`);
    }

    /**
     * Log current URL and page title
     */
    async logPageInfo() {
        const url = await browser.getUrl();
        const title = await browser.getTitle();
        console.log(`\nCurrent URL: ${url}`);
        console.log(`Page Title: ${title}\n`);
    }

    /**
     * Wait for page to load completely
     * @param {number} timeout - Timeout in milliseconds
     */
    async waitForPageLoad(timeout = 10000) {
        await browser.waitUntil(
            async () => await browser.execute(() => document.readyState === 'complete'),
            {
                timeout,
                timeoutMsg: 'Page did not load within timeout'
            }
        );
    }

    /**
     * Get all interactive elements on the page
     * Useful for understanding page structure
     */
    async getAllInteractiveElements() {
        const elements = await browser.execute(() => {
            const interactive = Array.from(document.querySelectorAll(
                'input, button, a, select, textarea'
            ));
            return interactive.map(el => ({
                tag: el.tagName,
                type: el.type,
                id: el.id,
                name: el.name,
                class: el.className,
                text: el.textContent?.trim().substring(0, 50)
            }));
        });

        console.log('\n=== Interactive Elements ===');
        console.table(elements);
        return elements;
    }
}

module.exports = new SelectorsHelper();
