/**
 * WDIO Boilerplate Test Dashboard Generator
 *
 * Generates a BrowserStack-style dashboard from local test reports
 * since Test Observability integration isn't working.
 */

const fs = require('fs');
const path = require('path');

const REPORTS_DIR = path.join(__dirname, '../test-reports/html');
const ARCHIVE_DIR = path.join(__dirname, '../test-reports/archive');
const SCREENSHOTS_DIR = path.join(__dirname, '../test-reports/screenshots/failures');
const DASHBOARD_OUTPUT = path.join(__dirname, '../test-reports/dashboard.html');

// Find screenshot for a failed test
function findScreenshotForTest(testTitle, platform, timestamp) {
    if (!fs.existsSync(SCREENSHOTS_DIR)) return null;

    const files = fs.readdirSync(SCREENSHOTS_DIR);
    const safeTitle = testTitle.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
    const platformLower = (platform || '').toLowerCase();

    // Find matching screenshot - match by platform and title
    for (const file of files) {
        const fileLower = file.toLowerCase();
        if (fileLower.includes(platformLower) && file.includes(safeTitle)) {
            return path.join('screenshots/failures', file);
        }
    }

    // Fallback: find any screenshot with matching title
    for (const file of files) {
        if (file.includes(safeTitle)) {
            return path.join('screenshots/failures', file);
        }
    }

    return null;
}

// Extract feature area from file path
function extractFeature(filePath) {
    if (!filePath) return 'unknown';
    // Extract filename without extension: login.test.js -> login
    const match = filePath.match(/([^\\\/]+)\.test\.js$/i);
    if (match) {
        let feature = match[1]
            .replace(/-/g, ' ')      // checkout-advanced -> checkout advanced
            .replace(/\.test$/, '')   // remove .test if present
            .toLowerCase()
            .trim();

        // Normalize similar features
        if (feature.includes('checkout')) return 'checkout';
        if (feature.includes('login')) return 'login';
        if (feature.includes('cart')) return 'cart';
        if (feature.includes('inventory') || feature.includes('product')) return 'products';
        if (feature.includes('error') || feature.includes('scenario')) return 'errors';
        if (feature.includes('session')) return 'session';
        if (feature.includes('logout')) return 'logout';
        if (feature.includes('edge')) return 'edge cases';
        if (feature.includes('debug') || feature.includes('discover')) return null; // Skip utility tests

        return feature;
    }
    return 'unknown';
}

// Extract features from all suites in a report
function extractFeaturesFromReport(report) {
    const features = new Set();
    const suites = report.data.suites || [];

    for (const suite of suites) {
        // Get feature from file path
        const feature = extractFeature(suite.file);
        if (feature) features.add(feature);

        // Also check nested suites
        const nestedSuites = suite.suites || [];
        for (const nested of nestedSuites) {
            const nestedFeature = extractFeature(nested.file);
            if (nestedFeature) features.add(nestedFeature);
        }
    }

    return Array.from(features);
}

// Collect all JSON reports from current dir and archives
function collectReports() {
    const reports = [];

    // Collect from current reports directory
    if (fs.existsSync(REPORTS_DIR)) {
        const files = fs.readdirSync(REPORTS_DIR).filter(f => f.endsWith('.json'));
        for (const file of files) {
            try {
                const content = fs.readFileSync(path.join(REPORTS_DIR, file), 'utf8');
                const data = JSON.parse(content);
                reports.push({
                    file,
                    source: 'current',
                    data,
                    timestamp: data.info?.start || new Date().toISOString()
                });
            } catch (e) {
                console.warn(`Skipping ${file}: ${e.message}`);
            }
        }
    }

    // Collect from archive directories
    if (fs.existsSync(ARCHIVE_DIR)) {
        const archives = fs.readdirSync(ARCHIVE_DIR)
            .filter(f => fs.statSync(path.join(ARCHIVE_DIR, f)).isDirectory());

        for (const archive of archives) {
            const archivePath = path.join(ARCHIVE_DIR, archive);
            const files = fs.readdirSync(archivePath).filter(f => f.endsWith('.json'));

            for (const file of files) {
                try {
                    const content = fs.readFileSync(path.join(archivePath, file), 'utf8');
                    const data = JSON.parse(content);
                    reports.push({
                        file,
                        source: archive,
                        data,
                        timestamp: data.info?.start || new Date().toISOString()
                    });
                } catch (e) {
                    console.warn(`Skipping ${archive}/${file}: ${e.message}`);
                }
            }
        }
    }

    return reports;
}

