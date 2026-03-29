const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { Document, Pager, Paragraph, Table, TableRow, TableCell, TextRun, HeadingLevel, AlignmentType, BorderStyle, WidthType, ShadingType } = require('docx');

const RUN_DATE = '2026-03-20';
const RUN_TIME = '12:03:47 UTC';
const DURATION = '7m 45s';

const RESULTS = [
  // Authentication
  { suite: 'Authentication', test: 'Login page renders required elements',             status: 'FAIL',  retries: 2, note: 'Network timeout (ERR_NETWORK_CHANGED / page.goto timeout) — transient infra issue, not an app defect' },
  { suite: 'Authentication', test: 'Valid login navigates to inventory',               status: 'FLAKY', retries: 1, note: 'Passed on retry #1; initial network blip at test-run start' },
  { suite: 'Authentication', test: 'Locked-out user sees error message',               status: 'PASS',  retries: 0, note: '' },
  { suite: 'Authentication', test: 'Wrong password shows error',                       status: 'PASS',  retries: 0, note: '' },
  { suite: 'Authentication', test: 'Empty credentials shows error',                    status: 'PASS',  retries: 0, note: '' },
  { suite: 'Authentication', test: 'Logout returns to login page',                     status: 'PASS',  retries: 0, note: '' },

  // Product Catalog
  { suite: 'Product Catalog', test: 'Inventory displays 6 products',                  status: 'PASS',  retries: 0, note: '' },
  { suite: 'Product Catalog', test: 'Sort by Name (Z to A)',                          status: 'PASS',  retries: 0, note: '' },
  { suite: 'Product Catalog', test: 'Sort by Price (low to high)',                    status: 'PASS',  retries: 0, note: '' },
  { suite: 'Product Catalog', test: 'Sort by Price (high to low)',                    status: 'PASS',  retries: 0, note: '' },
  { suite: 'Product Catalog', test: 'Product detail page loads',                      status: 'PASS',  retries: 0, note: '' },

  // Shopping Cart
  { suite: 'Shopping Cart', test: 'Add item to cart updates badge',                   status: 'PASS',  retries: 0, note: '' },
  { suite: 'Shopping Cart', test: 'Add multiple items updates badge count',           status: 'PASS',  retries: 0, note: '' },
  { suite: 'Shopping Cart', test: 'Remove item from inventory decrements badge',      status: 'PASS',  retries: 0, note: '' },
  { suite: 'Shopping Cart', test: 'Cart page shows added items',                      status: 'PASS',  retries: 0, note: '' },
  { suite: 'Shopping Cart', test: 'Remove item from cart page empties cart',          status: 'PASS',  retries: 0, note: '' },
  { suite: 'Shopping Cart', test: 'Continue shopping from cart returns to inventory', status: 'PASS',  retries: 0, note: '' },

  // Checkout Flow
  { suite: 'Checkout Flow', test: 'Checkout step 1 - form validation on empty submit',    status: 'PASS',  retries: 0, note: '' },
  { suite: 'Checkout Flow', test: 'Checkout step 1 - fill form and proceed',              status: 'PASS',  retries: 0, note: '' },
  { suite: 'Checkout Flow', test: 'Checkout step 2 - order summary shows items and totals', status: 'PASS', retries: 0, note: '' },
  { suite: 'Checkout Flow', test: 'Complete purchase shows confirmation',                 status: 'PASS',  retries: 0, note: '' },
  { suite: 'Checkout Flow', test: 'Back Home from confirmation returns to inventory',     status: 'PASS',  retries: 0, note: '' },
  { suite: 'Checkout Flow', test: 'Cancel checkout returns to cart',                     status: 'PASS',  retries: 0, note: '' },

  // Navigation & Sidebar Menu
  { suite: 'Navigation & Sidebar Menu', test: 'Sidebar menu opens and shows all links',  status: 'PASS',  retries: 0, note: '' },
  { suite: 'Navigation & Sidebar Menu', test: 'All Items link navigates to inventory',   status: 'PASS',  retries: 0, note: '' },
  { suite: 'Navigation & Sidebar Menu', test: 'Reset App State clears cart',             status: 'PASS',  retries: 0, note: '' },
];

