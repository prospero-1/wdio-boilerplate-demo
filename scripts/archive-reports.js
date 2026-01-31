/**
 * Archive Test Reports
 *
 * Copies JSON test reports to a timestamped archive folder
 * so historical runs are preserved for dashboard viewing.
 */

const fs = require('fs');
const path = require('path');

const HTML_REPORTS_DIR = path.join(__dirname, '../test-reports/html');
const ARCHIVE_DIR = path.join(__dirname, '../test-reports/archive');

/**
 * Archive current test reports with timestamp
 * @param {string} buildName - Optional build name for the archive folder
 */
function archiveReports(buildName = '') {
    // Create timestamp: 2026-01-27_221534
    const now = new Date();
    const timestamp = now.toISOString()
        .replace(/[T]/g, '_')
        .replace(/[:.]/g, '')
        .substring(0, 15);

    // Sanitize build name for folder
    const safeBuildName = buildName
        .replace(/[^a-zA-Z0-9-_]/g, '-')
        .replace(/-+/g, '-')
        .substring(0, 30);

    const archiveFolderName = safeBuildName
        ? `${timestamp}_${safeBuildName}`
        : timestamp;

    const archivePath = path.join(ARCHIVE_DIR, archiveFolderName);

    // Ensure archive directory exists
    if (!fs.existsSync(ARCHIVE_DIR)) {
        fs.mkdirSync(ARCHIVE_DIR, { recursive: true });
    }

    // Check if there are JSON files to archive
    if (!fs.existsSync(HTML_REPORTS_DIR)) {
        console.log('No reports directory found, skipping archive');
        return null;
    }

    const jsonFiles = fs.readdirSync(HTML_REPORTS_DIR)
        .filter(f => f.endsWith('.json'));

    if (jsonFiles.length === 0) {
        console.log('No JSON reports found, skipping archive');
        return null;
    }

    // Create archive folder
    fs.mkdirSync(archivePath, { recursive: true });

    // Copy JSON files to archive
    let copiedCount = 0;
    for (const file of jsonFiles) {
        const src = path.join(HTML_REPORTS_DIR, file);
        const dest = path.join(archivePath, file);
        fs.copyFileSync(src, dest);
        copiedCount++;
    }

    // Also copy HTML reports if they exist
    const htmlFiles = fs.readdirSync(HTML_REPORTS_DIR)
        .filter(f => f.endsWith('.html'));

    for (const file of htmlFiles) {
        const src = path.join(HTML_REPORTS_DIR, file);
        const dest = path.join(archivePath, file);
        fs.copyFileSync(src, dest);
    }

    console.log(`Archived ${copiedCount} JSON report(s) to: ${archivePath}`);
    return archivePath;
}

/**
 * List all archived runs
 */
function listArchives() {
    if (!fs.existsSync(ARCHIVE_DIR)) {
        return [];
    }

    return fs.readdirSync(ARCHIVE_DIR)
        .filter(f => fs.statSync(path.join(ARCHIVE_DIR, f)).isDirectory())
        .sort()
        .reverse(); // Newest first
}

/**
 * Get archive stats
 */
function getArchiveStats() {
    const archives = listArchives();
    let totalSize = 0;

    for (const archive of archives) {
        const archivePath = path.join(ARCHIVE_DIR, archive);
        const files = fs.readdirSync(archivePath);
        for (const file of files) {
            totalSize += fs.statSync(path.join(archivePath, file)).size;
        }
    }

    return {
        count: archives.length,
        totalSizeMB: (totalSize / 1024 / 1024).toFixed(2),
        oldest: archives[archives.length - 1] || null,
        newest: archives[0] || null
    };
}

// Run directly if called from command line
if (require.main === module) {
    const buildName = process.argv[2] || '';
    archiveReports(buildName);

    const stats = getArchiveStats();
    console.log(`\nArchive stats: ${stats.count} runs, ${stats.totalSizeMB} MB total`);
}

module.exports = { archiveReports, listArchives, getArchiveStats };