// Group reports by build/run (reports from same execution have similar timestamps)
function groupByRun(reports) {
    const runs = new Map();
    const seenSessionIds = new Set(); // Track session IDs to avoid duplicates

    for (const report of reports) {
        // Skip duplicates (same session in current + archive)
        const sessionId = report.data.info?.sessionId;
        if (sessionId && seenSessionIds.has(sessionId)) {
            continue;
        }
        if (sessionId) {
            seenSessionIds.add(sessionId);
        }

        // Extract build info from capabilities
        const buildName = report.data.info?.config?.capabilities?.['bstack:options']?.buildName
            || report.data.info?.config?.requestedCapabilities?.['bstack:options']?.buildName
            || 'Local Test Run';
        const buildId = report.data.info?.config?.capabilities?.['bstack:options']?.testhubBuildUuid
            || report.data.info?.config?.requestedCapabilities?.['bstack:options']?.testhubBuildUuid
            || report.source // Use archive folder name as fallback
            || report.timestamp.substring(0, 16); // Group by minute if no build ID

        const runKey = `${buildName}-${buildId}`;

        if (!runs.has(runKey)) {
            runs.set(runKey, {
                name: buildName,
                buildId: buildId,
                timestamp: report.timestamp,
                platform: 'web', // Default, will be updated below
                browsers: [],
                features: new Set(), // Track all features in this run
                metrics: { passed: 0, failed: 0, skipped: 0, unknown: 0 },
                duration: 0,
                reports: []
            });
        }

        const run = runs.get(runKey);

        // Extract browser/device info
        const caps = report.data.info?.capabilities || {};
        const reqCaps = report.data.info?.config?.requestedCapabilities || {};
        const browserName = caps.browserName || 'Unknown';
        const browserVersion = caps.browserVersion || '';
        const platformName = caps.platformName || caps['bstack:options']?.os || 'Unknown';
        const deviceName = caps.deviceName || reqCaps.deviceName || caps['bstack:options']?.deviceName || '';

        // Detect platform type (web vs mobile)
        const isMobile = platformName.toLowerCase().match(/android|ios/) ||
            deviceName ||
            reqCaps['appium:deviceName'] ||
            caps['appium:deviceName'];

        if (isMobile) {
            run.platform = 'mobile';
        }

        const browserDisplay = deviceName
            ? `${deviceName} (${platformName})`
            : `${browserName} ${browserVersion} (${platformName})`;

        run.browsers.push(browserDisplay);

        // Aggregate metrics
        const metrics = report.data.metrics || {};
        run.metrics.passed += metrics.passed || 0;
        run.metrics.failed += metrics.failed || 0;
        run.metrics.skipped += metrics.skipped || 0;
        run.duration += metrics.duration || 0;

        // Extract features from this report
        const reportFeatures = extractFeaturesFromReport(report);
        for (const feature of reportFeatures) {
            run.features.add(feature);
        }

        run.reports.push(report);
    }

    // Convert features Set to Array and sort by timestamp descending
    const runsArray = Array.from(runs.values());
    for (const run of runsArray) {
        run.features = Array.from(run.features).sort();
    }
    return runsArray.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

// Determine overall status for a run
function getRunStatus(metrics) {
    if (metrics.failed > 0) return 'failed';
    if (metrics.skipped > 0 && metrics.passed === 0) return 'skipped';
    if (metrics.passed > 0) return 'passed';
    return 'unknown';
}

// Format duration
function formatDuration(ms) {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    return `${mins}m ${secs}s`;
}

// Format timestamp
function formatTime(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Recursively extract tests from suites (handles nested describe blocks)
function extractTestsFromSuite(suite, platformName, timestamp, parentFeature = null) {
    const tests = [];

    // Get feature from this suite's file path, or use parent's feature
    const suiteFeature = extractFeature(suite.file) || parentFeature || 'unknown';

    // Get tests directly in this suite
    const suiteTests = suite.tests || [];
    for (const test of suiteTests) {
        const testStatus = test.state || 'unknown';
        const testName = test.title || 'Unknown Test';

        // Find screenshot for failed tests
        let screenshot = null;
        if (testStatus === 'failed') {
            screenshot = findScreenshotForTest(testName, platformName, timestamp);
        }

        tests.push({
            name: testName,
            status: testStatus,
            duration: test._duration || 0,
            error: test.error?.message || null,
            screenshot: screenshot,
            feature: suiteFeature
        });
    }

    // Recursively get tests from nested suites
    const nestedSuites = suite.suites || [];
    for (const nestedSuite of nestedSuites) {
        const nestedTests = extractTestsFromSuite(nestedSuite, platformName, timestamp, suiteFeature);
        tests.push(...nestedTests);
    }

    return tests;
}

// Extract test details from a run's reports
function extractTestDetails(run) {
    const browserTests = [];

    for (const report of run.reports) {
        const caps = report.data.info?.capabilities || {};
        const reqCaps = report.data.info?.config?.requestedCapabilities || {};
        const deviceName = caps.deviceName || reqCaps.deviceName || caps['bstack:options']?.deviceName || '';
        const browserName = caps.browserName || 'Unknown';
        const browserVersion = caps.browserVersion || '';
        const platformName = caps.platformName || caps['bstack:options']?.os || 'Unknown';
        const sessionId = report.data.info?.sessionId || null;

        const browserDisplay = deviceName
            ? `${deviceName}`
            : `${browserName} ${browserVersion}`;

        const tests = [];
        const suites = report.data.suites || [];

        // Extract tests from all suites (including nested ones)
        for (const suite of suites) {
            const suiteTests = extractTestsFromSuite(suite, platformName, report.timestamp);
            tests.push(...suiteTests);
        }

        browserTests.push({
            browser: browserDisplay,
            platform: platformName,
            sessionId: sessionId,
            tests: tests
        });
    }

    return browserTests;
}

// Extract failure insights from runs
function extractFailureInsights(runs) {
    const errorCounts = new Map();
    const recentRuns = runs.slice(0, 20); // Look at last 20 runs

    for (const run of recentRuns) {
        for (const report of run.reports) {
            const suites = report.data.suites || [];
            for (const suite of suites) {
                extractErrorsFromSuite(suite, errorCounts, run);
            }
        }
    }

    // Sort by count and return top 5
    return Array.from(errorCounts.entries())
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 5)
        .map(([message, data]) => ({
            message: message.length > 80 ? message.substring(0, 77) + '...' : message,
            fullMessage: message,
            count: data.count,
            tests: data.tests,
            lastSeen: data.lastSeen
        }));
}

// Recursively extract errors from suites
function extractErrorsFromSuite(suite, errorCounts, run) {
    const tests = suite.tests || [];
    for (const test of tests) {
        if (test.state === 'failed' && test.error?.message) {
            // Normalize error message (remove specific values like timeouts, element IDs)
            let errorKey = test.error.message
                .replace(/\d+ms/g, 'Xms')
                .replace(/after \d+/g, 'after X')
                .replace(/"[^"]+"/g, '"..."')
                .substring(0, 150);

            if (!errorCounts.has(errorKey)) {
                errorCounts.set(errorKey, {
                    count: 0,
                    tests: [],
                    lastSeen: run.timestamp
                });
            }

            const entry = errorCounts.get(errorKey);
            entry.count++;
            if (!entry.tests.includes(test.title)) {
                entry.tests.push(test.title);
            }
            if (new Date(run.timestamp) > new Date(entry.lastSeen)) {
                entry.lastSeen = run.timestamp;
            }
        }
    }

    // Recurse into nested suites
    const nestedSuites = suite.suites || [];
    for (const nested of nestedSuites) {
        extractErrorsFromSuite(nested, errorCounts, run);
    }
}

// Calculate flakiness score for tests
function calculateFlakiness(runs) {
    const testStats = new Map();
    const recentRuns = runs.slice(0, 20); // Look at last 20 runs

    for (const run of recentRuns) {
        for (const report of run.reports) {
            const suites = report.data.suites || [];
            for (const suite of suites) {
                extractTestStatsFromSuite(suite, testStats, run);
            }
        }
    }

    // Calculate pass rate and filter for flaky tests (<95% pass rate, min 3 runs)
    return Array.from(testStats.entries())
        .map(([name, stats]) => ({
            name: name.length > 50 ? name.substring(0, 47) + '...' : name,
            fullName: name,
            passed: stats.passed,
            failed: stats.failed,
            total: stats.passed + stats.failed,
            passRate: Math.round((stats.passed / (stats.passed + stats.failed)) * 100),
            lastFailed: stats.lastFailed
        }))
        .filter(test => test.total >= 3 && test.passRate < 95)
        .sort((a, b) => a.passRate - b.passRate)
        .slice(0, 5);
}

// Extract test pass/fail stats from suite
function extractTestStatsFromSuite(suite, testStats, run) {
    const tests = suite.tests || [];
    for (const test of tests) {
        if (test.state === 'passed' || test.state === 'failed') {
            if (!testStats.has(test.title)) {
                testStats.set(test.title, { passed: 0, failed: 0, lastFailed: null });
            }
            const stats = testStats.get(test.title);
            if (test.state === 'passed') {
                stats.passed++;
            } else {
                stats.failed++;
                if (!stats.lastFailed || new Date(run.timestamp) > new Date(stats.lastFailed)) {
                    stats.lastFailed = run.timestamp;
                }
            }
        }
    }

    // Recurse into nested suites
    const nestedSuites = suite.suites || [];
    for (const nested of nestedSuites) {
        extractTestStatsFromSuite(nested, testStats, run);
    }
}

// Generate trend chart SVG
function generateTrendChart(runs) {
    const last10 = runs.slice(0, 10).reverse(); // Oldest to newest (left to right)
    if (last10.length < 2) return null; // Need at least 2 points for a line

    const width = 100; // percentage
    const height = 150;
    const padding = 10;

    // Calculate pass rates
    const points = last10.map((run, i) => {
        const total = run.metrics.passed + run.metrics.failed + run.metrics.skipped;
        const rate = total > 0 ? (run.metrics.passed / total) * 100 : 0;
        return {
            x: padding + (i / (last10.length - 1)) * (100 - padding * 2),
            y: height - padding - (rate / 100) * (height - padding * 2),
            rate: Math.round(rate),
            run: run
        };
    });

    // Generate SVG path
    const linePath = points.map((p, i) =>
        `${i === 0 ? 'M' : 'L'} ${p.x}% ${p.y}`
    ).join(' ');

    // Area path (for gradient fill)
    const areaPath = linePath +
        ` L ${points[points.length - 1].x}% ${height - padding}` +
        ` L ${points[0].x}% ${height - padding} Z`;

    // Calculate trend
    const firstRate = points[0].rate;
    const lastRate = points[points.length - 1].rate;
    const trend = lastRate - firstRate;

    // X-axis labels (dates)
    const xLabels = last10.map(run => {
        const date = new Date(run.timestamp);
        return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    });

    return {
        points,
        linePath,
        areaPath,
        trend,
        firstRate,
        lastRate,
        xLabels,
        avgRate: Math.round(points.reduce((sum, p) => sum + p.rate, 0) / points.length)
    };
}

// Generate HTML dashboard
function generateDashboard(runs) {
    const totalPassed = runs.reduce((sum, r) => sum + r.metrics.passed, 0);
    const totalFailed = runs.reduce((sum, r) => sum + r.metrics.failed, 0);
    const totalSkipped = runs.reduce((sum, r) => sum + r.metrics.skipped, 0);
    const totalTests = totalPassed + totalFailed + totalSkipped;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>WDIO Boilerplate Test Dashboard</title>
    <style>
        /* Theme Colours */
        :root {
            --#E53935: #DA291C;
            --#B71C1C: #8B0000;
            --#212121: #000000;
            --#424242: #333333;
            --#757575: #666666;
            --#E0E0E0: #E5E5E5;
            --#FAFAFA: #F5F5F5;
            --#FFFFFF: #FFFFFF;
            --#FFC107: #FFD700;
            --#388E3C: #228B22;
            --#1565C0: #1E3A5F;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: Georgia, 'Times New Roman', Times, serif;
            background: var(--#FAFAFA);
            color: var(--#424242);
        }
        .header {
            background: var(--#212121);
            color: var(--#FFFFFF);
            padding: 20px 30px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 4px solid var(--#E53935);
        }
        .header h1 { font-size: 26px; font-weight: 400; font-style: italic; letter-spacing: 1px; }
        .header-subtitle { opacity: 0.8; font-size: 14px; margin-top: 4px; font-weight: 300; }
        .container { max-width: 1400px; margin: 0 auto; padding: 20px; }

        /* Key Takeaways Cards */
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 16px;
            margin-bottom: 24px;
        }
        .stat-card {
            background: var(--#FFFFFF);
            border-radius: 8px;
            padding: 20px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            border-top: 3px solid var(--#E0E0E0);
        }
        .stat-card:first-child { border-top-color: var(--#388E3C); }
        .stat-card:nth-child(2) { border-top-color: var(--#E53935); }
        .stat-card:nth-child(3) { border-top-color: var(--#FFC107); }
        .stat-card:nth-child(4) { border-top-color: var(--#1565C0); }
        .stat-card .label { color: var(--#757575); font-size: 13px; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 1px; font-family: Georgia, serif; }
        .stat-card .value { font-size: 32px; font-weight: 400; }
        .stat-card .value.passed { color: var(--#388E3C); }
        .stat-card .value.failed { color: var(--#E53935); }
        .stat-card .value.skipped { color: var(--#FFC107); }

        /* Builds Table */
        .builds-section {
            background: var(--#FFFFFF);
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        .builds-header {
            padding: 16px 20px;
            border-bottom: 2px solid var(--#E53935);
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: var(--#212121);
            color: var(--#FFFFFF);
        }
        .builds-header h2 { font-size: 20px; font-weight: 400; font-style: italic; }
        .export-buttons {
            display: flex;
            gap: 8px;
        }
        .export-btn {
            padding: 8px 14px;
            background: var(--#424242);
            border: 1px solid var(--#757575);
            color: var(--#FFFFFF);
            font-size: 12px;
            cursor: pointer;
            border-radius: 4px;
            transition: all 0.2s;
        }
        .export-btn:hover {
            background: var(--#757575);
            border-color: var(--#FFFFFF);
        }
        .builds-table { width: 100%; border-collapse: collapse; }
        .builds-table th {
            text-align: left;
            padding: 12px 16px;
            background: var(--#424242);
            font-weight: 400;
            font-size: 13px;
            color: var(--#FFFFFF);
            border-bottom: 1px solid var(--#212121);
            letter-spacing: 0.5px;
        }
        .builds-table td {
            padding: 16px;
            border-bottom: 1px solid var(--#E0E0E0);
            vertical-align: middle;
        }
        .builds-table tr:hover { background: var(--#FAFAFA); }

        /* Status Icon */
        .status-icon {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
            font-weight: bold;
        }
        .status-icon.passed { background: #d4edda; color: var(--#388E3C); }
        .status-icon.failed { background: #f8d7da; color: var(--#E53935); }
        .status-icon.skipped { background: #fff3cd; color: #856404; }
        .status-icon.unknown { background: var(--#E0E0E0); color: var(--#757575); }

        /* Run Name */
        .run-name { font-weight: 400; font-style: italic; color: var(--#212121); font-size: 16px; }
        .run-meta { font-size: 12px; color: var(--#757575); margin-top: 4px; font-style: normal; }

        /* Platform Badge */
        .platform-badge {
            display: inline-block;
            padding: 3px 10px;
            border-radius: 3px;
            font-size: 10px;
            font-weight: 400;
            font-style: normal;
            margin-left: 10px;
            text-transform: uppercase;
            letter-spacing: 1px;
            font-family: Georgia, serif;
        }
        .platform-badge.web { background: var(--#1565C0); color: var(--#FFFFFF); }
        .platform-badge.mobile { background: var(--#E53935); color: var(--#FFFFFF); }

        /* Test Stats Pills */
        .test-stats {
            display: flex;
            gap: 8px;
        }
        .stat-pill {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 400;
            cursor: default;
            font-family: Georgia, serif;
        }
        .stat-pill.passed { background: #d4edda; color: var(--#388E3C); }
        .stat-pill.failed { background: #f8d7da; color: var(--#E53935); }
        .stat-pill.skipped { background: #fff3cd; color: #856404; }
        .stat-pill.unknown { background: var(--#E0E0E0); color: var(--#757575); }
        .stat-pill.zero { opacity: 0.4; }

        /* Filter Buttons */
        .filter-bar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 16px;
        }
        .filter-buttons {
            display: flex;
            gap: 8px;
        }
        .filter-btn {
            padding: 8px 16px;
            border: 2px solid var(--#424242);
            background: var(--#FFFFFF);
            color: var(--#424242);
            border-radius: 4px;
            cursor: pointer;
            font-family: Georgia, serif;
            font-size: 13px;
            transition: all 0.2s;
        }
        .filter-btn:hover {
            background: var(--#FAFAFA);
        }
        .filter-btn.active {
            background: var(--#212121);
            color: var(--#FFFFFF);
            border-color: var(--#212121);
        }
        .filter-btn.active.web {
            background: var(--#1565C0);
            border-color: var(--#1565C0);
        }
        .filter-btn.active.mobile {
            background: var(--#E53935);
            border-color: var(--#E53935);
        }

        /* Trend Chart */
        .trend-section {
            background: var(--#FFFFFF);
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 20px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .trend-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 16px;
        }
        .trend-header h3 {
            font-size: 16px;
            font-weight: 400;
            color: var(--#424242);
            margin: 0;
        }
        .trend-chart {
            position: relative;
            height: 150px;
            border-left: 2px solid var(--#E0E0E0);
            border-bottom: 2px solid var(--#E0E0E0);
            margin-left: 40px;
            margin-bottom: 30px;
        }
        .trend-chart svg {
            width: 100%;
            height: 100%;
        }
        .trend-line {
            fill: none;
            stroke: var(--#E53935);
            stroke-width: 3;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
        .trend-area {
            fill: url(#gradient);
            opacity: 0.3;
        }
        .trend-point {
            fill: var(--#FFFFFF);
            stroke: var(--#E53935);
            stroke-width: 2;
            cursor: pointer;
            transition: r 0.2s;
        }
        .trend-point:hover {
            r: 8;
        }
        .trend-label {
            position: absolute;
            left: -40px;
            font-size: 11px;
            color: var(--#757575);
        }
        .trend-label.top { top: -5px; }
        .trend-label.mid { top: 50%; transform: translateY(-50%); }
        .trend-label.bot { bottom: -5px; }
        .trend-x-labels {
            display: flex;
            justify-content: space-between;
            margin-left: 40px;
            margin-top: 8px;
        }
        .trend-x-label {
            font-size: 10px;
            color: var(--#757575);
            text-align: center;
            flex: 1;
        }
        .trend-tooltip {
            position: absolute;
            background: var(--#212121);
            color: var(--#FFFFFF);
            padding: 8px 12px;
            border-radius: 4px;
            font-size: 12px;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.2s;
            z-index: 100;
            white-space: nowrap;
        }
        .trend-tooltip.show {
            opacity: 1;
        }
        .trend-summary {
            display: flex;
            gap: 24px;
            margin-top: 16px;
            padding-top: 16px;
            border-top: 1px solid var(--#E0E0E0);
        }
        .trend-stat {
            text-align: center;
        }
        .trend-stat-value {
            font-size: 24px;
            font-weight: 400;
            color: var(--#424242);
        }
        .trend-stat-value.up { color: var(--#388E3C); }
        .trend-stat-value.down { color: var(--#E53935); }
        .trend-stat-label {
            font-size: 11px;
            color: var(--#757575);
            text-transform: uppercase;
        }

        /* Failure Insights Panel */
        .insights-section {
            background: var(--#FFFFFF);
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 20px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            border-left: 4px solid var(--#E53935);
        }
        .insights-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 16px;
            cursor: pointer;
            user-select: none;
        }
        .insights-header:hover {
            opacity: 0.8;
        }
        .insights-header h3 {
            font-size: 16px;
            font-weight: 400;
            color: var(--#424242);
            margin: 0;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .insights-header .toggle-icon {
            transition: transform 0.2s;
        }
        .insights-section.collapsed .insights-header {
            margin-bottom: 0;
        }
        .insights-section.collapsed .toggle-icon {
            transform: rotate(-90deg);
        }
        .insights-section.collapsed .insights-list,
        .insights-section.collapsed .no-failures {
            display: none;
        }
        .insights-header span {
            font-size: 12px;
            color: var(--#757575);
        }
        .insights-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
        .insight-item {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            padding: 12px;
            background: var(--#FAFAFA);
            border-radius: 6px;
        }
        .insight-count {
            background: var(--#E53935);
            color: var(--#FFFFFF);
            font-size: 14px;
            font-weight: 600;
            min-width: 36px;
            height: 36px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .insight-content {
            flex: 1;
            min-width: 0;
        }
        .insight-message {
            font-family: monospace;
            font-size: 12px;
            color: var(--#424242);
            word-break: break-word;
            margin-bottom: 6px;
        }
        .insight-meta {
            font-size: 11px;
            color: var(--#757575);
        }
        .insight-tests {
            font-size: 11px;
            color: var(--#757575);
            margin-top: 4px;
        }
        .no-failures {
            text-align: center;
            padding: 20px;
            color: var(--#388E3C);
            font-style: italic;
        }

        /* Flaky Tests Panel */
        .flaky-section {
            background: var(--#FFFFFF);
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 24px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.05);
            border: 1px solid var(--#E0E0E0);
        }
        .flaky-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 16px;
            cursor: pointer;
            user-select: none;
        }
        .flaky-header:hover {
            opacity: 0.8;
        }
        .flaky-header h3 {
            margin: 0;
            font-size: 16px;
            color: var(--#E53935);
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .flaky-header .toggle-icon {
            transition: transform 0.2s;
        }
        .flaky-section.collapsed .flaky-header {
            margin-bottom: 0;
        }
        .flaky-section.collapsed .toggle-icon {
            transform: rotate(-90deg);
        }
        .flaky-section.collapsed .flaky-list,
        .flaky-section.collapsed .no-flaky {
            display: none;
        }
        .flaky-header span {
            font-size: 12px;
            color: var(--#757575);
        }
        .flaky-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
        .flaky-item {
            display: flex;
            align-items: center;
            gap: 16px;
            padding: 12px;
            background: #FFF5F5;
            border-radius: 6px;
            border-left: 3px solid var(--#E53935);
        }
        .flaky-rate {
            min-width: 60px;
            padding: 6px 10px;
            background: var(--#E53935);
            color: white;
            border-radius: 4px;
            font-weight: bold;
            text-align: center;
            font-size: 14px;
        }
        .flaky-rate.warning {
            background: #F59E0B;
        }
        .flaky-content {
            flex: 1;
        }
        .flaky-name {
            font-weight: 500;
            color: var(--#212121);
            margin-bottom: 4px;
        }
        .flaky-stats {
            font-size: 12px;
            color: var(--#757575);
        }
        .flaky-stats span {
            margin-right: 12px;
        }
        .no-flaky {
            text-align: center;
            padding: 20px;
            color: var(--#388E3C);
            font-style: italic;
        }

        /* BrowserStack Link */
        .bstack-link {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 4px 10px;
            background: #FF6B00;
            color: white;
            text-decoration: none;
            border-radius: 4px;
            font-size: 11px;
            font-family: Arial, sans-serif;
            margin-left: auto;
            transition: background 0.2s;
        }
        .bstack-link:hover {
            background: #E55A00;
        }
        .bstack-link svg {
            width: 14px;
            height: 14px;
        }

        /* Feature Filter Dropdown */
        .feature-filter {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .feature-filter label {
            font-size: 13px;
            color: var(--#757575);
        }
        .feature-select {
            padding: 8px 12px;
            border: 2px solid var(--#424242);
            border-radius: 4px;
            background: var(--#FFFFFF);
            font-family: Georgia, serif;
            font-size: 13px;
            cursor: pointer;
            min-width: 140px;
        }
        .feature-select:focus {
            outline: none;
            border-color: var(--#E53935);
        }

        /* Feature badges in expanded view */
        .feature-badge {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 3px;
            font-size: 10px;
            background: var(--#E0E0E0);
            color: var(--#424242);
            margin-left: 8px;
            text-transform: uppercase;
        }

        /* Dimmed tests when filtering by feature */
        .test-item.dimmed {
            opacity: 0.3;
        }
        .test-item.dimmed .test-name {
            text-decoration: line-through;
        }

        /* Load More Button */
        .load-more-container {
            text-align: center;
            padding: 20px;
            border-top: 1px solid var(--#E0E0E0);
        }
        .load-more-btn {
            padding: 12px 32px;
            background: var(--#212121);
            color: var(--#FFFFFF);
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-family: Georgia, serif;
            font-size: 14px;
            transition: background 0.2s;
        }
        .load-more-btn:hover {
            background: var(--#424242);
        }
        .hidden-row {
            display: none;
        }

        /* Duration */
        .duration { color: var(--#424242); font-size: 14px; font-weight: 500; }

        /* Failure Analysis */
        .failure-analysis {
            font-size: 13px;
            color: var(--#757575);
        }
        .failure-analysis.has-failures { color: var(--#E53935); font-weight: 600; }

        /* Browsers */
        .browsers { font-size: 12px; color: var(--#757575); }

        /* Empty state */
        .empty-state {
            text-align: center;
            padding: 60px 20px;
            color: var(--#757575);
        }

        /* Generated timestamp */
        .generated {
            text-align: center;
            padding: 20px;
            color: var(--#757575);
            font-size: 12px;
            border-top: 1px solid var(--#E0E0E0);
            margin-top: 20px;
        }

        /* Expandable Rows */
        .build-row { cursor: pointer; }
        .build-row:hover { background: var(--#FAFAFA); }
        .build-row td:first-child { position: relative; }
        .expand-icon {
            position: absolute;
            left: 4px;
            top: 50%;
            transform: translateY(-50%);
            font-size: 10px;
            color: var(--#757575);
            transition: transform 0.2s;
        }
        .build-row.expanded .expand-icon { transform: translateY(-50%) rotate(90deg); }

        /* Expanded Details */
        .expanded-details {
            display: none;
            background: var(--#FAFAFA);
        }
        .expanded-details.show { display: table-row; }
        .expanded-content {
            padding: 20px;
            padding-left: 60px;
        }

        /* Browser Group */
        .browser-group {
            margin-bottom: 16px;
            background: var(--#FFFFFF);
            border-radius: 6px;
            overflow: hidden;
            box-shadow: 0 1px 3px rgba(0,0,0,0.08);
        }
        .browser-group:last-child { margin-bottom: 0; }
        .browser-header {
            background: var(--#424242);
            color: var(--#FFFFFF);
            padding: 10px 16px;
            font-size: 13px;
            font-style: italic;
        }
        .browser-platform {
            opacity: 0.7;
            font-style: normal;
            margin-left: 8px;
        }

        /* Test List */
        .test-list { padding: 0; }
        .test-item {
            display: flex;
            align-items: center;
            padding: 12px 16px;
            border-bottom: 1px solid var(--#E0E0E0);
            gap: 12px;
        }
        .test-item:last-child { border-bottom: none; }
        .test-status {
            width: 24px;
            height: 24px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            flex-shrink: 0;
        }
        .test-status.passed { background: #d4edda; color: var(--#388E3C); }
        .test-status.failed { background: #f8d7da; color: var(--#E53935); }
        .test-status.skipped { background: #fff3cd; color: #856404; }
        .test-status.pending { background: var(--#E0E0E0); color: var(--#757575); }
        .test-name {
            flex: 1;
            font-size: 14px;
            color: var(--#424242);
        }
        .test-duration {
            font-size: 12px;
            color: var(--#757575);
            min-width: 60px;
            text-align: right;
        }
        .test-error {
            background: #f8d7da;
            color: var(--#E53935);
            padding: 8px 12px;
            margin: 0 16px 12px 52px;
            border-radius: 4px;
            font-size: 12px;
            font-family: monospace;
        }

        /* Screenshot Styles */
        .test-screenshot {
            margin: 8px 16px 12px 52px;
            border-radius: 6px;
            overflow: hidden;
            border: 1px solid var(--#E0E0E0);
            background: var(--#FFFFFF);
        }
        .test-screenshot img {
            max-width: 100%;
            max-height: 400px;
            display: block;
            cursor: pointer;
            transition: opacity 0.2s;
        }
        .test-screenshot img:hover {
            opacity: 0.9;
        }
        .test-screenshot-label {
            background: var(--#424242);
            color: var(--#FFFFFF);
            padding: 6px 12px;
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        /* Lightbox for full-size screenshot */
        .lightbox {
            display: none;
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.9);
            z-index: 1000;
            justify-content: center;
            align-items: center;
            cursor: pointer;
        }
        .lightbox.show {
            display: flex;
        }
        .lightbox img {
            max-width: 95%;
            max-height: 95%;
            border-radius: 4px;
        }

        /* Print styles for PDF export */
        @media print {
            body {
                background: white;
                padding: 0;
            }
            .container {
                max-width: 100%;
                padding: 20px;
            }
            .export-buttons, .filter-bar, .load-more-container, .bstack-link {
                display: none !important;
            }
            .expanded-details {
                display: table-row !important;
            }
            .expanded-details.show {
                display: table-row !important;
            }
            .builds-section {
                box-shadow: none;
                border: 1px solid #ccc;
            }
            .builds-header {
                background: #333;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .trend-section, .insights-section, .flaky-section {
                page-break-inside: avoid;
            }
            .build-row {
                page-break-inside: avoid;
            }
            .stat-card {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
        }
    </style>
</head>
<body>
    <div class="header">
        <div>
            <h1>WDIO Boilerplate Test Dashboard</h1>
            <div class="header-subtitle">Test Automation Results</div>
        </div>
        <div style="text-align: right; font-size: 14px;">
            <div>${runs.length} Build${runs.length !== 1 ? 's' : ''}</div>
            <div style="opacity: 0.7;">${totalTests} Total Tests</div>
        </div>
    </div>

    <div class="container">
        <!-- Key Takeaways -->
        <div class="stats-grid">
            <div class="stat-card">
                <div class="label">Total Passed</div>
                <div class="value passed">${totalPassed}</div>
            </div>
            <div class="stat-card">
                <div class="label">Total Failed</div>
                <div class="value failed">${totalFailed}</div>
            </div>
            <div class="stat-card">
                <div class="label">Total Skipped</div>
                <div class="value skipped">${totalSkipped}</div>
            </div>
            <div class="stat-card">
                <div class="label">Pass Rate</div>
                <div class="value">${totalTests > 0 ? Math.round((totalPassed / totalTests) * 100) : 0}%</div>
            </div>
        </div>

        <!-- Trend Chart -->
        ${(() => {
            const trend = generateTrendChart(runs);
            if (!trend) return '<!-- Not enough data for trend chart -->';

            return `
        <div class="trend-section">
            <div class="trend-header">
                <h3>Pass Rate Trend (Last ${trend.points.length} Runs)</h3>
                <div class="trend-summary">
                    <div class="trend-stat">
                        <div class="trend-stat-value">${trend.avgRate}%</div>
                        <div class="trend-stat-label">Average</div>
                    </div>
                    <div class="trend-stat">
                        <div class="trend-stat-value ${trend.trend > 0 ? 'up' : trend.trend < 0 ? 'down' : ''}">${trend.trend > 0 ? '↑' : trend.trend < 0 ? '↓' : '→'} ${Math.abs(trend.trend)}%</div>
                        <div class="trend-stat-label">Trend</div>
                    </div>
                    <div class="trend-stat">
                        <div class="trend-stat-value">${trend.lastRate}%</div>
                        <div class="trend-stat-label">Latest</div>
                    </div>
                </div>
            </div>
            <div class="trend-chart" id="trendChart">
                <span class="trend-label top">100%</span>
                <span class="trend-label mid">50%</span>
                <span class="trend-label bot">0%</span>
                <svg viewBox="0 0 100 150" preserveAspectRatio="none">
                    <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" style="stop-color:var(--#E53935);stop-opacity:0.3" />
                            <stop offset="100%" style="stop-color:var(--#E53935);stop-opacity:0" />
                        </linearGradient>
                    </defs>
                    <path class="trend-area" d="${trend.areaPath}" />
                    <path class="trend-line" d="${trend.linePath}" />
                    ${trend.points.map((p, i) => `
                        <circle class="trend-point" cx="${p.x}%" cy="${p.y}" r="5"
                            onmouseover="showTrendTooltip(event, '${p.run.name}', '${p.rate}%', '${new Date(p.run.timestamp).toLocaleDateString()}')"
                            onmouseout="hideTrendTooltip()" />
                    `).join('')}
                </svg>
                <div class="trend-tooltip" id="trendTooltip"></div>
            </div>
            <div class="trend-x-labels">
                ${trend.xLabels.map(label => `<span class="trend-x-label">${label}</span>`).join('')}
            </div>
        </div>
            `;
        })()}

        <!-- Failure Insights -->
        ${(() => {
            const insights = extractFailureInsights(runs);
            if (insights.length === 0) {
                return `
        <div class="insights-section" id="insights-section">
            <div class="insights-header" onclick="toggleInsights()">
                <h3><span class="toggle-icon">▼</span> Failure Insights</h3>
                <span>Last 20 runs</span>
            </div>
            <div class="no-failures">✓ No failures detected in recent runs</div>
        </div>
                `;
            }
            return `
        <div class="insights-section" id="insights-section">
            <div class="insights-header" onclick="toggleInsights()">
                <h3><span class="toggle-icon">▼</span> Top Failures</h3>
                <span>Last 20 runs</span>
            </div>
            <div class="insights-list">
                ${insights.map(insight => `
                    <div class="insight-item">
                        <div class="insight-count">${insight.count}x</div>
                        <div class="insight-content">
                            <div class="insight-message">${insight.message}</div>
                            <div class="insight-meta">Last seen: ${new Date(insight.lastSeen).toLocaleDateString()}</div>
                            <div class="insight-tests">Affected: ${insight.tests.slice(0, 3).join(', ')}${insight.tests.length > 3 ? ' +' + (insight.tests.length - 3) + ' more' : ''}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
            `;
        })()}

        <!-- Flaky Tests -->
        ${(() => {
            const flakyTests = calculateFlakiness(runs);
            if (flakyTests.length === 0) {
                return `
        <div class="flaky-section" id="flaky-section">
            <div class="flaky-header" onclick="toggleFlaky()">
                <h3><span class="toggle-icon">▼</span> ⚠️ Flaky Tests</h3>
                <span>&lt;95% pass rate in last 20 runs</span>
            </div>
            <div class="no-flaky">✓ No flaky tests detected (all tests >95% pass rate)</div>
        </div>
                `;
            }
            return `
        <div class="flaky-section" id="flaky-section">
            <div class="flaky-header" onclick="toggleFlaky()">
                <h3><span class="toggle-icon">▼</span> ⚠️ Flaky Tests</h3>
                <span>&lt;95% pass rate in last 20 runs</span>
            </div>
            <div class="flaky-list">
                ${flakyTests.map(test => `
                    <div class="flaky-item">
                        <div class="flaky-rate ${test.passRate >= 80 ? 'warning' : ''}">${test.passRate}%</div>
                        <div class="flaky-content">
                            <div class="flaky-name">${test.name}</div>
                            <div class="flaky-stats">
                                <span>✓ ${test.passed} passed</span>
                                <span>✗ ${test.failed} failed</span>
                                <span>${test.total} runs</span>
                                ${test.lastFailed ? `<span>Last failed: ${new Date(test.lastFailed).toLocaleDateString()}</span>` : ''}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
            `;
        })()}

        <!-- Filter Bar -->
        <div class="filter-bar">
            <div class="filter-buttons">
                <button class="filter-btn active" data-filter="all" onclick="filterByPlatform('all', this)">All (${runs.length})</button>
                <button class="filter-btn" data-filter="web" onclick="filterByPlatform('web', this)">Web (${runs.filter(r => r.platform === 'web').length})</button>
                <button class="filter-btn" data-filter="mobile" onclick="filterByPlatform('mobile', this)">Mobile (${runs.filter(r => r.platform === 'mobile').length})</button>
            </div>
            <div class="feature-filter">
                <label>Feature:</label>
                <select class="feature-select" onchange="filterByFeature(this.value)">
                    <option value="all">All Features</option>
                    ${(() => {
                        const allFeatures = new Set();
                        runs.forEach(r => r.features.forEach(f => allFeatures.add(f)));
                        return Array.from(allFeatures).sort().map(f =>
                            `<option value="${f}">${f.charAt(0).toUpperCase() + f.slice(1)}</option>`
                        ).join('');
                    })()}
                </select>
            </div>
        </div>

        <!-- Latest Builds -->
        <div class="builds-section">
            <div class="builds-header">
                <h2>Latest Builds</h2>
                <div class="export-buttons">
                    <button class="export-btn" onclick="exportToCSV()">📊 Export CSV</button>
                    <button class="export-btn" onclick="window.print()">🖨️ Print/PDF</button>
                </div>
            </div>
            ${runs.length === 0 ? `
                <div class="empty-state">
                    <p>No test runs found.</p>
                    <p>Run tests with: npm run test:web:browserstack</p>
                </div>
            ` : `
                <table class="builds-table">
                    <thead>
                        <tr>
                            <th style="width: 40px;"></th>
                            <th>Build Name</th>
                            <th>Test Status</th>
                            <th>Duration</th>
                            <th>Failure Analysis</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${runs.map((run, index) => {
                            const status = getRunStatus(run.metrics);
                            const statusIcon = status === 'passed' ? '✓' : status === 'failed' ? '✗' : status === 'skipped' ? '○' : '?';
                            const failureCount = run.metrics.failed;
                            const testDetails = extractTestDetails(run);
                            const hiddenClass = index >= 10 ? 'hidden-row paginated' : '';

                            return `
                                <tr class="build-row ${hiddenClass}" data-index="${index}" data-platform="${run.platform}" data-features="${run.features.join(',')}" onclick="toggleExpand(${index})">
                                    <td>
                                        <span class="expand-icon">▶</span>
                                        <div class="status-icon ${status}">${statusIcon}</div>
                                    </td>
                                    <td>
                                        <div class="run-name">
                                            ${run.name}
                                            <span class="platform-badge ${run.platform}">${run.platform}</span>
                                        </div>
                                        <div class="run-meta">
                                            ${formatTime(run.timestamp)} · ${run.browsers.length} browser${run.browsers.length !== 1 ? 's' : ''} · ${run.features.length} feature${run.features.length !== 1 ? 's' : ''}
                                        </div>
                                    </td>
                                    <td>
                                        <div class="test-stats">
                                            <span class="stat-pill passed ${run.metrics.passed === 0 ? 'zero' : ''}" title="Passed">${run.metrics.passed}</span>
                                            <span class="stat-pill failed ${run.metrics.failed === 0 ? 'zero' : ''}" title="Failed">${run.metrics.failed}</span>
                                            <span class="stat-pill skipped ${run.metrics.skipped === 0 ? 'zero' : ''}" title="Skipped">${run.metrics.skipped}</span>
                                            <span class="stat-pill unknown ${run.metrics.unknown === 0 ? 'zero' : ''}" title="Unknown">${run.metrics.unknown}</span>
                                        </div>
                                    </td>
                                    <td>
                                        <div class="duration">${formatDuration(run.duration)}</div>
                                    </td>
                                    <td>
                                        <div class="failure-analysis ${failureCount > 0 ? 'has-failures' : ''}">
                                            ${failureCount > 0 ? `${failureCount} failure${failureCount !== 1 ? 's' : ''} to investigate` : 'No failures'}
                                        </div>
                                    </td>
                                </tr>
                                <tr class="expanded-details ${hiddenClass}" data-index="${index}" data-platform="${run.platform}">
                                    <td colspan="5">
                                        <div class="expanded-content">
                                            ${testDetails.map(browser => `
                                                <div class="browser-group">
                                                    <div class="browser-header">
                                                        ${browser.browser}
                                                        <span class="browser-platform">${browser.platform}</span>
                                                        ${browser.sessionId ? `<a href="https://automate.browserstack.com/sessions/${browser.sessionId}" target="_blank" class="bstack-link">🔗 BrowserStack</a>` : ''}
                                                    </div>
                                                    <div class="test-list">
                                                        ${browser.tests.map(test => `
                                                            <div class="test-item" data-feature="${test.feature || 'unknown'}">
                                                                <div class="test-status ${test.status}">${test.status === 'passed' ? '✓' : test.status === 'failed' ? '✗' : test.status === 'skipped' ? '−' : '?'}</div>
                                                                <div class="test-name">${test.name}<span class="feature-badge">${test.feature || 'unknown'}</span></div>
                                                                <div class="test-duration">${formatDuration(test.duration)}</div>
                                                            </div>
                                                            ${test.error ? `<div class="test-error">${test.error}</div>` : ''}
                                                            ${test.screenshot ? `
                                                                <div class="test-screenshot">
                                                                    <div class="test-screenshot-label">Failure Screenshot</div>
                                                                    <img src="${test.screenshot}" alt="Failure screenshot for ${test.name}" onclick="openLightbox(this.src)" />
                                                                </div>
                                                            ` : ''}
                                                        `).join('')}
                                                    </div>
                                                </div>
                                            `).join('')}
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
                ${runs.length > 10 ? `
                    <div class="load-more-container">
                        <button class="load-more-btn" onclick="loadMore()">
                            Load ${runs.length - 10} more runs
                        </button>
                    </div>
                ` : ''}
            `}
        </div>

        <div class="generated">
            Generated: ${new Date().toLocaleString()} · WDIO Boilerplate Test Automation
        </div>
    </div>

    <!-- Lightbox for full-size screenshots -->
    <div class="lightbox" id="lightbox" onclick="closeLightbox()">
        <img id="lightbox-img" src="" alt="Full size screenshot" />
    </div>

    <script>
        // Current filter state
        let currentPlatformFilter = 'all';
        let currentFeatureFilter = 'all';
        let allLoaded = false;

        function toggleExpand(index) {
            const row = document.querySelector('.build-row[data-index="' + index + '"]');
            const details = document.querySelector('.expanded-details[data-index="' + index + '"]');

            if (row && details) {
                row.classList.toggle('expanded');
                details.classList.toggle('show');
            }
        }

        function showTrendTooltip(event, name, rate, date) {
            const tooltip = document.getElementById('trendTooltip');
            if (!tooltip) return;
            tooltip.innerHTML = '<strong>' + rate + '</strong><br>' + name + '<br>' + date;
            tooltip.style.left = (event.offsetX + 10) + 'px';
            tooltip.style.top = (event.offsetY - 40) + 'px';
            tooltip.classList.add('show');
        }

        function hideTrendTooltip() {
            const tooltip = document.getElementById('trendTooltip');
            if (tooltip) tooltip.classList.remove('show');
        }

        function filterByPlatform(platform, btn) {
            currentPlatformFilter = platform;

            // Update button states
            document.querySelectorAll('.filter-btn').forEach(b => {
                b.classList.remove('active', 'web', 'mobile');
            });
            btn.classList.add('active');
            if (platform !== 'all') btn.classList.add(platform);

            applyFilters();
        }

        function filterByFeature(feature) {
            currentFeatureFilter = feature;
            applyFilters();
        }

        function applyFilters() {
            // Filter rows based on both platform and feature
            document.querySelectorAll('.build-row').forEach(row => {
                const rowPlatform = row.dataset.platform;
                const rowFeatures = (row.dataset.features || '').split(',');
                const isPaginated = row.classList.contains('paginated');

                const matchesPlatform = currentPlatformFilter === 'all' || rowPlatform === currentPlatformFilter;
                const matchesFeature = currentFeatureFilter === 'all' || rowFeatures.includes(currentFeatureFilter);
                const matchesFilter = matchesPlatform && matchesFeature;

                // Show if matches filter AND (not paginated OR all loaded)
                if (matchesFilter && (!isPaginated || allLoaded)) {
                    row.classList.remove('hidden-row');
                } else {
                    row.classList.add('hidden-row');
                    row.classList.remove('expanded');
                }

                // Handle expanded details row
                const index = row.dataset.index;
                const details = document.querySelector('.expanded-details[data-index="' + index + '"]');
                if (details) {
                    if (matchesFilter && (!isPaginated || allLoaded)) {
                        details.classList.remove('hidden-row');
                    } else {
                        details.classList.add('hidden-row');
                        details.classList.remove('show');
                    }
                }
            });

            // Dim tests that don't match feature filter (when a specific feature is selected)
            document.querySelectorAll('.test-item').forEach(item => {
                const testFeature = item.dataset.feature;
                if (currentFeatureFilter === 'all' || testFeature === currentFeatureFilter) {
                    item.classList.remove('dimmed');
                } else {
                    item.classList.add('dimmed');
                }
            });

            // Update load more button
            updateLoadMoreButton();
        }

        function loadMore() {
            allLoaded = true;
            document.querySelectorAll('.build-row.paginated, .expanded-details.paginated').forEach(row => {
                const rowPlatform = row.dataset.platform;
                const rowFeatures = (row.dataset.features || '').split(',');
                const matchesPlatform = currentPlatformFilter === 'all' || rowPlatform === currentPlatformFilter;
                const matchesFeature = currentFeatureFilter === 'all' || rowFeatures.includes(currentFeatureFilter);
                if (matchesPlatform && matchesFeature) {
                    row.classList.remove('hidden-row');
                }
            });
            // Hide the load more button
            const btn = document.querySelector('.load-more-container');
            if (btn) btn.style.display = 'none';
        }

        function updateLoadMoreButton() {
            const btn = document.querySelector('.load-more-container');
            if (!btn || allLoaded) return;

            // Count hidden paginated rows that match current filters
            let hiddenCount = 0;
            document.querySelectorAll('.build-row.paginated').forEach(row => {
                const rowPlatform = row.dataset.platform;
                const rowFeatures = (row.dataset.features || '').split(',');
                const matchesPlatform = currentPlatformFilter === 'all' || rowPlatform === currentPlatformFilter;
                const matchesFeature = currentFeatureFilter === 'all' || rowFeatures.includes(currentFeatureFilter);
                if (matchesPlatform && matchesFeature) {
                    hiddenCount++;
                }
            });

            if (hiddenCount > 0) {
                btn.style.display = 'block';
                btn.querySelector('button').textContent = 'Load ' + hiddenCount + ' more runs';
            } else {
                btn.style.display = 'none';
            }
        }

        function toggleInsights() {
            const section = document.getElementById('insights-section');
            if (section) {
                section.classList.toggle('collapsed');
            }
        }

        function toggleFlaky() {
            const section = document.getElementById('flaky-section');
            if (section) {
                section.classList.toggle('collapsed');
            }
        }

        function openLightbox(src) {
            const lightbox = document.getElementById('lightbox');
            const lightboxImg = document.getElementById('lightbox-img');
            lightboxImg.src = src;
            lightbox.classList.add('show');
            event.stopPropagation();
        }

        function closeLightbox() {
            const lightbox = document.getElementById('lightbox');
            lightbox.classList.remove('show');
        }

        // Close lightbox on Escape key
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                closeLightbox();
            }
        });

        // Export to CSV
        function exportToCSV() {
            const runData = ${JSON.stringify(runs.map(r => ({
                name: r.name,
                timestamp: r.timestamp,
                platform: r.platform,
                passed: r.metrics.passed,
                failed: r.metrics.failed,
                skipped: r.metrics.skipped,
                duration: r.duration
            })))};

            const headers = ['Build Name', 'Date', 'Platform', 'Passed', 'Failed', 'Skipped', 'Duration (s)'];
            const rows = runData.map(r => [
                r.name,
                new Date(r.timestamp).toISOString(),
                r.platform,
                r.passed,
                r.failed,
                r.skipped,
                Math.round(r.duration / 1000)
            ]);

            const csv = [
                headers.join(','),
                ...rows.map(row => row.map(cell => '"' + String(cell).replace(/"/g, '""') + '"').join(','))
            ].join('\\n');

            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = 'wdio-boilerplate-test-report-' + new Date().toISOString().split('T')[0] + '.csv';
            link.click();
        }
    </script>
</body>
</html>`;

    return html;
}

// Main execution
function main() {
    console.log('Collecting test reports (current + archives)...');
    const reports = collectReports();
    console.log(`Found ${reports.length} report(s)`);

    console.log('Grouping by run...');
    const runs = groupByRun(reports);
    console.log(`Identified ${runs.length} unique run(s)`);

    console.log('Generating dashboard...');
    const html = generateDashboard(runs);

    fs.writeFileSync(DASHBOARD_OUTPUT, html, 'utf8');
    console.log(`Dashboard written to: ${DASHBOARD_OUTPUT}`);

    // Also output summary
    console.log('\n--- Summary ---');
    for (const run of runs.slice(0, 5)) {
        const status = getRunStatus(run.metrics);
        console.log(`[${status.toUpperCase()}] ${run.name} - P:${run.metrics.passed} F:${run.metrics.failed} S:${run.metrics.skipped}`);
    }
}

main();
