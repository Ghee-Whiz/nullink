# Firefox Add-ons (AMO) Submission Guide ($0)

Mozilla Add-ons (`addons.mozilla.org`) is completely free ($0 registration, $0 hosting, $0 review).

## 1. Build & Validate the Package

```bash
npm install
npm run release:check
```

This produces `dist/nullink-firefox-v0.1.0.zip` and validates it with Mozilla's official `addons-linter` (0 errors).

## 2. Submit on Mozilla Add-ons Developer Hub

1. Sign in at https://addons.mozilla.org/developers/addon/submit/distribution
2. Choose **On this site** (public listing on AMO).
3. Upload `dist/nullink-firefox-v0.1.0.zip`.
4. **Source Code Prompt:**
   - Because `assets/index-C0mxcwcs.js` and `assets/leak-checker.js` are bundled/minified JS, AMO will ask *"Do you need to submit source code?"*.
   - Select **Yes** and upload a source zip containing this repository (plus your original unminified Vite/TypeScript `src/` folder for the main redactor if you have it locally) with build command `npm install && npm run release:check`.
5. **Suggested Store Listing Copy:**
   - **Name:** `NullInk — Offline PDF Redactor`
   - **Summary:** `Permanently redact PDFs, test any PDF for hidden text leaks, and strip metadata 100% locally in Firefox. Zero uploads, zero permissions.`
   - **Categories:** `Privacy & Security`, `Productivity`
   - **License:** `MIT License`
   - **Privacy Policy URL:** `https://nullink-pdf.pages.dev/privacy.html`
   - **Homepage URL:** `https://nullink-pdf.pages.dev/`

## 3. Notes for AMO Reviewers (Copy-Paste)

> NullInk runs 100% locally inside an extension page opened when the user clicks the toolbar icon (`background.js`). It requests zero browser permissions (`permissions: []`), enforces `Content-Security-Policy: connect-src 'none'`, and declares `data_collection_permissions.required: ["none"]`.
>
> The `addons-linter` warnings in `assets/pdf.worker.min*.mjs`, `assets/leak-checker.js`, and `assets/index-*.js` originate from Mozilla's own `pdfjs-dist` library (dynamic worker import / `Function` usage guarded by `isEvalSupported: false`). All user-visible strings rendered in `leak-checker` are HTML-escaped prior to DOM insertion.
