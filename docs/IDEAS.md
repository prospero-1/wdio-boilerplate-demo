# WDIO Boilerplate Ideas & Feature Concepts

A collection of ideas for future enhancements to the test automation framework.

---

## Idea 001: Step-by-Step Screenshot Capture

### Concept

Capture a screenshot at every test step, creating a visual execution timeline. Each step in the dashboard would show its corresponding screenshot, allowing reviewers to see exactly what the app looked like at each point in the test.

### Visual Example

```
+-- Test: should login with valid credentials ----------------------------------+
|                                                                               |
|  Step 1: Navigate to login page                                    [PASS]    |
|  +---------------------------+                                                |
|  |  [Screenshot]             |  Action: await LoginPage.open()               |
|  |                           |  Duration: 1.2s                               |
|  |  +---------------------+  |  URL: https://saucedemo.com                   |
|  |  |   Login Form        |  |                                               |
|  |  |   [Username]        |  |                                               |
|  |  |   [Password]        |  |                                               |
|  |  |   [Login Btn]       |  |                                               |
|  |  +---------------------+  |                                               |
|  +---------------------------+                                                |
|                                                                               |
|  Step 2: Enter username                                            [PASS]    |
|  +---------------------------+                                                |
|  |  [Screenshot]             |  Action: await usernameInput.setValue(...)    |
|  |                           |  Value: "standard_user"                       |
|  |  +---------------------+  |  Duration: 0.3s                               |
|  |  |   Login Form        |  |                                               |
|  |  |   [standard_user__] |  |  <- Cursor visible in field                  |
|  |  |   [Password]        |  |                                               |
|  |  |   [Login Btn]       |  |                                               |
|  |  +---------------------+  |                                               |
|  +---------------------------+                                                |
|                                                                               |
|  Step 3: Enter password                                            [PASS]    |
|  +---------------------------+                                                |
|  |  [Screenshot]             |  Action: await passwordInput.setValue(...)    |
|  |                           |  Value: "********"                            |
|  |  +---------------------+  |  Duration: 0.2s                               |
|  |  |   Login Form        |  |                                               |
|  |  |   [standard_user  ] |  |                                               |
|  |  |   [••••••••••••••] |  |  <- Password masked                           |
|  |  |   [Login Btn]       |  |                                               |
|  |  +---------------------+  |                                               |
|  +---------------------------+                                                |
|                                                                               |
|  Step 4: Click login button                                        [PASS]    |
|  +---------------------------+                                                |
|  |  [Screenshot]             |  Action: await loginButton.click()            |
|  |                           |  Duration: 0.8s                               |
|  |  +---------------------+  |                                               |
|  |  |   Products Page     |  |  <- Successful navigation                    |
|  |  |   [Item 1] [Item 2] |  |                                               |
|  |  |   [Item 3] [Item 4] |  |                                               |
|  |  +---------------------+  |                                               |
|  +---------------------------+                                                |
|                                                                               |
+-------------------------------------------------------------------------------+
```

### Benefits

1. **Visual debugging** - See exactly what happened at each step
2. **Failure analysis** - Pinpoint the exact moment things went wrong
3. **Documentation** - Auto-generated visual test documentation
4. **Stakeholder demos** - Non-technical people can understand test coverage
5. **Regression detection** - Visual diffs between runs (future enhancement)

### Configuration: Debug Mode Tag

This feature should be **opt-in per test** - a debugging tool, not always-on. Screenshot capture adds overhead (~100-200ms per step) and storage cost, so it should only run when explicitly requested.

**Activation Methods:**

```javascript
// Method 1: Tag in test title
it('@debug should login with valid credentials', async () => { ... });

// Method 2: Mocha tag/grep
it('should login with valid credentials', { tags: ['@debug'] }, async () => { ... });

// Method 3: Environment variable (all tests)
// STEP_DEBUG=true npm run test:web:local

// Method 4: Specific test file flag
describe('Login Tests', function() {
    this.debug = true;  // Enable for entire suite
    ...
});
```

**Recommended: Title Tag Approach**

Simple, visible, works with existing Mocha:

