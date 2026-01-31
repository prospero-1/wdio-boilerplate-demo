require('dotenv').config();
const { config } = require('./wdio.conf.js');

// BrowserStack specific configuration
config.user = process.env.BROWSERSTACK_USERNAME;
config.key = process.env.BROWSERSTACK_ACCESS_KEY;
config.hostname = 'hub.browserstack.com';

// Mobile app capabilities for BrowserStack
config.capabilities = [
    {
        platformName: 'Android',
        'appium:deviceName': 'Google Pixel 7',
        'appium:platformVersion': '13.0',
        'appium:app': process.env.MOBILE_APP_URL_ANDROID || 'bs://your-app-id',
        'appium:automationName': 'UiAutomator2',
        'bstack:options': {
            projectName: 'WDIO Boilerplate Mobile Tests',
            buildName: 'Mobile Login Test',
            sessionName: 'Android - Login Test',
            debug: 'true',
            networkLogs: 'true',
            appiumLogs: 'true'
        }
    },
    {
        platformName: 'iOS',
        'appium:deviceName': 'iPhone 14',
        'appium:platformVersion': '16',
        'appium:app': process.env.MOBILE_APP_URL_IOS || 'bs://your-app-id',
        'appium:automationName': 'XCUITest',
        'bstack:options': {
            projectName: 'WDIO Boilerplate Mobile Tests',
            buildName: 'Mobile Login Test',
            sessionName: 'iOS - Login Test',
            debug: 'true',
            networkLogs: 'true',
            appiumLogs: 'true'
        }
    }
];

// BrowserStack service with Test Observability
// Using Option B: WDIO Service only (SDK wrapper has Windows path bug)
config.services = [
    ['browserstack', {
        testObservability: true,
        testObservabilityOptions: {
            projectName: 'WDIO Boilerplate Mobile Tests',
            buildName: 'Mobile Login Test',
            buildTag: 'mobile-tests'
        },
        browserstackLocal: false
    }]
];

// Increase timeouts for mobile testing
config.waitforTimeout = 30000;
config.connectionRetryTimeout = 180000;

exports.config = config;
