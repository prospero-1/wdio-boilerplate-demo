# WDIO Boilerplate Test Automation

Automated tests for web and mobile applications using WebDriverIO, Appium, and BrowserStack.

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Update the following in `.env`:
- `BROWSERSTACK_USERNAME` - Your BrowserStack username
- `BROWSERSTACK_ACCESS_KEY` - Your BrowserStack access key
- `WEB_BASE_URL` - URL of your web application
- `MOBILE_APP_URL` - BrowserStack app URL (bs://app-id)
- `TEST_USERNAME` - Valid test user email
- `TEST_PASSWORD` - Valid test user password

### 3. Upload Mobile App to BrowserStack

For mobile testing, you need to upload your APK (Android) or IPA (iOS) to BrowserStack:

```bash
curl -u "USERNAME:ACCESS_KEY" \
  -X POST "https://api-cloud.browserstack.com/app-automate/upload" \
  -F "file=@/path/to/your/app.apk"
```

This will return an `app_url` like `bs://c700ce60...` - use this in your `.env` file.

### 4. Update Page Object Selectors

Before running tests, you must update the selectors in the page objects to match your application:

#### Web Selectors (`test/pageobjects/web/login.page.js`)
Inspect your web app and update:
- `usernameInput` - selector for email/username field
- `passwordInput` - selector for password field
- `loginButton` - selector for login button
- `successIndicator` - element that appears after successful login

#### Mobile Selectors (`test/pageobjects/mobile/login.page.js`)
Use Appium Inspector or similar tool to find:
- `usernameInput` - accessibility id or resource-id
- `passwordInput` - accessibility id or resource-id
- `loginButton` - accessibility id or text
- `successIndicator` - element visible on home screen

## Running Tests

### Local Web Tests
```bash
# Run with setting from .env file (default: headless)
npm run test:web:local

# Run with VISIBLE browser (watch tests execute)
npm run test:web:watch

# Run in HEADLESS mode (faster, background)
npm run test:web:headless
```

### BrowserStack Web Tests (Chrome + Safari)
```bash
npm run test:web:browserstack
```

### BrowserStack Mobile Tests (Android + iOS)
```bash
npm run test:mobile:browserstack
```

### Run All BrowserStack Tests
```bash
npm run test:all:browserstack
```

## Controlling Headless Mode

You can control whether the browser is visible or runs in the background using three methods:

### Method 1: Using npm Scripts (Recommended)
```bash
# Visible browser - good for debugging and watching tests
npm run test:web:watch

# Headless mode - faster, runs in background
npm run test:web:headless
```

### Method 2: Edit .env File
Open `.env` and change the `HEADLESS` setting:
```bash
HEADLESS=true   # Background mode (faster)
HEADLESS=false  # Visible browser (debugging)
```
Then run: `npm run test:web:local`

### Method 3: Edit Config Directly
Open `config/wdio.conf.js` around line 27 and modify the args array:
```javascript
args: [
    ...(process.env.HEADLESS !== 'false' ? ['--headless'] : []),
    '--disable-gpu',
    '--window-size=1920,1080',
```

**When to use each mode:**
- **Visible mode** (`npm run test:web:watch`):
  - Debugging tests
  - Demonstrating tests to stakeholders
  - Learning how tests interact with the application
  - First-time setup to verify selectors

- **Headless mode** (`npm run test:web:headless`):
  - CI/CD pipelines
  - Running large test suites
  - When speed is important
  - Background test execution

## Test Reports

The test framework generates multiple report formats. The **WDIO Boilerplate Dashboard** is the primary way to view test results.

### WDIO Boilerplate Dashboard (Recommended)

A BrowserStack-style dashboard that aggregates all test runs in one view.

```bash
# Generate and open the dashboard
npm run report:dashboard
```

**Features:**
- Summary cards: Total Passed, Failed, Skipped, Pass Rate
- Build table showing all test runs with status icons
- Test counts per run (passed/failed/skipped/unknown pills)
- Duration and failure analysis per build
- Sorted by date (newest first)

**Location:** `test-reports/dashboard.html`

### Other Report Formats

1. **Detailed HTML Report** (Per-test details)
   - Individual test results with full details
   - Located at: `test-reports/html/test-report.html`
   - View with: `npm run report:html`

2. **JUnit XML Report** (CI/CD integration)
   - Machine-readable XML format for Jenkins, GitLab, GitHub Actions
   - Located at: `test-reports/junit/results-*.xml`

3. **Console Output**
   - Real-time test results in terminal during execution

### Report Storage

Reports are stored in `test-reports/`:
- **Dashboard**: `test-reports/dashboard.html` - aggregated view of all runs
- **HTML Reports**: `test-reports/html/*.html` - detailed per-browser reports
- **JSON Data**: `test-reports/html/*.json` - raw data used by dashboard
- **JUnit XML**: `test-reports/junit/*.xml` - CI/CD integration

### CI/CD Integration

For CI/CD systems, use the JUnit XML reports:

```yaml
# Example: GitHub Actions
- name: Run Tests
  run: npm run test:web:local

- name: Publish Test Results
  uses: dorny/test-reporter@v1
  with:
    name: Test Results
    path: test-reports/junit/*.xml
    reporter: java-junit
```

### Allure Reports (Optional)

If you have Java installed, you can generate advanced Allure reports:

```bash
# Generate Allure report
npm run report:generate

# Open Allure report
npm run report:open
```

Allure reports include:
- Test history and trends
- Screenshots on failure
- Detailed test steps
- Graphs and charts

**Note**: Allure requires Java to be installed. The HTML reports work without any additional dependencies.

## Project Structure

```
wdio-boilerplate/
├── config/
│   ├── wdio.conf.js                      # Base WebDriverIO configuration
│   ├── wdio.browserstack.conf.js         # BrowserStack web configuration
│   └── wdio.browserstack.mobile.conf.js  # BrowserStack mobile configuration
├── test/
│   ├── pageobjects/
│   │   ├── web/
│   │   │   └── login.page.js             # Web login page object
│   │   └── mobile/
│   │       └── login.page.js             # Mobile login page object
│   ├── specs/
│   │   ├── web/
│   │   │   └── login.test.js             # Web login test cases
│   │   └── mobile/
│   │       └── login.test.js             # Mobile login test cases
│   └── helpers/
│       └── selectors.helper.js           # Helper for finding selectors
├── test-reports/
│   ├── dashboard.html                    # WDIO Boilerplate Dashboard (main view)
│   ├── html/
│   │   ├── test-report.html              # Detailed HTML report
│   │   └── *.json                        # Raw test data for dashboard
│   └── junit/
│       └── results-*.xml                 # JUnit XML reports (for CI/CD)
├── scripts/
│   ├── generate-dashboard.js             # Dashboard generator
│   └── open-report.js                    # Report viewer script
├── .env.example                          # Environment variables template
├── .env                                  # Your local configuration
├── .gitignore
├── package.json
└── README.md
```

## How It Works

### Page Object Pattern
Tests use the Page Object pattern to separate test logic from page structure:
- Page Objects (`test/pageobjects/`) contain element selectors and page actions
- Test Specs (`test/specs/`) contain test cases that use page objects

### BrowserStack Integration
- Tests run on real devices and browsers via BrowserStack
- Parallel execution on multiple platforms (Chrome, Safari, Android, iOS)
- Automatic session recordings and logs

### Test Assertions
The login tests verify:
1. Login page/screen is displayed
2. Successful login with valid credentials
3. Error handling with invalid credentials

## Customization

### Adding More Tests
1. Create new page objects in `test/pageobjects/`
2. Create corresponding test specs in `test/specs/`
3. Follow the existing pattern for consistency

### Adding More Browsers/Devices
Edit the capabilities in:
- `config/wdio.browserstack.conf.js` for web browsers
- `config/wdio.browserstack.mobile.conf.js` for mobile devices

### Changing Test Framework
Currently using Mocha, but WebDriverIO supports:
- Jasmine
- Cucumber
- Custom frameworks

## Troubleshooting

### Tests Fail to Find Elements
- Update selectors in page objects to match your app
- Use browser/app inspector tools to find correct selectors
- Add explicit waits if elements load slowly

### BrowserStack Connection Issues
- Verify credentials in `.env` file
- Check BrowserStack dashboard for active sessions
- Ensure your IP is not blocked

### Mobile App Tests Fail
- Verify app is uploaded to BrowserStack
- Check `MOBILE_APP_URL` in `.env` is correct
- Ensure app package/bundle IDs are correct

## Remote Access via Termius (Tailscale)

This laptop is accessible via Termius through Tailscale's private DNS.

**After booting this laptop**, open **PowerShell as Administrator** and run:

```powershell
Start-Service sshd
```

This starts the SSH server so Termius can connect.

## Resources

- [WebDriverIO Documentation](https://webdriver.io/)
- [Appium Documentation](https://appium.io/)
- [BrowserStack Automate](https://www.browserstack.com/automate)
- [BrowserStack App Automate](https://www.browserstack.com/app-automate)