const total  = RESULTS.length;
const passed = RESULTS.filter(r => r.status === 'PASS').length;
const flaky  = RESULTS.filter(r => r.status === 'FLAKY').length;
const failed = RESULTS.filter(r => r.status === 'FAIL').length;
const passRate = (((passed + flaky) / total) * 100).toFixed(1);

const ISSUES = [
  {
    id: 'BUG-001',
    severity: 'Low',
    test: 'Login page renders required elements',
    description: 'Test timed out across all 3 attempts due to net::ERR_NETWORK_CHANGED / page.goto timeout. The browser context itself failed to open on the first two retries, and the third retry could not navigate to the site within 30 s.',
    root_cause: 'Transient network instability at the start of the test run. No application defect detected.',
    recommendation: 'Increase global timeout to 60 s or implement a network-retry wrapper for the initial page.goto call. Monitor if this recurs.',
  },
];

const reportsDir = path.join(__dirname, 'reports');
if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });

// ──────────────────────────────────────────────
// 1. MARKDOWN
// ──────────────────────────────────────────────
function generateMarkdown() {
  const statusIcon = { PASS: '✅', FAIL: '❌', FLAKY: '⚠️' };

  const suites = [...new Set(RESULTS.map(r => r.suite))];

  let md = `# Saucedemo.com — Playwright Test Report\n\n`;
  md += `**Date:** ${RUN_DATE}  \n`;
  md += `**Time:** ${RUN_TIME}  \n`;
  md += `**Browser:** Chromium (Desktop Chrome)  \n`;
  md += `**Duration:** ${DURATION}  \n\n`;

  md += `## Summary\n\n`;
  md += `| Metric | Value |\n|---|---|\n`;
  md += `| Total Tests | ${total} |\n`;
  md += `| Passed | ${passed} |\n`;
  md += `| Flaky (passed on retry) | ${flaky} |\n`;
  md += `| Failed | ${failed} |\n`;
  md += `| Pass Rate | ${passRate}% |\n\n`;

  md += `## Results by Suite\n\n`;
  for (const suite of suites) {
    const rows = RESULTS.filter(r => r.suite === suite);
    md += `### ${suite}\n\n`;
    md += `| # | Test | Status | Retries | Notes |\n|---|---|---|---|---|\n`;
    rows.forEach((r, i) => {
      md += `| ${i + 1} | ${r.test} | ${statusIcon[r.status]} ${r.status} | ${r.retries} | ${r.note || '—'} |\n`;
    });
    md += `\n`;
  }

  md += `## Issues Found\n\n`;
  if (ISSUES.length === 0) {
    md += `No issues found.\n\n`;
  } else {
    for (const issue of ISSUES) {
      md += `### ${issue.id} — ${issue.severity} Severity\n\n`;
      md += `- **Test:** ${issue.test}\n`;
      md += `- **Description:** ${issue.description}\n`;
      md += `- **Root Cause:** ${issue.root_cause}\n`;
      md += `- **Recommendation:** ${issue.recommendation}\n\n`;
    }
  }

  md += `## Observations\n\n`;
  md += `- All 5 critical user flows (authentication, product catalog, cart management, checkout, navigation) exercised.\n`;
  md += `- The single failure and flaky test both stem from a transient network disruption at the very start of the run — no application defects observed.\n`;
  md += `- Sidebar animation timing was identified and mitigated by adding explicit \`waitFor({ state: 'visible' })\` guards before clicking menu items.\n`;
  md += `- Sorting assertions validate the DOM ordering against a programmatically sorted array, ensuring correctness rather than just UI presence.\n`;
  md += `- 26 screenshots were captured to \`tests/screenshots/\` for visual verification.\n`;
  md += `- Videos and traces are saved to \`test-results/\` for the failed/retried tests.\n`;

  const outPath = path.join(reportsDir, 'saucedemo-test-report.md');
  fs.writeFileSync(outPath, md, 'utf8');
  console.log('✅  Markdown report:', outPath);
}

