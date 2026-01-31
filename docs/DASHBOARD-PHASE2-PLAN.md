# WDIO Boilerplate Dashboard - Phase 2 Plan

## Overview

Enhance the local dashboard to provide comprehensive test visibility across web and mobile platforms, with historical tracking and detailed drill-down capabilities.

---

## Visual Design

### Main Dashboard Layout

```
+-----------------------------------------------------------------------------------+
|  WDIO Boilerplate Test Dashboard                                    [Web] [Mobile] [All]     |
|  Test Automation Results                                  Filter: Last 7 days v   |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  +-------------+  +-------------+  +-------------+  +-------------+               |
|  | PASSED      |  | FAILED      |  | SKIPPED     |  | PASS RATE   |               |
|  |     47      |  |      3      |  |      2      |  |    90%      |               |
|  | +12 vs last |  | -2 vs last  |  | same        |  | [=========] |               |
|  +-------------+  +-------------+  +-------------+  +-------------+               |
|                                                                                   |
|  +-- Trend Chart (last 10 runs) ---------------------------------------------+   |
|  |  Pass Rate                                                                 |   |
|  |  100% |                    *         *                                     |   |
|  |   80% |  *    *    *    *    *    *    *    *                              |   |
|  |   60% |                                                                    |   |
|  |       +----+----+----+----+----+----+----+----+----+----+                  |   |
|  |         #1   #2   #3   #4   #5   #6   #7   #8   #9  #10                    |   |
|  +---------------------------------------------------------------------------|   |
|                                                                                   |
+-----------------------------------------------------------------------------------+

### Builds Table (Collapsed View)

+-----------------------------------------------------------------------------------+
| Latest Builds                                              Show: 10 v  | Export | |
+-----------------------------------------------------------------------------------+
| ST | Build Name              | Platform | Tests        | Duration | Failures     |
+----+-------------------------+----------+--------------+----------+--------------+
| [v]| > Web Login Test #12    | Web      | 6  0  0  0   | 1m 2s    | No failures  |
|    |   27 Jan 2026, 22:15    | Chrome,  |              |          |              |
|    |                         | Safari   |              |          |              |
+----+-------------------------+----------+--------------+----------+--------------+
| [x]| > Mobile Login Test #8  | Mobile   | 4  2  0  0   | 2m 45s   | 2 to review  |
|    |   27 Jan 2026, 21:30    | Android, |              |          |              |
|    |                         | iOS      |              |          |              |
+----+-------------------------+----------+--------------+----------+--------------+
| [v]| > Web Login Test #11    | Web      | 6  0  0  0   | 58s      | No failures  |
|    |   27 Jan 2026, 18:45    | Chrome,  |              |          |              |
|    |                         | Safari   |              |          |              |
+----+-------------------------+----------+--------------+----------+--------------+

Legend: ST = Status icon, [v] = passed, [x] = failed, [o] = skipped
        Tests = [passed] [failed] [skipped] [unknown] pills
```

### Expanded Row View (Click to expand)

```
+-----------------------------------------------------------------------------------+
| [x] Mobile Login Test #8                                                          |
|     27 Jan 2026, 21:30 | Android, iOS | 2m 45s                                    |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  +-- Test Cases ---------------------------------------------------------------+ |
|  |                                                                              | |
|  |  Browser/Device        Test Name                      Status    Duration    | |
|  |  +-----------------+  +--------------------------------+--------+----------+ | |
|  |  | Pixel 7         |  | should display login screen    |  PASS  |   1.2s   | | |
|  |  | Android 13      |  +--------------------------------+--------+----------+ | |
|  |  |                 |  | should login with valid creds  |  PASS  |   3.5s   | | |
|  |  |                 |  +--------------------------------+--------+----------+ | |
|  |  |                 |  | should show error for invalid  |  FAIL  |  12.1s   | | |
|  |  +-----------------+  +--------------------------------+--------+----------+ | |
|  |                                                                              | |
|  |  +-----------------+  +--------------------------------+--------+----------+ | |
|  |  | iPhone 14       |  | should display login screen    |  PASS  |   1.8s   | | |
|  |  | iOS 16          |  +--------------------------------+--------+----------+ | |
|  |  |                 |  | should login with valid creds  |  FAIL  |   4.2s   | | |
|  |  |                 |  +--------------------------------+--------+----------+ | |
|  |  |                 |  | should show error for invalid  |  SKIP  |    -     | | |
|  |  +-----------------+  +--------------------------------+--------+----------+ | |
|  |                                                                              | |
|  +-- Failed Test Details (click test row to expand) ---------------------------+ | |
|  |                                                                              | |
|  |  Test: should login with valid creds (iPhone 14)                            | |
|  |  Error: Element not found: ~Login button                                    | |
|  |                                                                              | |
|  |  Steps:                                                                     | |
|  |  1. [PASS] Navigate to login screen                                         | |
|  |  2. [PASS] Enter username: bob@example.com                                  | |
|  |  3. [PASS] Enter password: ********                                         | |
|  |  4. [FAIL] Click login button                                               | |
|  |            ^ Timeout waiting for element                                    | |
|  |                                                                              | |
|  |  +-- Screenshots ----------------------------------------------------------+ | |
|  |  |  [thumb1]    [thumb2]    [thumb3]    [thumb4]                           | | |
|  |  |  Login page  Username    Password    Error state                        | | |
|  |  +------------------------------------------------------------------------+ | |
|  |                                                                              | |
|  |  [View in BrowserStack] [Download Logs] [Copy Error]                        | |
|  |                                                                              | |
|  +------------------------------------------------------------------------------+ |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```

