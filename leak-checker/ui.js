import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument, PDFName, StandardFonts, rgb } from 'pdf-lib';
import { inspectPdfForLeaks, generateLeakySamplePdf } from './core.js';

// Point PDF.js worker to local bundled asset — zero external network requests.
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./assets/pdf.worker.min.mjs', window.location.href).href;

const dropzone = document.getElementById('checker-dropzone');
const fileInput = document.getElementById('checker-file-input');
const btnChoose = document.getElementById('btn-choose-pdf');
const btnSample = document.getElementById('btn-leaky-sample');
const statusEl = document.getElementById('checker-status');
const resultsEl = document.getElementById('checker-results');

let lastReport = null;
let lastFileName = 'document.pdf';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.className = isError ? 'status-banner status-error' : 'status-banner';
  statusEl.hidden = !message;
}

function renderReport(report, fileName) {
  lastReport = report;
  lastFileName = fileName;
  const isClean = report.verdict === 'CLEAN';

  const findingsHtml = isClean
    ? `<div class="finding-card finding-clean">
         <strong>Zero hidden text or metadata leaks detected.</strong>
         <p>All ${report.pageCount} page(s) contain 0 selectable text characters, 0 Info-dict metadata fields, no XMP metadata stream, 0 AcroForm fields, and 0 annotations.</p>
       </div>`
    : report.findings
        .map(
          (f) => `<div class="finding-card finding-${escapeHtml(f.severity)}">
            <div class="finding-head">
              <span class="badge badge-${escapeHtml(f.severity)}">${escapeHtml(f.severity.toUpperCase())}</span>
              <strong>${escapeHtml(f.title)}</strong>
            </div>
            <p>${escapeHtml(f.detail)}</p>
          </div>`
        )
        .join('');

  const metadataHtml =
    report.metadataFields.length === 0
      ? '<p class="muted">No Info-dict metadata fields found.</p>'
      : `<table class="meta-table">
           <thead><tr><th>Field</th><th>Value</th></tr></thead>
           <tbody>
             ${report.metadataFields
               .map((m) => `<tr><td><code>${escapeHtml(m.key)}</code></td><td>${escapeHtml(m.value)}</td></tr>`)
               .join('')}
           </tbody>
         </table>`;

  const pagesHtml = report.pages
    .map((p) => {
      const piiBadges = Object.entries(p.piiHits.counts)
        .map(([k, v]) => `<span class="badge badge-critical">${v} ${escapeHtml(k)}</span>`)
        .join(' ');
      const snippetBlock =
        p.selectableChars > 0
          ? `<details class="text-preview">
               <summary>Preview selectable text extracted from Page ${p.pageNumber} (${p.selectableChars.toLocaleString()} chars)</summary>
               <pre>${escapeHtml(p.fullText)}</pre>
             </details>`
          : '<p class="muted">0 selectable characters (flattened / image-only page).</p>';

      return `<div class="page-card">
        <div class="page-card-head">
          <strong>Page ${p.pageNumber}</strong>
          <div class="page-pills">
            <span class="pill ${p.selectableChars === 0 ? 'pill-safe' : 'pill-warn'}">${p.selectableChars.toLocaleString()} selectable chars</span>
            <span class="pill ${p.annotationCount === 0 ? 'pill-safe' : 'pill-warn'}">${p.annotationCount} annotations</span>
            ${piiBadges}
          </div>
        </div>
        ${snippetBlock}
      </div>`;
    })
    .join('');

  resultsEl.innerHTML = `
    <div class="verdict-banner ${isClean ? 'verdict-clean' : 'verdict-leak'}">
      <div>
        <div class="verdict-label">${isClean ? 'PASS — ZERO LEAKS DETECTED' : 'LEAKS DETECTED'}</div>
        <div class="verdict-sub">
          <code>${escapeHtml(fileName)}</code> · ${report.pageCount} page(s) · ${(report.byteLength / 1024).toFixed(1)} KB
          ${report.sha256 ? `· SHA-256: <code>${escapeHtml(report.sha256.slice(0, 16))}…</code>` : ''}
        </div>
      </div>
      <div class="verdict-actions">
        <button id="btn-download-report" class="btn btn-sm">Download JSON Report</button>
        ${!isClean ? '<a href="./index.html" class="btn btn-sm btn-accent">Fix Permanently with NullInk →</a>' : ''}
      </div>
    </div>

    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-val ${report.summary.totalSelectableChars > 0 ? 'text-danger' : 'text-safe'}">${report.summary.totalSelectableChars.toLocaleString()}</div>
        <div class="metric-label">Selectable Text Chars</div>
      </div>
      <div class="metric-card">
        <div class="metric-val ${report.summary.piiTotal > 0 ? 'text-danger' : 'text-safe'}">${report.summary.piiTotal}</div>
        <div class="metric-label">PII Pattern Hits</div>
      </div>
      <div class="metric-card">
        <div class="metric-val ${report.summary.metadataFieldCount > 0 || report.summary.hasXmpMetadata ? 'text-danger' : 'text-safe'}">${report.summary.metadataFieldCount}${report.summary.hasXmpMetadata ? ' + XMP' : ''}</div>
        <div class="metric-label">Metadata Fields</div>
      </div>
      <div class="metric-card">
        <div class="metric-val ${report.summary.totalAnnotations + report.summary.acroFormFieldCount > 0 ? 'text-danger' : 'text-safe'}">${report.summary.totalAnnotations + report.summary.acroFormFieldCount}</div>
        <div class="metric-label">Annotations &amp; Forms</div>
      </div>
    </div>

    <section class="report-section">
      <h2>Leak Findings</h2>
      ${findingsHtml}
    </section>

    <section class="report-section">
      <h2>Hidden Metadata Inspector</h2>
      ${metadataHtml}
      <p class="small-note">XMP Catalog Stream: <strong>${report.summary.hasXmpMetadata ? 'Present (leak risk)' : 'None'}</strong> · AcroForm Fields: <strong>${report.summary.acroFormFieldCount}</strong></p>
    </section>

    <section class="report-section">
      <h2>Per-Page Text &amp; Annotation Audit</h2>
      ${pagesHtml}
    </section>
  `;

  resultsEl.hidden = false;

  const btnDownload = document.getElementById('btn-download-report');
  if (btnDownload) {
    btnDownload.addEventListener('click', () => {
      const safeReport = {
        ...lastReport,
        fileName: lastFileName,
        pages: lastReport.pages.map(({ fullText, ...rest }) => rest),
      };
      const blob = new Blob([JSON.stringify(safeReport, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${lastFileName.replace(/\.pdf$/i, '')}-leak-report.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }
}

async function analyzeBytes(uint8Array, fileName) {
  setStatus(`Inspecting "${fileName}" locally in your browser…`);
  resultsEl.hidden = true;
  try {
    const report = await inspectPdfForLeaks(uint8Array, { pdfjsLib, PDFDocument, PDFName });
    setStatus('');
    renderReport(report, fileName);
  } catch (err) {
    setStatus(`Could not parse PDF: ${err?.message || String(err)}`, true);
  }
}

async function handleFile(file) {
  if (!file) return;
  const buf = await file.arrayBuffer();
  await analyzeBytes(new Uint8Array(buf), file.name);
}

btnChoose.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => handleFile(e.target.files?.[0]));

btnSample.addEventListener('click', async () => {
  setStatus('Generating local leaky sample PDF (with fake black boxes + metadata)…');
  const sampleBytes = await generateLeakySamplePdf({ PDFDocument, StandardFonts, rgb });
  await analyzeBytes(sampleBytes, 'sample-fake-redaction.pdf');
});

dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('drag-active');
});
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-active'));
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('drag-active');
  const file = e.dataTransfer?.files?.[0];
  if (file) handleFile(file);
});