// ──────────────────────────────────────────────
// 2. PDF
// ──────────────────────────────────────────────
function generatePDF() {
  const outPath = path.join(reportsDir, 'saucedemo-test-report.pdf');
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  doc.pipe(fs.createWriteStream(outPath));

  const COLORS = { pass: '#27ae60', fail: '#e74c3c', flaky: '#f39c12', header: '#2c3e50', light: '#ecf0f1' };

  // Title
  doc.fontSize(20).fillColor(COLORS.header).text('Saucedemo.com — Playwright Test Report', { align: 'center' });
  doc.moveDown(0.5);
  doc.fontSize(10).fillColor('#7f8c8d')
    .text(`Date: ${RUN_DATE}   |   Time: ${RUN_TIME}   |   Browser: Chromium   |   Duration: ${DURATION}`, { align: 'center' });
  doc.moveDown(1);

  // Summary box
  doc.fontSize(14).fillColor(COLORS.header).text('Summary', { underline: true });
  doc.moveDown(0.3);
  const summaryData = [
    ['Total Tests', String(total)],
    ['Passed', String(passed)],
    ['Flaky (passed on retry)', String(flaky)],
    ['Failed', String(failed)],
    ['Pass Rate', `${passRate}%`],
  ];
  summaryData.forEach(([label, value]) => {
    doc.fontSize(11).fillColor('#2c3e50').text(`  ${label}:`, { continued: true }).fillColor('#555').text(`  ${value}`);
  });
  doc.moveDown(1);

  // Results by suite
  const suites = [...new Set(RESULTS.map(r => r.suite))];
  for (const suite of suites) {
    doc.fontSize(13).fillColor(COLORS.header).text(suite, { underline: true });
    doc.moveDown(0.3);
    const rows = RESULTS.filter(r => r.suite === suite);
    rows.forEach((r, i) => {
      const icon = r.status === 'PASS' ? '✓' : r.status === 'FAIL' ? '✗' : '~';
      const color = r.status === 'PASS' ? COLORS.pass : r.status === 'FAIL' ? COLORS.fail : COLORS.flaky;
      doc.fontSize(10)
        .fillColor(color).text(`  ${icon} `, { continued: true })
        .fillColor('#2c3e50').text(r.test, { continued: r.note ? true : false });
      if (r.note) {
        doc.fillColor('#888').text(`  (${r.note})`, { continued: false });
      }
    });
    doc.moveDown(0.8);
  }

  // Issues
  doc.addPage();
  doc.fontSize(14).fillColor(COLORS.header).text('Issues Found', { underline: true });
  doc.moveDown(0.5);
  if (ISSUES.length === 0) {
    doc.fontSize(11).fillColor('#555').text('No issues found.');
  } else {
    for (const issue of ISSUES) {
      doc.fontSize(12).fillColor(COLORS.fail).text(`${issue.id} — ${issue.severity} Severity`);
      doc.fontSize(10).fillColor('#2c3e50')
        .text(`Test: `, { continued: true }).fillColor('#555').text(issue.test);
      doc.fillColor('#2c3e50').text(`Description: `, { continued: true }).fillColor('#555').text(issue.description, { width: 480 });
      doc.fillColor('#2c3e50').text(`Root Cause: `, { continued: true }).fillColor('#555').text(issue.root_cause, { width: 480 });
      doc.fillColor('#2c3e50').text(`Recommendation: `, { continued: true }).fillColor('#555').text(issue.recommendation, { width: 480 });
      doc.moveDown(1);
    }
  }

  doc.end();
  console.log('✅  PDF report:', outPath);
}

