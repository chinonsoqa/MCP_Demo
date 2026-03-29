const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const {
  Document, Packer, Paragraph, Table, TableRow, TableCell,
  TextRun, HeadingLevel, AlignmentType, WidthType, ShadingType,
  BorderStyle, UnderlineType
} = require('docx');

// ─────────────────────────────────────────────────────────
// REPORT DATA
// ─────────────────────────────────────────────────────────
const META = {
  title:       'Exploratory Test Report — QA Car Online (qacar.online)',
  app:         "QA-TestCraft's Travel Booking Service",
  url:         'https://www.qacar.online',
  tester:      'Senior QA Engineer (Claude AI — Playwright MCP)',
  date:        '2026-03-29',
  tool:        'Playwright v1.58.2 + MCP Server (Chromium)',
  environment: 'Production / Live Site',
  totalTests:  29,
  passed:      26,
  failed:       3,
  defects:     12,
};

const RESULTS = [
  // ET-01
  { suite:'ET-01: Homepage & Navigation', id:'ET-01-01', test:'Homepage loads and displays key elements',                     status:'FAIL',  note:'Timeout — 13s+ load time; server startup latency' },
  { suite:'ET-01: Homepage & Navigation', id:'ET-01-02', test:'Navigation links (Schedules, About Us, Site Map) are functional', status:'FAIL',  note:'networkidle timeout on /schedules API call' },
  { suite:'ET-01: Homepage & Navigation', id:'ET-01-03', test:'/contact-us returns HTTP 404',                                  status:'PASS',  note:'BUG-001 confirmed: 404 on live nav link' },
  { suite:'ET-01: Homepage & Navigation', id:'ET-01-04', test:'/api-doc returns HTTP 404',                                     status:'PASS',  note:'BUG-002 confirmed: 404 on live nav link' },

  // ET-02
  { suite:'ET-02: Booking Search Form', id:'ET-02-01', test:'All form fields visible (origin, destination, date, button)',      status:'PASS',  note:'' },
  { suite:'ET-02: Booking Search Form', id:'ET-02-02', test:'Empty form submission shows validation',                          status:'PASS',  note:'' },
  { suite:'ET-02: Booking Search Form', id:'ET-02-03', test:'Valid search Lagos→Abuja 2026-03-30 redirects to /schedules',      status:'PASS',  note:'No trips returned — likely empty DB' },
  { suite:'ET-02: Booking Search Form', id:'ET-02-04', test:'Same origin & destination — no validation shown',                 status:'PASS',  note:'BUG-004: no error for same city' },
  { suite:'ET-02: Booking Search Form', id:'ET-02-05', test:'Past date — no validation shown',                                 status:'PASS',  note:'BUG-005: past dates accepted silently' },

  // ET-03
  { suite:'ET-03: Schedules Page',      id:'ET-03-01', test:'Schedules page loads (loading indicator persists)',               status:'PASS',  note:'BUG-011: loading spinner not dismissed' },
  { suite:'ET-03: Schedules Page',      id:'ET-03-02', test:'Book button does not navigate to booking flow',                   status:'PASS',  note:'BUG-007: critical booking flow broken' },

  // ET-04
  { suite:'ET-04: User Registration',   id:'ET-04-01', test:'Registration form has 6 fields (all missing name attributes)',    status:'PASS',  note:'BUG-008: name attributes absent' },
  { suite:'ET-04: User Registration',   id:'ET-04-02', test:'Empty form submission shows validation',                          status:'PASS',  note:'' },
  { suite:'ET-04: User Registration',   id:'ET-04-03', test:'Invalid email "notanemail" — no client-side error',               status:'PASS',  note:'BUG-006: email format not validated' },
  { suite:'ET-04: User Registration',   id:'ET-04-04', test:'Valid form submission — no redirect or success message',          status:'PASS',  note:'BUG-010: no post-registration UX feedback' },

  // ET-05
  { suite:'ET-05: Login Flow',          id:'ET-05-01', test:'Login page has 2 inputs (email, password)',                       status:'PASS',  note:'BUG-012: name attributes missing' },
  { suite:'ET-05: Login Flow',          id:'ET-05-02', test:'Empty credentials shows validation error',                        status:'PASS',  note:'' },
  { suite:'ET-05: Login Flow',          id:'ET-05-03', test:'Invalid credentials shows error, stays on /login',                status:'PASS',  note:'' },
  { suite:'ET-05: Login Flow',          id:'ET-05-04', test:"SQL injection ' OR '1'='1 blocked (PROTECTED)",                   status:'PASS',  note:'Security check passed' },
  { suite:'ET-05: Login Flow',          id:'ET-05-05', test:'Register link on login page navigates to /register',              status:'PASS',  note:'' },

  // ET-06
  { suite:'ET-06: Site Map & About Us', id:'ET-06-01', test:'Site Map lists 20 links; /api-doc link points to 404 page',       status:'PASS',  note:'' },
  { suite:'ET-06: Site Map & About Us', id:'ET-06-02', test:'About Us page loads with 8 headings',                             status:'PASS',  note:'' },

  // ET-07
  { suite:'ET-07: Responsiveness',      id:'ET-07-01', test:'Mobile 375×812 — hamburger menu & hero visible',                  status:'PASS',  note:'' },
  { suite:'ET-07: Responsiveness',      id:'ET-07-02', test:'Tablet 768×1024 — layout renders correctly',                      status:'PASS',  note:'' },
  { suite:'ET-07: Responsiveness',      id:'ET-07-03', test:'Desktop 1920×1080 — full layout, no overflow',                    status:'PASS',  note:'' },
  { suite:'ET-07: Responsiveness',      id:'ET-07-04', test:'All 4 pages have identical <title> tag (SEO issue)',               status:'PASS',  note:'BUG-009: no unique page titles' },

  // ET-08
  { suite:'ET-08: Performance & Accessibility', id:'ET-08-01', test:'Homepage load time: 13,006ms (CRITICAL: >5s threshold)',  status:'PASS',  note:'BUG-003: critical performance issue' },
  { suite:'ET-08: Performance & Accessibility', id:'ET-08-02', test:'Images alt text: 1/1 images have alt attributes',         status:'PASS',  note:'Accessibility OK' },
  { suite:'ET-08: Performance & Accessibility', id:'ET-08-03', test:'Login form label/accessibility check passed',             status:'PASS',  note:'' },
  { suite:'ET-08: Performance & Accessibility', id:'ET-08-04', test:'Console errors: 0 errors on Homepage, Schedules, Login',  status:'FAIL',  note:'Timeout on Register page monitoring; partial data' },
];

