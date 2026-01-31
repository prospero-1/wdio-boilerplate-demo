// Load environment variables
const fs = require('fs');
const path = require('path');
const envPath = path.join(__dirname, '../.env');
if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8');
    envConfig.split('\n').forEach(line => {
        const match = line.match(/^([^=:#]+)=(.*)$/);
        if (match) {
            const key = match[1].trim();
            const value = match[2].trim();
            if (!process.env[key]) {
                process.env[key] = value;
            }
        }
    });
}

exports.config = {
    runner: 'local',
    specs: [
        './test/specs/**/*.js'
    ],
    exclude: [],
    maxInstances: 1,
    capabilities: [{
        browserName: 'chrome',
        'goog:chromeOptions': {
            // Toggle headless mode: Set HEADLESS=false in .env or use npm script
            // When headless=true: runs in background (faster, no visible browser)
            // When headless=false: shows browser window (good for debugging)
            args: [
                ...(process.env.HEADLESS !== 'false' ? ['--headless'] : []),
                '--disable-gpu',
                '--window-size=1920,1080',
                '--no-sandbox',
                '--disable-dev-shm-usage'
            ]
        }
    }],
    logLevel: 'info',
    bail: 0,
    baseUrl: process.env.WEB_BASE_URL || 'http://localhost:3000',
    waitforTimeout: 10000,
    connectionRetryTimeout: 120000,
    connectionRetryCount: 3,
    services: [],
    framework: 'mocha',
    reporters: [
        'spec',
        ['html-nice', {
            outputDir: './test-reports/html',
            filename: 'test-report.html',
            reportTitle: 'WDIO Boilerplate Test Results',
            linkScreenshots: true,
            showInBrowser: false,
            collapseTests: false,
            useOnAfterCommandForScreenshot: false
        }],
        ['allure', {
            outputDir: 'allure-results',
            disableWebdriverStepsReporting: true,
            disableWebdriverScreenshotsReporting: false,
        }],
        ['junit', {
            outputDir: './test-reports/junit',
            outputFileFormat: function(options) {
                return `results-${options.cid}.xml`
            }
        }]
    ],
    mochaOpts: {
        ui: 'bdd',
        timeout: 60000
    },
    autoCompileOpts: {
        autoCompile: false
    },

    before: async function (capabilities, specs) {
        // Only maximize for web browsers, not mobile
        try {
            if (!capabilities.platformName?.toLowerCase().match(/android|ios/)) {
                await browser.maximizeWindow();
            }
        } catch (e) {
            // Mobile or unsupported - ignore
        }
    },

    afterTest: async function(test, context, { error, result, duration, passed, retries }) {
        if (error) {
            // Save screenshot on failure with test-specific filename
            const fs = require('fs');
            const path = require('path');

            const screenshotDir = path.join(__dirname, '../test-reports/screenshots/failures');
            if (!fs.existsSync(screenshotDir)) {
                fs.mkdirSync(screenshotDir, { recursive: true });
            }

            // Create safe filename from test title
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const safeTitle = test.title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
            const platform = browser.capabilities?.platformName || 'unknown';
            const filename = `${platform}-${safeTitle}-${timestamp}.png`;
            const screenshotPath = path.join(screenshotDir, filename);

            try {
                await browser.saveScreenshot(screenshotPath);
                console.log(`Screenshot saved: ${screenshotPath}`);

                // Attach to Allure report
                const allure = require('@wdio/allure-reporter').default;
                allure.addAttachment('Failure Screenshot', fs.readFileSync(screenshotPath), 'image/png');
            } catch (e) {
                console.log(`Failed to save screenshot: ${e.message}`);
            }
        }
    },

    onComplete: function(exitCode, config, capabilities, results) {
        // Archive reports for historical dashboard
        const { archiveReports } = require('../scripts/archive-reports');
        const buildName = config.capabilities?.[0]?.['bstack:options']?.buildName || 'Local Run';
        archiveReports(buildName);

        // Regenerate dashboard
        try {
            require('child_process').execSync('node scripts/generate-dashboard.js', {
                cwd: require('path').join(__dirname, '..'),
                stdio: 'inherit'
            });
        } catch (e) {
            console.log('Dashboard generation skipped:', e.message);
        }
    }
}
