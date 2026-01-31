require('dotenv').config();
const { config } = require('./wdio.conf.js');

// BrowserStack specific configuration
config.user = process.env.BROWSERSTACK_USERNAME;
config.key = process.env.BROWSERSTACK_ACCESS_KEY;
config.hostname = 'hub.browserstack.com';

// Override capabilities for BrowserStack
config.capabilities = [
    {
        browserName: 'Chrome',
        browserVersion: 'latest',
        'bstack:options': {
            os: 'Windows',
            osVersion: '11',
            projectName: 'WDIO Boilerplate Web Tests',
            buildName: 'Web Login Test',
            sessionName: 'Chrome - Login Test',
            local: 'false',
            debug: 'true',
            networkLogs: 'true',
            consoleLogs: 'info'
        }
    },
    {
        browserName: 'Safari',
        browserVersion: 'latest',
        'bstack:options': {
            os: 'OS X',
            osVersion: 'Ventura',
            projectName: 'WDIO Boilerplate Web Tests',
            buildName: 'Web Login Test',
            sessionName: 'Safari - Login Test',
            local: 'false',
            debug: 'true',
            networkLogs: 'true',
            consoleLogs: 'info'
        }
    }
];

// BrowserStack service with Test Observability
// Using Option B: WDIO Service only (SDK wrapper has Windows path bug)
config.services = [
    ['browserstack', {
        testObservability: true,
        testObservabilityOptions: {
            user: process.env.BROWSERSTACK_USERNAME,
            key: process.env.BROWSERSTACK_ACCESS_KEY,
            projectName: 'WDIO Boilerplate Web Tests',
            buildName: 'Web Login Test',
            buildTag: 'web-tests'
        },
        browserstackLocal: false,
        // Explicitly enable session status/name marking
        setSessionStatus: true,
        setSessionName: true
    }]
];

// Increase timeouts for BrowserStack
config.waitforTimeout = 30000;
config.connectionRetryTimeout = 180000;

// Let the BrowserStack service handle session status automatically
// via setSessionStatus: true in service config

// Archive reports after test completion (for historical dashboard)
config.onComplete = function(exitCode, conf, capabilities, results) {
    // Archive reports for historical dashboard
    const { archiveReports } = require('../scripts/archive-reports');
    // Get build name from capabilities array
    const buildName = capabilities?.[0]?.['bstack:options']?.buildName
        || conf.capabilities?.[0]?.['bstack:options']?.buildName
        || 'Web Login Test';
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
};

exports.config = config;