---

## Feature Specifications

### 1. Platform Filtering

**Requirement:** View web runs, mobile runs, or all runs together

**Implementation:**
- Add `platform` field to run data (derived from capabilities)
- Filter buttons: `[Web]` `[Mobile]` `[All]`
- Persist filter selection in localStorage

**Detection Logic:**
```javascript
function detectPlatform(capabilities) {
    if (caps.platformName?.match(/android|ios/i) || caps.deviceName) {
        return 'mobile';
    }
    return 'web';
}
```

### 2. Historical Runs

**Requirement:** Show all past runs, latest at top

**Implementation:**
- Read all JSON files from `test-reports/html/`
- Group by build name + timestamp (within 5 min = same run)
- Sort descending by timestamp
- Paginate: show 10 runs by default, "Load more" button
- Optional: date range filter

**Data Retention:**
- Keep JSON files for 30 days (configurable)
- Add cleanup script: `npm run reports:cleanup`

### 3. Auto-Update After Test Runs

**Requirement:** Dashboard updates automatically after tests complete

**Implementation Options:**

**Option A: WDIO Hook (Recommended)**
```javascript
// In wdio.conf.js - onComplete hook
onComplete: function() {
    require('child_process').execSync('node scripts/generate-dashboard.js');
}
```

**Option B: File Watcher (for development)**
```javascript
// Watch test-reports/html/*.json for changes
// Auto-regenerate dashboard on new files
```

**Option C: Live Dashboard (future)**
- Dashboard polls for new JSON files every 30s
- No regeneration needed, reads JSON directly in browser

### 4. Expandable Rows

**Requirement:** Click row to see detailed test information

**Implementation:**
- Accordion-style expansion (one row at a time, or multiple)
- Lazy-load detailed data on expand (performance)
- Smooth CSS transition for expand/collapse

**Expanded Content:**
- Test cases grouped by browser/device
- Pass/fail status per test
- Duration per test
- Error messages for failures
- Clickable to expand further for steps

### 5. Test Steps Display

**Requirement:** See step-by-step execution for each test

**Current Limitation:** WDIO doesn't capture steps natively with Mocha

**Solutions:**

**Option A: Parse Test Body (Basic)**
- Extract steps from test function body (already in JSON)
- Display as pseudo-steps

**Option B: Custom Step Reporter (Better)**
```javascript
// Add to tests
await step('Navigate to login', async () => {
    await LoginPage.open();
});
```
- Requires test code changes
- Captures actual step execution

**Option C: Command Log (Automatic)**
- Use `@wdio/allure-reporter` step data
- Or capture WebDriver commands as pseudo-steps

### 6. Screenshots

**Requirement:** Thumbnail screenshots in expanded view

**Current State:** Screenshots captured but in separate files

**Implementation:**
- Store screenshot paths in JSON report
- Display as clickable thumbnails
- Lightbox for full-size view
- Base64 encode small thumbnails inline (faster load)

**Screenshot Capture Points:**
- After each test (pass or fail)
- On failure (automatic via WDIO)
- Before/after key actions (optional)

### 7. Additional Ideas

