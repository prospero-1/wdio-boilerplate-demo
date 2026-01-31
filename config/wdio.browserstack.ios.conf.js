require('dotenv').config();
const { config } = require('./wdio.conf.js');

// BrowserStack specific configuration
config.user = process.env.BROWSERSTACK_USERNAME;
config.key = process.env.BROWSERSTACK_ACCESS_KEY;
config.hostname = 'hub.browserstack.com';

// iOS only capabilities for BrowserStack
config.capabilities = [
    {
        platformName: 'iOS',
        'appium:deviceName': 'iPhone 14',
        'appium:platformVersion': '16',
        'appium:app': process.env.MOBILE_APP_URL_IOS || 'bs://your-app-id',
        'appium:automationName': 'XCUITest',
        'bstack:options': {
            projectName: 'WDIO Boilerplate Mobile Tests',
            buildName: 'iOS Discovery - ' + new Date().toISOString(),
            sessionName: 'iOS - Selector Discovery',
            debug: 'true',
            networkLogs: 'true',
            appiumLogs: 'true'
        }
    }
];

// BrowserStack service for mobile
config.services = [
    ['browserstack', {
        app: process.env.MOBILE_APP_URL_IOS,
        browserstackLocal: false
    }]
];

// Increase timeouts for mobile testing
config.waitforTimeout = 30000;
config.connectionRetryTimeout = 180000;

exports.config = config;