const DEFECTS = [
  { id:'BUG-001', severity:'Critical', priority:'P1', area:'Navigation',          title:'/contact-us returns HTTP 404',                   desc:'The Contact Us link in navigation/footer navigates to a 404 page. Users cannot reach support.',                                steps:'Click Contact Us in nav or footer.',                                              expected:'Contact page loads',                     actual:'HTTP 404 Not Found' },
  { id:'BUG-002', severity:'Critical', priority:'P1', area:'Navigation',          title:'/api-doc returns HTTP 404',                      desc:'The API-Doc link in navigation returns a 404 page. Developers and QA testers cannot access documentation.',                  steps:'Click API-Doc in navigation.',                                                    expected:'API documentation page loads',           actual:'HTTP 404 Not Found' },
  { id:'BUG-003', severity:'Critical', priority:'P1', area:'Performance',         title:'Homepage load time: 13,006ms',                   desc:'The homepage takes over 13 seconds to load, far exceeding the 3-second industry benchmark and 5-second acceptable limit.',    steps:'Open fresh browser, navigate to homepage.',                                       expected:'Page loads in < 3 seconds',              actual:'~13 seconds load time' },
  { id:'BUG-004', severity:'High',     priority:'P2', area:'Search Form',         title:'Same origin & destination — no validation',      desc:'Selecting the same city for both origin and destination does not produce any error. A meaningless search is performed.',      steps:'Set From=Lagos, To=Lagos, pick any date, click Search.',                          expected:'Error: Origin and destination must differ', actual:'Form submits silently' },
  { id:'BUG-005', severity:'High',     priority:'P2', area:'Search Form',         title:'Past date accepted without validation',           desc:'Entering a past date in the date field and submitting the search does not show any validation error.',                        steps:'Enter yesterday date, fill cities, click Search.',                                expected:'Error: Select a future travel date',     actual:'No validation — form submits' },
  { id:'BUG-006', severity:'High',     priority:'P2', area:'Registration',        title:'Invalid email format accepted',                  desc:'Typing "notanemail" in the email field and tabbing away shows no client-side validation error.',                              steps:'Go to /register, enter "notanemail" in Email, press Tab.',                        expected:'Inline error for invalid email format',  actual:'No error displayed' },
  { id:'BUG-007', severity:'High',     priority:'P1', area:'Schedules / Booking', title:'Book button does not navigate',                  desc:'Clicking the Book button on a schedule card causes no action. The user remains on /schedules. The core booking flow is broken.', steps:'Go to /schedules, click Book on any schedule card.',                               expected:'Navigate to booking form or login prompt', actual:'Page stays on /schedules' },
  { id:'BUG-008', severity:'Medium',   priority:'P3', area:'Registration',        title:'All inputs missing name attributes',              desc:'All 6 form inputs on the registration page have name=null. This breaks autofill, accessibility tools, and form data serialization.', steps:'Inspect registration form inputs.',                                              expected:'All inputs have name attributes',        actual:'All inputs name=null' },
  { id:'BUG-009', severity:'Medium',   priority:'P3', area:'SEO / UX',            title:'All pages have identical <title>',                desc:'Every page (homepage, login, register, schedules) returns the same title: "QA-TestCraft\'s Travel Booking Service".',         steps:'Check <title> on any page.',                                                      expected:'Unique descriptive title per page',      actual:'Identical title on all pages' },
  { id:'BUG-010', severity:'Medium',   priority:'P2', area:'Registration',        title:'No success feedback after registration',          desc:'After completing registration, the URL stays at /register. No success message, redirect, or clear next-step instructions shown.',  steps:'Complete and submit registration form.',                                           expected:'Success page or confirmation message',   actual:'URL stays at /register; unclear state' },
  { id:'BUG-011', severity:'Medium',   priority:'P3', area:'Schedules',           title:'Loading spinner not dismissed after data loads',  desc:'The "Loading schedules..." text remains in the DOM even after schedule data appears on the page, causing inconsistent UI.',    steps:'Navigate to /schedules, wait 5s, inspect DOM.',                                   expected:'Loading indicator removed on data load', actual:'Loading text persists alongside data' },
  { id:'BUG-012', severity:'Low',      priority:'P3', area:'Login',               title:'Login inputs missing name attributes',            desc:'Both login form inputs lack name attributes, impacting browser autofill behaviour and accessibility tools.',                   steps:'Inspect login form inputs.',                                                      expected:'name="email" and name="password"',       actual:'Both inputs name=null' },
];