#### 7a. Failure Insights Panel
```
+-- Top Failures This Week -----------+
| Element not found: ~Login    | 5x   |
| Timeout waiting for element  | 3x   |
| Assertion failed: expected   | 2x   |
+-------------------------------------+
```
- Group similar errors
- Link to affected runs/tests
- Helps identify flaky tests

#### 7b. Duration Trends
- Track test duration over time
- Alert if test suddenly takes 2x longer
- Identify slow tests for optimization

#### 7c. BrowserStack Links
- Deep link to BrowserStack session recordings
- Stored in JSON via session ID
- "View in BrowserStack" button per test

#### 7d. Export Options
- Export as PDF (for stakeholders)
- Export as CSV (for analysis)
- Share link (if hosted on internal server)

#### 7e. Test Flakiness Score
```
Flaky Tests:
- should show error message  | 60% pass rate | 5 runs
- should login successfully  | 90% pass rate | 10 runs
```
- Track pass/fail ratio per test over time
- Flag tests with <95% pass rate

#### 7f. Comparison Mode
- Compare two runs side-by-side
- Highlight differences (new failures, fixed tests)
- Useful for before/after code changes

---

## Implementation Phases

### Phase 2a: Core Features (Priority)
1. **Historical run preservation** - Archive test reports with timestamps so they're not overwritten
2. Platform filtering (web/mobile/all)
3. Historical runs display with pagination
4. Auto-update via WDIO hook
5. Basic expandable rows (test list per browser)

> **Requirement:** All test runs must be preserved locally for historical dashboard viewing. Manual cleanup when storage becomes an issue.

### Phase 2b: Enhanced Details
5. Error messages in expanded view
6. Screenshot thumbnails
7. Test duration per test
8. BrowserStack session links

### Phase 2c: Analytics & Insights
9. Trend chart (pass rate over time)
10. Failure insights panel
11. Flakiness scoring
12. Duration trend alerts

### Phase 2d: Polish & Export
13. PDF/CSV export
14. Comparison mode
15. Dark mode toggle
16. Mobile-responsive design

---

## Technical Approach

### Data Structure Enhancement

Current JSON structure captures most data. Enhancements needed:

```javascript
// Enhanced run object
{
    id: "run-2026-01-27-221500",
    name: "Web Login Test",
    platform: "web",           // NEW: derived from caps
    timestamp: "2026-01-27T22:15:00Z",
    browsers: [
        {
            name: "Chrome 144",
            platform: "Windows 11",
            sessionId: "abc123",          // For BrowserStack link
            tests: [
                {
                    name: "should display login page",
                    status: "passed",
                    duration: 586,
                    steps: [...],          // NEW: if available
                    screenshots: [...],    // NEW: paths
                    error: null
                }
            ]
        }
    ],
    metrics: { passed: 3, failed: 0, skipped: 0 },
    duration: 19226
}
```

### File Structure

```
scripts/
├── generate-dashboard.js      # Enhanced generator
├── dashboard/
│   ├── template.html          # Main HTML template
│   ├── components/
│   │   ├── stats-cards.js     # Summary cards
│   │   ├── trend-chart.js     # Pass rate chart
│   │   ├── builds-table.js    # Main table
│   │   └── test-details.js    # Expanded row content
│   └── styles/
│       └── dashboard.css      # Extracted styles
```

### Performance Considerations