```javascript
// Debug mode ON - captures screenshots at each step
it('@debug should login with valid credentials', async () => {
    await step('Navigate to login page', () => LoginPage.open());
    await step('Enter credentials', () => LoginPage.login(user, pass));
    await step('Verify success', () => LoginPage.isLoginSuccessful());
});

// Debug mode OFF - runs normally, no step screenshots
it('should login with valid credentials', async () => {
    await LoginPage.open();
    await LoginPage.login(user, pass);
    assert(await LoginPage.isLoginSuccessful());
});
```

**How It Works:**

```javascript
// In step.helper.js
function isDebugMode() {
    // Check environment variable
    if (process.env.STEP_DEBUG === 'true') return true;

    // Check test title for @debug tag
    const testTitle = browser.currentTest?.title || '';
    if (testTitle.includes('@debug')) return true;

    // Check suite-level flag
    if (browser.currentTest?.parent?.debug) return true;

    return false;
}

async function step(description, action) {
    if (!isDebugMode()) {
        // Skip screenshot capture, just run the action
        return await action();
    }

    // Full debug mode with screenshots...
    stepCounter++;
    // ... rest of implementation
}
```

**Usage Scenarios:**

| Scenario | How to Enable |
|----------|---------------|
| Debug one failing test | Add `@debug` to test title |
| Debug entire suite | Add `this.debug = true` to describe block |
| Debug all tests in a run | `STEP_DEBUG=true npm run test:web:local` |
| CI/CD normal runs | No flag = no overhead |
| Investigate BrowserStack failure | Re-run specific test with `@debug` tag |

**Dashboard Indicator:**

Tests run in debug mode would show a badge in the dashboard:

```
+-- Test: should login with valid credentials ----[DEBUG MODE]---[PASS]--+
|  [5 steps captured with screenshots]                                    |
+-------------------------------------------------------------------------+
```

**Benefits of Opt-In Approach:**

1. **No performance penalty** on regular test runs
2. **Developer control** - enable only when needed
3. **Storage efficient** - screenshots only when debugging
4. **Clear intent** - `@debug` tag signals "I'm investigating this"
5. **CI-friendly** - normal runs stay fast, debug runs are explicit

---

## Mini Plan: Step Screenshot Implementation

### Phase 1: Step Wrapper Function

Create a utility that wraps test actions, captures screenshots, and logs step metadata.

**File:** `test/helpers/step.helper.js`

```javascript
const fs = require('fs');
const path = require('path');

// Global step counter per test
let stepCounter = 0;
let currentTestSteps = [];
let debugModeEnabled = false;

/**
 * Check if debug mode is active for current test
 */
function isDebugMode() {
    // Environment variable overrides everything
    if (process.env.STEP_DEBUG === 'true') return true;

    // Check test title for @debug tag
    const testTitle = browser.currentTest?.title || '';
    if (testTitle.includes('@debug')) return true;

    // Check suite-level debug flag
    if (browser.currentTest?.parent?.ctx?.debug) return true;

    return false;
}

/**
 * Execute a test step with optional screenshot capture
 * Screenshots only captured when @debug tag present or STEP_DEBUG=true
 *
 * @param {string} description - Human-readable step description
 * @param {Function} action - Async function to execute
 */
async function step(description, action) {
    const debug = isDebugMode();

    // Fast path: no debug mode, just run the action
    if (!debug) {
        return await action();
    }

    // Debug mode: capture screenshots and timing
    stepCounter++;
    const stepNumber = stepCounter;
    const startTime = Date.now();

    let status = 'passed';
    let error = null;
    let screenshotPath = null;

    try {
        // Execute the action
        await action();

        // Capture screenshot after successful action
        screenshotPath = await captureStepScreenshot(stepNumber, description);

    } catch (err) {
        status = 'failed';
        error = err.message;

        // Still capture screenshot on failure
        screenshotPath = await captureStepScreenshot(stepNumber, description, true);

        throw err; // Re-throw to fail the test
    } finally {
        const duration = Date.now() - startTime;

        // Record step data
        currentTestSteps.push({
            number: stepNumber,
            description,
            status,
            duration,
            screenshot: screenshotPath,
            error,
            timestamp: new Date().toISOString()
        });
    }
}

/**
 * Capture screenshot for a step
 */
async function captureStepScreenshot(stepNumber, description, isError = false) {
    const testName = sanitizeFilename(browser.currentTest?.title || 'unknown');
    const stepDesc = sanitizeFilename(description);
    const filename = `step-${stepNumber.toString().padStart(2, '0')}-${stepDesc}${isError ? '-ERROR' : ''}.png`;

    const screenshotDir = path.join(process.cwd(), 'test-reports', 'screenshots', testName);

    // Ensure directory exists
    if (!fs.existsSync(screenshotDir)) {
        fs.mkdirSync(screenshotDir, { recursive: true });
    }

    const filepath = path.join(screenshotDir, filename);
    await browser.saveScreenshot(filepath);

    return filepath;
}

/**
 * Reset step counter (call in beforeEach)
 */
function resetSteps() {
    stepCounter = 0;
    currentTestSteps = [];
}

/**
 * Get recorded steps (call in afterEach to save)
 */
function getSteps() {
    return [...currentTestSteps];
}

function sanitizeFilename(str) {
    return str.replace(/[^a-z0-9]/gi, '-').substring(0, 30);
}

module.exports = { step, resetSteps, getSteps };
```

