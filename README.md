# NullInk

**100% offline browser-based PDF redactor, hidden text leak checker, and metadata stripper.**

- **Live Web App:** https://nullink-pdf.pages.dev/
- **Privacy Policy:** https://nullink-pdf.pages.dev/privacy.html
- **Optional Offline Pro Bundle (Pay-What-You-Want, $0+):** https://whizardry.gumroad.com/l/nullink-pro

---

## Why NullInk?

Drawing a black rectangle in most PDF viewers only places a removable annotation layer on top of selectable text—anyone can highlight, copy, or extract the text underneath. Meanwhile, uploading bank statements, leases, tax returns, or medical forms to free cloud PDF websites sends confidential documents to third-party servers.

NullInk solves both strictly inside your browser with zero uploads:

1. **True Pixel Redaction:** Renders redacted pages to high-DPI canvases (150–300 DPI), burns opaque redaction boxes directly onto the pixels, and rebuilds a clean PDF with zero underlying text layer.
2. **Test Any PDF for Hidden Text Leaks (`leak-checker.html`):** Drop any PDF—including documents redacted in Preview, Word, or another PDF editor—to audit selectable text characters, PII patterns (SSN, EIN, email, phone, Luhn cards), Info-dict metadata, XMP streams, AcroForm fields, and overlay annotations, plus export a JSON audit report with SHA-256 hash.
3. **Complete Metadata Stripping:** Inspects and removes Info-dict metadata (`Author`, `Creator`, `Producer`, `Title`, `Subject`, `Keywords`, dates), XMP streams, AcroForm fields, and annotations.
4. **Strict Offline Enforcement:** Production HTML pages and browser extensions enforce `Content-Security-Policy: connect-src 'none'` (verifiable in browser DevTools) and request zero browser permissions (`permissions: []`). Works with Wi-Fi turned off.

---

## Repository Structure

```text
.
├── leak-checker/              # Unminified source for "Test Any PDF for Hidden Text Leaks"
│   ├── core.js                # Pure PDF.js + pdf-lib leak & metadata audit engine
│   ├── ui.js                  # Browser UI controller (100% local, zero network calls)
│   ├── leak-checker.css       # Styles matching NullInk design tokens
│   └── index.html             # Standalone offline Leak Checker page
├── web-app/                   # Static offline web build (Redactor + leak-checker.html)
├── extensions/
│   ├── chrome-edge/           # Manifest V3 extension for Chrome, Edge, Brave, Arc, Vivaldi
│   └── firefox/               # Manifest V3 extension for Firefox (AMO-ready, $0)
├── scripts/
│   ├── build-leak-checker.mjs # Bundles leak-checker into web-app/ and extensions/
│   ├── package-firefox.mjs    # Builds dist/nullink-firefox-v0.1.0.zip
│   └── verify-all.mjs         # Automated CSP, manifest, and real PDF leak tests
├── docs/
│   ├── FIREFOX_AMO_SUBMISSION.md
│   └── GITHUB_RELEASE_CHECKLIST.md
├── PRIVACY.md
├── SECURITY.md
└── CONTRIBUTING.md
```

---

## Quick Start & Verification

Requires Node.js 20+.

```bash
npm install
npm run release:check
```

`npm run release:check` runs:
1. `npm run build:leak-checker` — bundles `leak-checker/` into `web-app/`, `extensions/chrome-edge/`, and `extensions/firefox/`.
2. `npm run package:firefox` — creates `dist/nullink-firefox-v0.1.0.zip` for Mozilla Add-ons (AMO).
3. `npm test` — verifies `connect-src 'none'` CSP across all HTML/manifests, validates Chrome/Edge and Firefox MV3 manifests, and runs real PDF leak detection tests (asserting a fake-redacted sample PDF fails and a stripped zero-text PDF passes).
4. `npm run lint:firefox` — validates the Firefox package with Mozilla's official `addons-linter` (0 errors).

---

## Installing Browser Extensions Locally

### Firefox (Desktop 142+)
- Load `extensions/firefox/manifest.json` via `about:debugging#/runtime/this-firefox` -> **Load Temporary Add-on**, or submit `dist/nullink-firefox-v0.1.0.zip` on [Mozilla Add-ons (AMO)](https://addons.mozilla.org/developers/) ($0).
- Declares `permissions: []` and `browser_specific_settings.gecko.data_collection_permissions.required: ["none"]`.

### Chrome / Edge / Brave / Arc / Vivaldi
- Open `chrome://extensions` or `edge://extensions`, enable **Developer mode**, click **Load unpacked**, and select `extensions/chrome-edge/`.

---

## Honest Disclosure

NullInk is an independent privacy tool built with AI assistance and verified with deterministic automated tests. Always visually inspect redacted PDFs in your PDF viewer before legal, medical, or financial filing.

## License

MIT — see [LICENSE](./LICENSE).