- Lazy load expanded content
- Paginate runs (don't load 100+ at once)
- Cache parsed JSON in memory
- Use CSS for animations (not JS)
- Minify generated HTML for production

---

## Questions for User

1. **Hosting**: Should dashboard be static HTML or served via local Express server?
2. **Data retention**: How many days of history to keep?
3. **Screenshots**: Inline base64 or separate files with links?
4. **Comparison**: Important for your workflow?
5. **Export**: PDF needed for stakeholders?

---

## Implementation Status

### Already Done ✅
- Historical run preservation (archive system)
- Platform detection (web/mobile badges)
- Expandable rows with test details
- Screenshot display for failures (with lightbox)
- Auto-update via WDIO onComplete hook
- Error messages in expanded view
- Recursive nested suite extraction

### Remaining Tasks

#### Priority 1: Platform Filtering (Quick Win)
**File:** `scripts/generate-dashboard.js`

Add filter buttons that show/hide rows based on platform:
```html
<div class="filter-buttons">
    <button class="filter-btn active" data-filter="all">All</button>
    <button class="filter-btn" data-filter="web">Web</button>
    <button class="filter-btn" data-filter="mobile">Mobile</button>
</div>
```

```javascript
function filterByPlatform(platform) {
    document.querySelectorAll('.build-row').forEach(row => {
        const rowPlatform = row.dataset.platform;
        row.style.display = (platform === 'all' || rowPlatform === platform) ? '' : 'none';
    });
}
```

**Effort:** Low (~30 min)

---

#### Priority 2: Trend Chart
**File:** `scripts/generate-dashboard.js`

Add a simple SVG line chart showing pass rate over last 10 runs:
```javascript
function generateTrendChart(runs) {
    const last10 = runs.slice(0, 10).reverse();
    const points = last10.map((run, i) => {
        const total = run.metrics.passed + run.metrics.failed;
        const rate = total > 0 ? (run.metrics.passed / total) * 100 : 0;
        return { x: i * 40 + 20, y: 100 - rate };
    });
    // Generate SVG path...
}
```

**Effort:** Medium (~1-2 hours)

---

#### Priority 3: Pagination
**File:** `scripts/generate-dashboard.js`

Show 10 runs initially, "Load More" button for rest:
```javascript
const INITIAL_DISPLAY = 10;

// In HTML generation:
${runs.slice(0, INITIAL_DISPLAY).map(...)}
${runs.length > INITIAL_DISPLAY ? `
    <button onclick="loadMore()" id="load-more">
        Load ${runs.length - INITIAL_DISPLAY} more runs
    </button>
` : ''}
```

**Effort:** Low (~30 min)

---

#### Priority 4: Failure Insights Panel
**File:** `scripts/generate-dashboard.js`

Group and count similar error messages:
```javascript
function extractFailureInsights(runs) {
    const errors = {};
    for (const run of runs) {
        for (const report of run.reports) {
            // Extract errors and group by message pattern
        }
    }
    // Return top 5 most common errors
}
```

Display as:
```
+-- Top Failures (Last 7 Days) --------+
| Element not found: ~Login      | 5x  |
| Timeout waiting for element    | 3x  |
+--------------------------------------+
```

**Effort:** Medium (~1 hour)

---

#### Priority 5: BrowserStack Links
**File:** `scripts/generate-dashboard.js`

Extract session ID and generate link:
```javascript
const sessionId = report.data.info?.sessionId;
const bstackUrl = sessionId
    ? `https://automate.browserstack.com/builds/.../sessions/${sessionId}`
    : null;
```

Add button in expanded view:
```html
${bstackUrl ? `<a href="${bstackUrl}" target="_blank">View in BrowserStack</a>` : ''}
```

**Effort:** Low (~30 min)

---

#### Priority 6: Flakiness Score
**File:** New - `scripts/analyze-flakiness.js`

Track test results over time, calculate pass rate per test:
```javascript
// Store in test-reports/flakiness.json
{
    "should login with valid credentials": {
        "runs": 10,
        "passed": 9,
        "failed": 1,
        "passRate": 90
    }
}
```

Flag tests with <95% pass rate in dashboard.

**Effort:** High (~2-3 hours)

---

#### Priority 7: Export Options
**Files:** `scripts/generate-dashboard.js`, `scripts/export-pdf.js`

- CSV: Generate from run data (straightforward)
- PDF: Use Puppeteer to screenshot dashboard

**Effort:** Medium-High (~2 hours)

---

## Recommended Implementation Order

| # | Feature | Effort | Impact | Status |
|---|---------|--------|--------|--------|
| 1 | Platform Filtering | Low | High | ✅ DONE |
| 2 | Pagination | Low | Medium | ✅ DONE |
| 3 | Feature Filtering | Medium | High | ✅ DONE |
| 4 | Trend Chart | Medium | High | ✅ DONE |
| 5 | Failure Insights | Medium | High | ✅ DONE |
| 6 | BrowserStack Links | Low | Medium | ✅ DONE |
| 7 | Flakiness Score | High | Medium | ✅ DONE |
| 8 | Export Options | Medium | Low | ✅ DONE |

---

## Quick Start Commands

After implementation, verify with:
```bash
# Generate dashboard
npm run report:dashboard

# Open dashboard
start test-reports/dashboard.html
```

---

## Notes

- Keep dashboard as static HTML (no server required)
- All JavaScript runs client-side for filtering/pagination
- Archive cleanup: manual for now, add `npm run reports:cleanup` later
- Screenshots already working with lightbox viewer