### Phase 2: Test Integration

Update tests to use the step wrapper.

**Before:**
```javascript
it('should login with valid credentials', async () => {
    await LoginPage.open();
    await LoginPage.login(username, password);
    const isSuccessful = await LoginPage.isLoginSuccessful();
    assert.strictEqual(isSuccessful, true);
});
```

**After:**
```javascript
const { step, resetSteps, getSteps } = require('../../helpers/step.helper');

beforeEach(() => {
    resetSteps();
});

afterEach(async function() {
    // Attach steps to test result (for reporter)
    this.test.steps = getSteps();
});

it('should login with valid credentials', async () => {
    await step('Navigate to login page', async () => {
        await LoginPage.open();
    });

    await step('Enter username', async () => {
        await LoginPage.usernameInput.setValue(username);
    });

    await step('Enter password', async () => {
        await LoginPage.passwordInput.setValue(password);
    });

    await step('Click login button', async () => {
        await LoginPage.loginButton.click();
    });

    await step('Verify login success', async () => {
        const isSuccessful = await LoginPage.isLoginSuccessful();
        assert.strictEqual(isSuccessful, true);
    });
});
```

### Phase 3: Custom Reporter Enhancement

Modify or create a reporter that captures step data into JSON.

**File:** `test/reporters/step-reporter.js`

```javascript
const WDIOReporter = require('@wdio/reporter').default;
const fs = require('fs');
const path = require('path');

class StepReporter extends WDIOReporter {
    constructor(options) {
        super(options);
        this.testResults = [];
    }

    onTestEnd(test) {
        this.testResults.push({
            name: test.title,
            status: test.state,
            duration: test._duration,
            steps: test.steps || [],  // Captured from afterEach
            error: test.error?.message || null
        });
    }

    onRunnerEnd() {
        const outputPath = path.join(
            process.cwd(),
            'test-reports',
            'steps',
            `steps-${Date.now()}.json`
        );

        fs.mkdirSync(path.dirname(outputPath), { recursive: true });
        fs.writeFileSync(outputPath, JSON.stringify(this.testResults, null, 2));
    }
}

module.exports = StepReporter;
```

### Phase 4: Dashboard Integration

Enhance the dashboard generator to read step data and display it.

**Data Structure:**
```json
{
    "testName": "should login with valid credentials",
    "status": "passed",
    "steps": [
        {
            "number": 1,
            "description": "Navigate to login page",
            "status": "passed",
            "duration": 1200,
            "screenshot": "test-reports/screenshots/should-login/step-01-navigate.png"
        },
        {
            "number": 2,
            "description": "Enter username",
            "status": "passed",
            "duration": 300,
            "screenshot": "test-reports/screenshots/should-login/step-02-enter-username.png"
        }
    ]
}
```

**Dashboard HTML:**
```html
<div class="test-steps">
    <div class="step" data-status="passed">
        <div class="step-header">
            <span class="step-number">1</span>
            <span class="step-desc">Navigate to login page</span>
            <span class="step-status passed">PASS</span>
            <span class="step-duration">1.2s</span>
        </div>
        <div class="step-details" style="display:none">
            <img src="screenshots/step-01.png" class="step-screenshot" />
            <div class="step-meta">
                <code>await LoginPage.open()</code>
            </div>
        </div>
    </div>
    <!-- More steps... -->
</div>
```

### Phase 5: Screenshot Optimization

Handle screenshot storage efficiently.

**Options:**