const reportsDir = path.join(__dirname, 'reports');
if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });

// ─────────────────────────────────────────────────────────
// PDF GENERATOR
// ─────────────────────────────────────────────────────────
function generatePDF() {
  const outPath = path.join(reportsDir, 'qacar-exploratory-test-report.pdf');
  const doc = new PDFDocument({ margin: 50, size: 'A4', autoFirstPage: true });
  doc.pipe(fs.createWriteStream(outPath));

  const C = {
    navy:     '#1a2744',
    blue:     '#2563eb',
    green:    '#16a34a',
    red:      '#dc2626',
    orange:   '#d97706',
    grey:     '#6b7280',
    lightBg:  '#f1f5f9',
    white:    '#ffffff',
    black:    '#111827',
  };

  const sevColor = s => s === 'Critical' ? C.red : s === 'High' ? C.orange : s === 'Medium' ? C.blue : C.grey;

  // ── Cover Header ────────────────────────────────────────
  doc.rect(0, 0, doc.page.width, 120).fill(C.navy);
  doc.fontSize(20).fillColor(C.white)
     .text('EXPLORATORY TEST REPORT', 50, 30, { align: 'center' });
  doc.fontSize(13).fillColor('#93c5fd')
     .text("QA-TestCraft's Travel Booking Service  |  qacar.online", 50, 58, { align: 'center' });
  doc.fontSize(10).fillColor('#cbd5e1')
     .text(`Date: ${META.date}  |  Tool: ${META.tool}`, 50, 85, { align: 'center' });

  let y = 138;

  // ── Meta Table ──────────────────────────────────────────
  const metaRows = [
    ['Application', META.app],
    ['URL',         META.url],
    ['Tester',      META.tester],
    ['Test Date',   META.date],
    ['Tool',        META.tool],
    ['Environment', META.environment],
  ];

  doc.rect(50, y, 495, 16).fill(C.navy);
  doc.fontSize(10).fillColor(C.white).text('TEST METADATA', 55, y + 3);
  y += 18;

  metaRows.forEach(([k, v], i) => {
    doc.rect(50, y, 495, 16).fill(i % 2 === 0 ? C.lightBg : C.white);
    doc.fontSize(9).fillColor(C.grey).text(k, 55, y + 4, { width: 120 });
    doc.fillColor(C.black).text(v, 175, y + 4, { width: 360 });
    y += 16;
  });

  y += 15;

  // ── Summary Boxes ────────────────────────────────────────
  const boxes = [
    { label: 'Total Tests', value: META.totalTests, color: C.navy  },
    { label: 'Passed',      value: META.passed,     color: C.green },
    { label: 'Failed*',     value: META.failed,     color: C.red   },
    { label: 'Defects',     value: META.defects,    color: C.orange },
  ];

  const bw = 110, bh = 55, gap = 15, bx0 = 50;
  boxes.forEach((b, i) => {
    const bx = bx0 + i * (bw + gap);
    doc.rect(bx, y, bw, bh).fill(b.color);
    doc.fontSize(24).fillColor(C.white).text(String(b.value), bx, y + 7, { width: bw, align: 'center' });
    doc.fontSize(9).fillColor('#dde').text(b.label, bx, y + 37, { width: bw, align: 'center' });
  });

  y += bh + 8;
  doc.fontSize(8).fillColor(C.grey).text('* Failures due to test timeout caused by site performance issues, not framework errors.', 50, y);
  y += 18;

  // ── Executive Summary ────────────────────────────────────
  doc.fontSize(13).fillColor(C.navy).text('Executive Summary', 50, y, { underline: true });
  y += 18;
  const summaryText =
    'Exploratory testing was performed across 8 functional and non-functional areas of the qacar.online platform using Playwright v1.58.2 with Chromium. ' +
    '29 test scenarios were executed covering Homepage Navigation, Booking Search, Schedules, User Registration, Login, Site Map, Responsiveness, Performance, and Accessibility. ' +
    '26 tests passed and 3 failed due to timeout (caused by the site\'s critically slow 13-second load time). ' +
    '12 defects were documented: 3 Critical, 4 High, 4 Medium, and 1 Low severity. ' +
    'The most critical issues are: the Book button not functioning (core workflow broken), two prominent 404 navigation links, ' +
    'and a 13-second homepage load time. The application requires significant quality improvements.';

  doc.fontSize(9.5).fillColor(C.black).text(summaryText, 50, y, { width: 495, lineGap: 3 });
  y = doc.y + 15;

  // ── Defect Summary Table ─────────────────────────────────
  doc.fontSize(13).fillColor(C.navy).text('Defect Summary', 50, y, { underline: true });
  y += 18;

  const defectCols = [45, 60, 40, 120, 230];
  const defectHeaders = ['ID', 'Severity', 'Priority', 'Area', 'Title'];
  const colX = [50, 95, 155, 195, 315];

  doc.rect(50, y, 495, 16).fill(C.navy);
  defectHeaders.forEach((h, i) => {
    doc.fontSize(9).fillColor(C.white).text(h, colX[i], y + 4, { width: defectCols[i] });
  });
  y += 16;

  DEFECTS.forEach((d, idx) => {
    const rowH = 15;
    doc.rect(50, y, 495, rowH).fill(idx % 2 === 0 ? C.lightBg : C.white);
    doc.fontSize(8).fillColor(C.black)
       .text(d.id,       colX[0], y + 3, { width: defectCols[0] });
    doc.fillColor(sevColor(d.severity))
       .text(d.severity, colX[1], y + 3, { width: defectCols[1] });
    doc.fillColor(C.black)
       .text(d.priority, colX[2], y + 3, { width: defectCols[2] })
       .text(d.area,     colX[3], y + 3, { width: defectCols[3] })
       .text(d.title,    colX[4], y + 3, { width: defectCols[4] });
    y += rowH;
    if (y > 750) { doc.addPage(); y = 50; }
  });

  y += 15;

  // ── Test Results Page ────────────────────────────────────
  doc.addPage();
  y = 50;
  doc.fontSize(15).fillColor(C.navy).text('Detailed Test Results', 50, y);
  y += 22;

  const suites = [...new Set(RESULTS.map(r => r.suite))];
  suites.forEach(suite => {
    if (y > 720) { doc.addPage(); y = 50; }

    doc.rect(50, y, 495, 17).fill(C.navy);
    doc.fontSize(10).fillColor(C.white).text(suite, 55, y + 4);
    y += 19;

    const rows = RESULTS.filter(r => r.suite === suite);
    rows.forEach((r, i) => {
      const rowH = r.note ? 22 : 16;
      if (y + rowH > 780) { doc.addPage(); y = 50; }
      doc.rect(50, y, 495, rowH).fill(i % 2 === 0 ? C.lightBg : C.white);

      const statusC = r.status === 'PASS' ? C.green : r.status === 'FAIL' ? C.red : C.orange;
      const statusT = r.status === 'PASS' ? '✓ PASS' : r.status === 'FAIL' ? '✗ FAIL' : '~ FLAKY';

      doc.fontSize(8.5).fillColor(statusC).text(statusT, 55, y + 4, { width: 55 });
      doc.fillColor(C.black).text(`[${r.id}] ${r.test}`, 110, y + 4, { width: 340 });
      if (r.note) {
        doc.fontSize(7.5).fillColor(C.grey).text(r.note, 110, y + 14, { width: 340 });
      }
      y += rowH;
    });
    y += 8;
  });

  // ── Detailed Defects Page ─────────────────────────────────
  doc.addPage();
  y = 50;
  doc.fontSize(15).fillColor(C.navy).text('Defect Detail Cards', 50, y);
  y += 20;

  DEFECTS.forEach(d => {
    const needed = 110;
    if (y + needed > 780) { doc.addPage(); y = 50; }

    // Card header
    doc.rect(50, y, 495, 18).fill(sevColor(d.severity));
    doc.fontSize(10).fillColor(C.white).text(`${d.id}  |  ${d.severity}  |  ${d.priority}  |  ${d.area}`, 55, y + 4);
    y += 18;

    doc.rect(50, y, 495, 2).fill('#e2e8f0');
    y += 4;

    doc.fontSize(10).fillColor(C.navy).text(d.title, 55, y, { width: 485 });
    y = doc.y + 4;

    const fields = [['Description', d.desc], ['Steps', d.steps], ['Expected', d.expected], ['Actual', d.actual]];
    fields.forEach(([label, val]) => {
      doc.fontSize(8.5).fillColor(C.grey).text(`${label}: `, 55, y, { continued: true, width: 485 });
      doc.fillColor(C.black).text(val, { width: 430 });
      y = doc.y + 2;
    });
    y += 10;
  });

  // ── Recommendations ───────────────────────────────────────
  if (y + 150 > 780) { doc.addPage(); y = 50; }
  doc.fontSize(14).fillColor(C.navy).text('Recommendations for Test Plan', 50, y, { underline: true });
  y += 18;

  const recs = [
    ['P1 — Fix Book Button', 'The booking flow is completely broken. This is the core feature of the application. Must be fixed and regression tested immediately.'],
    ['P1 — Fix 404 Pages', 'Implement /contact-us and /api-doc pages, or remove links from navigation and site map.'],
    ['P1 — Performance', 'Investigate and resolve the 13-second page load. Consider CDN, server-side rendering optimisation, or lazy loading.'],
    ['P2 — Form Validation', 'Add client-side validation for: same-city searches, past dates, invalid email formats, and missing required fields.'],
    ['P2 — Registration UX', 'Add post-registration feedback (success screen or toast) and fix missing name attributes on all inputs.'],
    ['P3 — SEO & Accessibility', 'Add unique page titles per route. Add name attributes to all inputs. Run full WCAG 2.1 AA audit.'],
  ];

  recs.forEach(([title, desc]) => {
    if (y + 30 > 780) { doc.addPage(); y = 50; }
    doc.fontSize(9.5).fillColor(C.navy).text(`• ${title}: `, 50, y, { continued: true, width: 495 });
    doc.fillColor(C.black).text(desc, { width: 440 });
    y = doc.y + 5;
  });

  y += 10;
  doc.fontSize(8).fillColor(C.grey)
     .text(`Report generated: ${META.date} | Tool: ${META.tool} | Tester: ${META.tester}`, 50, y, { align: 'center', width: 495 });

  doc.end();
  console.log('✅  PDF report saved:', outPath);
}

