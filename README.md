# NullInk — True Offline PDF Redactor & Metadata Stripper

**NullInk** permanently redacts sensitive text and strips hidden metadata from PDFs **100% locally in your browser**—zero cloud uploads, zero accounts, zero tracking.

## Try or Install (100% Offline · Zero Permissions)
- **Live Web App (Free, no signup):** https://nullink-pdf.pages.dev/
- **Firefox Add-ons (AMO):** https://addons.mozilla.org/addon/nullink-offline-pdf-redactor/
- **Microsoft Edge Add-ons:** https://microsoftedge.microsoft.com/addons/detail/ffefdobfjabojkeiohhjacbdkjmfhaoe
- **Standalone Offline Pro Bundle (Pay-What-You-Want, $0+):** https://whizardry.gumroad.com/l/nullink-pro

## Why NullInk Exists
Drawing a black rectangle in many PDF viewers leaves the underlying text selectable and copy-pasteable, while uploading leases, bank statements, medical records, or court exhibits to free online PDF editors exposes private files to unknown remote servers.

NullInk solves both verifiably:
1. **True Pixel Redaction:** Renders redacted pages to high-DPI canvases (150–300 DPI), burns opaque boxes (Ink Black, Whiteout, or Charcoal) directly into the pixel bitmap, and rebuilds a fresh PDF with zero underlying text layer.
2. **Complete Metadata Stripping:** Inspects and strips Author, Title, Subject, Creator, Producer, Keywords, Dates, XMP streams, AcroForm fields, and annotations.
3. **Browser-Enforced Offline Security:** Production builds inject `Content-Security-Policy: connect-src 'none'`, and the Chrome/Edge Manifest V3 extension requests **zero permissions** (`permissions: []`).
4. **Automatic Post-Export Verification:** Re-parses every exported PDF locally to verify `0` hidden selectable text characters on flattened pages and `0` remaining metadata fields.

## Honest Pricing (No Subscriptions)
- **Free Forever (No watermarks):** Manual drag-to-redact, full metadata inspection & stripping, and post-export verification up to 3 pages per document.
- **Pro ($15 one-time):** Unlimited pages, local PII Auto-Detect (SSN, EIN, Email, Phone, Luhn-validated Credit Cards, IPv4, Custom Terms — including split-run bank/tax PDFs), custom redaction labels (`[REDACTED]`, `(b)(6)`), and downloadable SHA-256 Verification Audit Receipts. Verified offline via Ed25519 keys with zero license server.

## Development & Packaging
```bash
npm install
npm test            # Run deterministic unit tests (PII, destructive rebuild, Ed25519)
npm run dev         # Local dev server
npm run build:ext   # Build dist/ (web) + dist-ext/ (Chrome/Edge MV3 extension)
npm run release     # Build & package upload-ready ZIPs into release/
```

## Transparency & License
Built independently with AI assistance and verified with deterministic automated tests. See [PRIVACY.md](PRIVACY.md). Always visually inspect redacted files before legal or medical filing.