1. **Thumbnail generation** - Create small thumbs for dashboard, full-size on click
2. **Base64 inline** - Embed small screenshots directly in JSON (no file management)
3. **Cleanup policy** - Delete screenshots older than X days
4. **Compression** - Use PNG optimization or convert to WebP

**Recommended approach:**
- Store full screenshots in `test-reports/screenshots/`
- Generate thumbnails (200px wide) inline in dashboard
- Link to full-size on click
- Cleanup after 7 days

---

## Implementation Estimate

| Phase | Description | Complexity |
|-------|-------------|------------|
| 1 | Step wrapper function | Low |
| 2 | Test integration (update tests) | Medium |
| 3 | Custom reporter | Medium |
| 4 | Dashboard integration | Medium |
| 5 | Screenshot optimization | Low |

**Suggested order:** Phase 1 → 2 → 3 → 4 → 5

---

## Future Enhancements

- **Visual diff** - Compare screenshots between runs to detect UI changes
- **Video mode** - Stitch screenshots into a video/GIF
- **Annotation** - Highlight clicked elements in screenshots
- **Mobile gestures** - Capture swipe/scroll actions with arrows overlaid

---

## Notes

- Screenshot capture adds ~100-200ms per step (only when debug mode active)
- Debug mode activation:
  - `@debug` tag in test title (recommended for single test)
  - `this.debug = true` in describe block (for entire suite)
  - `STEP_DEBUG=true` environment variable (for all tests in run)
- Mobile screenshots may need device-specific handling
- BrowserStack already captures video, but step screenshots give more granular control
- Debug screenshots stored separately: `test-reports/screenshots/@debug/`
- Consider auto-cleanup: delete debug screenshots after 24 hours

---

## Idea 002: Local Mobile Testing (Appium)

### Problem

BrowserStack App Automate trial expired, blocking all mobile test execution. Need an alternative way to run mobile tests without cloud dependency.

### Solution

Set up local Appium to run mobile tests against Android emulator or iOS simulator.

### Requirements

**Android:**
- Android Studio installed
- Android SDK with platform tools
- AVD (Android Virtual Device) emulator configured
- Appium + UIAutomator2 driver

**iOS (Mac only):**
- Xcode installed
- iOS Simulator
- Appium + XCUITest driver

### Setup Steps

```bash
# Install Appium globally
npm install -g appium

# Install mobile drivers
appium driver install uiautomator2  # Android
appium driver install xcuitest       # iOS (Mac only)

# Start Appium server
appium
```

### Local Mobile Config

Create `config/wdio.local.mobile.conf.js`:

```javascript
const path = require('path');

exports.config = {
    runner: 'local',
    specs: ['./test/specs/mobile/**/*.js'],
    maxInstances: 1,

    capabilities: [{
        platformName: 'Android',
        'appium:deviceName': 'Pixel_7_API_33',  // Your emulator name
        'appium:platformVersion': '13.0',
        'appium:automationName': 'UiAutomator2',
        'appium:app': path.join(process.cwd(), 'apps/Android-MyDemoAppRN.apk'),
        'appium:appWaitActivity': '*',
        'appium:noReset': false
    }],

    services: ['appium'],
    appium: {
        args: ['--allow-insecure=chromedriver_autodownload']
    },

    framework: 'mocha',
    mochaOpts: {
        timeout: 60000
    },

    baseUrl: '',
    waitforTimeout: 10000
};
```

### npm Scripts

```json
{
    "test:mobile:local": "wdio run ./config/wdio.local.mobile.conf.js",
    "test:mobile:local:android": "wdio run ./config/wdio.local.mobile.conf.js --spec ./test/specs/mobile/login.test.js"
}
```

### Benefits

1. **No cloud costs** - Free local testing
2. **Faster feedback** - No upload/queue time
3. **Offline capable** - Works without internet
4. **Debug friendly** - Can inspect emulator directly

### Limitations

1. **iOS requires Mac** - Can't test iOS on Windows/Linux
2. **Resource intensive** - Emulators use significant RAM/CPU
3. **Device coverage** - Limited to emulated devices
4. **No parallelization** - Single device at a time (without extra setup)

### Recommended Approach

Use local Appium for development/debugging, BrowserStack for CI/CD and cross-device coverage (when subscription is active).

### Status

**Not implemented** - Requires Android Studio / emulator setup on local machine