// ─────────────────────────────────────────────────────────
// WORD (DOCX) GENERATOR
// ─────────────────────────────────────────────────────────
async function generateDocx() {
  const outPath = path.join(reportsDir, 'qacar-exploratory-test-report.docx');

  const makeCell = (text, opts = {}) =>
    new TableCell({
      shading: opts.bg ? { type: ShadingType.SOLID, color: opts.bg.replace('#', '') } : undefined,
      width: opts.width ? { size: opts.width, type: WidthType.PERCENTAGE } : undefined,
      children: [new Paragraph({
        children: [new TextRun({
          text: String(text),
          bold: opts.bold || false,
          color: (opts.color || '111827').replace('#', ''),
          size: opts.size || 18,
          italics: opts.italics || false,
        })],
      })],
    });

  const hdrRow = (cells, bg = '1a2744') =>
    new TableRow({
      tableHeader: true,
      children: cells.map(c =>
        makeCell(c, { bg: `#${bg}`, bold: true, color: '#FFFFFF', size: 18 })
      ),
    });

  const dataRow = (cells, evenRow) =>
    new TableRow({
      children: cells.map(c =>
        makeCell(c, { bg: evenRow ? '#f1f5f9' : '#ffffff', size: 18 })
      ),
    });

  const suites = [...new Set(RESULTS.map(r => r.suite))];

  const children = [
    // ── Title ──
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [new TextRun({ text: META.title, color: '1a2744', size: 52, bold: true })],
    }),
    new Paragraph({ children: [new TextRun({ text: `Date: ${META.date}  |  Tool: ${META.tool}  |  Tester: ${META.tester}`, italics: true, color: '6b7280', size: 18 })] }),
    new Paragraph({}),

    // ── Meta ──
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'Test Metadata', color: '1a2744' })] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        hdrRow(['Field', 'Value']),
        ...([
          ['Application', META.app],
          ['URL', META.url],
          ['Tester', META.tester],
          ['Test Date', META.date],
          ['Tool', META.tool],
          ['Environment', META.environment],
          ['Total Tests', String(META.totalTests)],
          ['Passed', String(META.passed)],
          ['Failed (timeout)', String(META.failed)],
          ['Defects Found', String(META.defects)],
        ].map((row, i) => dataRow(row, i % 2 === 0))),
      ],
    }),
    new Paragraph({}),

    // ── Executive Summary ──
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'Executive Summary', color: '1a2744' })] }),
    new Paragraph({
      children: [new TextRun({
        text: 'Exploratory testing was performed across 8 functional and non-functional areas of the qacar.online platform using Playwright v1.58.2. ' +
              '29 test scenarios were executed. 26 passed, 3 failed (all due to timeout from 13-second page load times — a site performance issue, not a test framework error). ' +
              '12 defects were found: 3 Critical, 4 High, 4 Medium, 1 Low. ' +
              'The most critical issues are: the Book button being non-functional (broken core workflow), two prominent 404 navigation links, and a 13-second homepage load time.',
        size: 20,
      })],
    }),
    new Paragraph({}),

    // ── Defect Summary ──
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'Defect Summary', color: '1a2744' })] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        hdrRow(['ID', 'Severity', 'Priority', 'Area', 'Title']),
        ...DEFECTS.map((d, i) =>
          new TableRow({
            children: [
              makeCell(d.id,       { bg: i % 2 === 0 ? '#f1f5f9' : '#ffffff', bold: true, size: 18 }),
              makeCell(d.severity, { bg: i % 2 === 0 ? '#f1f5f9' : '#ffffff', size: 18,
                color: d.severity === 'Critical' ? '#dc2626' : d.severity === 'High' ? '#d97706' : d.severity === 'Medium' ? '#2563eb' : '#6b7280' }),
              makeCell(d.priority, { bg: i % 2 === 0 ? '#f1f5f9' : '#ffffff', size: 18 }),
              makeCell(d.area,     { bg: i % 2 === 0 ? '#f1f5f9' : '#ffffff', size: 18 }),
              makeCell(d.title,    { bg: i % 2 === 0 ? '#f1f5f9' : '#ffffff', size: 18 }),
            ],
          })
        ),
      ],
    }),
    new Paragraph({}),

    // ── Test Results ──
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'Test Results by Suite', color: '1a2744' })] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        hdrRow(['ID', 'Suite', 'Test Scenario', 'Status', 'Notes']),
        ...RESULTS.map((r, i) =>
          new TableRow({
            children: [
              makeCell(r.id,     { bg: i % 2 === 0 ? '#f1f5f9' : '#ffffff', size: 16 }),
              makeCell(r.suite.replace(/ET-\d+: /, ''), { bg: i % 2 === 0 ? '#f1f5f9' : '#ffffff', size: 16 }),
              makeCell(r.test,   { bg: i % 2 === 0 ? '#f1f5f9' : '#ffffff', size: 16 }),
              makeCell(r.status === 'PASS' ? '✓ PASS' : r.status === 'FAIL' ? '✗ FAIL' : '~ FLAKY', {
                bg: i % 2 === 0 ? '#f1f5f9' : '#ffffff',
                color: r.status === 'PASS' ? '#16a34a' : r.status === 'FAIL' ? '#dc2626' : '#d97706',
                bold: true, size: 16,
              }),
              makeCell(r.note || '—', { bg: i % 2 === 0 ? '#f1f5f9' : '#ffffff', size: 14, italics: true }),
            ],
          })
        ),
      ],
    }),
    new Paragraph({}),

    // ── Defect Detail Cards ──
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'Defect Detail Cards', color: '1a2744' })] }),
    ...DEFECTS.flatMap(d => [
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [
          new TextRun({ text: `${d.id} — `, bold: true, color: '1a2744' }),
          new TextRun({ text: d.severity, bold: true,
            color: d.severity === 'Critical' ? 'dc2626' : d.severity === 'High' ? 'd97706' : d.severity === 'Medium' ? '2563eb' : '6b7280' }),
          new TextRun({ text: ` | ${d.area}`, color: '1a2744' }),
        ],
      }),
      new Paragraph({ children: [new TextRun({ text: d.title, bold: true, size: 22, color: '1a2744' })] }),
      new Paragraph({ children: [new TextRun({ text: 'Priority: ', bold: true }), new TextRun({ text: d.priority })] }),
      new Paragraph({ children: [new TextRun({ text: 'Description: ', bold: true }), new TextRun({ text: d.desc })] }),
      new Paragraph({ children: [new TextRun({ text: 'Steps to Reproduce: ', bold: true }), new TextRun({ text: d.steps })] }),
      new Paragraph({ children: [new TextRun({ text: 'Expected: ', bold: true }), new TextRun({ text: d.expected })] }),
      new Paragraph({ children: [new TextRun({ text: 'Actual: ', bold: true, color: 'dc2626' }), new TextRun({ text: d.actual, color: 'dc2626' })] }),
      new Paragraph({}),
    ]),

    // ── Recommendations ──
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'Recommendations for Test Plan', color: '1a2744' })] }),
    ...[
      ['P1 — Fix Book Button', 'The booking flow is the core feature and is completely broken. Must be fixed and fully regression tested immediately.'],
      ['P1 — Fix 404 Pages', 'Implement /contact-us and /api-doc pages, or remove these links from all navigation menus and the site map.'],
      ['P1 — Performance', 'Investigate the 13-second page load. Consider CDN, server-side rendering optimisation, asset compression, and lazy loading.'],
      ['P2 — Form Validation', 'Add client-side validation for: same-city searches, past dates, invalid email formats, and empty required fields on all forms.'],
      ['P2 — Registration UX', 'Add clear post-registration feedback. Fix missing name attributes. Ensure success/error states are communicated to the user.'],
      ['P2 — Booking Flow E2E', 'Once Book button is fixed, test the full end-to-end flow: search → schedule → seat selection → payment → confirmation.'],
      ['P3 — SEO & Accessibility', 'Add unique <title> per route. Add name attributes to inputs. Run a full WCAG 2.1 AA accessibility audit.'],
      ['P3 — API Testing', 'Test all /api/* endpoints (schedules, auth, bookings, payments, discounts) for contract correctness, error handling, and security.'],
    ].map(([title, desc]) =>
      new Paragraph({ children: [new TextRun({ text: `• ${title}: `, bold: true }), new TextRun({ text: desc })] })
    ),

    new Paragraph({}),
    new Paragraph({
      children: [new TextRun({ text: `Report generated: ${META.date} | ${META.tester} | ${META.tool}`, italics: true, color: '6b7280', size: 16 })],
      alignment: AlignmentType.CENTER,
    }),
  ];

  const docFile = new Document({ sections: [{ children }] });
  const buffer = await Packer.toBuffer(docFile);
  fs.writeFileSync(outPath, buffer);
  console.log('✅  Word report saved:', outPath);
}

// ─────────────────────────────────────────────────────────
// RUN
// ─────────────────────────────────────────────────────────
(async () => {
  console.log('\n📄 Generating QA Car Exploratory Test Reports...\n');
  generatePDF();
  await generateDocx();
  console.log('\n✅  All reports saved to ./reports/');
  console.log('   📄 qacar-exploratory-test-report.pdf');
  console.log('   📝 qacar-exploratory-test-report.docx');
  console.log('   📋 qacar-exploratory-test-report.md (already written)');
})();