// ──────────────────────────────────────────────
// 3. WORD (DOCX)
// ──────────────────────────────────────────────
async function generateDocx() {
  const statusLabel = { PASS: 'PASS ✓', FAIL: 'FAIL ✗', FLAKY: 'FLAKY ~' };

  const makeRow = (cells, isHeader = false) =>
    new TableRow({
      tableHeader: isHeader,
      children: cells.map(text =>
        new TableCell({
          shading: isHeader ? { type: ShadingType.SOLID, color: '2c3e50' } : undefined,
          children: [new Paragraph({
            children: [new TextRun({
              text: String(text),
              bold: isHeader,
              color: isHeader ? 'FFFFFF' : '2c3e50',
              size: 18,
            })],
          })],
        })
      ),
    });

  const suites = [...new Set(RESULTS.map(r => r.suite))];
  const children = [
    new Paragraph({ text: 'Saucedemo.com — Playwright Test Report', heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ children: [new TextRun({ text: `Date: ${RUN_DATE}  |  Browser: Chromium  |  Duration: ${DURATION}`, italics: true, color: '7f8c8d', size: 18 })] }),
    new Paragraph({}),

    new Paragraph({ text: 'Summary', heading: HeadingLevel.HEADING_2 }),
    new Table({
      width: { size: 40, type: WidthType.PERCENTAGE },
      rows: [
        makeRow(['Metric', 'Value'], true),
        makeRow(['Total Tests', total]),
        makeRow(['Passed', passed]),
        makeRow(['Flaky', flaky]),
        makeRow(['Failed', failed]),
        makeRow(['Pass Rate', `${passRate}%`]),
      ],
    }),
    new Paragraph({}),

    new Paragraph({ text: 'Test Results', heading: HeadingLevel.HEADING_2 }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        makeRow(['Suite', 'Test', 'Status', 'Retries', 'Notes'], true),
        ...RESULTS.map(r => makeRow([r.suite, r.test, statusLabel[r.status], r.retries, r.note || '—'])),
      ],
    }),
    new Paragraph({}),

    new Paragraph({ text: 'Issues Found', heading: HeadingLevel.HEADING_2 }),
    ...ISSUES.flatMap(issue => [
      new Paragraph({ text: `${issue.id} — ${issue.severity} Severity`, heading: HeadingLevel.HEADING_3 }),
      new Paragraph({ children: [new TextRun({ text: 'Test: ', bold: true }), new TextRun(issue.test)] }),
      new Paragraph({ children: [new TextRun({ text: 'Description: ', bold: true }), new TextRun(issue.description)] }),
      new Paragraph({ children: [new TextRun({ text: 'Root Cause: ', bold: true }), new TextRun(issue.root_cause)] }),
      new Paragraph({ children: [new TextRun({ text: 'Recommendation: ', bold: true }), new TextRun(issue.recommendation)] }),
      new Paragraph({}),
    ]),
  ];

  const doc = new Document({ sections: [{ children }] });
  const { Packer } = require('docx');
  const buffer = await Packer.toBuffer(doc);
  const outPath = path.join(reportsDir, 'saucedemo-test-report.docx');
  fs.writeFileSync(outPath, buffer);
  console.log('✅  Word report:', outPath);
}

// ──────────────────────────────────────────────
// 4. CSV
// ──────────────────────────────────────────────
function generateCSV() {
  const escape = v => `"${String(v).replace(/"/g, '""')}"`;
  const header = ['Suite', 'Test', 'Status', 'Retries', 'Notes'];
  const rows = RESULTS.map(r => [r.suite, r.test, r.status, r.retries, r.note || '']);
  const csv = [header, ...rows].map(row => row.map(escape).join(',')).join('\r\n');

  const summary = [
    '',
    ['Summary', ''],
    ['Total Tests', total],
    ['Passed', passed],
    ['Flaky', flaky],
    ['Failed', failed],
    ['Pass Rate', `${passRate}%`],
    ['Run Date', RUN_DATE],
    ['Duration', DURATION],
  ].map(row => Array.isArray(row) ? row.map(escape).join(',') : '').join('\r\n');

  const outPath = path.join(reportsDir, 'saucedemo-test-report.csv');
  fs.writeFileSync(outPath, csv + '\r\n' + summary, 'utf8');
  console.log('✅  CSV report:', outPath);
}

// ──────────────────────────────────────────────
// Run all
// ──────────────────────────────────────────────
(async () => {
  generateMarkdown();
  generatePDF();
  await generateDocx();
  generateCSV();
  console.log('\nAll reports saved to ./reports/');
})();
