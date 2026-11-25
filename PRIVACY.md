# NullInk Privacy Policy

**Effective Date:** 2026-11-25

NullInk is designed so that your documents **never leave your device**:

1. **Zero Data Collection:** NullInk does not collect, transmit, store, sell, or share any personal information, PDF contents, redacted text, leak check results, filenames, IP addresses, or usage analytics.
2. **100% Local Processing:** All PDF rendering, hidden text leak inspection, PII pattern scanning, pixel redaction, metadata removal, post-export verification, and Pro license verification (Ed25519) execute strictly inside your local browser session.
3. **Technical Enforcement:** Production web builds (including the PDF Leak Checker) and the Chrome/Edge and Firefox browser extensions enforce `Content-Security-Policy: connect-src 'none'`. The browser extensions request zero browser permissions (`permissions: []`), and the Firefox Add-on explicitly declares `data_collection_permissions.required: ["none"]`.
4. **Local Storage Only:** If you enter a Pro license key, only that offline license string is saved locally in your browser's `localStorage` so you do not have to re-enter it on subsequent visits. You can clear it at any time from the License dialog.
5. **No Cookies or Third-Party Trackers:** NullInk uses zero cookies, pixels, or third-party scripts.
