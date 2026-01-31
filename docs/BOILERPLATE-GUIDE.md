# Boilerplate Guide

How to use WDIO Boilerplate as a template for a new test automation project.

## Quick Start

1. Copy the entire `wdio-boilerplate/` folder to your new project location
2. Update configuration (see sections below)
3. Run discovery utilities to find selectors for your app
4. Rewrite page objects with your app's selectors
5. Rewrite tests with your app's expected behavior

---

## Step 1: Update Constants

Edit `test/constants/index.js`:

```javascript
// Web Credentials - replace with your app's test accounts
const WEB_CREDENTIALS = {
    STANDARD_USER: {
        username: 'your_test_user',
        password: 'your_password'
    }
};

// Mobile Credentials - replace with your app's test accounts
const MOBILE_CREDENTIALS = {
    VALID_USER: {
        username: 'your_mobile_user',
        password: 'your_password'
    }
};

// URLs - replace with your app's URLs
const URLS = {
    WEB_BASE: process.env.WEB_BASE_URL || 'https://your-app.com'
};
```

---

## Step 2: Update Environment Variables

Edit `.env`:

```bash
# BrowserStack credentials
BROWSERSTACK_USERNAME=your_username
BROWSERSTACK_ACCESS_KEY=your_key

# Your app URLs
WEB_BASE_URL=https://your-app.com
MOBILE_APP_URL_ANDROID=bs://your-android-app-id
MOBILE_APP_URL_IOS=bs://your-ios-app-id

# Test credentials (optional - can use constants instead)
TEST_USERNAME=your_test_user
TEST_PASSWORD=your_password
```

---

## Step 3: Discover Selectors

### For Web Apps

Run the web selector discovery utility:

```bash
npx wdio run ./config/wdio.conf.js --spec ./test/utilities/debug/web-selectors.test.js
```

This will:
- Navigate to your login page
- Search for common form patterns
- List all interactive elements
- Take a screenshot

### For Mobile Apps

First, upload your app to BrowserStack:

```bash
curl -u "USERNAME:ACCESS_KEY" \
  -X POST "https://api-cloud.browserstack.com/app-automate/upload" \
  -F "file=@/path/to/your/app.apk"
```

Then run the mobile discovery utility:

```bash
npx wdio run ./config/wdio.browserstack.mobile.conf.js --spec ./test/utilities/debug/mobile-discovery.test.js
```

This will:
- Dump the page source XML to `test-reports/discovery/`
- Take screenshots at different app states
- Search for common UI patterns

---

## Step 4: Rewrite Page Objects

### Web Page Objects

Edit files in `test/pageobjects/web/`:

```javascript
// Example: test/pageobjects/web/login.page.js
class LoginPage {
    // Replace these selectors with your app's selectors
    get usernameInput() { return $('#your-username-field'); }
    get passwordInput() { return $('#your-password-field'); }
    get loginButton() { return $('#your-login-button'); }
    get errorMessage() { return $('.your-error-class'); }

    // Update methods as needed
    async login(username, password) {
        await this.usernameInput.setValue(username);
        await this.passwordInput.setValue(password);
        await this.loginButton.click();
    }
}
```

### Mobile Page Objects

Edit files in `test/pageobjects/mobile/`. All mobile page objects extend the base class:

```javascript
const MobilePage = require('./base.page');

class LoginPage extends MobilePage {
    // Use this.isIOS and this.isAndroid for platform-specific selectors
    get loginButton() {
        if (this.isIOS) {
            return $('~ios-login-button');
        }
        return $('~android-login-button');
    }
}
```

---

## Step 5: Rewrite Tests

Edit files in `test/specs/web/` and `test/specs/mobile/`:

```javascript
const { WEB_CREDENTIALS, TIMEOUTS } = require('../../constants');

describe('Your App Login Tests', () => {
    it('should login successfully', async () => {
        await LoginPage.open();
        await LoginPage.login(
            WEB_CREDENTIALS.STANDARD_USER.username,
            WEB_CREDENTIALS.STANDARD_USER.password
        );

        // Replace with your app's success indicator
        const isLoggedIn = await YourDashboardPage.isDisplayed();
        assert.strictEqual(isLoggedIn, true);
    });
});
```

---

## Project Structure Reference

```
your-project/
├── config/                   # Keep as-is (update browserstack.yml if needed)
├── test/
│   ├── constants/
│   │   └── index.js          # UPDATE: Your credentials, timeouts, URLs
│   ├── pageobjects/
│   │   ├── web/              # REWRITE: Your web selectors
│   │   └── mobile/
│   │       ├── base.page.js  # Keep as-is (platform detection)
│   │       └── *.page.js     # REWRITE: Your mobile selectors
│   ├── specs/
│   │   ├── web/              # REWRITE: Your web tests
│   │   └── mobile/           # REWRITE: Your mobile tests
│   └── utilities/            # Keep as-is (discovery tools)
├── scripts/                  # Keep as-is (dashboard, reports)
├── .env                      # UPDATE: Your credentials
└── browserstack.yml          # UPDATE: Your project/build names
```

---

## What You Get for Free

- WDIO configuration for local and BrowserStack testing
- Mobile base class with platform detection (`isIOS`, `isAndroid`)
- Centralized constants pattern
- HTML dashboard with historical runs
- Report archiving
- Selector discovery utilities

---

## Common Customizations

### Add a New Page Object

1. Create file in `test/pageobjects/web/` or `test/pageobjects/mobile/`
2. For mobile, extend `MobilePage`:
   ```javascript
   const MobilePage = require('./base.page');
   class NewPage extends MobilePage { }
   module.exports = new NewPage();
   ```
3. Export as singleton instance

### Add New Test Constants

Edit `test/constants/index.js`:

```javascript
const TEST_DATA = {
    CHECKOUT: {
        firstName: 'Test',
        lastName: 'User',
        postalCode: '12345'
    },
    // Add your test data here
    YOUR_FEATURE: {
        someValue: 'example'
    }
};
```

### Add New Timeouts

```javascript
const TIMEOUTS = {
    ELEMENT_WAIT: 10000,
    PAGE_LOAD: 15000,
    // Add custom timeouts
    YOUR_SLOW_OPERATION: 30000
};
```

---

## Verification Checklist

After customization, verify everything works:

```bash
# Run web tests locally
npx wdio run ./config/wdio.conf.js --spec ./test/specs/web/login.test.js

# Run on BrowserStack (web)
npx wdio run ./config/wdio.browserstack.conf.js --spec ./test/specs/web/login.test.js

# Run on BrowserStack (mobile)
npx wdio run ./config/wdio.browserstack.mobile.conf.js --spec ./test/specs/mobile/login.test.js

# Generate dashboard
npm run report:dashboard
```
