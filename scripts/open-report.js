/**
 * Opens the test report in the default browser
 */

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

// Find the latest HTML report
const reportsDir = path.join(__dirname, '../test-reports/html');
const junitDir = path.join(__dirname, '../test-reports/junit');

if (!fs.existsSync(reportsDir)) {
    console.log('No HTML reports found. Run tests first: npm run test:web:local');
    process.exit(1);
}

// For now, let's create a simple HTML viewer
const createReportViewer = () => {
    const files = fs.readdirSync(reportsDir);
    const jsonFiles = files.filter(f => f.endsWith('.json'));

    if (jsonFiles.length === 0) {
        console.log('No report files found. Run tests first.');
        process.exit(1);
    }

    const reportData = jsonFiles.map(file => {
        const data = JSON.parse(fs.readFileSync(path.join(reportsDir, file), 'utf8'));
        return data;
    });

    // Create a simple HTML report
    const html = `
<!DOCTYPE html>
<html>
<head>
    <title>WDIO Boilerplate Test Report</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            margin: 20px;
            background: #f5f5f5;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        h1 {
            color: #333;
            border-bottom: 3px solid #4CAF50;
            padding-bottom: 10px;
        }
        .summary {
            background: #e8f5e9;
            padding: 20px;
            border-radius: 5px;
            margin: 20px 0;
        }
        .summary-item {
            display: inline-block;
            margin-right: 30px;
        }
        .summary-item span {
            font-size: 24px;
            font-weight: bold;
        }
        .passed { color: #4CAF50; }
        .failed { color: #f44336; }
        .test-suite {
            margin: 30px 0;
            border: 1px solid #ddd;
            border-radius: 5px;
        }
        .suite-header {
            background: #2196F3;
            color: white;
            padding: 15px;
            font-size: 18px;
        }
        .test-case {
            padding: 15px;
            border-bottom: 1px solid #eee;
        }
        .test-case:last-child {
            border-bottom: none;
        }
        .test-case.passed {
            border-left: 4px solid #4CAF50;
        }
        .test-case.failed {
            border-left: 4px solid #f44336;
            background: #ffebee;
        }
        .test-title {
            font-size: 16px;
            font-weight: 500;
            margin-bottom: 5px;
        }
        .test-duration {
            color: #666;
            font-size: 14px;
        }
        .icon {
            font-size: 20px;
            margin-right: 10px;
        }
        .metadata {
            background: #f9f9f9;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>WDIO Boilerplate Test Automation Report</h1>
        ${generateReportHTML(reportData)}
    </div>
</body>
</html>
    `;

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').split('.')[0];
    const latestReportPath = path.join(reportsDir, 'test-report.html');
    const timestampedReportPath = path.join(reportsDir, `test-report-${timestamp}.html`);

    // Save both: timestamped version (for history) and latest version (for easy access)
    fs.writeFileSync(timestampedReportPath, html);
    fs.writeFileSync(latestReportPath, html);

    console.log(`\\n✓ Report generated:`);
    console.log(`  Latest: ${latestReportPath}`);
    console.log(`  Archived: ${timestampedReportPath}`);

    // Open the report (always open the latest version)
    const command = process.platform === 'win32' ? 'start' :
                    process.platform === 'darwin' ? 'open' : 'xdg-open';

    exec(`${command} "${latestReportPath}"`, (error) => {
        if (error) {
            console.log('\\nPlease open this file manually:', latestReportPath);
        } else {
            console.log('\\n✓ Report opened in browser');
        }
    });
};

const generateReportHTML = (reportData) => {
    let totalTests = 0;
    let passedTests = 0;
    let failedTests = 0;
    let duration = 0;

    reportData.forEach(report => {
        // Check if report has suites directly
        if (report.suites && Array.isArray(report.suites)) {
            report.suites.forEach(suite => {
                if (suite.tests && Array.isArray(suite.tests)) {
                    suite.tests.forEach(test => {
                        totalTests++;
                        if (test.state === 'passed') passedTests++;
                        if (test.state === 'failed') failedTests++;
                        duration += test._duration || 0;
                    });
                }
            });
        }
        // Also check the old structure for backwards compatibility
        else if (report.specs && Array.isArray(report.specs)) {
            report.specs.forEach(spec => {
                if (spec.suites && Array.isArray(spec.suites)) {
                    spec.suites.forEach(suite => {
                        if (suite.tests && Array.isArray(suite.tests)) {
                            suite.tests.forEach(test => {
                                totalTests++;
                                if (test.state === 'passed') passedTests++;
                                if (test.state === 'failed') failedTests++;
                                duration += test.duration || 0;
                            });
                        }
                    });
                }
            });
        }
    });

    const durationSec = (duration / 1000).toFixed(2);

    let html = `
        <div class="summary">
            <div class="summary-item">
                <strong>Total Tests:</strong> <span>${totalTests}</span>
            </div>
            <div class="summary-item">
                <strong>Passed:</strong> <span class="passed">${passedTests}</span>
            </div>
            <div class="summary-item">
                <strong>Failed:</strong> <span class="failed">${failedTests}</span>
            </div>
            <div class="summary-item">
                <strong>Duration:</strong> <span>${durationSec}s</span>
            </div>
        </div>

        <div class="metadata">
            <strong>Generated:</strong> ${new Date().toLocaleString()}<br>
            <strong>Platform:</strong> ${reportData[0]?.info?.config?.capabilities?.[0]?.browserName || 'Chrome'}<br>
            <strong>Base URL:</strong> ${reportData[0]?.info?.config?.baseUrl || 'N/A'}
        </div>
    `;

    reportData.forEach(report => {
        const suitesToProcess = report.suites || (report.specs && report.specs[0] && report.specs[0].suites) || [];

        if (Array.isArray(suitesToProcess)) {
            suitesToProcess.forEach(suite => {
                html += `
                    <div class="test-suite">
                        <div class="suite-header">${suite.title || suite.name || 'Test Suite'}</div>
                `;

                if (suite.tests && Array.isArray(suite.tests)) {
                    suite.tests.forEach(test => {
                        const icon = test.state === 'passed' ? '✓' : '✗';
                        const testDuration = test._duration || test.duration || 0;
                        html += `
                            <div class="test-case ${test.state}">
                                <div class="test-title">
                                    <span class="icon">${icon}</span>
                                    ${test.title || test.name || 'Test'}
                                </div>
                                <div class="test-duration">
                                    Duration: ${(testDuration / 1000).toFixed(2)}s
                                </div>
                            </div>
                        `;
                    });
                }

                html += `</div>`;
            });
        }
    });

    return html;
};

createReportViewer();
