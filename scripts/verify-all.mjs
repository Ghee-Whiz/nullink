import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { PDFDocument, PDFName, StandardFonts, rgb } from 'pdf-lib';
import { inspectPdfForLeaks, generateLeakySamplePdf } from '../leak-checker/core.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

// 1. Verify strict offline CSP across all HTML & manifests
const htmlFiles = [
  'web-app/index.html',
  'web-app/leak-checker.html',
  'extensions/chrome-edge/index.html',
  'extensions/chrome-edge/leak-checker.html',
  'extensions/firefox/index.html',
  'extensions/firefox/leak-checker.html',
];

for (const rel of htmlFiles) {
  const html = readFileSync(path.join(root, rel), 'utf8');
  assert.ok(html.includes("connect-src 'none'"), `Missing connect-src 'none' in ${rel}`);
}
console.log('PASS: All HTML files enforce Content-Security-Policy connect-src none');

// 2. Verify Chrome/Edge & Firefox manifests
const chromeManifest = JSON.parse(readFileSync(path.join(root, 'extensions/chrome-edge/manifest.json'), 'utf8'));
assert.equal(chromeManifest.manifest_version, 3);
assert.deepEqual(chromeManifest.permissions, []);
assert.ok(chromeManifest.content_security_policy.extension_pages.includes("connect-src 'none'"));

const fxManifest = JSON.parse(readFileSync(path.join(root, 'extensions/firefox/manifest.json'), 'utf8'));
assert.equal(fxManifest.manifest_version, 3);
assert.deepEqual(fxManifest.permissions, []);
assert.ok(fxManifest.browser_specific_settings?.gecko?.id, 'Missing gecko.id');
assert.deepEqual(fxManifest.browser_specific_settings?.gecko?.data_collection_permissions?.required, ['none']);
assert.deepEqual(fxManifest.background?.scripts, ['background.js']);
assert.ok(fxManifest.content_security_policy.extension_pages.includes("connect-src 'none'"));
console.log('PASS: Chrome/Edge and Firefox MV3 manifests validated');

// 3. Test Leak Checker on a realistic leaky PDF (fake black boxes + metadata)
const leakyBytes = await generateLeakySamplePdf({ PDFDocument, StandardFonts, rgb });
const leakyReport = await inspectPdfForLeaks(leakyBytes, { pdfjsLib, PDFDocument, PDFName });

assert.equal(leakyReport.verdict, 'LEAKS_DETECTED');
assert.ok(leakyReport.summary.totalSelectableChars > 50, 'Expected selectable text in leaky PDF');
assert.equal(leakyReport.summary.piiBreakdown.SSN, 1, 'Expected 1 SSN hit');
assert.equal(leakyReport.summary.piiBreakdown.Email, 1, 'Expected 1 Email hit');
assert.ok(leakyReport.summary.metadataFieldCount >= 5, 'Expected hidden metadata fields');
console.log(`PASS: Leaky sample PDF detected (${leakyReport.summary.totalSelectableChars} chars, SSN+Email PII, ${leakyReport.summary.metadataFieldCount} metadata fields)`);

// 4. Test Leak Checker on a clean, stripped, zero-text PDF
const cleanDoc = await PDFDocument.create();
cleanDoc.addPage([612, 792]);
const cleanRaw = await cleanDoc.save();
// Reload with updateMetadata: false and delete Info dict so 0 metadata fields remain
const strippedDoc = await PDFDocument.load(cleanRaw, { updateMetadata: false });
const infoRef = strippedDoc.context.trailerInfo.Info;
if (infoRef) {
  strippedDoc.context.delete(infoRef);
  delete strippedDoc.context.trailerInfo.Info;
}
const cleanBytes = await strippedDoc.save();

const cleanReport = await inspectPdfForLeaks(cleanBytes, { pdfjsLib, PDFDocument, PDFName });
assert.equal(cleanReport.verdict, 'CLEAN', `Expected CLEAN, got findings: ${JSON.stringify(cleanReport.findings)}`);
assert.equal(cleanReport.summary.totalSelectableChars, 0);
assert.equal(cleanReport.summary.piiTotal, 0);
assert.equal(cleanReport.summary.metadataFieldCount, 0);
assert.equal(cleanReport.summary.hasXmpMetadata, false);
assert.equal(cleanReport.summary.totalAnnotations, 0);
console.log('PASS: Clean zero-text, zero-metadata PDF passed with CLEAN verdict');

console.log('\nALL VERIFICATION CHECKS PASSED.');
