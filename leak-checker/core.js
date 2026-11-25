/**
 * NullInk — Offline PDF Hidden Text & Metadata Leak Checker (Core Engine)
 * Runs 100% locally in-browser or Node. Zero network calls.
 */

const PII_PATTERNS = [
  { kind: 'SSN', regex: /\b\d{3}-\d{2}-\d{4}\b/g },
  { kind: 'EIN', regex: /\b\d{2}-\d{7}\b/g },
  { kind: 'Email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { kind: 'Phone', regex: /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g },
  { kind: 'Card (Luhn)', regex: /\b(?:\d[ -]*?){13,19}\b/g, luhn: true },
];

export function luhnCheck(raw) {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function scanPii(text) {
  const counts = {};
  let total = 0;
  for (const pat of PII_PATTERNS) {
    const matches = text.match(pat.regex) || [];
    const valid = pat.luhn ? matches.filter(luhnCheck) : matches;
    if (valid.length > 0) {
      counts[pat.kind] = valid.length;
      total += valid.length;
    }
  }
  return { total, counts };
}

export async function sha256Hex(uint8Array) {
  if (globalThis.crypto?.subtle) {
    const hashBuf = await globalThis.crypto.subtle.digest('SHA-256', uint8Array);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return null;
}

/**
 * Inspects a PDF byte array for selectable/hidden text leaks, overlay annotations,
 * Info-dict metadata, XMP streams, and AcroForm fields.
 *
 * @param {Uint8Array} pdfBytes
 * @param {{ pdfjsLib: any, PDFDocument: any, PDFName: any }} deps
 */
export async function inspectPdfForLeaks(pdfBytes, { pdfjsLib, PDFDocument, PDFName }) {
  const bytesCopyForPdfJs = new Uint8Array(pdfBytes);
  const bytesCopyForPdfLib = new Uint8Array(pdfBytes);
  const sha256 = await sha256Hex(pdfBytes);

  // 1. Inspect text layer & annotations via PDF.js
  const loadingTask = pdfjsLib.getDocument({
    data: bytesCopyForPdfJs,
    useSystemFonts: true,
    isEvalSupported: false,
  });
  const pdfDoc = await loadingTask.promise;

  const pages = [];
  let totalSelectableChars = 0;
  let totalAnnotations = 0;
  let overlayAnnotationCount = 0;
  let combinedText = '';

  const OVERLAY_SUBTYPES = new Set(['Square', 'Redact', 'Highlight', 'Ink', 'Polygon', 'FreeText', 'Stamp']);

  for (let p = 1; p <= pdfDoc.numPages; p++) {
    const page = await pdfDoc.getPage(p);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    const charCount = pageText.replace(/\s+/g, '').length;
    totalSelectableChars += charCount;
    if (pageText) combinedText += (combinedText ? '\n' : '') + pageText;

    const annotations = await page.getAnnotations();
    totalAnnotations += annotations.length;
    const overlayAnnots = annotations.filter((a) => OVERLAY_SUBTYPES.has(a.subtype));
    overlayAnnotationCount += overlayAnnots.length;

    const pagePii = scanPii(pageText);

    pages.push({
      pageNumber: p,
      selectableChars: charCount,
      annotationCount: annotations.length,
      overlayAnnotations: overlayAnnots.map((a) => a.subtype),
      piiHits: pagePii,
      sampleSnippet: pageText.slice(0, 260),
      fullText: pageText,
    });
  }

  await pdfDoc.destroy();

  // 2. Inspect Info-dict metadata, XMP streams, and AcroForm fields via pdf-lib
  const libDoc = await PDFDocument.load(bytesCopyForPdfLib, {
    ignoreEncryption: true,
    updateMetadata: false,
  });
  const rawMetadata = {
    Title: libDoc.getTitle() || null,
    Author: libDoc.getAuthor() || null,
    Subject: libDoc.getSubject() || null,
    Creator: libDoc.getCreator() || null,
    Producer: libDoc.getProducer() || null,
    Keywords: libDoc.getKeywords() || null,
    CreationDate: libDoc.getCreationDate()?.toISOString() || null,
    ModificationDate: libDoc.getModificationDate()?.toISOString() || null,
  };

  const metadataFields = Object.entries(rawMetadata)
    .filter(([, v]) => v !== null && String(v).trim() !== '')
    .map(([key, value]) => ({ key, value: String(value) }));

  // Check for XMP stream in catalog
  let hasXmpMetadata = false;
  try {
    const catalog = libDoc.catalog;
    hasXmpMetadata = Boolean(catalog.get(PDFName.of('Metadata')));
  } catch {
    hasXmpMetadata = false;
  }

  // Check for AcroForm fields
  let acroFormFieldCount = 0;
  try {
    const form = libDoc.getForm();
    acroFormFieldCount = form.getFields().length;
  } catch {
    acroFormFieldCount = 0;
  }

  const piiSummary = scanPii(combinedText);

  const findings = [];
  if (totalSelectableChars > 0) {
    findings.push({
      severity: 'high',
      code: 'SELECTABLE_TEXT_LAYER',
      title: `${totalSelectableChars.toLocaleString()} selectable text characters found`,
      detail:
        overlayAnnotationCount > 0
          ? `This PDF contains ${overlayAnnotationCount} overlay/markup annotation(s) alongside selectable text — text drawn underneath black boxes or highlights can still be copied.`
          : 'Text on one or more pages is still selectable/extractable. If you drew black rectangles over sensitive info in a standard viewer, the text underneath may still leak.',
    });
  }
  if (piiSummary.total > 0) {
    const breakdown = Object.entries(piiSummary.counts)
      .map(([k, v]) => `${v} ${k}`)
      .join(', ');
    findings.push({
      severity: 'critical',
      code: 'PII_IN_SELECTABLE_TEXT',
      title: `Potential PII detected in selectable text (${breakdown})`,
      detail:
        'Pattern matching detected sensitive identifiers (such as SSN, EIN, email, phone, or card numbers) in the extractable PDF text layer.',
    });
  }
  if (metadataFields.length > 0) {
    findings.push({
      severity: 'medium',
      code: 'INFO_DICT_METADATA',
      title: `${metadataFields.length} hidden Info-dict metadata field(s) present`,
      detail: `Fields found: ${metadataFields.map((m) => m.key).join(', ')}. Metadata can reveal your name, software, or edit timestamps.`,
    });
  }
  if (hasXmpMetadata) {
    findings.push({
      severity: 'medium',
      code: 'XMP_METADATA_STREAM',
      title: 'Hidden XMP XML metadata stream present',
      detail: 'The PDF catalog contains an embedded XMP metadata stream that can retain authoring history and document IDs.',
    });
  }
  if (acroFormFieldCount > 0) {
    findings.push({
      severity: 'medium',
      code: 'ACROFORM_FIELDS',
      title: `${acroFormFieldCount} interactive AcroForm field(s) present`,
      detail: 'Interactive form fields can store raw text values separately from the visible page layer.',
    });
  }
  if (totalAnnotations > 0) {
    findings.push({
      severity: 'medium',
      code: 'PDF_ANNOTATIONS',
      title: `${totalAnnotations} PDF annotation(s) present`,
      detail: 'Annotations (including comments, highlights, and non-destructive black boxes) sit on top of the document and can be removed by any PDF editor.',
    });
  }

  const verdict = findings.length === 0 ? 'CLEAN' : 'LEAKS_DETECTED';

  return {
    tool: 'NullInk PDF Hidden Text & Metadata Leak Checker',
    checkedAt: new Date().toISOString(),
    sha256,
    byteLength: pdfBytes.byteLength,
    pageCount: pages.length,
    verdict,
    summary: {
      totalSelectableChars,
      piiTotal: piiSummary.total,
      piiBreakdown: piiSummary.counts,
      metadataFieldCount: metadataFields.length,
      hasXmpMetadata,
      acroFormFieldCount,
      totalAnnotations,
      overlayAnnotationCount,
    },
    findings,
    metadataFields,
    pages,
  };
}

/**
 * Generates a realistic 1-page "badly redacted" sample PDF in memory:
 * draws a solid opaque black box over an SSN and account number WITHOUT destroying
 * the underlying text layer, and embeds hidden Author/Creator metadata.
 */
export async function generateLeakySamplePdf({ PDFDocument, StandardFonts, rgb }) {
  const doc = await PDFDocument.create();
  doc.setTitle('Sample Tenant Verification Form (Fake Redaction Demo)');
  doc.setAuthor('Jane Doe (Paralegal)');
  doc.setSubject('Confidential Lease Application');
  doc.setCreator('Standard PDF Viewer Overlay');
  doc.setProducer('Non-Destructive Box Demo');
  doc.setKeywords(['confidential', 'ssn', 'lease']);

  const page = doc.addPage([612, 792]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  page.drawText('CONFIDENTIAL — SAMPLE TENANT VERIFICATION (DEMO)', {
    x: 50,
    y: 720,
    size: 14,
    font: bold,
    color: rgb(0.08, 0.08, 0.08),
  });

  page.drawText('Applicant Name: Jordan A. Sample', { x: 50, y: 675, size: 12, font });
  page.drawText('Social Security Number: 123-45-6789', { x: 50, y: 650, size: 12, font });
  page.drawText('Contact Email: jordan.sample@example.com', { x: 50, y: 625, size: 12, font });
  page.drawText('Phone: (406) 555-0199', { x: 50, y: 600, size: 12, font });

  // Draw fake non-destructive black rectangles right over the SSN and Email!
  // Visually hidden, but 100% copy-pasteable in the underlying text layer.
  page.drawRectangle({ x: 185, y: 646, width: 95, height: 16, color: rgb(0, 0, 0) });
  page.drawRectangle({ x: 132, y: 621, width: 175, height: 16, color: rgb(0, 0, 0) });

  page.drawText(
    'Note: Black boxes above look opaque, but the text underneath is still selectable!',
    { x: 50, y: 550, size: 10, font, color: rgb(0.35, 0.35, 0.35) }
  );

  return await doc.save();
}
